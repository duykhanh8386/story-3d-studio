# -*- coding: utf-8 -*-
"""Build standalone Windows bundle (PyInstaller --onedir) for 3D Story Video Studio.

Outputs:
    dist/Story_3D_Studio/Story_3D_Studio.exe
    dist/Story_3D_Studio/<web, engine, sample_script.txt, README.md, version-info.json>
"""
from __future__ import annotations

import importlib.util
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST_ROOT = ROOT / "dist"
APP_NAME = "Story_3D_Studio"
BUNDLE_DIR = DIST_ROOT / APP_NAME
ICON_ICO = ROOT / "web" / "app_icon.ico"

COLLECT_ALL_PACKAGES = [
    "imageio_ffmpeg",
    "playwright",
    "certifi",
]

HIDDEN_IMPORTS = [
    "PIL",
    "PIL.Image",
    "PIL.ImageDraw",
    "numpy",
    "scipy",
    "scipy.io",
    "scipy.io.wavfile",
    "playwright.sync_api",
    "elevenlabs_tts",
    "audio_engine",
    "translator",
    "updater",
    "antigravity_bridge",
    "blender_exporter",
    "studio3d_mcp",
    "wave",
    "runpy",
    "http.server",
    "concurrent.futures",
    "ctypes",
    "multiprocessing",
]

EXCLUDE_MODULES = [
    "matplotlib",
    "tkinter",
    "pytest",
    "IPython",
    "notebook",
    "torch",
    "torchaudio",
    "cv2",
    "skimage",
]

COPY_DIRS = ["web", "engine", "antigravity-skill"]
COPY_FILES = ["sample_script.txt", "README.md"]
IGNORE_NAMES = {"__pycache__", "local_data", ".DS_Store", "Thumbs.db", "app_icon.ico"}


def generate_ico() -> Path:
    """Create a crisp 3D isometric cube + play triangle icon via Pillow."""
    from PIL import Image, ImageDraw

    size = 256
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # Dark slate rounded background
    d.rounded_rectangle((12, 12, size - 12, size - 12), radius=52, fill=(15, 23, 42, 255), outline=(56, 189, 248, 255), width=8)

    # Isometric 3D cube
    cx, cy = 128, 126
    top = [(cx, 48), (200, 88), (cx, 128), (56, 88)]
    left = [(56, 88), (cx, 128), (cx, 206), (56, 166)]
    right = [(200, 88), (cx, 128), (cx, 206), (200, 166)]
    d.polygon(top, fill=(56, 189, 248, 255))
    d.polygon(left, fill=(2, 132, 199, 255))
    d.polygon(right, fill=(29, 78, 216, 255))
    d.line(top + [top[0]], fill=(224, 242, 254, 255), width=4)

    # Amber play triangle badge
    d.polygon([(112, 108), (112, 160), (156, 134)], fill=(245, 158, 11, 255))

    im.save(ICON_ICO, format="ICO", sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
    print(f"[build] Generated icon: {ICON_ICO}", flush=True)
    return ICON_ICO


def clean_playwright_browsers() -> None:
    spec = importlib.util.find_spec("playwright")
    if not spec or not spec.origin:
        return
    local_browsers = Path(spec.origin).resolve().parent / "driver" / "package" / ".local-browsers"
    if local_browsers.is_dir():
        print(f"[build] Removing bundled Playwright browsers cache: {local_browsers}", flush=True)
        shutil.rmtree(local_browsers, ignore_errors=True)


def _ignore_copy(_src: str, names: list[str]) -> set[str]:
    return {n for n in names if n in IGNORE_NAMES or n.endswith((".pyc", ".pyo"))}


def copy_runtime_assets() -> None:
    if not BUNDLE_DIR.is_dir():
        raise RuntimeError(f"Missing PyInstaller output dir: {BUNDLE_DIR}")
    for rel in COPY_DIRS:
        src = ROOT / rel
        if not src.is_dir():
            continue
        dst = BUNDLE_DIR / rel
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(src, dst, ignore=_ignore_copy)
        print(f"[build] Copied dir: {rel}", flush=True)
    for rel in COPY_FILES:
        src = ROOT / rel
        if src.is_file():
            shutil.copy2(src, BUNDLE_DIR / rel)
            print(f"[build] Copied file: {rel}", flush=True)


def write_version_info(version: str) -> None:
    sha = os.environ.get("GITHUB_SHA", "").strip()
    if not sha:
        try:
            sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=str(ROOT), text=True).strip()
        except Exception:
            sha = "local"
    info = {
        "name": "3D Story Video Studio",
        "version": version,
        "commitSha": sha,
        "builtAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    (BUNDLE_DIR / "version-info.json").write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")


def run_pyinstaller(ico_path: Path) -> None:
    import PyInstaller.__main__

    args = [
        "--noconfirm",
        "--clean",
        "--onedir",
        "--console",
        "--name", APP_NAME,
        "--icon", str(ico_path),
        "--paths", str(ROOT),
        "--paths", str(ROOT / "engine"),
    ]
    for pkg in COLLECT_ALL_PACKAGES:
        if importlib.util.find_spec(pkg) is not None:
            args.extend(["--collect-all", pkg])
            print(f"[build] --collect-all {pkg}", flush=True)
    for mod in HIDDEN_IMPORTS:
        top = mod.split(".", 1)[0]
        if importlib.util.find_spec(top) is not None:
            args.extend(["--hidden-import", mod])
    for ex in EXCLUDE_MODULES:
        args.extend(["--exclude-module", ex])

    args.append(str(ROOT / "server.py"))
    print("[build] Running PyInstaller...", flush=True)
    PyInstaller.__main__.run(args)


def main() -> None:
    version = os.environ.get("APP_VERSION", "6.0.0").strip().lstrip("v") or "6.0.0"
    print(f"[build] 3D Story Video Studio v{version} (Python {sys.version.split()[0]})", flush=True)
    ico_path = generate_ico()
    clean_playwright_browsers()
    run_pyinstaller(ico_path)
    copy_runtime_assets()
    write_version_info(version)
    exe_path = BUNDLE_DIR / f"{APP_NAME}.exe"
    if not exe_path.is_file():
        raise RuntimeError(f"EXE not found: {exe_path}")
    total_mb = sum(f.stat().st_size for f in BUNDLE_DIR.rglob("*") if f.is_file()) / (1024 * 1024)
    print(f"[build] SUCCESS: {exe_path} (bundle {total_mb:.1f} MB)", flush=True)


if __name__ == "__main__":
    main()
