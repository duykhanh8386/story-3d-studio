# -*- coding: utf-8 -*-
"""Direct Local Antigravity Auto-Expansion Bridge for 3D Story Video Studio (v2.7.0).

Connects 3D Story Video Studio to local Antigravity (`agy.exe` CLI + STDIO MCP bridge)
so whenever a screenplay introduces new scenes, props, actions, or visual story details
not yet built in the studio, Antigravity generates pure-code Three.js / Canvas2D extensions
into `local_data/custom_extensions.js` and hot-reloads them live!
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

NEED_AGY_LOGIN_RE = re.compile(
    r"login|not authenticated|unauthenticated|sign in|unauthorized|oauth|credentials|auth required|please run.*login",
    re.IGNORECASE,
)

_AGY_CACHE: dict = {"path": None, "version": "", "checked_at": 0.0}

EXTENSION_JSON_SCHEMA: dict = {
    "type": "object",
    "properties": {
        "summary_vi": {"type": "string"},
        "scenes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "key": {"type": "string"},
                    "label": {"type": "string"},
                    "aliases": {"type": "array", "items": {"type": "string"}},
                    "skyColor": {"type": "string"},
                    "buildBody": {"type": "string"},
                },
                "required": ["key", "label", "aliases", "skyColor", "buildBody"],
            },
        },
        "props2d": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "key": {"type": "string"},
                    "label": {"type": "string"},
                    "aliases": {"type": "array", "items": {"type": "string"}},
                    "anchor": {
                        "type": "string",
                        "enum": ["hand_r", "hand_both", "head_top", "ground"],
                    },
                    "drawBody": {"type": "string"},
                },
                "required": ["key", "label", "aliases", "anchor", "drawBody"],
            },
        },
        "actions2d": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "key": {"type": "string"},
                    "label": {"type": "string"},
                    "aliases": {"type": "array", "items": {"type": "string"}},
                    "applyPoseBody": {"type": "string"},
                },
                "required": ["key", "label", "aliases", "applyPoseBody"],
            },
        },
        "choreos2d": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "key": {"type": "string"},
                    "label": {"type": "string"},
                    "beatId": {"type": "integer"},
                    "sceneIndex": {"type": "integer"},
                    "cameraHint": {"type": "string"},
                    "matchKeywords": {"type": "array", "items": {"type": "string"}},
                    "stageBody": {"type": "string"},
                    "worldDrawBody": {"type": "string"},
                },
                "required": ["key", "label", "matchKeywords", "stageBody"],
            },
        },
        "overlays2d": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "key": {"type": "string"},
                    "label": {"type": "string"},
                    "description": {"type": "string"},
                    "beatId": {"type": "integer"},
                    "matchKeywords": {"type": "array", "items": {"type": "string"}},
                    "drawBody": {"type": "string"},
                },
                "required": ["key", "label", "description", "matchKeywords", "drawBody"],
            },
        },
    },
    "required": ["summary_vi", "scenes", "props2d", "actions2d", "choreos2d", "overlays2d"],
}

MOTION_AGENT_SCHEMA: dict = {
    "type": "object",
    "properties": {
        "summary_vi": {"type": "string"},
        "actions2d": EXTENSION_JSON_SCHEMA["properties"]["actions2d"],
        "choreos2d": EXTENSION_JSON_SCHEMA["properties"]["choreos2d"],
    },
    "required": ["summary_vi", "actions2d", "choreos2d"],
}

WORLD_AGENT_SCHEMA: dict = {
    "type": "object",
    "properties": {
        "summary_vi": {"type": "string"},
        "scenes": EXTENSION_JSON_SCHEMA["properties"]["scenes"],
        "props2d": EXTENSION_JSON_SCHEMA["properties"]["props2d"],
        "overlays2d": EXTENSION_JSON_SCHEMA["properties"]["overlays2d"],
    },
    "required": ["summary_vi", "scenes", "props2d", "overlays2d"],
}


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _slug_key(raw: str) -> str:
    s = str(raw or "").strip().lower()
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")
    return s or "custom_item"


def _parse_hex_color(val: str, default: int = 0xBFE6FF) -> int:
    s = str(val or "").strip().lstrip("#")
    if s.startswith("0x"):
        s = s[2:]
    if re.fullmatch(r"[0-9a-fA-F]{6}", s):
        return int(s, 16)
    return default


def _balanced_js_ok(code: str) -> bool:
    """Quick structural sanity check ensuring braces/parens/brackets match outside strings/comments."""
    if not isinstance(code, str) or not code.strip():
        return False
    stack: list[str] = []
    pairs = {")": "(", "]": "[", "}": "{"}
    i = 0
    n = len(code)
    while i < n:
        ch = code[i]
        nxt = code[i + 1] if i + 1 < n else ""
        if ch == "/" and nxt == "/":
            nl = code.find("\n", i + 2)
            i = n if nl < 0 else nl + 1
            continue
        if ch == "/" and nxt == "*":
            end = code.find("*/", i + 2)
            if end < 0:
                return False
            i = end + 2
            continue
        if ch in ("'", '"', "`"):
            q = ch
            i += 1
            while i < n:
                c = code[i]
                if c == "\\":
                    i += 2
                    continue
                if c == q:
                    i += 1
                    break
                i += 1
            else:
                return False
            continue
        if ch in "([{":
            stack.append(ch)
        elif ch in ")]}":
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()
        i += 1
    return len(stack) == 0


def find_agy_executable() -> str | None:
    exe = "agy.exe" if os.name == "nt" else "agy"
    candidates: list[str] = []
    env_p = os.environ.get("AGY_PATH", "").strip()
    if env_p:
        candidates.append(env_p)
    if os.name == "nt":
        local_app = os.environ.get("LOCALAPPDATA", "")
        user_prof = os.environ.get("USERPROFILE", "")
        if local_app:
            candidates.append(str(Path(local_app) / "agy" / "bin" / exe))
        if user_prof:
            candidates.append(str(Path(user_prof) / ".local" / "bin" / exe))
            candidates.append(str(Path(user_prof) / "AppData" / "Local" / "agy" / "bin" / exe))
    else:
        home = os.environ.get("HOME", "")
        if home:
            candidates.append(str(Path(home) / ".local" / "bin" / exe))
            candidates.append(str(Path(home) / ".agy" / "bin" / exe))
        candidates.extend(["/usr/local/bin/agy", "/opt/homebrew/bin/agy"])

    for c in candidates:
        if c and os.path.isfile(c):
            return c
    found = shutil.which("agy")
    return found if found and os.path.isfile(found) else None


def get_agy_info(force_refresh: bool = False) -> dict:
    now = time.time()
    if not force_refresh and (now - _AGY_CACHE["checked_at"]) < 30.0:
        return {
            "installed": bool(_AGY_CACHE["path"]),
            "path": _AGY_CACHE["path"] or "",
            "version": _AGY_CACHE["version"],
        }
    exe = find_agy_executable()
    ver = ""
    if exe:
        try:
            kwargs: dict = {
                "capture_output": True,
                "text": True,
                "encoding": "utf-8",
                "errors": "replace",
                "timeout": 6,
            }
            if os.name == "nt":
                kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
            res = subprocess.run([exe, "--version"], **kwargs)
            ver = (res.stdout or res.stderr or "").strip().splitlines()[0] if (res.stdout or res.stderr) else ""
        except Exception:
            ver = ""
    _AGY_CACHE.update({"path": exe, "version": ver, "checked_at": now})
    return {"installed": bool(exe), "path": exe or "", "version": ver}


def _empty_store() -> dict:
    return {
        "revision": 0,
        "updated_at": _utc_iso(),
        "scenes": [],
        "props2d": [],
        "actions2d": [],
        "choreos2d": [],
        "overlays2d": [],
    }


def _store_paths(data_dir: Path) -> tuple[Path, Path]:
    return data_dir / "custom_extensions.json", data_dir / "custom_extensions.js"


def load_extensions_store(data_dir: Path) -> dict:
    jp, _ = _store_paths(data_dir)
    if jp.is_file():
        try:
            data = json.loads(jp.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                out = _empty_store()
                out["revision"] = int(data.get("revision") or 0)
                out["updated_at"] = str(data.get("updated_at") or _utc_iso())
                for k in ("scenes", "props2d", "actions2d", "choreos2d", "overlays2d"):
                    if isinstance(data.get(k), list):
                        out[k] = data[k]
                return out
        except Exception:
            pass
    return _empty_store()


_DUP_OVERHEAD_RE = re.compile(
    r"^(?:con_so_\d+|con_so_trao_doi|so_tren_dau|so_phat_sang_tren_dau|dem_tren_dau)"
)


def _is_duplicate_overhead_item(kind: str, item: dict) -> bool:
    if kind not in ("props2d", "overlays2d") or not isinstance(item, dict):
        return False
    k = _slug_key(item.get("key", ""))
    lbl = _slug_key(item.get("label", ""))
    return bool(_DUP_OVERHEAD_RE.match(k) or _DUP_OVERHEAD_RE.match(lbl))


def compile_extensions_js(store: dict) -> str:
    rev = int(store.get("revision") or 0)
    lines = [
        "// Auto-generated by 3D Story Video Studio × Local Antigravity Multi-Agent (v2.8.0)",
        f"// Revision: {rev} | Updated: {store.get('updated_at', '')}",
        f"Studio3DExtensions.setRevision({rev});",
        "",
    ]

    for sc in store.get("scenes", []):
        key = _slug_key(sc.get("key", ""))
        body = str(sc.get("buildBody") or "").strip()
        if not body or not _balanced_js_ok(body):
            continue
        meta = {
            "key": key,
            "label": str(sc.get("label") or key),
            "aliases": [str(a) for a in (sc.get("aliases") or []) if str(a).strip()],
            "skyColor": _parse_hex_color(sc.get("skyColor", "#bfe6ff")),
        }
        lines.append(
            f"Studio3DExtensions.registerScene({{ ...{json.dumps(meta, ensure_ascii=False)}, "
            f"build: function(root, THREE, helpers, timeOfDay, labels) {{\n{body}\n}} }});\n"
        )

    for pr in store.get("props2d", []):
        if _is_duplicate_overhead_item("props2d", pr):
            continue
        key = _slug_key(pr.get("key", ""))
        body = str(pr.get("drawBody") or "").strip()
        if not body or not _balanced_js_ok(body):
            continue
        anchor = str(pr.get("anchor") or "hand_r")
        if anchor not in ("hand_r", "hand_both", "head_top", "ground"):
            anchor = "hand_r"
        meta = {
            "key": key,
            "label": str(pr.get("label") or key),
            "aliases": [str(a) for a in (pr.get("aliases") or []) if str(a).strip()],
            "anchor": anchor,
        }
        lines.append(
            f"Studio3DExtensions.registerProp2D({{ ...{json.dumps(meta, ensure_ascii=False)}, "
            f"draw: function(ctx, x, y, opts) {{\n{body}\n}} }});\n"
        )

    for ac in store.get("actions2d", []):
        key = _slug_key(ac.get("key", ""))
        body = str(ac.get("applyPoseBody") or "").strip()
        if not body or not _balanced_js_ok(body):
            continue
        meta = {
            "key": key,
            "label": str(ac.get("label") or key),
            "aliases": [str(a) for a in (ac.get("aliases") or []) if str(a).strip()],
        }
        lines.append(
            f"Studio3DExtensions.registerAction2D({{ ...{json.dumps(meta, ensure_ascii=False)}, "
            f"applyPose: function(poseState, tStep, u) {{\n{body}\nreturn poseState;\n}} }});\n"
        )

    for ch in store.get("choreos2d", []):
        key = _slug_key(ch.get("key", ""))
        stage_body = str(ch.get("stageBody") or "").strip()
        if not stage_body or not _balanced_js_ok(stage_body):
            continue
        world_body = str(ch.get("worldDrawBody") or "").strip()
        if world_body and not _balanced_js_ok(world_body):
            world_body = ""
        meta = {
            "key": key,
            "label": str(ch.get("label") or key),
            "beatId": int(ch.get("beatId")) if ch.get("beatId") is not None else -1,
            "sceneIndex": int(ch.get("sceneIndex")) if ch.get("sceneIndex") is not None else -1,
            "cameraHint": str(ch.get("cameraHint") or ""),
            "matchKeywords": [str(a) for a in (ch.get("matchKeywords") or []) if str(a).strip()],
        }
        w_fn = f", worldDraw: function(ctx, worldApi) {{\n{world_body}\n}}" if world_body else ""
        lines.append(
            f"Studio3DExtensions.registerChoreo2D({{ ...{json.dumps(meta, ensure_ascii=False)}, "
            f"stage: function(stageApi) {{\n{stage_body}\n}}{w_fn} }});\n"
        )

    for ov in store.get("overlays2d", []):
        if _is_duplicate_overhead_item("overlays2d", ov):
            continue
        key = _slug_key(ov.get("key", ""))
        body = str(ov.get("drawBody") or "").strip()
        if not body or not _balanced_js_ok(body):
            continue
        meta = {
            "key": key,
            "label": str(ov.get("label") or key),
            "description": str(ov.get("description") or ""),
            "beatId": int(ov.get("beatId")) if ov.get("beatId") is not None else -1,
            "matchKeywords": [str(a) for a in (ov.get("matchKeywords") or []) if str(a).strip()],
        }
        lines.append(
            f"Studio3DExtensions.registerOverlay2D({{ ...{json.dumps(meta, ensure_ascii=False)}, "
            f"draw: function(ctx, api) {{\n{body}\n}} }});\n"
        )

    return "\n".join(lines)


def ensure_compiled_js(data_dir: Path) -> Path:
    jp, jsp = _store_paths(data_dir)
    store = load_extensions_store(data_dir)
    if not jp.is_file():
        data_dir.mkdir(parents=True, exist_ok=True)
        jp.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")
    if not jsp.is_file():
        jsp.write_text(compile_extensions_js(store), encoding="utf-8")
    return jsp


def save_and_compile_extensions(data_dir: Path, patch: dict) -> dict:
    jp, jsp = _store_paths(data_dir)
    store = load_extensions_store(data_dir)
    added = {"scenes": 0, "props2d": 0, "actions2d": 0, "choreos2d": 0, "overlays2d": 0}
    skipped: list[str] = []

    field_map = {
        "scenes": "buildBody",
        "props2d": "drawBody",
        "actions2d": "applyPoseBody",
        "choreos2d": "stageBody",
        "overlays2d": "drawBody",
    }

    for kind, body_key in field_map.items():
        incoming = patch.get(kind) or []
        if not isinstance(incoming, list):
            continue
        by_key = {_slug_key(item.get("key", "")): item for item in store.get(kind, [])}
        for raw in incoming:
            if not isinstance(raw, dict):
                continue
            key = _slug_key(raw.get("key", ""))
            body = str(raw.get(body_key) or "").strip()
            if not key or not body or not _balanced_js_ok(body) or _is_duplicate_overhead_item(kind, raw):
                skipped.append(f"{kind}:{key or 'empty'}")
                continue
            clean_item = dict(raw)
            clean_item["key"] = key
            clean_item[body_key] = body
            clean_item["updated_at"] = _utc_iso()
            by_key[key] = clean_item
            added[kind] += 1
        store[kind] = list(by_key.values())

    store["revision"] = int(store.get("revision") or 0) + 1
    store["updated_at"] = _utc_iso()
    data_dir.mkdir(parents=True, exist_ok=True)
    jp.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")
    jsp.write_text(compile_extensions_js(store), encoding="utf-8")
    return {
        "ok": True,
        "revision": store["revision"],
        "added_counts": added,
        "skipped": skipped,
        "extensions": summarize_store(store),
    }


def delete_extension_item(data_dir: Path, kind: str, key: str) -> dict:
    if kind not in ("scenes", "props2d", "actions2d", "choreos2d", "overlays2d"):
        return {"ok": False, "error": f"Loại không hợp lệ: {kind}"}
    jp, jsp = _store_paths(data_dir)
    store = load_extensions_store(data_dir)
    target_key = _slug_key(key)
    before = len(store.get(kind, []))
    store[kind] = [x for x in store.get(kind, []) if _slug_key(x.get("key", "")) != target_key]
    if len(store[kind]) == before:
        return {"ok": False, "error": f"Không tìm thấy {kind}:{target_key}"}
    store["revision"] = int(store.get("revision") or 0) + 1
    store["updated_at"] = _utc_iso()
    jp.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")
    jsp.write_text(compile_extensions_js(store), encoding="utf-8")
    return {"ok": True, "revision": store["revision"], "extensions": summarize_store(store)}


def delete_beat_overrides(data_dir: Path, beat_id: int, scene_index: int = -1) -> dict:
    jp, jsp = _store_paths(data_dir)
    store = load_extensions_store(data_dir)
    removed = 0
    for kind in ("choreos2d", "overlays2d"):
        kept = []
        for x in store.get(kind, []):
            bid = x.get("beatId")
            if isinstance(bid, int) and beat_id >= 0 and bid == beat_id:
                removed += 1
                continue
            kept.append(x)
        store[kind] = kept
    store["revision"] = int(store.get("revision") or 0) + 1
    store["updated_at"] = _utc_iso()
    data_dir.mkdir(parents=True, exist_ok=True)
    jp.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")
    jsp.write_text(compile_extensions_js(store), encoding="utf-8")
    return {"ok": True, "removed": removed, "revision": store["revision"], "extensions": summarize_store(store)}


def summarize_store(store: dict) -> dict:
    return {
        "revision": int(store.get("revision") or 0),
        "updated_at": store.get("updated_at", ""),
        "scenes": [{"key": x.get("key"), "label": x.get("label"), "aliases": x.get("aliases", [])} for x in store.get("scenes", [])],
        "props2d": [{"key": x.get("key"), "label": x.get("label"), "anchor": x.get("anchor", "hand_r"), "aliases": x.get("aliases", [])} for x in store.get("props2d", [])],
        "actions2d": [{"key": x.get("key"), "label": x.get("label"), "aliases": x.get("aliases", [])} for x in store.get("actions2d", [])],
        "choreos2d": [
            {
                "key": x.get("key"),
                "label": x.get("label"),
                "beatId": x.get("beatId", -1),
                "sceneIndex": x.get("sceneIndex", -1),
                "cameraHint": x.get("cameraHint", ""),
                "matchKeywords": x.get("matchKeywords", []),
            }
            for x in store.get("choreos2d", [])
        ],
        "overlays2d": [{"key": x.get("key"), "label": x.get("label"), "description": x.get("description", ""), "beatId": x.get("beatId", -1), "matchKeywords": x.get("matchKeywords", [])} for x in store.get("overlays2d", [])],
    }


def _mcp_paths(root_dir: Path) -> dict:
    home = Path.home()
    cfg_dir = home / ".gemini" / "config"
    return {
        "cfg_dir": cfg_dir,
        "mcp_cfg": cfg_dir / "mcp_config.json",
        "skill_dir": cfg_dir / "skills" / "story-stickman-director",
        "skill_dst": cfg_dir / "skills" / "story-stickman-director" / "SKILL.md",
        "skill_src": root_dir / "antigravity-skill" / "SKILL.md",
        "mcp_script": root_dir / "engine" / "studio3d_mcp.py",
    }


def get_bridge_status(root_dir: Path, data_dir: Path) -> dict:
    agy = get_agy_info(False)
    mp = _mcp_paths(root_dir)
    mcp_connected = False
    cfg_err = ""
    if mp["mcp_cfg"].is_file():
        try:
            raw = mp["mcp_cfg"].read_text(encoding="utf-8-sig").strip()
            if raw:
                data = json.loads(raw)
                mcp_connected = bool((data.get("mcpServers") or {}).get("story-3d-studio"))
        except Exception as exc:
            cfg_err = str(exc)
    store = load_extensions_store(data_dir)
    return {
        "agy_installed": agy["installed"],
        "agy_path": agy["path"],
        "agy_version": agy["version"],
        "mcp_connected": mcp_connected,
        "mcp_config_path": str(mp["mcp_cfg"]),
        "skill_installed": mp["skill_dst"].is_file(),
        "has_gemini_key": bool(os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")),
        "config_error": cfg_err,
        "extensions": summarize_store(store),
    }


def install_mcp_bridge(root_dir: Path, data_dir: Path, server_port: int = 8790) -> dict:
    import sys

    mp = _mcp_paths(root_dir)
    mp["cfg_dir"].mkdir(parents=True, exist_ok=True)
    mp["skill_dir"].mkdir(parents=True, exist_ok=True)

    existing: dict = {}
    if mp["mcp_cfg"].is_file():
        try:
            raw = mp["mcp_cfg"].read_text(encoding="utf-8-sig").strip()
            if raw:
                parsed = json.loads(raw)
                if isinstance(parsed, dict):
                    existing = parsed
        except Exception:
            existing = {}

    if not isinstance(existing.get("mcpServers"), dict):
        existing["mcpServers"] = {}

    existing["mcpServers"]["story-3d-studio"] = {
        "command": sys.executable,
        "args": [str(mp["mcp_script"])],
        "env": {
            "STUDIO3D_ORIGIN": f"http://127.0.0.1:{server_port}",
            "STUDIO3D_DATA_DIR": str(data_dir),
            "PYTHONUTF8": "1",
        },
    }
    mp["mcp_cfg"].write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if mp["skill_src"].is_file() and mp["skill_src"].resolve() != mp["skill_dst"].resolve():
        shutil.copy2(mp["skill_src"], mp["skill_dst"])

    return get_bridge_status(root_dir, data_dir)


def open_agy_login_terminal() -> dict:
    exe = find_agy_executable()
    if not exe:
        return {"ok": False, "error": "Chưa cài đặt Antigravity CLI (agy)."}
    if os.name == "nt":
        safe = exe.replace("'", "''")
        subprocess.Popen(
            ["cmd.exe", "/c", "start", "", "powershell.exe", "-NoExit", "-ExecutionPolicy", "Bypass", "-Command", f"& '{safe}' login"],
            creationflags=getattr(subprocess, "DETACHED_PROCESS", 0x00000008),
        )
    else:
        subprocess.Popen([exe, "login"], start_new_session=True)
    return {"ok": True, "path": exe}


def _parse_agy_envelope(raw_text: str) -> dict | None:
    text = str(raw_text or "").strip()
    if not text:
        return None
    try:
        obj = json.loads(text)
        if isinstance(obj, dict):
            return obj
    except Exception:
        pass
    for line in reversed(text.splitlines()):
        ln = line.strip()
        if ln.startswith("{") and ln.endswith("}"):
            try:
                obj = json.loads(ln)
                if isinstance(obj, dict):
                    return obj
            except Exception:
                continue
    return None


def _extract_extension_json(raw_text: str) -> dict | None:
    env = _parse_agy_envelope(raw_text)
    if isinstance(env, dict):
        if isinstance(env.get("structured_output"), dict) and "summary_vi" in env["structured_output"]:
            return env["structured_output"]
        if "scenes" in env and "props2d" in env:
            return env
        for k in ("response", "result", "output_text", "text", "content"):
            inner = env.get(k)
            if isinstance(inner, str) and "{" in inner:
                nested = _extract_extension_json(inner)
                if nested:
                    return nested
            elif isinstance(inner, dict) and "scenes" in inner:
                return inner
    text = str(raw_text or "").strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence:
        try:
            obj = json.loads(fence.group(1).strip())
            if isinstance(obj, dict) and ("scenes" in obj or "props2d" in obj or "overlays2d" in obj):
                return obj
        except Exception:
            pass
    idx = text.find("{")
    if idx >= 0:
        end = text.rfind("}")
        if end > idx:
            try:
                obj = json.loads(text[idx : end + 1])
                if isinstance(obj, dict) and ("scenes" in obj or "props2d" in obj or "overlays2d" in obj):
                    return obj
            except Exception:
                pass
    return None


def _build_motion_agent_prompt(
    script: str,
    missing_visuals: dict,
    user_note: str,
    existing_summary: dict,
    target_scene: dict | None = None,
) -> str:
    mv_actions = missing_visuals.get("actions") or []
    mv_story = missing_visuals.get("storyBeats") or []
    parts = [
        "You are AGENT 1 — MOTION & CAMERA DIRECTOR for 3D Story Video Studio (v3.0.0 — TOI 2.5D/3D Stylized Toon).",
        "Specialize ONLY in believable, readable human movement, multi-character 3D staging, biomechanics, physical collisions, and TOI cinematic 3/4 camera framing.",
        "Return ONLY valid JSON matching the schema (NO external imports, NO network calls, NO file edits, NO tool calls).",
        "",
        "TOI 3D ANIMATION & CAMERA RULES (STRICT):",
        "- Outline color is Deep Indigo `#241B4B` (NEVER pure black `#000000`).",
        "- NEVER use raw linear motion for limbs or body turns; shape curves with snappy overshoot `cubic-bezier(0.34, 1.56, 0.64, 1)` feel, `100ms` anticipation wind-up, and readable hold.",
        "- Maximum static shot duration is `3.5s` — prefer 3/4 angles (`diagonal_two_shot`, `ots_left`, `ots_right`, `closeup_emotion`, `establish_crane`, `flycam_pullback`), never flat orthogonal front walls.",
        "- Every action MUST feel like a real human moving through 3 phases across u in [0..1]:",
        "  1) Anticipation / wind-up (0.00 -> 0.25): lean back, crouch, shift weight, raise arms.",
        "  2) Main physical transfer (0.25 -> 0.65): step/slide/lunge across stage x (-2.2..+2.0), rotate whole body with `bodyRot` (radians: +0.3..1.42 forward dive/fall, -0.4..-0.85 slip backward), extend arms/legs clearly.",
        "  3) Follow-through / reaction (0.65 -> 1.00): recoil, bounce, stumble, dizzy wobble, or settle.",
        "- Secondary characters MUST react naturally (e.g., `flinch_back`, `surprised_back`, `listen_nod`, `point`, `shout`, `laugh`, `hug`, `receive_item`, `cross_arms`, `hold_head`, `cover_mouth`, `kneel_pant`, `fall`).",
        "",
        "RUNTIME API SIGNATURES:",
        "1. actions2d[].applyPoseBody runs inside: function(poseState, tStep, u) { ... return poseState; }",
        "   - poseState fields: { bodyY, bodyRot, torsoAng, headAng, headMode ('front'|'threeQuarter'), handL:[x,y], handR:[x,y], handTypeL, handTypeR, footL:[x,y], footR:[x,y] }.",
        "   - Local coords: feet y=0, pelvis y=-104, shoulders y=-172, head y=-248. Hand types: 'splay_open'|'pinch_hold'|'relaxed_side'|'fist_clench'|'point_finger'|'cup_reach'|'chest_curl'.",
        "   - Use `bodyRot` for ANY full-body tilt/fall/dive/slip so legs rotate with torso & head!",
        "",
        "2. choreos2d[].stageBody runs inside: function(stageApi) { ... }",
        "   - `stageApi` provides: `{ u, t, cast, actor, target, lerp, clamp, easeOutCubic, setChar(who, x, z, rotY, pose, emotion), camHint(mode), shake(amp) }`.",
        "   - `rotY` faces right when `+1.35`, faces left when `-1.35`, faces camera when `0.08`.",
        "   - Move characters smoothly over `u` with `setChar(...)` (e.g. `lerp(-1.4, 0.7, u)`), keep all cast members visible inside x = [-2.8 .. +2.2].",
        "   - Valid cameraHint modes: 'establish_crane', 'diagonal_two_shot', 'thirds_left', 'thirds_right', 'ots_left', 'ots_right', 'closeup_emotion', 'low_angle_power', 'high_angle_drama', 'dutch_tension', 'action_track', 'flycam_pullback', 'closeup_prop'.",
        "",
        "3. choreos2d[].worldDrawBody (optional) runs inside: function(ctx, worldApi) { ... }",
        "   - `worldApi` provides: `{ ev, u, t, tStep, W, H, projectFn(wx, wy, wz) -> {x,y,scale,z}|null, chars, hero, INK, roundRect, FONT_STACK }`.",
        "   - CRITICAL: ALWAYS anchor stationary obstacles/items (trash cans, tables, doors, boxes, rocks) using `worldApi.projectFn(fixedX, fixedY, fixedZ)` — NEVER relative to a moving character's screen X!",
        "   - Use crisp `#1d1259` outlines and cel shading. Re-trace paths after `ctx.restore()` if clipping.",
        "",
        "EXISTING EXTENSIONS:",
        json.dumps(
            {"actions2d": existing_summary.get("actions2d", []), "choreos2d": existing_summary.get("choreos2d", [])},
            ensure_ascii=False,
        ),
    ]
    if target_scene:
        parts.extend([
            "",
            "🎯 TARGET SCENE / BEAT TO RE-DIRECT (HIGH PRIORITY):",
            f"- Set `choreos2d[].beatId = {int(target_scene.get('beatId', -1))}` and `sceneIndex = {int(target_scene.get('sceneIndex', -1))}`!",
            f"- Location: {target_scene.get('location', '')} | Cast: {json.dumps(target_scene.get('cast', []), ensure_ascii=False)}",
            f"- Target Beat #{target_scene.get('beatId', '')}: {target_scene.get('beatText', '')}",
            f"- Surrounding Scene Beats:\n{target_scene.get('sceneBeatsText', '')[:1600]}",
        ])
    else:
        parts.extend([
            "",
            f"MISSING ACTIONS: {json.dumps(mv_actions, ensure_ascii=False)}",
            f"UNBUILT PHYSICAL STORY BEATS (create choreos2d with beatId=-1 & matchKeywords!): {json.dumps(mv_story, ensure_ascii=False)}",
        ])
    if user_note.strip():
        parts.extend(["", f"USER MOTION / CAMERA REQUEST:\n{user_note.strip()}"])
    parts.extend(["", "SCREENPLAY EXCERPT:", script[:4500]])
    return "\n".join(parts)


def _build_world_agent_prompt(
    script: str,
    missing_visuals: dict,
    user_note: str,
    existing_summary: dict,
    target_scene: dict | None = None,
) -> str:
    mv_scenes = missing_visuals.get("scenes") or []
    mv_props = missing_visuals.get("props") or []
    parts = [
        "You are AGENT 2 — AUTHENTIC @engine/kit 2.5D/3D WORLD ARTIST for 3D Story Video Studio (v6.0.0).",
        "Specialize in spatially accurate @engine/kit 3D sets (`helpers.K`), warm lighting, and real-world Z-layering matching the screenplay.",
        "Return ONLY valid JSON matching the schema (NO external imports, NO network calls, NO file edits, NO tool calls).",
        "",
        "AUTHENTIC @engine/kit SPATIAL 2.5D RULES (STRICT — v6.0.0):",
        "- Outline/ink color is Deep Indigo/Plum (`#291B24` / `#241B4B`, NEVER pure black `#000000`).",
        "- REAL-WORLD Z-LAYERING (MANDATORY): foreground table/counter/desk/bars at `tableZ = +0.20 .. +1.15`, character standing `marks` BEHIND it at `z = -0.62 .. +0.15`, back wall at `z = -2.4 .. -3.1`.",
        "- NEVER place a table/counter/bars behind characters' backs when they are interacting with it (`mark.pos[2] < tableZ`).",
        "- NEVER use polygon cones for distant hills/mountains — ALWAYS use `helpers.K.skyDome(...)` + `helpers.K.parallaxRing({ tex: helpers.K.hillTexture(...) })`.",
        "- Return empty arrays `\"props2d\": []` and `\"overlays2d\": []` for 2.5D/3D scenes! NEVER generate flat 2D badges, speed arcs, or 2D cartoon table legs over 3D sets.",
        "",
        "RUNTIME API SIGNATURES:",
        "1. scenes[].buildBody runs inside: function(root, THREE, helpers, timeOfDay, labels) { ... return { clock: null, skyColor: 0x0f172a, context: 'custom_ctx', tableZ: 0.35, marks: { L: {pos:[-0.68,0,-0.45],rotY:0.26}, R: {pos:[0.68,0,-0.45],rotY:-0.26}, C: {pos:[0,0,-0.45],rotY:0} }, anchors: { establish: {pos:[0.3,1.56,4.8],look:[0,1.1,-0.2],fov:39}, two_shot: {pos:[0.2,1.46,4.0],look:[0,1.08,-0.2],fov:38} }, propAnchors: {}, updateState: ({t,u,ev}) => {} }; }",
        "   - helpers.K (@engine/kit): roomShell, wallWindow, door, building, storefront, house, table, desk, chair, roundStool, bench, shelf, crate, barrel, deskLamp, tableLamp, lampPost, pole, fence, tree, bush, paperSheet, paperStack, book, signBoard, poster, car, bicycle, boat, coinStack, envelope, pencil, handSprite, grip, wallClock, framedPicture, letterTile, magnifier, groundPlane, groundTexture, road, sidewalk, waterPlane, skyDome, hillTexture, parallaxRing, skylineTexture, roadMapTexture, uvToLocal, woodPlanksTex, wallTex, brickTex, mat, box, cyl, mesh, rng, clamp, smooth, lerp.",
        "   - Legacy helpers also available: makeBox, makeRoundedBox, makeWoodTexture, makeTileTexture, makeSkyTexture, makeLabelTexture, makePottedPlant, makeClock, addSunShafts.",
        "",
        "2. props2d[] / overlays2d[]: Keep EMPTY (`[]`) in 2.5D/3D mode unless the user explicitly asks for a 2D HUD overlay in TOI `stickman_25d` mode.",
        "   - If explicitly creating a 2D prop: `function(ctx, x, y, opts) { ... }` (anchor: 'hand_r'|'hand_both'|'head_top'|'ground').",
        "   - Overhead glowing numbers (`con số 100`, `999.999`, swaps, countdowns) are rendered natively — NEVER generate `con_so_*` or `so_tren_dau*`!",
        "",
        "EXISTING EXTENSIONS:",
        json.dumps(
            {"scenes": existing_summary.get("scenes", []), "props2d": existing_summary.get("props2d", []), "overlays2d": existing_summary.get("overlays2d", [])},
            ensure_ascii=False,
        ),
    ]
    if target_scene:
        parts.extend([
            "",
            "🎯 TARGET SCENE / BEAT FOR ITEMS & VISUAL FX:",
            f"- Beat #{target_scene.get('beatId', -1)} | Location: {target_scene.get('location', '')} | Cast: {json.dumps(target_scene.get('cast', []), ensure_ascii=False)}",
            f"- Beat Text: {target_scene.get('beatText', '')}",
            f"- Set `overlays2d[].beatId = {int(target_scene.get('beatId', -1))}` if creating a beat-specific item/FX.",
        ])
    else:
        parts.extend([
            "",
            f"MISSING 3D SCENES: {json.dumps(mv_scenes, ensure_ascii=False)}",
            f"MISSING 2D PROPS: {json.dumps(mv_props, ensure_ascii=False)}",
        ])
    if user_note.strip():
        parts.extend(["", f"USER ITEM / SCENE REQUEST:\n{user_note.strip()}"])
    parts.extend(["", "SCREENPLAY EXCERPT:", script[:4500]])
    return "\n".join(parts)


def _extract_agent_json(raw_text: str) -> dict | None:
    env = _parse_agy_envelope(raw_text)
    if isinstance(env, dict):
        if isinstance(env.get("structured_output"), dict) and "summary_vi" in env["structured_output"]:
            return env["structured_output"]
        if any(k in env for k in ("scenes", "props2d", "actions2d", "choreos2d", "overlays2d")):
            return env
        for k in ("response", "result", "output_text", "text", "content"):
            inner = env.get(k)
            if isinstance(inner, str) and "{" in inner:
                nested = _extract_agent_json(inner)
                if nested:
                    return nested
            elif isinstance(inner, dict) and any(x in inner for x in ("scenes", "choreos2d", "actions2d", "props2d")):
                return inner
    return _extract_extension_json(raw_text)


def _invoke_single_agent(
    prompt: str,
    schema: dict,
    data_dir: Path,
    label: str,
    prefer_embedded: bool = False,
) -> tuple[dict | None, str, str]:
    exe = find_agy_executable()
    gemini_key = (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or "").strip()
    last_err = ""

    if exe:
        tmp_dir = data_dir / "tmp"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        schema_path = tmp_dir / f"ag_schema_{_slug_key(label)}_{int(time.time() * 1000)}_{os.getpid()}.json"
        schema_path.write_text(json.dumps(schema), encoding="utf-8")
        try:
            attempts = (["--no-server"], []) if prefer_embedded else ([], ["--no-server"])
            for extra_flags in attempts:
                cmd = [
                    exe,
                    "--output-format", "json",
                    "--json-schema", str(schema_path),
                    "--disable-slash-commands",
                    *extra_flags,
                ]
                kwargs: dict = {
                    "input": prompt,
                    "capture_output": True,
                    "text": True,
                    "encoding": "utf-8",
                    "errors": "replace",
                    "timeout": 240,
                }
                if os.name == "nt":
                    kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
                try:
                    res = subprocess.run(cmd, **kwargs)
                except Exception as exc:
                    last_err = str(exc)
                    continue
                combined = f"{res.stdout}\n{res.stderr}"
                if res.returncode == 0:
                    plan = _extract_agent_json(res.stdout)
                    if plan:
                        used = "agy_local_embedded" if extra_flags else "agy_local"
                        return plan, used, ""
                if NEED_AGY_LOGIN_RE.search(combined):
                    return None, "NEED_AGY_LOGIN", "Antigravity CLI (agy) chưa đăng nhập. Hãy bấm '🔑 Đăng nhập agy' để đăng nhập 1 lần."
                last_err = (res.stderr or res.stdout or "").strip()[-320:]
        finally:
            try:
                schema_path.unlink(missing_ok=True)
            except Exception:
                pass

    if gemini_key:
        body = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.35,
                "responseMimeType": "application/json",
                "maxOutputTokens": 16384,
            },
        }
        req = urllib.request.Request(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json", "x-goog-api-key": gemini_key},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                fdata = json.loads(resp.read().decode("utf-8"))
                txt = "".join(
                    p.get("text", "")
                    for p in ((fdata.get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
                )
                plan = _extract_agent_json(txt)
                if plan:
                    return plan, "gemini_fallback", ""
        except Exception as exc:
            last_err = f"Gemini fallback lỗi: {exc}"

    return None, "AI_NOT_CONFIGURED" if not exe and not gemini_key else "ERROR", (
        last_err or "Không tìm thấy Antigravity CLI (agy) trên máy."
    )


def run_antigravity_expand(
    script: str,
    missing_visuals: dict,
    user_note: str,
    data_dir: Path,
    on_progress: Callable[[int, str], None] | None = None,
    target_scene: dict | None = None,
) -> dict:
    def emit(pct: int, msg: str) -> None:
        if on_progress:
            on_progress(pct, msg)

    store = load_extensions_store(data_dir)
    existing_summary = summarize_store(store)
    mv = missing_visuals or {}

    need_motion = bool(
        target_scene
        or (mv.get("actions") or [])
        or (mv.get("storyBeats") or [])
        or user_note.strip()
        or not ((mv.get("scenes") or []) or (mv.get("props") or []))
    )
    need_world = bool(
        (mv.get("scenes") or [])
        or (mv.get("props") or [])
        or user_note.strip()
        or (target_scene and any(k in user_note.lower() for k in ("đồ", "item", "đạo cụ", "cảnh", "thùng", "bàn", "ghế", "xe", "nước", "mưa", "lửa", "hiệu ứng", "ánh sáng", "mới", "vẽ", "thêm")))
        or not target_scene
    )

    merged: dict = {"scenes": [], "props2d": [], "actions2d": [], "choreos2d": [], "overlays2d": []}
    summaries: list[str] = []
    engines: list[str] = []

    if need_motion and need_world:
        emit(18, "🤖 Đang phối hợp 2 Agent song song: Agent Chuyển động/Camera + Agent Bối cảnh/Đạo cụ…")
        mp = _build_motion_agent_prompt(script, mv, user_note, existing_summary, target_scene)
        wp = _build_world_agent_prompt(script, mv, user_note, existing_summary, target_scene)
        with ThreadPoolExecutor(max_workers=2) as pool:
            f_mot = pool.submit(_invoke_single_agent, mp, MOTION_AGENT_SCHEMA, data_dir, "motion_director", False)
            f_wld = pool.submit(_invoke_single_agent, wp, WORLD_AGENT_SCHEMA, data_dir, "world_artist", True)
            m_res, m_eng, m_err = f_mot.result()
            w_res, w_eng, w_err = f_wld.result()
        if m_eng == "NEED_AGY_LOGIN" or w_eng == "NEED_AGY_LOGIN":
            return {"ok": False, "code": "NEED_AGY_LOGIN", "error": m_err or w_err}
        if m_res:
            merged["actions2d"].extend(m_res.get("actions2d") or [])
            merged["choreos2d"].extend(m_res.get("choreos2d") or [])
            if m_res.get("summary_vi"):
                summaries.append(str(m_res["summary_vi"]))
            engines.append(f"motion:{m_eng}")
        if w_res:
            merged["scenes"].extend(w_res.get("scenes") or [])
            merged["props2d"].extend(w_res.get("props2d") or [])
            merged["overlays2d"].extend(w_res.get("overlays2d") or [])
            if w_res.get("summary_vi"):
                summaries.append(str(w_res["summary_vi"]))
            engines.append(f"world:{w_eng}")
        if not m_res and not w_res:
            return {"ok": False, "code": m_eng or w_eng, "error": m_err or w_err or "Cả 2 Agent đều không trả về JSON hợp lệ."}
    elif need_motion:
        emit(22, "🎬 Đang gọi Agent Chuyển động & Camera để dựng hoạt cảnh sát kịch bản…")
        mp = _build_motion_agent_prompt(script, mv, user_note, existing_summary, target_scene)
        m_res, m_eng, m_err = _invoke_single_agent(mp, MOTION_AGENT_SCHEMA, data_dir, "motion_director", False)
        if not m_res:
            return {"ok": False, "code": m_eng, "error": m_err}
        merged["actions2d"].extend(m_res.get("actions2d") or [])
        merged["choreos2d"].extend(m_res.get("choreos2d") or [])
        if m_res.get("summary_vi"):
            summaries.append(str(m_res["summary_vi"]))
        engines.append(f"motion:{m_eng}")
    else:
        emit(22, "🎨 Đang gọi Agent Bối cảnh & Đạo cụ để dựng cảnh/item mới…")
        wp = _build_world_agent_prompt(script, mv, user_note, existing_summary, target_scene)
        w_res, w_eng, w_err = _invoke_single_agent(wp, WORLD_AGENT_SCHEMA, data_dir, "world_artist", False)
        if not w_res:
            return {"ok": False, "code": w_eng, "error": w_err}
        merged["scenes"].extend(w_res.get("scenes") or [])
        merged["props2d"].extend(w_res.get("props2d") or [])
        merged["overlays2d"].extend(w_res.get("overlays2d") or [])
        if w_res.get("summary_vi"):
            summaries.append(str(w_res["summary_vi"]))
        engines.append(f"world:{w_eng}")

    # Pin target beatId strictly when user edited a specific scene chip!
    if target_scene and int(target_scene.get("beatId", -1)) >= 0:
        t_bid = int(target_scene["beatId"])
        t_sidx = int(target_scene.get("sceneIndex", -1))
        for item in merged["choreos2d"]:
            if isinstance(item, dict):
                item["beatId"] = t_bid
                item["sceneIndex"] = t_sidx
        for item in merged["overlays2d"]:
            if isinstance(item, dict) and (item.get("beatId") is None or int(item.get("beatId", -1)) < 0):
                item["beatId"] = t_bid

    emit(84, "Đang kiểm tra cú pháp JS & nạp nóng hoạt cảnh + đạo cụ mới…")
    saved = save_and_compile_extensions(data_dir, merged)
    summary_text = " | ".join(s.strip() for s in summaries if s.strip()) or "Đã dựng xong chuyển động và chi tiết mới."
    emit(100, summary_text)
    return {
        **saved,
        "engine": "+".join(engines),
        "agents_used": len(engines),
        "summary_vi": summary_text,
    }
