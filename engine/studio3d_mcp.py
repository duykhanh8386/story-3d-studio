# -*- coding: utf-8 -*-
"""Zero-dependency STDIO MCP Server for 3D Story Video Studio (v2.7.0).

Allows local Antigravity IDE/App/CLI to inspect running 3D Studio state,
detect missing scenes/props/actions, register pure-code Studio3DExtensions,
and push live screenplays directly into the open viewport.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

import antigravity_bridge as AGB  # noqa: E402

ORIGIN = os.environ.get("STUDIO3D_ORIGIN", "http://127.0.0.1:8790").rstrip("/")
DATA_DIR = Path(os.environ.get("STUDIO3D_DATA_DIR") or (ENGINE_DIR.parent / "local_data"))

TOOLS: list[dict[str, Any]] = [
    {
        "name": "get_studio3d_state",
        "description": "Get live 3D Story Video Studio status, current screenplay revision, and registered custom Antigravity extensions.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "register_custom_extensions",
        "description": "Register pure-code Three.js scenes, 2D stickman props, 2D actions/poses, or 2D visual overlay mechanics into 3D Story Video Studio. Automatically hot-reloads open browser previews.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "scenes": {"type": "array", "items": {"type": "object"}},
                "props2d": {"type": "array", "items": {"type": "object"}},
                "actions2d": {"type": "array", "items": {"type": "object"}},
                "overlays2d": {"type": "array", "items": {"type": "object"}},
            },
        },
    },
    {
        "name": "push_live_screenplay",
        "description": "Push a screenplay directly into the open 3D Story Video Studio viewport.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "script": {"type": "string"},
                "style_mode": {"type": "string"},
                "aspect": {"type": "string"},
                "resolution": {"type": "string"},
                "auto_render": {"type": "boolean"},
            },
            "required": ["script"],
        },
    },
    {
        "name": "delete_custom_extension",
        "description": "Remove a previously registered custom extension item (scenes|props2d|actions2d|overlays2d).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "kind": {"type": "string", "enum": ["scenes", "props2d", "actions2d", "overlays2d"]},
                "key": {"type": "string"},
            },
            "required": ["kind", "key"],
        },
    },
]


def _http_json(method: str, path: str, body: dict | None = None) -> dict:
    url = f"{ORIGIN}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"} if data is not None else {}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read().decode("utf-8"))


def _handle_tool(name: str, args: dict[str, Any]) -> dict[str, Any]:
    if name == "get_studio3d_state":
        store = AGB.load_extensions_store(DATA_DIR)
        out: dict[str, Any] = {"origin": ORIGIN, "data_dir": str(DATA_DIR), "extensions": AGB.summarize_store(store)}
        try:
            out["server_info"] = _http_json("GET", "/api/info")
            out["live_plan"] = _http_json("GET", "/api/live-plan")
        except Exception as exc:
            out["server_online"] = False
            out["server_note"] = str(exc)
        else:
            out["server_online"] = True
        return out

    if name == "register_custom_extensions":
        return AGB.save_and_compile_extensions(DATA_DIR, args)

    if name == "delete_custom_extension":
        return AGB.delete_extension_item(DATA_DIR, str(args.get("kind", "")), str(args.get("key", "")))

    if name == "push_live_screenplay":
        try:
            return _http_json("POST", "/api/live-plan", args)
        except Exception as exc:
            return {"ok": False, "error": f"Server offline or unreachable ({ORIGIN}): {exc}"}

    raise ValueError(f"Unknown tool: {name}")


def _read_message() -> tuple[dict | None, str]:
    while True:
        line = sys.stdin.buffer.readline()
        if not line:
            return None, "ndjson"
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.lower().startswith(b"content-length:"):
            length = int(stripped.split(b":", 1)[1].strip())
            # consume headers until blank line
            while True:
                h = sys.stdin.buffer.readline()
                if not h or h in (b"\r\n", b"\n"):
                    break
            raw = sys.stdin.buffer.read(length)
            return json.loads(raw.decode("utf-8")), "lsp"
        return json.loads(stripped.decode("utf-8")), "ndjson"


def _write_message(msg: dict[str, Any], framing: str) -> None:
    payload = json.dumps(msg, ensure_ascii=False).encode("utf-8")
    if framing == "lsp":
        header = f"Content-Length: {len(payload)}\r\n\r\n".encode("ascii")
        sys.stdout.buffer.write(header + payload)
    else:
        sys.stdout.buffer.write(payload + b"\n")
    sys.stdout.buffer.flush()


def main() -> None:
    while True:
        try:
            msg, framing = _read_message()
        except Exception:
            break
        if msg is None:
            break
        mid = msg.get("id")
        method = msg.get("method")
        params = msg.get("params") or {}

        if method == "initialize":
            _write_message(
                {
                    "jsonrpc": "2.0",
                    "id": mid,
                    "result": {
                        "protocolVersion": params.get("protocolVersion") or "2024-11-05",
                        "capabilities": {"tools": {}},
                        "serverInfo": {"name": "story-3d-studio", "version": "2.7.0"},
                    },
                },
                framing,
            )
            continue
        if method in ("notifications/initialized", "initialized"):
            continue
        if method == "ping":
            if mid is not None:
                _write_message({"jsonrpc": "2.0", "id": mid, "result": {}}, framing)
            continue
        if method == "tools/list":
            _write_message({"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}}, framing)
            continue
        if method == "tools/call":
            tname = params.get("name", "")
            targs = params.get("arguments") or {}
            try:
                res = _handle_tool(tname, targs)
                _write_message(
                    {
                        "jsonrpc": "2.0",
                        "id": mid,
                        "result": {
                            "content": [{"type": "text", "text": json.dumps(res, ensure_ascii=False, indent=2)}],
                            "isError": False,
                        },
                    },
                    framing,
                )
            except Exception as exc:
                _write_message(
                    {
                        "jsonrpc": "2.0",
                        "id": mid,
                        "result": {
                            "content": [{"type": "text", "text": str(exc)}],
                            "isError": True,
                        },
                    },
                    framing,
                )
            continue
        if mid is not None:
            _write_message(
                {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Method not found: {method}"}},
                framing,
            )


if __name__ == "__main__":
    main()
