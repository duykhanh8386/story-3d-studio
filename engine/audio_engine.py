# -*- coding: utf-8 -*-
"""3D Story Video Studio — Audio Engine (ElevenLabs/CapCut TTS + Lip-Sync + Procedural SFX & BGM)."""
from __future__ import annotations

import hashlib
import math
import os
import subprocess
import sys
import wave
from pathlib import Path
from typing import Callable

import numpy as np
from scipy.io import wavfile

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))
import elevenlabs_tts as EL  # noqa: E402

SR = 44100


def _read_wav_mono(path: str) -> np.ndarray:
    with wave.open(path, "rb") as w:
        ch = w.getnchannels()
        sr = w.getframerate()
        raw = w.readframes(w.getnframes())
    y = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        y = y.reshape(-1, ch).mean(axis=1)
    if sr != SR and len(y) > 0:
        n_out = int(round(len(y) * SR / sr))
        y = np.interp(np.linspace(0, len(y) - 1, n_out), np.arange(len(y)), y).astype(np.float32)
    return y


def _pitch_shift_wav(src_wav: str, dst_wav: str, pitch_factor: float, ffmpeg: str) -> str:
    """Apply subtle pitch shift (preserving duration) so shared CapCut voices sound distinct."""
    if abs(pitch_factor - 1.0) < 0.03:
        return src_wav
    atempo = max(0.5, min(2.0, 1.0 / pitch_factor))
    flt = f"asetrate={int(SR * pitch_factor)},aresample={SR},atempo={atempo:.4f}"
    r = subprocess.run(
        [ffmpeg, "-v", "error", "-y", "-i", src_wav, "-af", flt, "-ac", "1", "-ar", str(SR), dst_wav],
        capture_output=True,
    )
    if r.returncode == 0 and os.path.isfile(dst_wav) and os.path.getsize(dst_wav) > 200:
        return dst_wav
    return src_wav


def _extract_lip_sync(y: np.ndarray, fps: int = 30) -> list[list]:
    """Return 30 Hz [rms, viseme_code] pairs for real audio-driven Roblox mouth shapes.
    Viseme codes: 0=closed, 1=aa, 2=ee, 3=oh, 4=fv, 5=shout
    """
    if len(y) == 0:
        return [[0.0, 0]]
    hop = max(1, SR // fps)
    n = len(y) // hop
    if n <= 0:
        return [[0.0, 0]]
    frames = y[: n * hop].reshape(n, hop)
    rms = np.sqrt(np.mean(frames * frames, axis=1))
    peak = float(np.percentile(rms, 95)) + 1e-6
    norm = np.clip(rms / peak, 0.0, 1.0)
    # Zero-crossing rate distinguishes bright vowels/consonants (ee/fv) from open/round vowels (aa/oh)
    zcr = np.mean(np.abs(np.diff(np.signbit(frames), axis=1)), axis=1)
    out = []
    for i in range(n):
        a = float(norm[i])
        z = float(zcr[i])
        if a < 0.09:
            v = 0  # closed
        elif a > 0.78 and z < 0.14:
            v = 5  # shout / wide open
        elif z > 0.22:
            v = 4  # fv / fricative
        elif z > 0.13:
            v = 2  # ee / bright vowel
        elif a > 0.42:
            v = 1  # aa / open vowel
        else:
            v = 3  # oh / rounded vowel
        out.append([round(a, 2), v])
    return out


def _default_voice_for_speaker(speaker: str, preset: str, cast_map: dict[str, str], target_lang: str = "vi") -> tuple[str, float]:
    """Return (voice_id, pitch_factor) for a given speaker name & target language."""
    if speaker in cast_map and cast_map[speaker]:
        return cast_map[speaker], 1.0
    s_low = speaker.lower()
    is_female = any(k in s_low for k in ("linh", "nữ", "me", "mẹ", "bà", "cô"))
    if target_lang in ("en", "ko", "ja", "zh") and (not preset or preset.startswith("capcut:vi")):
        lang_defaults = {
            "en": ("elevenlabs:adam:pNInz6obpgDQGcFmaJgB", "elevenlabs:en:EXAVITQu4vr4xnSDxMaL"),
            "ko": ("elevenlabs:ko:ZJCNdZEjYwkOElxugmW2", "elevenlabs:ko:AW5wrnG1jVizOYY7R1Oo"),
            "ja": ("elevenlabs:ja:3JDquces8E8bkmvbh6Bc", "elevenlabs:ja:j210dv0vWm7fNnyQpbA"),
            "zh": ("elevenlabs:zh:bhJUNIXWQQ94l8eI2VUf", "elevenlabs:zh:ByWUwXA3MMLREYmGHs32"),
        }
        male_v, fem_v = lang_defaults[target_lang]
        return (fem_v if is_female else male_v), 1.0
    if preset.startswith("capcut:vi") or preset == "vi_default" or not preset:
        if is_female:
            return "capcut:vi:BV074_streaming", 1.0
        if any(k in s_low for k in ("bố", "bo", "cha")):
            return "capcut:vi:BV075_streaming", 0.90
        if any(k in s_low for k in ("cướp", "cuop", "trộm")):
            return "capcut:vi:BV075_streaming", 0.85
        if any(k in s_low for k in ("hùng", "hung", "khôi", "khoi")):
            return "capcut:vi:BV075_streaming", 0.95
        if speaker == "Người kể":
            return "capcut:vi:BV075_streaming", 1.0
        return "capcut:vi:BV075_streaming", 1.05
    return preset, 1.0


def synthesize_event_voices(
    events: list[dict],
    work_dir: Path,
    cache_dir: Path,
    voice_preset: str,
    cast_voices: dict[str, str],
    ffmpeg: str,
    on_progress: Callable[[int, str], None] | None = None,
    target_lang: str = "vi",
    check_control: Callable[[], None] | None = None,
) -> tuple[list[float], list[list[float]], dict[int, np.ndarray]]:
    work_dir.mkdir(parents=True, exist_ok=True)
    cache_dir.mkdir(parents=True, exist_ok=True)

    durations: list[float] = []
    lip_syncs: list[list[float]] = []
    audio_map: dict[int, np.ndarray] = {}

    spoken_indices = [i for i, e in enumerate(events) if e.get("type") in ("narrate", "dialogue", "thought")]
    total_spoken = max(1, len(spoken_indices))
    done_spoken = 0

    for i, ev in enumerate(events):
        if check_control is not None:
            check_control()
        etype = ev.get("type")
        if etype == "silent":
            s_dur = float(ev.get("silentDur") or ev.get("dur") or 2.6)
            durations.append(round(max(0.8, min(12.0, s_dur)), 3))
            lip_syncs.append([])
            continue
        if etype not in ("narrate", "dialogue", "thought"):
            durations.append(2.4 if etype == "chapter" else 4.6)
            lip_syncs.append([])
            continue

        text = str(ev.get("displayText") or ev.get("text") or "").strip()
        speaker = str(ev.get("speaker") or "Người kể").strip()
        voice_id, pitch = _default_voice_for_speaker(speaker, voice_preset, cast_voices or {}, target_lang=target_lang)
        rate = 1.08 if etype == "narrate" else 1.02

        ck = hashlib.sha256(f"{target_lang}|{voice_id}|{rate:.2f}|{pitch:.2f}|{text}".encode("utf-8")).hexdigest()[:22]
        raw_wav = str(cache_dir / f"{ck}_raw.wav")
        final_wav = str(work_dir / f"ev_{i:04d}.wav")

        try:
            if not os.path.isfile(raw_wav) or os.path.getsize(raw_wav) < 500:
                EL.synthesize_to_wav(
                    text,
                    voice_id,
                    raw_wav,
                    rate=rate,
                    lang=target_lang if target_lang != "vi" else "",
                    ffmpeg=ffmpeg,
                    cache_dir=str(cache_dir / "mp3"),
                )
            src = _pitch_shift_wav(raw_wav, final_wav, pitch, ffmpeg)
            y = _read_wav_mono(src)
            if len(y) == 0:
                raise RuntimeError("Empty WAV")
        except Exception as exc:
            # Graceful fallback tone/silence so one transient TTS failure never aborts a 10-min render
            print(f"[audio] TTS warn ev {i} ({speaker}): {exc}", flush=True)
            dur_est = max(1.6, len(text.split()) * 0.30)
            y = np.zeros(int(dur_est * SR), dtype=np.float32)

        # Gentle peak normalize per clip
        pk = float(np.max(np.abs(y))) if len(y) else 0.0
        if pk > 1e-4:
            y = (y / pk) * 0.88

        audio_map[i] = y
        durations.append(round(len(y) / SR, 3))
        lip_syncs.append(_extract_lip_sync(y))

        done_spoken += 1
        if on_progress:
            pct = 5 + int((done_spoken / total_spoken) * 40)
            on_progress(pct, f"Tạo giọng ({done_spoken}/{total_spoken}): {speaker}")

    return durations, lip_syncs, audio_map


# -------------------- Procedural SFX Synthesizer --------------------
def _env(n: int, att: float = 0.01, rel: float = 0.25) -> np.ndarray:
    e = np.ones(n, dtype=np.float32)
    a = min(n // 2, max(1, int(att * SR)))
    r = min(n // 2, max(1, int(rel * SR)))
    e[:a] = np.linspace(0, 1, a)
    e[-r:] = np.linspace(1, 0, r)
    return e


def _make_sfx(name: str) -> np.ndarray:
    rng = np.random.default_rng(abs(hash(name)) % (2**31))
    if name == "time_freeze":
        n = int(0.85 * SR)
        t = np.arange(n) / SR
        freq = 160.0 * np.exp(-t * 2.8) + 28.0
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sub = np.sin(phase) * np.exp(-t * 2.2)
        click = np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 55) * 0.25
        return ((sub * 0.8 + click) * _env(n, 0.005, 0.2)).astype(np.float32)
    if name == "time_resume":
        n = int(0.55 * SR)
        t = np.arange(n) / SR
        freq = 180.0 + 980.0 * (t / 0.55) ** 2
        chime = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.35
        snap = rng.standard_normal(n).astype(np.float32) * np.exp(-t * 28) * 0.35
        return ((chime + snap) * _env(n, 0.01, 0.2)).astype(np.float32)
    if name == "time_rewind":
        n = int(1.35 * SR)
        t = np.arange(n) / SR
        freq = 140.0 + 620.0 * (t / 1.35)
        sweep = np.sin(2 * np.pi * np.cumsum(freq) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * t)) * 0.38
        ticks = ((np.sin(2 * np.pi * 16 * t) > 0.94).astype(np.float32)) * rng.standard_normal(n).astype(np.float32) * 0.25
        return ((sweep + ticks) * _env(n, 0.03, 0.25)).astype(np.float32)
    if name == "bomb_beep":
        n = int(0.14 * SR)
        t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 1240 * t) * _env(n, 0.004, 0.03) * 0.42).astype(np.float32)
    if name == "explosion":
        n = int(1.5 * SR)
        t = np.arange(n) / SR
        noise = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(18) / 18, mode="same")
        boom = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 2.5) + 22) / SR)
        return ((noise * np.exp(-t * 2.8) * 0.75 + boom * np.exp(-t * 1.9) * 0.65) * _env(n, 0.004, 0.4)).astype(np.float32)
    if name == "gunshot":
        n = int(0.35 * SR)
        t = np.arange(n) / SR
        noise = rng.standard_normal(n).astype(np.float32) * np.exp(-t * 18) * 0.85
        thump = np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t * 22) + 35) / SR) * np.exp(-t * 16) * 0.65
        return (noise + thump).astype(np.float32)
    if name in ("punch", "fall_crash", "pot_smash"):
        n = int(0.32 * SR)
        t = np.arange(n) / SR
        thud = np.sin(2 * np.pi * np.cumsum(130 * np.exp(-t * 18) + 38) / SR) * np.exp(-t * 12) * 0.75
        cr = rng.standard_normal(n).astype(np.float32) * np.exp(-t * 20) * (0.55 if name != "punch" else 0.25)
        return (thud + cr).astype(np.float32)
    if name in ("throw", "whoosh"):
        n = int(0.35 * SR)
        t = np.arange(n) / SR
        noise = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(14) / 14, mode="same")
        return (noise * np.sin(np.pi * t / 0.35) * 0.48).astype(np.float32)
    if name in ("chapter_hit", "chot_hit"):
        n = int(0.9 * SR)
        t = np.arange(n) / SR
        sub = np.sin(2 * np.pi * np.cumsum(82 * np.exp(-t * 1.8) + 32) / SR) * np.exp(-t * 2.4) * 0.55
        chord = (np.sin(2 * np.pi * 220 * t) + 0.6 * np.sin(2 * np.pi * 330 * t)) * np.exp(-t * 3.0) * 0.14
        return (sub + chord).astype(np.float32)
    if name == "applause":
        n = int(2.2 * SR)
        t = np.arange(n) / SR
        burst = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(10) / 10, mode="same")
        mod = 0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 5.2 * t))
        return (burst * mod * _env(n, 0.15, 0.5) * 0.28).astype(np.float32)
    if name == "car_engine":
        n = int(1.1 * SR)
        t = np.arange(n) / SR
        freq = 92.0 + 185.0 * (t / 1.1) ** 1.3
        saw = (np.sin(2 * np.pi * np.cumsum(freq) / SR) + 0.35 * np.sin(4 * np.pi * np.cumsum(freq) / SR))
        rumble = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(24) / 24, mode="same") * 0.22
        return ((saw * 0.32 + rumble) * _env(n, 0.08, 0.28)).astype(np.float32)
    if name == "splash":
        n = int(0.85 * SR)
        t = np.arange(n) / SR
        noise = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(8) / 8, mode="same")
        return (noise * np.exp(-t * 3.8) * _env(n, 0.01, 0.25) * 0.65).astype(np.float32)
    if name == "match_strike":
        n = int(0.45 * SR)
        t = np.arange(n) / SR
        scratch = rng.standard_normal(n).astype(np.float32) * np.exp(-((t - 0.08) ** 2) / 0.0016) * 0.72
        flare = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(20) / 20, mode="same") * np.exp(-t * 4.5) * 0.45
        return ((scratch + flare) * _env(n, 0.005, 0.15)).astype(np.float32)
    return np.zeros(int(0.1 * SR), dtype=np.float32)


def _make_bgm(style: str, total_sec: float) -> np.ndarray:
    n = int(math.ceil(total_sec * SR))
    if style == "tat" or n <= 0:
        return np.zeros(n, dtype=np.float32)
    t = np.arange(n, dtype=np.float32) / SR
    if style == "kich_tinh":
        # Pulsing cinematic bass + subtle minor arpeggio
        pulse = (0.55 + 0.45 * np.sin(2 * np.pi * 2.0 * t)) ** 2
        bass = np.sin(2 * np.pi * 55.0 * t) * pulse * 0.35 + np.sin(2 * np.pi * 110.0 * t) * pulse * 0.12
        notes = np.array([220.0, 261.63, 293.66, 329.63, 261.63, 220.0, 196.0, 220.0], dtype=np.float32)
        idx = (np.floor(t * 2.0).astype(np.int32)) % len(notes)
        arp_f = notes[idx]
        arp = np.sin(2 * np.pi * np.cumsum(arp_f) / SR) * np.exp(-((t * 2.0) % 1.0) * 5.0) * 0.14
        return (bass + arp).astype(np.float32)
    if style == "tram":
        return (np.sin(2 * np.pi * 65.4 * t) * 0.22 + np.sin(2 * np.pi * 130.8 * t) * 0.10).astype(np.float32)
    # nhe / tuoi
    f_root = 261.63 if style == "tuoi" else 220.0
    pad = (np.sin(2 * np.pi * f_root * 0.5 * t) * 0.20 + np.sin(2 * np.pi * f_root * 0.75 * t) * 0.12)
    return pad.astype(np.float32)


def mix_full_audio(
    timeline_events: list[dict],
    sfx_events: list[dict],
    audio_map: dict[int, np.ndarray],
    total_duration: float,
    music_style: str,
    music_vol: float,
    out_wav: str,
) -> str:
    n = int(math.ceil(total_duration * SR)) + SR // 2
    vo = np.zeros(n, dtype=np.float32)
    speech_mask = np.zeros(n, dtype=np.float32)
    freeze_mask = np.zeros(n, dtype=np.float32)

    for i, ev in enumerate(timeline_events):
        i0 = int(ev["t0"] * SR)
        i1 = min(n, int(ev["t1"] * SR))
        if ev.get("timeMode") == "freeze":
            freeze_mask[i0:i1] = 1.0
        y = audio_map.get(i)
        if y is not None and len(y) > 0:
            end = min(n, i0 + len(y))
            seg = y[: end - i0]
            vo[i0:end] += seg
            speech_mask[i0:end] = 1.0

    fx = np.zeros(n, dtype=np.float32)
    sfx_cache: dict[str, np.ndarray] = {}
    for s in sfx_events:
        sname = s.get("sfx", "")
        if sname not in sfx_cache:
            sfx_cache[sname] = _make_sfx(sname)
        clip = sfx_cache[sname]
        i0 = max(0, int(s.get("t", 0.0) * SR))
        end = min(n, i0 + len(clip))
        if end > i0:
            fx[i0:end] += clip[: end - i0] * 0.65

    bgm = _make_bgm(music_style, n / SR)[:n]
    # Duck music during speech, mute cleanly during Time-Freeze silence!
    duck = 1.0 - 0.58 * speech_mask
    silence_freeze = 1.0 - 0.90 * freeze_mask
    bgm_gain = max(0.0, min(1.0, music_vol / 100.0)) * 0.36
    bgm = bgm * duck * silence_freeze * bgm_gain

    # Fade out last 1.2s
    mix = vo * 1.15 + fx * 0.85 + bgm
    fade_n = min(n // 4, int(1.2 * SR))
    if fade_n > 0:
        mix[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

    mix = np.tanh(mix)
    pk = float(np.max(np.abs(mix))) + 1e-9
    pcm = (mix / pk * 0.92 * 32767.0).astype(np.int16)
    wavfile.write(out_wav, SR, pcm)
    return out_wav
