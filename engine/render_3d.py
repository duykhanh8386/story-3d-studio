# -*- coding: utf-8 -*-
"""3D Story Video Studio — Deterministic WebGL2 GPU + FFmpeg MP4 Renderer.

Usage:
    python engine/render_3d.py job.json out_dir
"""
from __future__ import annotations

import base64
import json
import os
import re
import shutil
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

from playwright.sync_api import sync_playwright

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))
import audio_engine as AE  # noqa: E402
import translator as TR  # noqa: E402


class RenderCancelled(Exception):
    """Raised when the user cancels an active render job."""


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
    pause_flag = out_dir / "_pause.flag"
    cancel_flag = out_dir / "_cancel.flag"
    pause_flag.unlink(missing_ok=True)
    cancel_flag.unlink(missing_ok=True)

    def check_control() -> None:
        if cancel_flag.exists():
            raise RenderCancelled("Render cancelled by user")
        if pause_flag.exists():
            print("PAUSED ⏸ Đã tạm dừng render — bấm Tiếp tục để chạy tiếp", flush=True)
            while pause_flag.exists():
                if cancel_flag.exists():
                    raise RenderCancelled("Render cancelled while paused")
                time.sleep(0.25)
            print("RESUMED ▶ Đang tiếp tục render…", flush=True)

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
    cam_overrides = job.get("cam_overrides") if isinstance(job.get("cam_overrides"), dict) else {}
    music_style = str(job.get("music") or "")
    music_vol = float(job.get("music_vol", 50))
    max_seconds = float(job.get("max_seconds") or 0)
    max_beats = int(job.get("max_beats") or 0)
    start_beat = int(job.get("start_beat") or 0)  # 1-based inclusive
    end_beat = int(job.get("end_beat") or 0)      # 1-based inclusive
    cache_dir = Path(job.get("tts_cache_dir") or (out_dir.parent.parent / "tts_cache"))

    if aspect == "9:16":
        w, h = (1080, 1920) if res == "1080p" else (720, 1280)
    else:
        w, h = (1920, 1080) if res == "1080p" else (1280, 720)

    ffmpeg = find_ffmpeg()
    progress(2, f"Khởi động engine 3D ({w}x{h} @ {fps}fps)...")
    ff_proc = None
    browser = None
    try:
        check_control()
        with sync_playwright() as p:
            browser = launch_browser(p)
            page = browser.new_page(viewport={"width": w, "height": h})
            page.set_default_timeout(120000)
            page_errors: list[str] = []
            page.on("pageerror", lambda e: page_errors.append(str(e)))

            page.goto(f"{server_url}/render.html", wait_until="networkidle")
            check_control()
            summary = page.evaluate(
                "async ({script, w, h, styleMode, subStyle, showSub, lang}) => { const s = await window.initRender(script, w, h, styleMode, subStyle); window.Studio3D.setShowSubtitles(showSub); window.Studio3D.setLanguage(lang, null); return s; }",
                {"script": script, "w": w, "h": h, "styleMode": style_mode, "subStyle": subtitle_style, "showSub": show_subtitles, "lang": target_lang},
            )

            all_events = summary.get("events", [])
            if not all_events:
                raise RuntimeError("Kịch bản không có cảnh nào để render.")

            s_idx = max(0, start_beat - 1) if start_beat > 0 else 0
            e_idx = min(len(all_events), end_beat) if end_beat > 0 else len(all_events)
            if max_beats > 0:
                e_idx = min(e_idx, s_idx + max_beats)
            if s_idx >= e_idx:
                raise RuntimeError(f"Khoảng cảnh không hợp lệ (start_beat={start_beat}, end_beat={end_beat}, tổng={len(all_events)}).")
            events = all_events[s_idx:e_idx]

            # Auto-translate display text, signs & spoken lines if target_lang != "vi"
            if target_lang != "vi":
                if not translation or translation.get("lang") != target_lang:
                    progress(4, f"Đang dịch toàn bộ lời thoại & chữ trên màn hình sang ({target_lang})...")
                    translation = TR.translate_timeline_texts(
                        events=all_events,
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
            progress(5, f"Đã phân tích {len(events)} nhịp cảnh ({s_idx + 1}..{e_idx}/{len(all_events)}, {target_lang}). Bắt đầu tạo giọng đọc...")

            durations, lip_syncs, audio_map_slice = AE.synthesize_event_voices(
                events=events,
                work_dir=work_dir,
                cache_dir=cache_dir,
                voice_preset=voice_preset,
                cast_voices=cast_voices,
                ffmpeg=ffmpeg,
                on_progress=progress,
                target_lang=target_lang,
                check_control=check_control,
            )

            check_control()
            # Pad prefix/suffix beats with tiny placeholders so cumulative ĐẾM:/CẤP:/TUỔI:/NHÃN: stay intact!
            prefix_n = s_idx
            suffix_n = max(0, len(all_events) - e_idx)
            full_durations = ([0.25] * prefix_n) + durations + ([0.25] * suffix_n)
            full_lips = ([[]] * prefix_n) + lip_syncs + ([[]] * suffix_n)
            tl = page.evaluate(
                """async ({script, durs, lips, styleMode, subStyle, showSub, lang, tr, camOv}) => {
                    await window.Studio3D.loadScript(script, durs, lips);
                    window.Studio3D.setStyleMode(styleMode);
                    window.Studio3D.setSubtitleStyle(subStyle);
                    window.Studio3D.setShowSubtitles(showSub);
                    window.Studio3D.setLanguage(lang, tr);
                    if (camOv) window.Studio3D.setAllCameraOverrides(camOv);
                    return window.Studio3D.getTimelineSummary();
                }""",
                {"script": script, "durs": full_durations, "lips": full_lips, "styleMode": style_mode, "subStyle": subtitle_style, "showSub": show_subtitles, "lang": target_lang, "tr": translation, "camOv": cam_overrides},
            )

            raw_tl_slice = tl["events"][s_idx:e_idx]
            t_offset = float(raw_tl_slice[0]["t0"]) if raw_tl_slice else 0.0
            t_end = float(raw_tl_slice[-1]["t1"]) if raw_tl_slice else float(tl["totalDuration"])
            total_sec = max(0.5, t_end - t_offset)
            if max_seconds > 0:
                total_sec = min(total_sec, max_seconds)

            # Shift sliced timeline events & audio_map keys to local [0..total_sec] for clean shorter cuts!
            tl_events = []
            audio_map = {}
            for local_i, ev in enumerate(raw_tl_slice):
                ev_shifted = {**ev, "t0": round(float(ev["t0"]) - t_offset, 3), "t1": round(float(ev["t1"]) - t_offset, 3)}
                tl_events.append(ev_shifted)
                if local_i in audio_map_slice:
                    audio_map[local_i] = audio_map_slice[local_i]

            sfx_events = [
                {**s, "t": round(float(s.get("t", 0)) - t_offset, 3)}
                for s in tl.get("sfxEvents", [])
                if t_offset - 0.02 <= float(s.get("t", 0)) <= t_offset + total_sec
            ]
            audio_wav = str(work_dir / "audio.wav")
            check_control()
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

            check_control()
            # Capture thumbnail from an iconic frame inside the selected range
            thumb_local_t = min(total_sec * 0.35, next((e["t0"] + e["dur"] * 0.45 for e in tl_events if e.get("timeMode") == "freeze"), min(2.0, total_sec * 0.5)))
            b64_thumb = page.evaluate(
                "(t) => { window.Studio3D.seek(t); return window.Studio3D.grabFrameBase64(0.92); }",
                t_offset + thumb_local_t,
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

            batch = 16
            for i in range(0, total_frames, batch):
                check_control()
                n_b = min(batch, total_frames - i)
                urls = page.evaluate(
                    """({start, count, fps, offset}) => {
                        const out = [];
                        for (let k = 0; k < count; k++) {
                            window.Studio3D.seek(offset + (start + k) / fps);
                            out.push(window.Studio3D.grabFrameBase64(0.90));
                        }
                        return out;
                    }""",
                    {"start": i, "count": n_b, "fps": fps, "offset": t_offset},
                )
                for u_str in urls:
                    ff_proc.stdin.write(base64.b64decode(u_str.split(",", 1)[1]))
                done_f = i + n_b
                if done_f % (batch * 4) == 0 or done_f == total_frames:
                    pct = 52 + int((done_f / total_frames) * 40)
                    progress(pct, f"Đang quay 3D: {done_f}/{total_frames} khung ({(done_f/total_frames)*100:.0f}%)")

            ff_proc.stdin.close()
            rc_vid = ff_proc.wait()
            ff_proc = None
            browser.close()
            browser = None
            if rc_vid != 0:
                raise RuntimeError(f"FFmpeg mã hóa hình lỗi (exit {rc_vid})")
            if page_errors:
                print(f"[render_3d] JS warnings: {page_errors[:5]}", flush=True)

        check_control()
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
    except RenderCancelled:
        if ff_proc is not None:
            try:
                if ff_proc.stdin:
                    ff_proc.stdin.close()
            except Exception:
                pass
            try:
                if ff_proc.poll() is None:
                    ff_proc.terminate()
                    ff_proc.wait(timeout=3)
            except Exception:
                pass
        if browser is not None:
            try:
                browser.close()
            except Exception:
                pass
        shutil.rmtree(work_dir, ignore_errors=True)
        pause_flag.unlink(missing_ok=True)
        cancel_flag.unlink(missing_ok=True)
        print("CANCELLED ⏹ Đã hủy render", flush=True)
        sys.exit(130)
    finally:
        pause_flag.unlink(missing_ok=True)

    # Non-destructive versioned copy inside created_videos/<slug>.mp4 (_2.mp4, _3.mp4...)
    created_dir = out_dir.parent.parent / "created_videos"
    created_dir.mkdir(parents=True, exist_ok=True)
    raw_title = str(summary.get("title") or "stickman_movie")
    slug = unicodedata.normalize("NFKD", raw_title).encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "_", slug).strip("_")[:48] or "stickman_movie"
    dest_mp4 = created_dir / f"{slug}.mp4"
    ver_num = 2
    while dest_mp4.exists():
        dest_mp4 = created_dir / f"{slug}_{ver_num}.mp4"
        ver_num += 1
    try:
        shutil.copy2(final_mp4, dest_mp4)
        versioned_path = str(dest_mp4)
    except Exception:
        versioned_path = str(final_mp4)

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
        "start_beat": s_idx + 1,
        "end_beat": e_idx,
        "versioned_file": versioned_path,
        "prop_stats": summary.get("propStats", []),
        "social": summary.get("social", {}),
    }
    (out_dir / "info.json").write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")

    # Clean up temporary WAV/video intermediates
    shutil.rmtree(work_dir, ignore_errors=True)
    progress(100, f"Hoàn tất! {dest_mp4.name} ({info['size_mb']} MB, {elapsed}s)")


if __name__ == "__main__":
    main()
