# -*- coding: utf-8 -*-
"""3D Story Video Studio — Audio Engine (ElevenLabs/CapCut TTS + Lip-Sync + Procedural SFX & BGM)."""
from __future__ import annotations

import hashlib
import math
import os
import subprocess
import sys
import time
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Callable

import numpy as np
from scipy.io import wavfile
from scipy import signal as sp_signal

ENGINE_DIR = Path(__file__).resolve().parent
ASSETS_AUDIO_DIR = ENGINE_DIR / "assets" / "audio"
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))
import elevenlabs_tts as EL  # noqa: E402

SR = 44100


def _decode_audio_mono(path: str | Path, ffmpeg: str = "ffmpeg") -> np.ndarray:
    """Decode any audio file (.ogg, .mp3, .wav) to mono float32 @ 44.1 kHz."""
    p = str(path)
    if p.lower().endswith(".wav"):
        try:
            return _read_wav_mono(p)
        except Exception:
            pass
    try:
        r = subprocess.run(
            [ffmpeg, "-v", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", str(SR), "pipe:1"],
            capture_output=True,
        )
        if r.returncode == 0 and len(r.stdout) >= 2:
            return np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32) / 32768.0
    except Exception:
        pass
    return np.zeros(0, dtype=np.float32)


def _trim_tts_silence(y: np.ndarray, top_db: float = 45.0, pre_ms: float = 40.0, post_ms: float = 60.0, fade_ms: float = 12.0) -> np.ndarray:
    """Trim leading/trailing silence (stickman-shorts audio_qa: top_db=45, pre=40ms, post=60ms, fade=12ms)."""
    if len(y) < 64:
        return y
    win = max(1, int(0.010 * SR))
    n_win = len(y) // win
    if n_win < 2:
        return y
    frames = y[: n_win * win].reshape(n_win, win)
    f_rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
    peak = float(np.max(f_rms))
    if peak < 1e-6:
        return y
    thresh = peak * (10.0 ** (-top_db / 20.0))
    idx = np.where(f_rms > thresh)[0]
    if len(idx) == 0:
        return y
    pre = int(pre_ms * 0.001 * SR)
    post = int(post_ms * 0.001 * SR)
    i0 = max(0, int(idx[0]) * win - pre)
    i1 = min(len(y), (int(idx[-1]) + 1) * win + post)
    out = y[i0:i1].copy()
    fn = min(len(out) // 4, max(1, int(fade_ms * 0.001 * SR)))
    if fn > 1:
        out[:fn] *= np.linspace(0.0, 1.0, fn, dtype=np.float32)
        out[-fn:] *= np.linspace(1.0, 0.0, fn, dtype=np.float32)
    return out.astype(np.float32)


def _measure_k_lufs(y: np.ndarray) -> float:
    """Approximate BS.1770 K-weighted integrated loudness (LUFS) for mono float32 @ SR."""
    if len(y) < int(0.05 * SR):
        rms = float(np.sqrt(np.mean(y * y) + 1e-12))
        return float(20.0 * math.log10(max(rms, 1e-9)) - 0.691)
    # Stage 1: pre-filter high shelf (+4 dB @ 1681 Hz) + Stage 2: RLB high-pass (38 Hz)
    b1, a1 = _rbj_highshelf(1681.97, 3.9998, 0.7071)
    b2, a2 = sp_signal.butter(2, 38.135 / (SR * 0.5), btype="highpass")
    yk = sp_signal.lfilter(b2, a2, sp_signal.lfilter(b1, a1, y))
    # 400ms gated power blocks
    blk = max(1, int(0.400 * SR))
    hop = max(1, int(0.100 * SR))
    pows = []
    for s in range(0, max(1, len(yk) - blk + 1), hop):
        seg = yk[s : s + blk]
        p = float(np.mean(seg * seg))
        if p > 10.0 ** ((-70.0 + 0.691) / 10.0):
            pows.append(p)
    if not pows:
        p = float(np.mean(yk * yk) + 1e-12)
        return float(-0.691 + 10.0 * math.log10(p))
    abs_mean = float(np.mean(pows))
    rel_thresh = abs_mean * (10.0 ** (-10.0 / 10.0))
    gated = [p for p in pows if p >= rel_thresh] or pows
    return float(-0.691 + 10.0 * math.log10(max(float(np.mean(gated)), 1e-12)))


def _rbj_highshelf(fc: float, gain_db: float, q: float = 0.7071) -> tuple[np.ndarray, np.ndarray]:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    cw = math.cos(w0)
    sw = math.sin(w0)
    alpha = sw / (2.0 * q)
    sa = 2.0 * math.sqrt(A) * alpha
    b0 = A * ((A + 1) + (A - 1) * cw + sa)
    b1 = -2 * A * ((A - 1) + (A + 1) * cw)
    b2 = A * ((A + 1) + (A - 1) * cw - sa)
    a0 = (A + 1) - (A - 1) * cw + sa
    a1 = 2 * ((A - 1) - (A + 1) * cw)
    a2 = (A + 1) - (A - 1) * cw - sa
    return np.array([b0, b1, b2]) / a0, np.array([a0, a1, a2]) / a0


def _rbj_peaking(fc: float, gain_db: float, q: float = 0.7) -> tuple[np.ndarray, np.ndarray]:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    cw = math.cos(w0)
    sw = math.sin(w0)
    alpha = sw / (2.0 * q)
    b0 = 1.0 + alpha * A
    b1 = -2.0 * cw
    b2 = 1.0 - alpha * A
    a0 = 1.0 + alpha / A
    a1 = -2.0 * cw
    a2 = 1.0 - alpha / A
    return np.array([b0, b1, b2]) / a0, np.array([a0, a1, a2]) / a0


def _normalize_to_lufs(y: np.ndarray, target_lufs: float = -14.0, ceiling: float = 0.891) -> np.ndarray:
    """Normalize audio to target LUFS (default -14.0) with -1.0 dBTP (0.891) soft ceiling."""
    if len(y) == 0:
        return y
    cur = _measure_k_lufs(y)
    if not math.isfinite(cur) or cur < -65.0:
        return y
    gain = 10.0 ** ((target_lufs - cur) / 20.0)
    gain = min(12.0, max(0.08, gain))
    out = y * gain
    out = np.tanh(out / ceiling) * ceiling
    return out.astype(np.float32)


def _filter_sfx_harshness(y: np.ndarray) -> np.ndarray:
    """Attenuate harsh 3–6 kHz energy if Welch PSD ratio vs 0.2–3 kHz exceeds -6 dB (audio_qa.py)."""
    if len(y) < 1024:
        return y
    freqs, psd = sp_signal.welch(y, fs=SR, nperseg=min(2048, len(y)))
    mid_mask = (freqs >= 200.0) & (freqs <= 3000.0)
    hi_mask = (freqs >= 3000.0) & (freqs <= 6000.0)
    e_mid = float(np.sum(psd[mid_mask]) + 1e-18)
    e_hi = float(np.sum(psd[hi_mask]) + 1e-18)
    r_db = 10.0 * math.log10(e_hi / e_mid)
    if r_db > -6.0:
        cut_db = -min(12.0, max(5.5, r_db + 8.0))
        b, a = _rbj_peaking(4240.0, cut_db, q=0.7)
        y = sp_signal.lfilter(b, a, y).astype(np.float32)
    return y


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
            return ("capcut:vi:BV074_streaming", 0.94 if any(k in s_low for k in ("mẹ", "me", "bà", "cô")) else 1.02)
        if any(k in s_low for k in ("thầy", "thay")):
            return "capcut:vi:BV075_streaming", 0.88
        if any(k in s_low for k in ("long",)):
            return "capcut:vi:BV075_streaming", 0.92
        if any(k in s_low for k in ("bố", "bo", "cha")):
            return "capcut:vi:BV075_streaming", 0.86
        if any(k in s_low for k in ("cướp", "cuop", "trộm")):
            return "capcut:vi:BV075_streaming", 0.84
        if any(k in s_low for k in ("hùng", "hung", "khôi", "khoi")):
            return "capcut:vi:BV075_streaming", 0.95
        if speaker == "Người kể":
            return "capcut:vi:BV075_streaming", 1.0
        return "capcut:vi:BV075_streaming", 1.06
    return preset, 1.0


INDOOR_LOCS = {"phong_ngu", "phong_khach", "lop_hoc", "hanh_lang", "cang_tin", "van_phong", "quan_ca_phe", "trung_tam_thuong_mai", "phong_gym"}


def _normalize_active_speech(y: np.ndarray, target_dbfs: float = -19.0) -> np.ndarray:
    """Normalize speech clip using active-speech frames (rms > peak * 0.12) to -19 dBFS + soft tanh limiter."""
    if len(y) == 0:
        return y
    win = max(1, int(0.025 * SR))
    n_win = len(y) // win
    if n_win > 0:
        frames = y[: n_win * win].reshape(n_win, win)
        f_rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
        f_peak = float(np.max(f_rms))
        active = f_rms[f_rms > f_peak * 0.12]
        cur_rms = float(np.sqrt(np.mean(active * active))) if len(active) else float(np.sqrt(np.mean(y * y)))
    else:
        cur_rms = float(np.sqrt(np.mean(y * y)))
    if cur_rms > 1e-5:
        target_lin = 10.0 ** (target_dbfs / 20.0)
        gain = min(6.0, max(0.15, target_lin / cur_rms))
        y = y * gain
    # Soft tanh peak limiter capped around 0.89
    y = np.tanh(y / 0.89) * 0.89
    return y.astype(np.float32)


def _apply_indoor_early_reflection(y: np.ndarray) -> np.ndarray:
    """Subtle cozy room early reflections (19ms @ 0.07, 37ms @ 0.04) for indoor character dialogue."""
    if len(y) < int(0.04 * SR):
        return y
    out = y.copy()
    d1 = int(0.019 * SR)
    d2 = int(0.037 * SR)
    if d1 < len(out):
        out[d1:] += y[:-d1] * 0.07
    if d2 < len(out):
        out[d2:] += y[:-d2] * 0.04
    return np.clip(out, -0.98, 0.98).astype(np.float32)


def _smooth_envelope(mask: np.ndarray, att_sec: float = 0.18, rel_sec: float = 0.35) -> np.ndarray:
    """Block-rate smooth attack/release envelope for click-free voice-activated BGM ducking."""
    if len(mask) == 0:
        return mask
    step = 256
    n_blk = max(1, (len(mask) + step - 1) // step)
    pad = n_blk * step - len(mask)
    m_pad = np.pad(mask, (0, pad)) if pad else mask
    blk = m_pad.reshape(n_blk, step).max(axis=1)
    att_c = math.exp(-step / max(1.0, att_sec * SR))
    rel_c = math.exp(-step / max(1.0, rel_sec * SR))
    env_blk = np.empty(n_blk, dtype=np.float32)
    cur = float(blk[0])
    for i in range(n_blk):
        tgt = float(blk[i])
        coeff = att_c if tgt > cur else rel_c
        cur = coeff * cur + (1.0 - coeff) * tgt
        env_blk[i] = cur
    return np.repeat(env_blk, step)[: len(mask)]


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

    durations: list[float] = [0.0] * len(events)
    lip_syncs: list[list[float]] = [[] for _ in events]
    audio_map: dict[int, np.ndarray] = {}

    spoken_indices = [i for i, e in enumerate(events) if e.get("type") in ("narrate", "dialogue", "thought")]
    total_spoken = max(1, len(spoken_indices))
    done_spoken = 0

    for i, ev in enumerate(events):
        etype = ev.get("type")
        if etype == "silent":
            s_dur = float(ev.get("silentDur") or ev.get("dur") or 2.6)
            durations[i] = round(max(0.8, min(12.0, s_dur)), 3)
        elif etype not in ("narrate", "dialogue", "thought"):
            durations[i] = 2.4 if etype == "chapter" else 4.6

    def _synth_one(i: int) -> tuple[int, str, np.ndarray, float, list[list]]:
        ev = events[i]
        etype = ev.get("type")
        text = str(ev.get("displayText") or ev.get("text") or "").strip()
        speaker = str(ev.get("speaker") or "Người kể").strip()
        voice_id, pitch = _default_voice_for_speaker(speaker, voice_preset, cast_voices or {}, target_lang=target_lang)
        rate = 1.08 if etype == "narrate" else 1.02

        ck = hashlib.sha256(f"{target_lang}|{voice_id}|{rate:.2f}|{pitch:.2f}|{text}".encode("utf-8")).hexdigest()[:22]
        raw_wav = str(cache_dir / f"{ck}_raw.wav")
        final_wav = str(work_dir / f"ev_{i:04d}.wav")

        try:
            if not os.path.isfile(raw_wav) or os.path.getsize(raw_wav) < 500:
                last_tts_err = None
                for tts_try in range(2):
                    try:
                        EL.synthesize_to_wav(
                            text,
                            voice_id,
                            raw_wav,
                            rate=rate,
                            lang=target_lang if target_lang != "vi" else "",
                            ffmpeg=ffmpeg,
                            cache_dir=str(cache_dir / "mp3"),
                        )
                        last_tts_err = None
                        break
                    except Exception as t_exc:
                        last_tts_err = t_exc
                        if tts_try == 0:
                            time.sleep(2.5)
                if last_tts_err is not None:
                    raise last_tts_err
            src = _pitch_shift_wav(raw_wav, final_wav, pitch, ffmpeg)
            y = _read_wav_mono(src)
            if len(y) == 0:
                raise RuntimeError("Empty WAV")
        except Exception as exc:
            print(f"[audio] TTS warn ev {i} ({speaker}): {exc}", flush=True)
            dur_est = max(1.6, len(text.split()) * 0.30)
            y = np.zeros(int(dur_est * SR), dtype=np.float32)

        y = _trim_tts_silence(y, top_db=45.0, pre_ms=40.0, post_ms=60.0, fade_ms=12.0)
        y = _normalize_active_speech(y, -19.0)
        if etype == "dialogue" and speaker != "Người kể" and str(ev.get("location") or "") in INDOOR_LOCS:
            y = _apply_indoor_early_reflection(y)
        return i, speaker, y, round(len(y) / SR, 3), _extract_lip_sync(y)

    # Bounded parallel TTS synthesis (2 workers avoids simultaneous CapCut cooldown bursts)
    with ThreadPoolExecutor(max_workers=2) as pool:
        for i, speaker, y, dur_s, lip_s in pool.map(_synth_one, spoken_indices):
            if check_control is not None:
                check_control()
            audio_map[i] = y
            durations[i] = dur_s
            lip_syncs[i] = lip_s
            done_spoken += 1
            if on_progress and (done_spoken % 4 == 0 or done_spoken == total_spoken):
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


REAL_SFX_FILES = {
    "camera_shutter": "camera_shutter.ogg",
    "candy_scatter": "candy_scatter.ogg",
    "glass_clink": "glass_clink.ogg",
    "glass_crash": "glass_crash.ogg",
    "glass_shatter": "glass_crash.ogg",
    "howling_wind": "howling_wind.ogg",
    "ocean_waves": "ocean_waves.ogg",
    "stamp": "stamp_thud.ogg",
    "stamp_thud": "stamp_thud.ogg",
    "car_engine": "truck_engine.ogg",
    "truck_engine": "truck_engine.ogg",
    "wood_crack": "wood_crack.ogg",
    "crack": "wood_crack.ogg",
    "wood_creak": "wood_creak.ogg",
}


def _make_sfx(name: str, ffmpeg: str = "ffmpeg") -> np.ndarray:
    # Prefer real CC foley OGG assets from engine/assets/audio/sfx/ when available!
    rel = REAL_SFX_FILES.get(name)
    if rel:
        p = ASSETS_AUDIO_DIR / "sfx" / rel
        if p.is_file():
            y = _decode_audio_mono(p, ffmpeg=ffmpeg)
            if len(y) > 64:
                y = _filter_sfx_harshness(y)
                pk = float(np.max(np.abs(y))) + 1e-9
                return (y / pk * 0.85).astype(np.float32)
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
    # --- 9 Zero-Copyright Procedural SFX (v4.0.0, inspired by tao-sfx.mjs) ---
    if name == "pop":
        n = int(0.11 * SR)
        t = np.arange(n) / SR
        freq = 320.0 * np.exp(-t * 24.0) + 140.0
        sig = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 28.0) * 0.58
        return (sig * _env(n, 0.003, 0.02)).astype(np.float32)
    if name == "whoosh_small":
        n = int(0.22 * SR)
        t = np.arange(n) / SR
        noise = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(10) / 10, mode="same")
        win = np.sin(np.pi * t / 0.22) ** 1.5
        return (noise * win * 0.36).astype(np.float32)
    if name == "tick":
        n = int(0.055 * SR)
        t = np.arange(n) / SR
        sig = (np.sin(2 * np.pi * 1650 * t) * 0.5 + np.sin(2 * np.pi * 3100 * t) * 0.22) * np.exp(-t * 85.0)
        return (sig * 0.48).astype(np.float32)
    if name == "stamp":
        n = int(0.24 * SR)
        t = np.arange(n) / SR
        thud = np.sin(2 * np.pi * np.cumsum(140.0 * np.exp(-t * 26.0) + 46.0) / SR) * np.exp(-t * 16.0) * 0.72
        slap = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(6) / 6, mode="same") * np.exp(-t * 42.0) * 0.42
        return (thud + slap).astype(np.float32)
    if name == "riser":
        n = int(1.4 * SR)
        t = np.arange(n) / SR
        f = 110.0 * (4.2 ** (t / 1.4))
        tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.24
        air = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(16) / 16, mode="same") * 0.26
        ramp = (t / 1.4) ** 2.0
        return ((tone + air) * ramp * _env(n, 0.05, 0.08)).astype(np.float32)
    if name == "tape_stop":
        n = int(0.62 * SR)
        t = np.arange(n) / SR
        f = 520.0 * np.exp(-t * 5.2) + 28.0
        sig = (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.52 + np.sin(4 * np.pi * np.cumsum(f) / SR) * 0.16)
        return (sig * np.exp(-t * 2.2) * _env(n, 0.005, 0.12)).astype(np.float32)
    if name == "tape_rewind":
        n = int(0.82 * SR)
        t = np.arange(n) / SR
        f = 190.0 + 780.0 * (t / 0.82) ** 1.6
        warble = 0.65 + 0.35 * np.sin(2 * np.pi * 19.0 * t)
        sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * warble * 0.36
        hiss = rng.standard_normal(n).astype(np.float32) * 0.09
        return ((sig + hiss) * _env(n, 0.02, 0.14)).astype(np.float32)
    if name == "footstep_wood":
        n = int(0.11 * SR)
        t = np.arange(n) / SR
        knock = np.sin(2 * np.pi * np.cumsum(195.0 * np.exp(-t * 36.0) + 68.0) / SR) * np.exp(-t * 34.0) * 0.58
        grain = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(8) / 8, mode="same") * np.exp(-t * 48.0) * 0.25
        return (knock + grain).astype(np.float32)
    if name == "camera_shutter":
        n = int(0.18 * SR)
        t = np.arange(n) / SR
        c1 = rng.standard_normal(n).astype(np.float32) * np.exp(-((t - 0.025) ** 2) / 0.00018) * 0.65
        c2 = rng.standard_normal(n).astype(np.float32) * np.exp(-((t - 0.095) ** 2) / 0.00025) * 0.50
        ring = np.sin(2 * np.pi * 1850 * t) * np.exp(-((t - 0.03) ** 2) / 0.0008) * 0.16
        return (c1 + c2 + ring).astype(np.float32)
    # --- v8.0.0 System Panel & Action SFX (ting, alarm_beep, boom, coc, crowd_laugh, crowd_cheer) ---
    if name == "ting":
        n = int(0.55 * SR)
        t = np.arange(n) / SR
        c1 = np.sin(2 * np.pi * 1568 * t) * np.exp(-t * 6.5) * 0.45
        c2 = np.sin(2 * np.pi * 2349 * t) * np.exp(-t * 8.0) * 0.32
        c3 = np.sin(2 * np.pi * 3136 * t) * np.exp(-t * 11.0) * 0.16
        return ((c1 + c2 + c3) * _env(n, 0.004, 0.12)).astype(np.float32)
    if name == "alarm_beep":
        n = int(0.42 * SR)
        t = np.arange(n) / SR
        pulse = ((t < 0.15) | (t > 0.22)).astype(np.float32)
        sig = (np.sin(2 * np.pi * 880 * t) * 0.48 + np.sin(2 * np.pi * 660 * t) * 0.24) * pulse
        return (sig * _env(n, 0.006, 0.04)).astype(np.float32)
    if name == "boom":
        n = int(0.75 * SR)
        t = np.arange(n) / SR
        sub = np.sin(2 * np.pi * np.cumsum(115 * np.exp(-t * 4.5) + 32) / SR) * np.exp(-t * 3.2) * 0.85
        air = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(14) / 14, mode="same") * np.exp(-t * 4.5) * 0.55
        return ((sub + air) * _env(n, 0.004, 0.20)).astype(np.float32)
    if name == "coc":
        n = int(0.14 * SR)
        t = np.arange(n) / SR
        knock = np.sin(2 * np.pi * np.cumsum(480 * np.exp(-t * 32) + 180) / SR) * np.exp(-t * 28) * 0.72
        return knock.astype(np.float32)
    if name in ("crowd_laugh", "crowd_cheer"):
        n = int(1.6 * SR)
        t = np.arange(n) / SR
        burst = np.convolve(rng.standard_normal(n).astype(np.float32), np.ones(10) / 10, mode="same")
        mod_f = 6.5 if name == "crowd_laugh" else 4.2
        mod = 0.35 + 0.65 * np.abs(np.sin(2 * np.pi * mod_f * t))
        return (burst * mod * _env(n, 0.12, 0.4) * 0.26).astype(np.float32)
    return np.zeros(int(0.1 * SR), dtype=np.float32)


def _make_bgm(style: str, total_sec: float, ffmpeg: str = "ffmpeg") -> np.ndarray:
    n = int(math.ceil(total_sec * SR))
    if style == "tat" or n <= 0:
        return np.zeros(n, dtype=np.float32)
    # Prefer real CC acoustic BGM OGG assets (Covert Affair / Dark Times) for stickman-shorts parity!
    bgm_map = {
        "bi_an": "covert_affair.ogg",
        "nhe": "covert_affair.ogg",
        "tram": "covert_affair.ogg",
        "kich_tinh": "dark_times.ogg",
        "dark_twist": "dark_times.ogg",
    }
    ogg_name = bgm_map.get(style)
    if ogg_name:
        p = ASSETS_AUDIO_DIR / "bgm" / ogg_name
        if p.is_file():
            y = _decode_audio_mono(p, ffmpeg=ffmpeg)
            if len(y) > SR:
                # Loop seamlessly with 0.8s crossfade if video exceeds asset length
                if len(y) < n:
                    xf = min(int(0.8 * SR), len(y) // 4)
                    out = np.zeros(n, dtype=np.float32)
                    pos = 0
                    while pos < n:
                        chunk = y.copy()
                        end = min(n, pos + len(chunk))
                        take = end - pos
                        if pos > 0 and xf > 0 and take > xf:
                            fade_in = np.linspace(0.0, 1.0, xf, dtype=np.float32)
                            out[pos : pos + xf] *= (1.0 - fade_in)
                            chunk[:xf] *= fade_in
                        out[pos:end] += chunk[:take]
                        pos += max(1, len(chunk) - xf)
                    y = out
                else:
                    y = y[:n]
                return _normalize_to_lufs(y, target_lufs=-14.0, ceiling=0.891)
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

    # Augment explicit sfx_events with subtle auto-SFX for emotions, props & time modes
    auto_fx: list[dict] = list(sfx_events)
    prev_oh: dict = {}
    prev_mode = "normal"
    for ev in timeline_events:
        t0 = float(ev.get("t0", 0.0))
        emo = str(ev.get("emotion") or "")
        tmode = str(ev.get("timeMode") or "normal")
        pose = str(ev.get("inferredPose") or "")
        loc = str(ev.get("location") or "")
        if pose == "swipe_bowl":
            auto_fx.append({"sfx": "glass_clink", "t": t0 + 0.08, "gain": 0.72})
            auto_fx.append({"sfx": "candy_scatter", "t": t0 + 0.25, "gain": 0.85})
        elif pose == "flash_photo":
            auto_fx.append({"sfx": "camera_shutter", "t": t0 + 0.12, "gain": 0.80})
        if loc == "cang_bien" and ev.get("index", 0) == 0:
            auto_fx.append({"sfx": "ocean_waves", "t": t0, "gain": 0.22})
        if emo in ("soc", "hoang"):
            auto_fx.append({"sfx": "pop", "t": t0, "gain": 0.28})
        elif emo == "het":
            auto_fx.append({"sfx": "whoosh_small", "t": t0, "gain": 0.28})
        oh = ev.get("overheadNumbers") or {}
        if isinstance(oh, dict):
            for k, v in oh.items():
                if prev_oh.get(k) != v and v not in ("", None):
                    auto_fx.append({"sfx": "tick", "t": t0 + 0.04, "gain": 0.26})
                    break
            prev_oh = dict(oh)
        if tmode == "freeze" and prev_mode != "freeze":
            auto_fx.append({"sfx": "tape_stop", "t": t0, "gain": 0.34})
        elif tmode == "rewind" and prev_mode != "rewind":
            auto_fx.append({"sfx": "tape_rewind", "t": t0, "gain": 0.34})
        prev_mode = tmode

    # Normalize voice track to -14.0 LUFS broadcast target!
    if float(np.max(np.abs(vo))) > 1e-5:
        vo = _normalize_to_lufs(vo, target_lufs=-14.0, ceiling=0.891)

    fx = np.zeros(n, dtype=np.float32)
    sfx_cache: dict[str, np.ndarray] = {}
    for s in auto_fx:
        sname = s.get("sfx", "")
        if not sname:
            continue
        if sname not in sfx_cache:
            sfx_cache[sname] = _filter_sfx_harshness(_make_sfx(sname))
        clip = sfx_cache[sname]
        gain = float(s.get("gain", 0.65))
        i0 = max(0, int(s.get("t", 0.0) * SR))
        end = min(n, i0 + len(clip))
        if end > i0:
            fx[i0:end] += clip[: end - i0] * gain
    # SFX target: ~-12 dB below Voice (-26 LUFS equivalent -> 0.251 linear relative gain!)
    if float(np.max(np.abs(fx))) > 1e-5:
        fx = np.clip(fx * 0.26, -0.60, 0.60)

    bgm = _make_bgm(music_style, n / SR)[:n]
    # BGM target: 18–22 dB below Voice (~-34 LUFS when ducked -3.8 dB under speech!) + 0.26s pre-twist mute
    smooth_speech = _smooth_envelope(speech_mask, att_sec=0.14, rel_sec=0.35)
    smooth_freeze = _smooth_envelope(freeze_mask, att_sec=0.10, rel_sec=0.22)
    pre_twist = np.zeros(n, dtype=np.float32)
    for ev in timeline_events:
        if ev.get("impact") or ev.get("shockwave"):
            t0 = float(ev.get("t0", 0.0))
            m0 = max(0, int((t0 - 0.26) * SR))
            m1 = min(n, int((t0 + 0.02) * SR))
            if m1 > m0:
                pre_twist[m0:m1] = 1.0
    smooth_twist = _smooth_envelope(pre_twist, att_sec=0.04, rel_sec=0.18)

    duck_db = -3.8 * smooth_speech
    duck = 10.0 ** (duck_db / 20.0)
    silence_freeze = 1.0 - 0.90 * smooth_freeze
    twist_mute = 1.0 - 0.85 * smooth_twist
    vol_scale = max(0.0, min(1.0, music_vol / 100.0))
    # Nominal music_vol ~ 55 -> ~ -20 dB below voice (0.10x @ 55%)!
    bgm_gain = vol_scale * 0.19
    bgm = bgm * duck * silence_freeze * twist_mute * bgm_gain

    # Fade out last 1.2s + master ceiling -1.0 dBTP (0.891)
    mix = vo + fx + bgm
    fade_n = min(n // 4, int(1.2 * SR))
    if fade_n > 0:
        mix[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

    # Final true-peak ceiling -1.0 dBTP (0.891)
    mix = np.tanh(mix / 0.891) * 0.891
    pk = float(np.max(np.abs(mix))) + 1e-9
    if pk > 0.891:
        mix = mix * (0.891 / pk)
    pcm = (np.clip(mix, -0.891, 0.891) * 32767.0).astype(np.int16)
    wavfile.write(out_wav, SR, pcm)
    return out_wav
