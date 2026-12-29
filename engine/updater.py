# -*- coding: utf-8 -*-
"""Commit-based self-updater for 3D Story Video Studio (works for both Git & Windows EXE bundle)."""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import urllib.error
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

GITHUB_REPO = "duykhanh8386/story-3d-studio"
GITHUB_BRANCH = "main"
RELEASE_LATEST_URL = f"https://github.com/{GITHUB_REPO}/releases/latest"
COMMITS_API_URL = f"https://api.github.com/repos/{GITHUB_REPO}/commits/{GITHUB_BRANCH}"
SKIP_NAMES = {"__pycache__", ".DS_Store", "Thumbs.db", "local_data"}


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _run_git(args: list[str], cwd: Path, timeout: int = 20) -> str:
    res = subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )
    if res.returncode != 0:
        raise RuntimeError((res.stderr or res.stdout or f"git exited {res.returncode}").strip())
    return res.stdout.strip()


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def get_local_version(root: Path) -> dict:
    """Return local version & commit metadata for either git checkout or frozen EXE bundle."""
    if (root / ".git").exists():
        try:
            sha = _run_git(["rev-parse", "HEAD"], cwd=root, timeout=10)
            log_line = _run_git(["log", "-1", "--format=%s||%cI"], cwd=root, timeout=10)
            parts = log_line.split("||", 1)
            return {
                "mode": "git",
                "sha": sha,
                "short_sha": sha[:7],
                "message": parts[0].strip() if parts else "",
                "date": parts[1].strip() if len(parts) > 1 else "",
                "version": _read_bundle_version(root),
            }
        except Exception:
            pass

    info_path = root / "version-info.json"
    info: dict = {}
    if info_path.is_file():
        try:
            info = json.loads(info_path.read_text(encoding="utf-8"))
        except Exception:
            info = {}
    sha = str(info.get("commitSha") or "").strip()
    if sha == "local":
        sha = ""
    return {
        "mode": "bundle",
        "sha": sha,
        "short_sha": sha[:7] if sha else "unknown",
        "message": str(info.get("commitMessage") or "").strip(),
        "date": str(info.get("updatedAt") or info.get("builtAt") or "").strip(),
        "version": str(info.get("version") or "2.7.0").strip(),
    }


def _read_bundle_version(root: Path) -> str:
    info_path = root / "version-info.json"
    if info_path.is_file():
        try:
            data = json.loads(info_path.read_text(encoding="utf-8"))
            if data.get("version"):
                return str(data["version"]).strip()
        except Exception:
            pass
    iss = root / "installer.iss"
    if iss.is_file():
        try:
            for line in iss.read_text(encoding="utf-8", errors="ignore").splitlines():
                if '#define MyAppVersion' in line and '"' in line:
                    return line.split('"')[1].strip()
        except Exception:
            pass
    return "2.7.0"


def fetch_latest_commit(timeout: int = 12) -> dict:
    """Query GitHub REST API for the latest commit on main."""
    req = urllib.request.Request(
        COMMITS_API_URL,
        headers={
            "User-Agent": "Story-3D-Studio-Updater",
            "Accept": "application/vnd.github+json",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    sha = str(data.get("sha") or "").strip()
    commit = data.get("commit") or {}
    msg = str(commit.get("message") or "").splitlines()
    committer = commit.get("committer") or commit.get("author") or {}
    return {
        "sha": sha,
        "short_sha": sha[:7],
        "message": msg[0].strip() if msg else "",
        "date": str(committer.get("date") or "").strip(),
        "url": str(data.get("html_url") or f"https://github.com/{GITHUB_REPO}/commit/{sha}"),
    }


def check_update(root: Path) -> dict:
    """Compare local commit against latest GitHub commit."""
    local = get_local_version(root)
    try:
        remote = fetch_latest_commit()
    except Exception as exc:
        return {
            "ok": False,
            "error": f"Không kiểm tra được GitHub: {exc}",
            "local": local,
            "remote": None,
            "has_update": False,
            "release_url": RELEASE_LATEST_URL,
        }

    l_sha = local.get("sha") or ""
    r_sha = remote.get("sha") or ""
    if not l_sha:
        has_update = bool(r_sha)
    else:
        has_update = bool(r_sha and not r_sha.startswith(l_sha) and not l_sha.startswith(r_sha))

    return {
        "ok": True,
        "has_update": has_update,
        "local": local,
        "remote": remote,
        "release_url": RELEASE_LATEST_URL,
    }


def _copy_dir_files(src_dir: Path, dst_dir: Path) -> int:
    count = 0
    for item in src_dir.rglob("*"):
        if item.is_dir():
            continue
        rel = item.relative_to(src_dir)
        if any(part in SKIP_NAMES for part in rel.parts) or item.suffix in (".pyc", ".pyo"):
            continue
        target = dst_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(item, target)
        count += 1
    return count


def apply_update(root: Path, tmp_dir: Path, force: bool = False) -> dict:
    """Update local tool files from the latest GitHub commit (git pull or archive hot-patch)."""
    status = check_update(root)
    if not status.get("ok"):
        return status

    local = status["local"]
    remote = status["remote"]
    if not status.get("has_update") and not force:
        return {
            "ok": True,
            "already_latest": True,
            "needs_reload": False,
            "mode": local["mode"],
            "local": local,
            "remote": remote,
            "release_url": RELEASE_LATEST_URL,
            "message": f"Tool đã ở commit mới nhất ({remote['short_sha']}).",
        }

    if local["mode"] == "git":
        try:
            _run_git(["fetch", "origin", GITHUB_BRANCH], cwd=root, timeout=30)
            _run_git(["pull", "--ff-only", "origin", GITHUB_BRANCH], cwd=root, timeout=30)
            new_local = get_local_version(root)
            return {
                "ok": True,
                "already_latest": False,
                "needs_reload": True,
                "mode": "git",
                "updated_to": new_local["sha"],
                "short_sha": new_local["short_sha"],
                "commit_message": new_local["message"] or remote["message"],
                "release_url": RELEASE_LATEST_URL,
                "message": f"Đã cập nhật code Git lên commit {new_local['short_sha']}!",
            }
        except Exception as exc:
            return {
                "ok": False,
                "mode": "git",
                "error": f"Cập nhật Git thất bại: {exc}",
                "local": local,
                "remote": remote,
                "release_url": RELEASE_LATEST_URL,
            }

    # Bundle mode (.exe / portable ZIP): download exact commit archive and hot-copy runtime assets
    short_sha = remote["short_sha"] or "latest"
    archive_url = f"https://github.com/{GITHUB_REPO}/archive/{remote['sha']}.zip"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    zip_path = tmp_dir / f"update_{short_sha}.zip"
    extract_dir = tmp_dir / f"extract_{short_sha}"

    try:
        if extract_dir.exists():
            shutil.rmtree(extract_dir, ignore_errors=True)
        extract_dir.mkdir(parents=True, exist_ok=True)

        req = urllib.request.Request(archive_url, headers={"User-Agent": "Story-3D-Studio-Updater"})
        with urllib.request.urlopen(req, timeout=60) as resp, open(zip_path, "wb") as out_f:
            shutil.copyfileobj(resp, out_f)

        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(extract_dir)

        top_dirs = [p for p in extract_dir.iterdir() if p.is_dir()]
        if not top_dirs:
            raise RuntimeError("Gói cập nhật trống.")
        src_root = top_dirs[0]

        files_updated = 0
        for rel_dir in ("web", "engine"):
            src_sub = src_root / rel_dir
            if src_sub.is_dir():
                files_updated += _copy_dir_files(src_sub, root / rel_dir)

        for rel_file in ("sample_script.txt", "README.md"):
            sf = src_root / rel_file
            if sf.is_file():
                shutil.copy2(sf, root / rel_file)
                files_updated += 1

        server_changed = False
        src_srv = src_root / "server.py"
        dst_srv = root / "server.py"
        if src_srv.is_file() and dst_srv.is_file():
            server_changed = _sha256_file(src_srv) != _sha256_file(dst_srv)

        info_path = root / "version-info.json"
        info: dict = {}
        if info_path.is_file():
            try:
                info = json.loads(info_path.read_text(encoding="utf-8"))
            except Exception:
                info = {}
        info.update({
            "name": "3D Story Video Studio",
            "commitSha": remote["sha"],
            "commitMessage": remote["message"],
            "updatedAt": _utc_iso(),
        })
        info_path.write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")

        return {
            "ok": True,
            "already_latest": False,
            "needs_reload": True,
            "mode": "bundle",
            "updated_to": remote["sha"],
            "short_sha": short_sha,
            "commit_message": remote["message"],
            "files_updated": files_updated,
            "server_changed": server_changed,
            "release_url": RELEASE_LATEST_URL,
            "message": f"Đã cập nhật {files_updated} tệp lên commit {short_sha}!",
        }
    except Exception as exc:
        return {
            "ok": False,
            "mode": "bundle",
            "error": f"Cập nhật thất bại: {exc}",
            "local": local,
            "remote": remote,
            "release_url": RELEASE_LATEST_URL,
        }
    finally:
        try:
            if zip_path.exists():
                zip_path.unlink()
        except Exception:
            pass
        shutil.rmtree(extract_dir, ignore_errors=True)
