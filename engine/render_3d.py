# -*- coding: utf-8 -*-
"""3D Story Video Studio — Deterministic WebGL2 GPU + FFmpeg MP4 Renderer.

Usage:
    python engine/render_3d.py job.json out_dir
"""
from __future__ import annotations

import base64
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))
import audio_engine as AE  # noqa: E402
import translator as TR  # noqa: E402


def progress(pct: int, msg: str) -> None:
    print(f"PROGRESS {pct} {msg}", flush=True)


def find_ffmpeg() -> str:
    env_ff = os.environ.get("FFMPEG", "").strip()
    if env_ff and os.path.isfile(env_ff):
        return env_ff
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def launch_browser(p):
    args = [
        "--ignore-gpu-blocklist",
        "--allow-file-access-from-files",
        "--force-color-profile=srgb",
        "--disable-dev-shm-usage",
    ]
    for kw in (
        {"args": args, "channel": "chrome"},
        {"args": args, "channel": "msedge"},
        {"args": args},
        {"args": args + ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], "channel": "chrome"},
        {"args": args + ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], "channel": "msedge"},
    ):
        try:
            return p.chromium.launch(**kw)
        except Exception:
            continue
    raise RuntimeError("Không khởi động được Chrome/Edge để render 3D WebGL2.")


def main() -> None:
    if len(sys.argv) < 3:
        print("Usage: python render_3d.py <job.json> <out_dir>", file=sys.stderr)
        sys.exit(2)

    t_start = time.time()
    job_path = Path(sys.argv[1]).resolve()
    out_dir = Path(sys.argv[2]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    work_dir = out_dir / "_tam"
    work_dir.mkdir(parents=True, exist_ok=True)

    job = json.loads(job_path.read_text(encoding="utf-8"))
    script = str(job.get("script") or "")
    server_url = str(job.get("server_url") or "http://127.0.0.1:8790").rstrip("/")
    aspect = str(job.get("aspect") or "16:9")
    res = str(job.get("resolution") or "720p")
    fps = int(job.get("fps") or 24)
    voice_preset = str(job.get("voice_preset") or "capcut:vi:BV075_streaming")
    cast_voices = job.get("cast_voices") or {}
    style_mode = str(job.get("style_mode") or "roblox_cinema")
    subtitle_style = str(job.get("subtitle_style") or "kinetic")
    show_subtitles = job.get("show_subtitles", True) is not False
    target_lang = str(job.get("target_lang") or "vi").strip().lower()[:2] or "vi"
    translation = job.get("translation") if isinstance(job.get("translation"), dict) else None
    music_style = str(job.get("music") or "")
    music_vol = float(job.get("music_vol", 50))
    max_seconds = float(job.get("max_seconds") or 0)
    max_beats = int(job.get("max_beats") or 0)
    cache_dir = Path(job.get("tts_cache_dir") or (out_dir.parent.parent / "tts_cache"))

    if aspect == "9:16":
        w, h = (1080, 1920) if res == "1080p" else (720, 1280)
    else:
        w, h = (1920, 1080) if res == "1080p" else (1280, 720)

    ffmpeg = find_ffmpeg()
    progress(2, f"Khởi động engine 3D ({w}x{h} @ {fps}fps)...")

    with sync_playwright() as p:
        browser = launch_browser(p)
        page = browser.new_page(viewport={"width": w, "height": h})
        page.set_default_timeout(120000)
        page_errors: list[str] = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        page.goto(f"{server_url}/render.html", wait_until="networkidle")
        summary = page.evaluate(
            "async ({script, w, h, styleMode, subStyle, showSub, lang}) => { const s = await window.initRender(script, w, h, styleMode, subStyle); window.Studio3D.setShowSubtitles(showSub); window.Studio3D.setLanguage(lang, null); return s; }",
            {"script": script, "w": w, "h": h, "styleMode": style_mode, "subStyle": subtitle_style, "showSub": show_subtitles, "lang": target_lang},
        )

        events = summary.get("events", [])
        if max_beats > 0:
            events = events[:max_beats]
        if not events:
            raise RuntimeError("Kịch bản không có cảnh nào để render.")

        # Auto-translate display text, signs & spoken lines if target_lang != "vi"
        if target_lang != "vi":
            if not translation or translation.get("lang") != target_lang:
                progress(4, f"Đang dịch toàn bộ lời thoại & chữ trên màn hình sang ({target_lang})...")
                translation = TR.translate_timeline_texts(
                    events=summary.get("events", []),
                    title=summary.get("title") or "",
                    social=summary.get("social") or {},
                    target_lang=target_lang,
                    cache_dir=cache_dir,
                )
            tr_map = {te["id"]: te for te in (translation.get("events") or [])}
            for ev in events:
                te = tr_map.get(ev.get("id"))
                if te and te.get("text"):
                    ev["displayText"] = te["text"]

        effective_music = music_style or summary.get("music") or "kich_tinh"
        progress(5, f"Đã phân tích {len(events)} nhịp cảnh ({target_lang}). Bắt đầu tạo giọng đọc...")

        durations, lip_syncs, audio_map = AE.synthesize_event_voices(
            events=events,
            work_dir=work_dir,
            cache_dir=cache_dir,
            voice_preset=voice_preset,
            cast_voices=cast_voices,
            ffmpeg=ffmpeg,
            on_progress=progress,
            target_lang=target_lang,
        )

        # Reload timeline with exact TTS durations & lip-sync envelopes + localized text & subtitle toggle
        full_durations = durations if max_beats <= 0 else (durations + [0.1] * max(0, len(summary.get("events", [])) - len(durations)))
        full_lips = lip_syncs if max_beats <= 0 else (lip_syncs + [[] for _ in range(max(0, len(summary.get("events", [])) - len(lip_syncs)))])
        tl = page.evaluate(
            """async ({script, durs, lips, styleMode, subStyle, showSub, lang, tr}) => {
                await window.Studio3D.loadScript(script, durs, lips);
                window.Studio3D.setStyleMode(styleMode);
                window.Studio3D.setSubtitleStyle(subStyle);
                window.Studio3D.setShowSubtitles(showSub);
                window.Studio3D.setLanguage(lang, tr);
                return window.Studio3D.getTimelineSummary();
            }""",
            {"script": script, "durs": full_durations, "lips": full_lips, "styleMode": style_mode, "subStyle": subtitle_style, "showSub": show_subtitles, "lang": target_lang, "tr": translation},
        )

        tl_events = tl["events"][: len(events)]
        total_sec = float(tl_events[-1]["t1"]) if tl_events else float(tl["totalDuration"])
        if max_seconds > 0:
            total_sec = min(total_sec, max_seconds)

        sfx_events = [s for s in tl.get("sfxEvents", []) if s.get("t", 0) <= total_sec]
        audio_wav = str(work_dir / "audio.wav")
        progress(48, "Đang trộn giọng đọc, nhạc nền & hiệu ứng âm thanh...")
        AE.mix_full_audio(
            timeline_events=tl_events,
            sfx_events=sfx_events,
            audio_map=audio_map,
            total_duration=total_sec,
            music_style=effective_music,
            music_vol=music_vol,
            out_wav=audio_wav,
        )

        # Capture thumbnail from an iconic frame (~15% into video or first freeze beat)
        thumb_t = min(total_sec * 0.35, next((e["t0"] + e["dur"] * 0.45 for e in tl_events if e.get("timeMode") == "freeze"), min(2.0, total_sec * 0.5)))
        b64_thumb = page.evaluate(
            "(t) => { window.Studio3D.seek(t); return window.Studio3D.grabFrameBase64(0.92); }",
            thumb_t,
        )
        thumb_path = out_dir / "thumb.jpg"
        thumb_path.write_bytes(base64.b64decode(b64_thumb.split(",", 1)[1]))

        # Stream rendered WebGL2 frames directly to FFmpeg
        hinh_mp4 = str(work_dir / "hinh.mp4")
        total_frames = max(1, int(round(total_sec * fps)))
        progress(52, f"Đang quay 3D GPU ({total_frames} khung hình, {total_sec:.1f}s)...")

        ff_proc = subprocess.Popen(
            [
                ffmpeg,
                "-v", "error",
                "-y",
                "-f", "image2pipe",
                "-c:v", "mjpeg",
                "-framerate", str(fps),
                "-i", "-",
                "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                "-colorspace", "bt709",
                "-color_primaries", "bt709",
                "-color_trc", "bt709",
                "-c:v", "libx264",
                "-crf", "20",
                "-preset", "veryfast",
                "-movflags", "+faststart",
                hinh_mp4,
            ],
            stdin=subprocess.PIPE,
        )
        assert ff_proc.stdin is not None

        batch = 6
        for i in range(0, total_frames, batch):
            n_b = min(batch, total_frames - i)
            urls = page.evaluate(
                """({start, count, fps}) => {
                    const out = [];
                    for (let k = 0; k < count; k++) {
                        window.Studio3D.seek((start + k) / fps);
                        out.push(window.Studio3D.grabFrameBase64(0.90));
                    }
                    return out;
                }""",
                {"start": i, "count": n_b, "fps": fps},
            )
            for u_str in urls:
                ff_proc.stdin.write(base64.b64decode(u_str.split(",", 1)[1]))
            done_f = i + n_b
            if done_f % (batch * 4) == 0 or done_f == total_frames:
                pct = 52 + int((done_f / total_frames) * 40)
                progress(pct, f"Đang quay 3D: {done_f}/{total_frames} khung ({(done_f/total_frames)*100:.0f}%)")

        ff_proc.stdin.close()
        rc_vid = ff_proc.wait()
        browser.close()
        if rc_vid != 0:
            raise RuntimeError(f"FFmpeg mã hóa hình lỗi (exit {rc_vid})")
        if page_errors:
            print(f"[render_3d] JS warnings: {page_errors[:5]}", flush=True)

    # Final mux with loudnorm
    progress(94, "Đang ghép hình & tiếng chuẩn MP4...")
    final_mp4 = out_dir / "video.mp4"
    subprocess.run(
        [
            ffmpeg,
            "-v", "error",
            "-y",
            "-i", hinh_mp4,
            "-i", audio_wav,
            "-map", "0:v",
            "-map", "1:a",
            "-c:v", "copy",
            "-af", "loudnorm=I=-15:TP=-1.5",
            "-ar", "44100",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            "-movflags", "+faststart",
            str(final_mp4),
        ],
        check=True,
    )

    elapsed = round(time.time() - t_start, 1)
    info = {
        "title": summary.get("title") or "Video 3D",
        "duration": round(total_sec, 2),
        "width": w,
        "height": h,
        "fps": fps,
        "aspect": aspect,
        "resolution": res,
        "size_mb": round(final_mp4.stat().st_size / (1024 * 1024), 2),
        "elapsed_sec": elapsed,
        "prop_stats": summary.get("propStats", []),
        "social": summary.get("social", {}),
    }
    (out_dir / "info.json").write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")

    # Clean up temporary WAV/video intermediates
    shutil.rmtree(work_dir, ignore_errors=True)
    progress(100, f"Hoàn tất! {final_mp4.name} ({info['size_mb']} MB, {elapsed}s)")


if __name__ == "__main__":
    main()
