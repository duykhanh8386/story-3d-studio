# -*- coding: utf-8 -*-
"""3D Story Video Studio — Standalone Local Web App Server (Sculta WASM + Three.js + ElevenLabs/CapCut TTS)."""
from __future__ import annotations

import os
import runpy
import sys


def _maybe_dispatch_embedded_python() -> None:
    """When frozen (Story_3D_Studio.exe), act as an embedded Python interpreter
    so child workers spawned via sys.executable (engine/render_3d.py, -c tests)
    execute directly instead of launching a duplicate web server."""
    if len(sys.argv) <= 1:
        return
    flags = {"-u", "-B", "-s", "-S", "-E", "-I"}
    idx = 1
    while idx < len(sys.argv) and sys.argv[idx] in flags:
        idx += 1
    if idx >= len(sys.argv):
        return
    token = sys.argv[idx]
    if token == "-c" and idx + 1 < len(sys.argv):
        code = sys.argv[idx + 1]
        sys.argv = ["-c", *sys.argv[idx + 2 :]]
        for _stream in (sys.stdout, sys.stderr):
            if _stream is not None and hasattr(_stream, "reconfigure"):
                try:
                    _stream.reconfigure(encoding="utf-8", errors="replace")
                except Exception:
                    pass
        exec(compile(code, "<string>", "exec"), {"__name__": "__main__"})
        raise SystemExit(0)
    if token.endswith(".py") and os.path.isfile(token):
        for _stream in (sys.stdout, sys.stderr):
            if _stream is not None and hasattr(_stream, "reconfigure"):
                try:
                    _stream.reconfigure(encoding="utf-8", errors="replace")
                except Exception:
                    pass
        script_path = os.path.abspath(token)
        script_dir = os.path.dirname(script_path)
        if script_dir and script_dir not in sys.path:
            sys.path.insert(0, script_dir)
        sys.argv = [script_path, *sys.argv[idx + 1 :]]
        runpy.run_path(script_path, run_name="__main__")
        raise SystemExit(0)


_maybe_dispatch_embedded_python()

import argparse
import hashlib
import importlib
import json
import mimetypes
import random
import re
import shutil
import socket
import string
import subprocess
import threading
import time
import urllib.parse
import urllib.request
import webbrowser
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

if getattr(sys, "frozen", False):
    _exe_dir = Path(sys.executable).resolve().parent
    _mei_dir = Path(getattr(sys, "_MEIPASS", _exe_dir)).resolve()
    ROOT = _exe_dir if (_exe_dir / "web").is_dir() else _mei_dir
else:
    ROOT = Path(__file__).resolve().parent

WEB_DIR = ROOT / "web"
ENGINE_DIR = ROOT / "engine"


def _resolve_data_dir(root: Path) -> Path:
    env_dir = os.environ.get("STUDIO3D_DATA_DIR", "").strip()
    if env_dir:
        return Path(env_dir).resolve()
    if os.name == "nt" and str(root).upper().startswith("C:") and Path("D:/").exists():
        cand = Path("D:/Story_3D_Studio_Data")
        try:
            cand.mkdir(parents=True, exist_ok=True)
            return cand.resolve()
        except OSError:
            pass
    local_cand = root / "local_data"
    try:
        local_cand.mkdir(parents=True, exist_ok=True)
        return local_cand.resolve()
    except OSError:
        fallback = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "Story_3D_Studio_Data"
        fallback.mkdir(parents=True, exist_ok=True)
        return fallback.resolve()


DATA_DIR = _resolve_data_dir(ROOT)
BIN_DIR = DATA_DIR / "bin"
RENDERS_DIR = DATA_DIR / "renders"
TTS_CACHE_DIR = DATA_DIR / "tts_cache"
TMP_DIR = DATA_DIR / "tmp"
WORKSPACE_FILE = DATA_DIR / "workspace_draft.json"

for _d in (DATA_DIR, BIN_DIR, RENDERS_DIR, TTS_CACHE_DIR, TMP_DIR):
    _d.mkdir(parents=True, exist_ok=True)


def ensure_ffmpeg_on_path() -> str:
    """Ensure `ffmpeg` is directly callable on PATH, using bundled imageio_ffmpeg if missing."""
    bin_str = str(BIN_DIR)
    cur_path = os.environ.get("PATH", "")
    parts = [p for p in cur_path.split(os.pathsep) if p]
    if bin_str not in parts:
        os.environ["PATH"] = bin_str + (os.pathsep + cur_path if cur_path else "")
    found = shutil.which("ffmpeg")
    if not found:
        try:
            import imageio_ffmpeg

            src = Path(imageio_ffmpeg.get_ffmpeg_exe())
            if src.is_file():
                dst = BIN_DIR / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg")
                if (not dst.is_file()) or (dst.stat().st_size != src.stat().st_size):
                    shutil.copy2(src, dst)
                    if os.name != "nt":
                        os.chmod(dst, 0o755)
        except Exception:
            pass
        found = shutil.which("ffmpeg")
    if found:
        os.environ.setdefault("FFMPEG", found)
    return found or ""


FFMPEG_EXE = ensure_ffmpeg_on_path()

if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))
import elevenlabs_tts as EL  # noqa: E402
import translator as TR  # noqa: E402
import updater as UPD  # noqa: E402
import antigravity_bridge as AGB  # noqa: E402
import blender_exporter as BEXP  # noqa: E402

AGB.ensure_compiled_js(DATA_DIR)

mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/javascript", ".js")

RENDER_POOL = ThreadPoolExecutor(max_workers=1)
AG_POOL = ThreadPoolExecutor(max_workers=1)
JOBS_LOCK = threading.Lock()
WORKSPACE_LOCK = threading.Lock()
JOBS: dict[str, dict] = {}
ACTIVE_PROCS: dict[str, subprocess.Popen] = {}
AG_JOBS: dict[str, dict] = {}
SERVER_PORT = 8790


def utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _extract_script_title(script: str) -> str:
    for raw in str(script or "").splitlines():
        ln = raw.strip()
        if not ln:
            continue
        m = re.match(r"^TÊN\s*:\s*(.+)$", ln, re.IGNORECASE)
        if m and m.group(1).strip():
            return m.group(1).strip()[:80]
    for raw in str(script or "").splitlines():
        ln = raw.strip()
        if ln:
            return ln[:60]
    return "Kịch bản nháp"


def _load_workspace_store() -> dict:
    with WORKSPACE_LOCK:
        if WORKSPACE_FILE.is_file():
            try:
                data = json.loads(WORKSPACE_FILE.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    draft = data.get("draft") if isinstance(data.get("draft"), dict) else {}
                    hist = data.get("history") if isinstance(data.get("history"), list) else []
                    return {"draft": draft, "history": hist[:15]}
            except Exception:
                pass
    return {"draft": {}, "history": []}


def _sanitize_draft(raw: dict, prev: dict | None = None) -> dict:
    base = dict(prev or {})
    allowed_styles = ("stickman_25d", "toi_3d", "flat_2d_story", "roblox_cinema", "roblox_toon", "roblox_pbr")
    if "script" in raw:
        base["script"] = str(raw.get("script") or "")
    else:
        base["script"] = str(base.get("script") or "")
    base["title"] = str(raw.get("title") or "").strip()[:80] or _extract_script_title(base["script"])
    sm = str(raw.get("style_mode") or base.get("style_mode") or "stickman_25d")
    base["style_mode"] = sm if sm in allowed_styles else "stickman_25d"
    asp = str(raw.get("aspect") or base.get("aspect") or "16:9")
    base["aspect"] = "9:16" if asp == "9:16" else "16:9"
    res = str(raw.get("resolution") or base.get("resolution") or "720p")
    base["resolution"] = "1080p" if res == "1080p" else "720p"
    try:
        fps_v = int(raw.get("fps") if "fps" in raw else base.get("fps", 30))
    except (TypeError, ValueError):
        fps_v = 30
    base["fps"] = 30 if fps_v >= 30 else 24
    sub_s = str(raw.get("subtitle_style") or base.get("subtitle_style") or "kinetic")
    base["subtitle_style"] = "classic" if sub_s == "classic" else "kinetic"
    base["show_subtitles"] = bool(raw["show_subtitles"]) if "show_subtitles" in raw else bool(base.get("show_subtitles", True))
    tl = str(raw.get("target_lang") or base.get("target_lang") or "vi").strip().lower()[:2]
    base["target_lang"] = tl if tl in ("vi", "en", "ko", "ja", "zh") else "vi"
    base["voice_preset"] = str(raw.get("voice_preset") if "voice_preset" in raw else base.get("voice_preset", "capcut:vi:BV075_streaming"))
    if isinstance(raw.get("cast_voices"), dict):
        base["cast_voices"] = {str(k): str(v) for k, v in raw["cast_voices"].items() if str(v).strip()}
    elif not isinstance(base.get("cast_voices"), dict):
        base["cast_voices"] = {}
    base["music"] = str(raw.get("music") if "music" in raw else base.get("music", ""))
    try:
        mv = float(raw.get("music_vol") if "music_vol" in raw else base.get("music_vol", 45))
    except (TypeError, ValueError):
        mv = 45.0
    base["music_vol"] = max(0, min(100, int(round(mv))))
    if isinstance(raw.get("cam_overrides"), dict):
        base["cam_overrides"] = {str(k): str(v) for k, v in raw["cam_overrides"].items() if str(v).strip()}
    elif not isinstance(base.get("cam_overrides"), dict):
        base["cam_overrides"] = {}
    try:
        ct = float(raw.get("cur_time") if "cur_time" in raw else base.get("cur_time", 0.0))
    except (TypeError, ValueError):
        ct = 0.0
    base["cur_time"] = max(0.0, round(ct, 2))
    base["ag_auto"] = bool(raw["ag_auto"]) if "ag_auto" in raw else bool(base.get("ag_auto", True))
    base["start_beat"] = str(raw.get("start_beat") if "start_beat" in raw else base.get("start_beat", "")).strip()
    base["end_beat"] = str(raw.get("end_beat") if "end_beat" in raw else base.get("end_beat", "")).strip()
    base["updated_at"] = utc_iso()
    return base


def _push_history_entry(history: list[dict], draft: dict) -> list[dict]:
    script = str(draft.get("script") or "").strip()
    if len(script) < 20:
        return history[:15]
    entry_id = hashlib.sha1(script.encode("utf-8")).hexdigest()[:10]
    item = {
        "id": entry_id,
        "title": str(draft.get("title") or _extract_script_title(script))[:80],
        "script": script,
        "style_mode": str(draft.get("style_mode") or "stickman_25d"),
        "aspect": str(draft.get("aspect") or "16:9"),
        "updated_at": str(draft.get("updated_at") or utc_iso()),
    }
    filtered = [h for h in history if isinstance(h, dict) and h.get("id") != entry_id]
    return [item, *filtered][:15]


def _save_workspace_draft(raw: dict, push_history: bool = False) -> dict:
    with WORKSPACE_LOCK:
        store = {"draft": {}, "history": []}
        if WORKSPACE_FILE.is_file():
            try:
                loaded = json.loads(WORKSPACE_FILE.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    store["draft"] = loaded.get("draft") if isinstance(loaded.get("draft"), dict) else {}
                    store["history"] = loaded.get("history") if isinstance(loaded.get("history"), list) else []
            except Exception:
                pass
        prev = store["draft"]
        prev_script = str(prev.get("script") or "").strip()
        prev_title = str(prev.get("title") or _extract_script_title(prev_script)) if prev_script else ""
        next_draft = _sanitize_draft(raw, prev)
        next_script = str(next_draft.get("script") or "").strip()
        next_title = str(next_draft.get("title") or "")
        history = list(store["history"])
        if prev_script and len(prev_script) >= 20 and prev_script != next_script and prev_title != next_title:
            history = _push_history_entry(history, prev)
        if push_history and len(next_script) >= 20:
            history = _push_history_entry(history, next_draft)
        store = {"draft": next_draft, "history": history[:15]}
        tmp_path = WORKSPACE_FILE.with_suffix(".tmp")
        tmp_path.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp_path.replace(WORKSPACE_FILE)
        return store


def make_id() -> str:
    raw = hex(int(time.time() * 1000))[2:]
    rnd = "".join(random.choice(string.ascii_lowercase + string.digits) for _ in range(4))
    return f"s3d_{raw}_{rnd}"


def find_ffmpeg() -> str:
    return ensure_ffmpeg_on_path() or FFMPEG_EXE or shutil.which("ffmpeg") or ""


def _run_render_job(job_id: str, payload: dict) -> None:
    out_dir = RENDERS_DIR / job_id
    out_dir.mkdir(parents=True, exist_ok=True)
    pause_flag = out_dir / "_pause.flag"
    cancel_flag = out_dir / "_cancel.flag"
    if cancel_flag.exists():
        cancel_flag.unlink(missing_ok=True)
        pause_flag.unlink(missing_ok=True)
        shutil.rmtree(out_dir / "_tam", ignore_errors=True)
        with JOBS_LOCK:
            JOBS[job_id] = {
                **JOBS.get(job_id, {"id": job_id, "logs": [], "created_at": utc_iso(), "info": None}),
                "state": "cancelled",
                "message": "⏹ Đã hủy render.",
                "error": "",
            }
        return

    job_file = out_dir / "job.json"
    job_payload = {
        **payload,
        "server_url": f"http://127.0.0.1:{SERVER_PORT}",
        "tts_cache_dir": str(TTS_CACHE_DIR),
    }
    job_file.write_text(json.dumps(job_payload, ensure_ascii=False), encoding="utf-8")

    with JOBS_LOCK:
        JOBS[job_id] = {
            "id": job_id,
            "state": "paused" if pause_flag.exists() else "running",
            "progress": 1,
            "message": "⏸ Đã tạm dừng render — bấm Tiếp tục để chạy tiếp" if pause_flag.exists() else "Đang khởi động trình render 3D...",
            "logs": [],
            "error": "",
            "created_at": utc_iso(),
            "info": None,
        }

    env = dict(os.environ)
    env.update({
        "PYTHONIOENCODING": "utf-8",
        "PYTHONUTF8": "1",
        "TEMP": str(TMP_DIR),
        "TMP": str(TMP_DIR),
        "TMPDIR": str(TMP_DIR),
    })
    ff = find_ffmpeg()
    if ff:
        env["FFMPEG"] = ff

    cmd = [sys.executable, "-u", str(ENGINE_DIR / "render_3d.py"), str(job_file), str(out_dir)]
    log_path = out_dir / "render.log"
    rc = 1
    try:
        with open(log_path, "w", encoding="utf-8", errors="replace") as lf:
            proc = subprocess.Popen(
                cmd,
                cwd=str(ROOT),
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            with JOBS_LOCK:
                ACTIVE_PROCS[job_id] = proc
            assert proc.stdout is not None
            for line in proc.stdout:
                lf.write(line)
                lf.flush()
                s = line.strip()
                if not s:
                    continue
                with JOBS_LOCK:
                    st = JOBS.get(job_id)
                    if st is not None:
                        if s.startswith("PROGRESS "):
                            parts = s.split(" ", 2)
                            if len(parts) >= 3:
                                is_paused = st.get("state") == "paused" or pause_flag.exists()
                                if st.get("state") != "cancelled" and not is_paused:
                                    try:
                                        st["progress"] = int(parts[1])
                                    except ValueError:
                                        pass
                                    st["state"] = "running"
                                    st["message"] = parts[2]
                        elif s.startswith("PAUSED "):
                            st["state"] = "paused"
                            st["message"] = s.split(" ", 1)[1].strip() or "⏸ Đã tạm dừng render — bấm Tiếp tục để chạy tiếp"
                        elif s.startswith("RESUMED "):
                            if not pause_flag.exists() and st.get("state") != "cancelled":
                                st["state"] = "running"
                                st["message"] = s.split(" ", 1)[1].strip() or "▶ Đang tiếp tục render…"
                        elif s.startswith("CANCELLED "):
                            st["state"] = "cancelled"
                            st["message"] = s.split(" ", 1)[1].strip() or "⏹ Đã hủy render."
                        st["logs"] = (st["logs"] + [s])[-40:]
            rc = proc.wait()

        with JOBS_LOCK:
            was_cancelled = (JOBS.get(job_id) or {}).get("state") == "cancelled"
        if was_cancelled or cancel_flag.exists() or rc == 130:
            pause_flag.unlink(missing_ok=True)
            cancel_flag.unlink(missing_ok=True)
            shutil.rmtree(out_dir / "_tam", ignore_errors=True)
            with JOBS_LOCK:
                JOBS[job_id].update({
                    "state": "cancelled",
                    "message": "⏹ Đã hủy render.",
                    "error": "",
                })
            return

        mp4 = out_dir / "video.mp4"
        info_p = out_dir / "info.json"
        if rc == 0 and mp4.is_file():
            info = json.loads(info_p.read_text(encoding="utf-8")) if info_p.is_file() else {}
            with JOBS_LOCK:
                JOBS[job_id].update({
                    "state": "done",
                    "progress": 100,
                    "message": f"Đã hoàn tất: {info.get('size_mb', 0)} MB",
                    "info": info,
                })
        else:
            with JOBS_LOCK:
                last_lines = JOBS[job_id]["logs"][-6:]
                JOBS[job_id].update({
                    "state": "error",
                    "error": f"Render thất bại (exit {rc}): " + " | ".join(last_lines),
                })
    except Exception as exc:
        with JOBS_LOCK:
            if (JOBS.get(job_id) or {}).get("state") != "cancelled":
                JOBS[job_id].update({"state": "error", "error": str(exc)})
    finally:
        with JOBS_LOCK:
            ACTIVE_PROCS.pop(job_id, None)
        pause_flag.unlink(missing_ok=True)


def _run_antigravity_job(job_id: str, script: str, missing_visuals: dict, user_note: str, target_scene: dict | None = None) -> None:
    with JOBS_LOCK:
        AG_JOBS[job_id] = {
            "id": job_id,
            "state": "running",
            "progress": 5,
            "message": "Đang kết nối đội Agent Antigravity Local...",
            "logs": [],
            "error": "",
            "code": "",
            "result": None,
            "created_at": utc_iso(),
        }

    def on_prog(pct: int, msg: str) -> None:
        with JOBS_LOCK:
            st = AG_JOBS.get(job_id)
            if st is not None:
                st["progress"] = int(pct)
                st["message"] = str(msg)
                st["logs"] = (st["logs"] + [str(msg)])[-30:]

    try:
        res = AGB.run_antigravity_expand(
            script, missing_visuals, user_note, DATA_DIR,
            on_progress=on_prog, target_scene=target_scene,
        )
        with JOBS_LOCK:
            st = AG_JOBS[job_id]
            if res.get("ok"):
                st.update({
                    "state": "done",
                    "progress": 100,
                    "message": res.get("summary_vi") or "Đã dựng xong chi tiết mới!",
                    "result": res,
                })
            else:
                st.update({
                    "state": "error",
                    "error": res.get("error") or "Antigravity mở rộng thất bại.",
                    "code": res.get("code") or "",
                })
    except Exception as exc:
        with JOBS_LOCK:
            AG_JOBS[job_id].update({"state": "error", "error": str(exc)})


def list_all_jobs() -> list[dict]:
    seen: dict[str, dict] = {}
    # Load finished jobs from disk
    if RENDERS_DIR.is_dir():
        for d in sorted(RENDERS_DIR.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
            if not d.is_dir():
                continue
            mp4 = d / "video.mp4"
            info_p = d / "info.json"
            if mp4.is_file():
                try:
                    info = json.loads(info_p.read_text(encoding="utf-8")) if info_p.is_file() else {}
                except Exception:
                    info = {}
                seen[d.name] = {
                    "id": d.name,
                    "state": "done",
                    "progress": 100,
                    "message": "Đã hoàn tất",
                    "error": "",
                    "created_at": datetime.fromtimestamp(d.stat().st_mtime, tz=timezone.utc).isoformat().replace("+00:00", "Z"),
                    "info": info,
                }
    with JOBS_LOCK:
        for k, v in JOBS.items():
            seen[k] = dict(v)
    items = list(seen.values())
    items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return items


class Studio3DHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        return

    def _send_bytes(self, data: bytes, ctype: str, status: int = 200, extra: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        if extra:
            for k, v in extra.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _json(self, obj, status: int = 200) -> None:
        self._send_bytes(json.dumps(obj, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8", status)

    def _read_json(self) -> dict:
        ln = int(self.headers.get("Content-Length") or "0")
        if ln <= 0:
            return {}
        try:
            return json.loads(self.rfile.read(ln).decode("utf-8"))
        except Exception:
            return {}

    def _serve_file(self, fp: Path, ctype: str = "", download_name: str = "") -> None:
        if not fp.is_file():
            self._json({"error": "Không tìm thấy file"}, 404)
            return
        if not ctype:
            ctype = mimetypes.guess_type(str(fp))[0] or "application/octet-stream"
        total = fp.stat().st_size
        rng = self.headers.get("Range")
        headers = {"Accept-Ranges": "bytes"}
        if fp.suffix.lower() in (".html", ".js", ".mjs", ".css", ".json"):
            headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
            headers["Pragma"] = "no-cache"
            headers["Expires"] = "0"
        if download_name:
            headers["Content-Disposition"] = f'attachment; filename="{download_name}"'

        if rng and rng.startswith("bytes="):
            m = re.match(r"bytes=(\d+)-(\d*)", rng)
            if m:
                start = int(m.group(1))
                end = int(m.group(2)) if m.group(2) else total - 1
                end = min(end, total - 1)
                if start <= end and start < total:
                    length = end - start + 1
                    self.send_response(206)
                    self.send_header("Content-Type", ctype)
                    self.send_header("Content-Range", f"bytes {start}-{end}/{total}")
                    self.send_header("Content-Length", str(length))
                    for k, v in headers.items():
                        self.send_header(k, v)
                    self.end_headers()
                    with open(fp, "rb") as f:
                        f.seek(start)
                        self.wfile.write(f.read(length))
                    return

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(total))
        for k, v in headers.items():
            self.send_header(k, v)
        self.end_headers()
        with open(fp, "rb") as f:
            shutil.copyfileobj(f, self.wfile)

    def do_GET(self) -> None:
        p = urllib.parse.urlparse(self.path).path

        if p == "/favicon.ico":
            self._send_bytes(b"", "image/x-icon", 204)
            return
        if p in ("/", "/index.html"):
            self._serve_file(WEB_DIR / "index.html", "text/html; charset=utf-8")
            return
        if p == "/render.html":
            self._serve_file(WEB_DIR / "render.html", "text/html; charset=utf-8")
            return
        if p == "/rh_player.html":
            self._serve_file(WEB_DIR / "rh_player.html", "text/html; charset=utf-8")
            return
        if p.startswith("/js/") or p.startswith("/vendor/") or p.startswith("/rh_engine/") or p.startswith("/rh_examples/"):
            target = (WEB_DIR / p.lstrip("/")).resolve()
            if str(target).startswith(str(WEB_DIR.resolve())) and target.is_file():
                ctype = (
                    "application/wasm" if target.suffix == ".wasm" else
                    "text/javascript; charset=utf-8" if target.suffix in (".js", ".mjs") else ""
                )
                self._serve_file(target, ctype)
                return
            self._json({"error": "Not found"}, 404)
            return

        if p == "/api/custom-extensions.js":
            jsp = AGB.ensure_compiled_js(DATA_DIR)
            self._send_bytes(jsp.read_bytes(), "text/javascript; charset=utf-8", 200)
            return

        if p == "/api/antigravity/status":
            self._json(AGB.get_bridge_status(ROOT, DATA_DIR))
            return

        m_ag = re.match(r"^/api/antigravity/jobs/([a-zA-Z0-9_-]+)$", p)
        if m_ag:
            jid = m_ag.group(1)
            with JOBS_LOCK:
                st = dict(AG_JOBS[jid]) if jid in AG_JOBS else None
            if not st:
                self._json({"error": "Không tìm thấy tác vụ Antigravity"}, 404)
                return
            self._json(st)
            return

        if p == "/api/info":
            ext_store = AGB.load_extensions_store(DATA_DIR)
            self._json({
                "app": "3D Story Video Studio",
                "mode": "studio3d",
                "data_dir": str(DATA_DIR),
                "ffmpeg": bool(find_ffmpeg()),
                "sculta_wasm": (WEB_DIR / "vendor" / "sculta" / "sculta.wasm").is_file(),
                "cpu_count": os.cpu_count() or 1,
                "version_info": UPD.get_local_version(ROOT),
                "extensions_revision": int(ext_store.get("revision") or 0),
            })
            return
        if p == "/api/update/check":
            self._json(UPD.check_update(ROOT))
            return
        if p == "/api/workspace/draft":
            store = _load_workspace_store()
            exists = bool(str(store["draft"].get("script") or "").strip())
            self._json({"ok": True, "exists": exists, "draft": store["draft"], "history": store["history"]})
            return
        if p == "/api/live-plan":
            ext_store = AGB.load_extensions_store(DATA_DIR)
            lp = DATA_DIR / "live_plan.json"
            if lp.is_file():
                try:
                    data = json.loads(lp.read_text(encoding="utf-8"))
                    data["extensions_revision"] = int(ext_store.get("revision") or 0)
                    self._json(data)
                    return
                except Exception:
                    pass
            self._json({"revision": 0, "script": "", "extensions_revision": int(ext_store.get("revision") or 0)})
            return
        if p == "/api/sample":
            sp = ROOT / "sample_script.txt"
            txt = sp.read_text(encoding="utf-8") if sp.is_file() else ""
            self._json({"script": txt})
            return
        if p == "/api/voices":
            self._json(EL.load_catalog())
            return
        if p == "/api/jobs":
            self._json({"jobs": list_all_jobs()})
            return

        m = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)$", p)
        if m:
            jid = m.group(1)
            found = next((j for j in list_all_jobs() if j["id"] == jid), None)
            if not found:
                self._json({"error": "Không tìm thấy tác vụ"}, 404)
                return
            self._json(found)
            return

        m = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/(video|download|thumb)$", p)
        if m:
            jid, kind = m.group(1), m.group(2)
            d = RENDERS_DIR / jid
            if kind == "thumb":
                self._serve_file(d / "thumb.jpg", "image/jpeg")
            elif kind == "download":
                self._serve_file(d / "video.mp4", "video/mp4", download_name=f"{jid}.mp4")
            else:
                self._serve_file(d / "video.mp4", "video/mp4")
            return

        self._json({"error": "Không tìm thấy"}, 404)

    def do_POST(self) -> None:
        p = urllib.parse.urlparse(self.path).path
        d = self._read_json()

        if p == "/api/tts/preview":
            voice = str(d.get("voice") or "capcut:vi:BV075_streaming").strip()
            text = str(d.get("text") or "Xin chào! Đây là giọng đọc thử cho video hoạt hình 3D.").strip()[:220]
            rate = float(d.get("rate") or 1.0)
            vobj = EL.resolve_voice(voice)
            ck = hashlib.sha256(f"{vobj['id']}|{rate:.2f}|{text}".encode("utf-8")).hexdigest()[:22]
            mp3_p = TTS_CACHE_DIR / f"preview_{ck}.mp3"
            if not mp3_p.is_file() or mp3_p.stat().st_size < 400:
                data, _ = EL.synthesize_mp3_bytes(text, vobj["id"], rate=rate, lang=vobj["language"])
                mp3_p.write_bytes(data)
            self._serve_file(mp3_p, "audio/mpeg")
            return

        if p == "/api/translate-video":
            target_lang = str(d.get("target_lang") or "vi").strip().lower()[:2]
            events = d.get("events") if isinstance(d.get("events"), list) else []
            title = str(d.get("title") or "")
            social = d.get("social") if isinstance(d.get("social"), dict) else {}
            res = TR.translate_timeline_texts(events, title, social, target_lang, cache_dir=TTS_CACHE_DIR)
            self._json(res)
            return

        if p == "/api/antigravity/expand":
            script = str(d.get("script") or "").strip()
            missing_visuals = d.get("missing_visuals") if isinstance(d.get("missing_visuals"), dict) else {}
            user_note = str(d.get("user_note") or "").strip()
            target_scene = d.get("target_scene") if isinstance(d.get("target_scene"), dict) else None
            if len(script) < 10 and not user_note and not target_scene:
                self._json({"error": "Kịch bản hoặc ghi chú chi tiết quá ngắn."}, 400)
                return
            jid = f"ag_{int(time.time() * 1000)}_{''.join(random.choice(string.ascii_lowercase + string.digits) for _ in range(4))}"
            with JOBS_LOCK:
                AG_JOBS[jid] = {
                    "id": jid,
                    "state": "queued",
                    "progress": 1,
                    "message": "Đang xếp hàng gửi cho đội Agent Antigravity Local...",
                    "logs": [],
                    "error": "",
                    "code": "",
                    "result": None,
                    "created_at": utc_iso(),
                }
            AG_POOL.submit(_run_antigravity_job, jid, script, missing_visuals, user_note, target_scene)
            self._json({"ok": True, "id": jid})
            return

        if p == "/api/antigravity/reset-beat":
            beat_id = int(d.get("beat_id") if d.get("beat_id") is not None else -1)
            scene_idx = int(d.get("scene_index") if d.get("scene_index") is not None else -1)
            res = AGB.delete_beat_overrides(DATA_DIR, beat_id, scene_idx)
            self._json(res, 200 if res.get("ok") else 400)
            return

        if p == "/api/antigravity/install-bridge":
            try:
                res = AGB.install_mcp_bridge(ROOT, DATA_DIR, SERVER_PORT)
                self._json({"ok": True, **res})
            except Exception as exc:
                self._json({"ok": False, "error": str(exc)}, 500)
            return

        if p == "/api/antigravity/open-login":
            res = AGB.open_agy_login_terminal()
            self._json(res, 200 if res.get("ok") else 400)
            return

        if p == "/api/antigravity/extensions/delete":
            kind = str(d.get("kind") or "")
            key = str(d.get("key") or "")
            res = AGB.delete_extension_item(DATA_DIR, kind, key)
            self._json(res, 200 if res.get("ok") else 400)
            return

        if p == "/api/export/blender_pack":
            try:
                res = BEXP.export_blender_pack(
                    DATA_DIR,
                    title=str(d.get("title") or "story"),
                    roles=d.get("roles") if isinstance(d.get("roles"), list) else [],
                    sprites=d.get("sprites") if isinstance(d.get("sprites"), list) else [],
                    timeline=d.get("timeline") if isinstance(d.get("timeline"), dict) else {},
                    width=int(d.get("width") or 1280),
                    height=int(d.get("height") or 720),
                    fps=int(d.get("fps") or 30),
                )
                self._json(res, 200)
            except Exception as exc:
                self._json({"ok": False, "error": str(exc)}, 500)
            return

        if p == "/api/update/apply":
            res = UPD.apply_update(ROOT, TMP_DIR, force=bool(d.get("force")))
            if res.get("ok") and not res.get("already_latest"):
                for mod in (EL, TR, UPD, AGB, BEXP):
                    try:
                        importlib.reload(mod)
                    except Exception:
                        pass
            self._json(res, 200 if res.get("ok") else 500)
            return

        if p == "/api/workspace/draft":
            payload = d.get("draft") if isinstance(d.get("draft"), dict) else d
            push_hist = bool(d.get("push_history"))
            saved = _save_workspace_draft(payload, push_history=push_hist)
            self._json({
                "ok": True,
                "updated_at": saved["draft"]["updated_at"],
                "history": saved["history"],
            })
            return

        if p == "/api/live-plan":
            script = str(d.get("script") or "").strip()
            if len(script) < 20:
                self._json({"error": "Kịch bản quá ngắn."}, 400)
                return
            lp = DATA_DIR / "live_plan.json"
            prev_rev = 0
            if lp.is_file():
                try:
                    prev_rev = int(json.loads(lp.read_text(encoding="utf-8")).get("revision") or 0)
                except Exception:
                    prev_rev = 0
            style_mode = d.get("style_mode") if d.get("style_mode") in ("stickman_25d", "flat_2d_story", "roblox_cinema", "roblox_toon", "roblox_pbr") else "stickman_25d"
            plan = {
                "revision": prev_rev + 1,
                "updated_at": utc_iso(),
                "script": script,
                "style_mode": style_mode,
                "aspect": "9:16" if d.get("aspect") == "9:16" else "16:9",
                "resolution": "1080p" if d.get("resolution") == "1080p" else "720p",
                "fps": 30 if int(d.get("fps") or 30) >= 30 else 24,
                "target_lang": str(d.get("target_lang") or "vi").strip().lower()[:2] or "vi",
                "voice_preset": str(d.get("voice_preset") or "capcut:vi:BV075_streaming"),
            }
            lp.write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")
            _save_workspace_draft({
                "script": script,
                "style_mode": style_mode,
                "aspect": plan["aspect"],
                "resolution": plan["resolution"],
                "fps": plan["fps"],
                "target_lang": plan["target_lang"],
                "voice_preset": plan["voice_preset"],
            }, push_history=True)
            job_id = ""
            if d.get("auto_render"):
                job_id = make_id()
                with JOBS_LOCK:
                    JOBS[job_id] = {
                        "id": job_id, "state": "queued", "progress": 0,
                        "message": "Đang xếp hàng từ AI Skill...", "logs": [],
                        "error": "", "created_at": utc_iso(), "info": None,
                    }
                RENDER_POOL.submit(_run_render_job, job_id, {
                    "script": script,
                    "aspect": plan["aspect"],
                    "resolution": plan["resolution"],
                    "fps": plan["fps"],
                    "voice_preset": plan["voice_preset"],
                    "cast_voices": d.get("cast_voices") if isinstance(d.get("cast_voices"), dict) else {},
                    "style_mode": style_mode,
                    "subtitle_style": "kinetic",
                    "show_subtitles": d.get("show_subtitles", True) is not False,
                    "target_lang": plan["target_lang"],
                    "translation": None,
                    "music": str(d.get("music") or ""),
                    "music_vol": float(d.get("music_vol", 45)),
                    "max_seconds": float(d.get("max_seconds") or 0),
                    "max_beats": int(d.get("max_beats") or 0),
                    "start_beat": int(d.get("start_beat") or 0),
                    "end_beat": int(d.get("end_beat") or 0),
                })
            self._json({"ok": True, **plan, "job_id": job_id})
            return

        if p == "/api/render":
            script = str(d.get("script") or "").strip()
            if len(script) < 20:
                self._json({"error": "Kịch bản quá ngắn."}, 400)
                return
            jid = make_id()
            with JOBS_LOCK:
                JOBS[jid] = {
                    "id": jid,
                    "state": "queued",
                    "progress": 0,
                    "message": "Đang xếp hàng...",
                    "logs": [],
                    "error": "",
                    "created_at": utc_iso(),
                    "info": None,
                }
            RENDER_POOL.submit(_run_render_job, jid, {
                "script": script,
                "aspect": "9:16" if d.get("aspect") == "9:16" else "16:9",
                "resolution": "1080p" if d.get("resolution") == "1080p" else "720p",
                "fps": 30 if int(d.get("fps") or 30) >= 30 else 24,
                "voice_preset": str(d.get("voice_preset") or "capcut:vi:BV075_streaming"),
                "cast_voices": d.get("cast_voices") if isinstance(d.get("cast_voices"), dict) else {},
                "style_mode": d.get("style_mode") if d.get("style_mode") in ("stickman_25d", "flat_2d_story", "roblox_cinema", "roblox_toon", "roblox_pbr") else "roblox_cinema",
                "subtitle_style": "classic" if d.get("subtitle_style") == "classic" else "kinetic",
                "show_subtitles": d.get("show_subtitles", True) is not False,
                "target_lang": str(d.get("target_lang") or "vi").strip().lower()[:2] or "vi",
                "translation": d.get("translation") if isinstance(d.get("translation"), dict) else None,
                "cam_overrides": d.get("cam_overrides") if isinstance(d.get("cam_overrides"), dict) else {},
                "music": str(d.get("music") or ""),
                "music_vol": float(d.get("music_vol", 50)),
                "max_seconds": float(d.get("max_seconds") or 0),
                "max_beats": int(d.get("max_beats") or 0),
                "start_beat": int(d.get("start_beat") or 0),
                "end_beat": int(d.get("end_beat") or 0),
            })
            self._json({"ok": True, "id": jid})
            return

        m = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/pause$", p)
        if m:
            jid = m.group(1)
            with JOBS_LOCK:
                st = JOBS.get(jid)
                if not st:
                    self._json({"ok": False, "error": "Không tìm thấy tác vụ render."}, 404)
                    return
                if st.get("state") not in ("running", "queued", "paused"):
                    self._json({"ok": False, "error": f"Không thể tạm dừng ở trạng thái {st.get('state')}."}, 409)
                    return
                out_dir = RENDERS_DIR / jid
                out_dir.mkdir(parents=True, exist_ok=True)
                (out_dir / "_pause.flag").write_text("1", encoding="utf-8")
                st["state"] = "paused"
                st["message"] = "⏸ Đã tạm dừng render — bấm Tiếp tục để chạy tiếp"
                st["logs"] = (st.get("logs", []) + ["⏸ Người dùng tạm dừng render"])[-40:]
            self._json({"ok": True, "state": "paused"})
            return

        m = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/resume$", p)
        if m:
            jid = m.group(1)
            with JOBS_LOCK:
                st = JOBS.get(jid)
                if not st:
                    self._json({"ok": False, "error": "Không tìm thấy tác vụ render."}, 404)
                    return
                if st.get("state") not in ("paused", "running"):
                    self._json({"ok": False, "error": f"Không thể tiếp tục ở trạng thái {st.get('state')}."}, 409)
                    return
                (RENDERS_DIR / jid / "_pause.flag").unlink(missing_ok=True)
                st["state"] = "running"
                st["message"] = "▶ Đang tiếp tục render…"
                st["logs"] = (st.get("logs", []) + ["▶ Người dùng tiếp tục render"])[-40:]
            self._json({"ok": True, "state": "running"})
            return

        m = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/cancel$", p)
        if m:
            jid = m.group(1)
            with JOBS_LOCK:
                st = JOBS.get(jid)
                if not st:
                    self._json({"ok": False, "error": "Không tìm thấy tác vụ render."}, 404)
                    return
                if st.get("state") not in ("queued", "running", "paused"):
                    self._json({"ok": False, "error": f"Không thể hủy ở trạng thái {st.get('state')}."}, 409)
                    return
                out_dir = RENDERS_DIR / jid
                out_dir.mkdir(parents=True, exist_ok=True)
                (out_dir / "_cancel.flag").write_text("1", encoding="utf-8")
                (out_dir / "_pause.flag").unlink(missing_ok=True)
                st["state"] = "cancelled"
                st["message"] = "⏹ Đã hủy render."
                st["error"] = ""
                st["logs"] = (st.get("logs", []) + ["⏹ Người dùng hủy render"])[-40:]
                proc = ACTIVE_PROCS.get(jid)

            def _force_kill_if_stuck(p_ref: subprocess.Popen | None) -> None:
                if p_ref is None:
                    return
                time.sleep(1.5)
                try:
                    if p_ref.poll() is None:
                        p_ref.terminate()
                except Exception:
                    pass

            threading.Thread(target=_force_kill_if_stuck, args=(proc,), daemon=True).start()
            self._json({"ok": True, "state": "cancelled"})
            return

        m = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/delete$", p)
        if m:
            jid = m.group(1)
            with JOBS_LOCK:
                JOBS.pop(jid, None)
            target = RENDERS_DIR / jid
            if target.is_dir():
                shutil.rmtree(target, ignore_errors=True)
            self._json({"ok": True})
            return

        if p == "/api/open-folder":
            try:
                if os.name == "nt":
                    os.startfile(str(RENDERS_DIR))
                self._json({"ok": True, "path": str(RENDERS_DIR)})
            except Exception as exc:
                self._json({"error": str(exc)}, 500)
            return

        self._json({"error": "Không tìm thấy"}, 404)


def find_port(preferred: int) -> int:
    for port in (preferred, preferred + 1, preferred + 2, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return s.getsockname()[1]
            except OSError:
                continue
    return preferred


def main() -> None:
    global SERVER_PORT
    parser = argparse.ArgumentParser(description="3D Story Video Studio")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8790)
    parser.add_argument("--open", action="store_true")
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

    ensure_ffmpeg_on_path()
    should_open = (not args.no_open) and (args.open or bool(getattr(sys, "frozen", False)))

    existing = f"http://{args.host}:{args.port}"
    try:
        with urllib.request.urlopen(f"{existing}/api/info", timeout=1.2) as r:
            if r.status == 200:
                info = json.loads(r.read().decode("utf-8", errors="replace"))
                if info.get("mode") == "studio3d":
                    print(f"3D Story Video Studio dang chay san tai {existing}", flush=True)
                    if should_open:
                        webbrowser.open(existing)
                    return
    except Exception:
        pass

    SERVER_PORT = find_port(args.port)
    srv = ThreadingHTTPServer((args.host, SERVER_PORT), Studio3DHandler)
    url = f"http://{args.host}:{SERVER_PORT}"
    print("=" * 60, flush=True)
    print(f"  3D Story Video Studio (Sculta Rust WASM + Three.js)", flush=True)
    print(f"  Dia chi : {url}", flush=True)
    print(f"  Du lieu : {DATA_DIR}", flush=True)
    print(f"  FFmpeg  : {find_ffmpeg() or 'CHUA CO'}", flush=True)
    print("=" * 60, flush=True)
    if should_open:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nDa dung server.", flush=True)
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
