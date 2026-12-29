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
        "overlays2d": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "key": {"type": "string"},
                    "label": {"type": "string"},
                    "description": {"type": "string"},
                    "matchKeywords": {"type": "array", "items": {"type": "string"}},
                    "drawBody": {"type": "string"},
                },
                "required": ["key", "label", "description", "matchKeywords", "drawBody"],
            },
        },
    },
    "required": ["summary_vi", "scenes", "props2d", "actions2d", "overlays2d"],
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
                for k in ("scenes", "props2d", "actions2d", "overlays2d"):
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
        "// Auto-generated by 3D Story Video Studio × Local Antigravity (v2.7.2)",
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
    added = {"scenes": 0, "props2d": 0, "actions2d": 0, "overlays2d": 0}
    skipped: list[str] = []

    field_map = {
        "scenes": "buildBody",
        "props2d": "drawBody",
        "actions2d": "applyPoseBody",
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
    if kind not in ("scenes", "props2d", "actions2d", "overlays2d"):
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


def summarize_store(store: dict) -> dict:
    return {
        "revision": int(store.get("revision") or 0),
        "updated_at": store.get("updated_at", ""),
        "scenes": [{"key": x.get("key"), "label": x.get("label"), "aliases": x.get("aliases", [])} for x in store.get("scenes", [])],
        "props2d": [{"key": x.get("key"), "label": x.get("label"), "anchor": x.get("anchor", "hand_r"), "aliases": x.get("aliases", [])} for x in store.get("props2d", [])],
        "actions2d": [{"key": x.get("key"), "label": x.get("label"), "aliases": x.get("aliases", [])} for x in store.get("actions2d", [])],
        "overlays2d": [{"key": x.get("key"), "label": x.get("label"), "description": x.get("description", ""), "matchKeywords": x.get("matchKeywords", [])} for x in store.get("overlays2d", [])],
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


def _build_expansion_prompt(script: str, missing_visuals: dict, user_note: str, existing_summary: dict) -> str:
    mv_scenes = missing_visuals.get("scenes") or []
    mv_props = missing_visuals.get("props") or []
    mv_actions = missing_visuals.get("actions") or []
    parts = [
        "You are the pure-code Visual Extension Engineer for 3D Story Video Studio (v2.7.0).",
        "Generate clean, bug-free, self-contained pure JavaScript extension bodies (NO external imports, NO network calls, NO file edits, NO tool calls — return ONLY valid JSON matching the schema).",
        "",
        "RUNTIME API SIGNATURES:",
        "1. scenes[].buildBody runs inside: function(root, THREE, helpers, timeOfDay, labels) { ... return { clock: null, skyColor: 0x0f172a }; }",
        "   - helpers provides:",
        "     helpers.makeBox(w, h, d, colorHex, x, y, z, rough=0.65)",
        "     helpers.makeRoundedBox(w, h, d, colorHex, x, y, z, rough=0.55, r=0.04, extraMat={})",
        "     helpers.makeWoodTexture(base, grain, repeat) -> { map, bumpMap }",
        "     helpers.makeTileTexture(c1, c2, grid, w, repeat) -> { map, bumpMap }",
        "     helpers.makeSkyTexture(top, mid, bot) -> THREE.CanvasTexture",
        "     helpers.makeLabelTexture(text, bg, fg, w, h, fontSize) -> THREE.CanvasTexture",
        "     helpers.makePottedPlant(x, y, z, scale)",
        "     helpers.makeClock(x, y, z) -> { group, hourHand, minHand }",
        "     helpers.addSunShafts(root, [[x, y, z, rz], ...])",
        "   - Add all floor/walls/props directly to `root` centered around x=0, y=0 (floor at y=0), background wall at z=-3.6..-4.5, clear center space at x=-2..2, z=-1.5..1.5 so 2D stickman characters stand cleanly!",
        "   - Respect `timeOfDay` ('sang'|'trua'|'chieu'|'hoang_hon'|'toi'). Use emissive meshes sparingly for glowing accents (no extreme light intensities).",
        "   - Always include an ASCII lowercase `key` (matching the requested missing key if provided) and Vietnamese `aliases` without or with diacritics so parser matches it reliably.",
        "",
        "2. props2d[].drawBody runs inside: function(ctx, x, y, opts) { ... }",
        "   - `opts` has `{ tStep, u, rot, INK, roundRect }` (where INK='#1d1259', roundRect(ctx, rx, ry, rw, rh, r) creates path).",
        "   - Draw centered at (x, y) around ~32-68px size with crisp `#1d1259` indigo outlines (lineWidth 3.2-4.2) and vibrant cel shading.",
        "   - Always re-trace paths after ctx.restore() if you use ctx.clip().",
        "   - anchor is one of: 'hand_r', 'hand_both', 'head_top', 'ground'.",
        "",
        "3. actions2d[].applyPoseBody runs inside: function(poseState, tStep, u) { ... return poseState; }",
        "   - `poseState` has: `{ bodyY, torsoAng, headAng, headMode, handL:[x,y], handR:[x,y], handTypeL, handTypeR, footL:[x,y], footR:[x,y] }`.",
        "   - Character local coordinates: feet at y=0, hips at y=-104, shoulders at y=-172, head center at y=-248. Hand types: 'splay_open'|'pinch_hold'|'relaxed_side'|'fist_clench'|'point_finger'|'cup_reach'|'chest_curl'.",
        "",
        "4. overlays2d[].drawBody runs inside: function(ctx, api) { ... }",
        "   - `api` has: `{ ev, u, t, tStep, W, H, chars, hero, storyNorm, beatNorm, INK, roundRect, FONT_STACK }`.",
        "   - Each item in `chars` (and `hero`) has `{ name, proj: { x, y, scale, z }, pose, emotion, isActive, st }`.",
        "   - STRICT RULE: Glowing overhead numbers (`SỐ TRÊN ĐẦU:`, `con số 100`, `999.999`, `3`, swaps, countdowns) are ALREADY rendered natively by the studio engine — NEVER generate `con_so_*` props2d or `so_tren_dau*` overlays2d!",
        "   - `matchKeywords`: array of diacritic-stripped lowercase substrings controlling when the overlay renders (e.g. ['tam linh', 'hao quang']).",
        "",
        "EXISTING EXTENSIONS (avoid duplicating unless upgrading):",
        json.dumps(existing_summary, ensure_ascii=False),
        "",
        "MISSING VISUALS DETECTED IN SCRIPT:",
        f"- Missing 3D scenes: {json.dumps(mv_scenes, ensure_ascii=False)}",
        f"- Missing 2D props: {json.dumps(mv_props, ensure_ascii=False)}",
        f"- Missing 2D actions: {json.dumps(mv_actions, ensure_ascii=False)}",
    ]
    if user_note.strip():
        parts.extend(["", f"EXTRA USER REQUEST / DETAIL TO BUILD:\n{user_note.strip()}"])
    parts.extend([
        "",
        "Keep every JS code body concise, deterministic, well-lit, and visually rich.",
        "SCREENPLAY EXCERPT:",
        script[:5500],
    ])
    return "\n".join(parts)


def run_antigravity_expand(
    script: str,
    missing_visuals: dict,
    user_note: str,
    data_dir: Path,
    on_progress: Callable[[int, str], None] | None = None,
) -> dict:
    def emit(pct: int, msg: str) -> None:
        if on_progress:
            on_progress(pct, msg)

    store = load_extensions_store(data_dir)
    existing_summary = summarize_store(store)
    prompt = _build_expansion_prompt(script, missing_visuals or {}, user_note or "", existing_summary)

    exe = find_agy_executable()
    gemini_key = (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or "").strip()

    raw_plan: dict | None = None
    engine_used = ""

    if exe:
        tmp_dir = data_dir / "tmp"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        schema_path = tmp_dir / f"ag_ext_schema_{int(time.time() * 1000)}.json"
        schema_path.write_text(json.dumps(EXTENSION_JSON_SCHEMA), encoding="utf-8")
        try:
            for attempt, extra_flags in enumerate(([], ["--no-server"])):
                label = "Antigravity CLI (agy)" if not extra_flags else "Antigravity CLI (--no-server)"
                emit(20 + attempt * 15, f"Đang gọi {label} để tự dựng cảnh & chi tiết mới bằng code...")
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
                res = subprocess.run(cmd, **kwargs)
                combined = f"{res.stdout}\n{res.stderr}"
                if res.returncode == 0:
                    plan = _extract_extension_json(res.stdout)
                    if plan:
                        raw_plan = plan
                        engine_used = "agy_local" if not extra_flags else "agy_local_embedded"
                        break
                if NEED_AGY_LOGIN_RE.search(combined):
                    return {
                        "ok": False,
                        "code": "NEED_AGY_LOGIN",
                        "error": "Antigravity CLI (agy) chưa đăng nhập. Hãy bấm '🔑 Đăng nhập agy' để đăng nhập 1 lần.",
                    }
                if attempt == 0:
                    emit(30, "Đang thử lại qua chế độ embedded server (--no-server)...")
                else:
                    last_err = (res.stderr or res.stdout or "").strip()[-360:]
                    if not gemini_key:
                        return {
                            "ok": False,
                            "error": f"Antigravity CLI lỗi (exit {res.returncode}): {last_err}",
                        }
        finally:
            try:
                schema_path.unlink(missing_ok=True)
            except Exception:
                pass

    if raw_plan is None and gemini_key:
        emit(48, "Đang gọi Gemini API dự phòng để dựng extension code...")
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
                raw_plan = _extract_extension_json(txt)
                engine_used = "gemini_fallback"
        except Exception as exc:
            return {"ok": False, "error": f"Không gọi được Gemini dự phòng: {exc}"}

    if raw_plan is None:
        return {
            "ok": False,
            "code": "AI_NOT_CONFIGURED",
            "error": "Không tìm thấy Antigravity CLI (agy) trên máy.",
        }

    emit(82, "Đang kiểm tra cú pháp JS & biên dịch hot-reload vào 3D Studio...")
    saved = save_and_compile_extensions(data_dir, raw_plan)
    emit(100, str(raw_plan.get("summary_vi") or "Đã tạo xong các cảnh & chi tiết mới!"))
    return {
        **saved,
        "engine": engine_used,
        "summary_vi": str(raw_plan.get("summary_vi") or "Đã tự động dựng xong cảnh và chi tiết mới."),
    }
