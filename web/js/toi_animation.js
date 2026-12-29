// Module 4 — TOI-Style Cartoon Animation Curves & Asynchronous 3-Layer Idle System (v3.0.0)
// Enforces snappy overshoot easing cubic-bezier(0.34, 1.56, 0.64, 1), 100ms anticipation & hold,
// 2–4 frame secondary lag, and asynchronous breathing + blinking + audio-synced micro head-bob.

export function clamp01(x) {
  return Math.max(0, Math.min(1, Number(x) || 0));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

// Exact cubic-bezier(x1, y1, x2, y2) solver via Newton-Raphson (5 iterations + clamp fallback)
export function cubicBezier(t, x1, y1, x2, y2) {
  const x = clamp01(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  let s = x;
  for (let i = 0; i < 6; i++) {
    const sx = ((ax * s + bx) * s + cx) * s - x;
    const dx = (3 * ax * s + 2 * bx) * s + cx;
    if (Math.abs(dx) < 1e-6) break;
    s = clamp01(s - sx / dx);
  }
  return ((ay * s + by) * s + cy) * s;
}

// Signature TOI snappy cartoon overshoot curve: cubic-bezier(0.34, 1.56, 0.64, 1)
export function snappyOvershoot(t) {
  return cubicBezier(t, 0.34, 1.56, 0.64, 1.0);
}

// 100ms anticipation dip (-0.085) -> snappy overshoot pop -> clean readable hold
export function anticipationCurve(u, antFrac = 0.11, moveEnd = 0.44) {
  const x = clamp01(u);
  if (x < antFrac) {
    const k = x / Math.max(1e-4, antFrac);
    return -0.085 * Math.sin(k * Math.PI);
  }
  if (x < moveEnd) {
    const k = (x - antFrac) / Math.max(1e-4, moveEnd - antFrac);
    return snappyOvershoot(k);
  }
  return 1.0;
}

// Deterministic per-character seed hash
export function charHashSeed(name) {
  const s = String(name || "char");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 997) * 0.137;
}

// Staggered secondary motion lag (default 0.085s ≈ 2.5 frames @ 30fps)
export function laggedTime(t, lagSec = 0.085) {
  return Math.max(0, t - lagSec);
}

// Asynchronous 3-layer IdleBehavior attached to EVERY character in frame:
//  1) Subtle breathing (torso Y scale 1.00 -> 1.022, ~2.5s period)
//  2) Random-feel natural blink every 2.6s–4.8s lasting 120ms (0.12s)
//  3) Audio-synced micro head & shoulder bob when speaking
export function computeIdleLayer(charSeed, t, lipOpen = 0, isSpeaking = false, frozen = false) {
  if (frozen) {
    return {
      breathScaleY: 1.0,
      breathScaleX: 1.0,
      blink: false,
      headBobPitch: 0,
      headDriftYaw: 0,
      shoulderBobY: 0,
      swayYaw: 0,
      secondaryLagArm: 0,
    };
  }
  const breathFreq = 2.42 + (charSeed % 0.42); // ~2.4–2.6s cycle
  const breathWave = 0.5 + 0.5 * Math.sin(t * breathFreq + charSeed * 2.1);
  const breathScaleY = 1.0 + breathWave * 0.022;
  const breathScaleX = 1.0 - breathWave * 0.009;

  // Deterministic 2.6–4.8s blink interval, 120ms duration
  const period = 2.6 + ((charSeed * 7.3) % 2.2);
  const phase = ((t + charSeed * 1.9) % period + period) % period;
  const blink = phase > period - 0.12;

  const spk = isSpeaking ? clamp01(lipOpen) : 0;
  const headBobPitch = spk * 0.075 + Math.sin(t * 1.5 + charSeed * 3.1) * 0.018;
  const headDriftYaw = Math.sin(t * 0.92 + charSeed * 1.7) * 0.032;
  const shoulderBobY = spk * 0.018 + breathWave * 0.012;
  const swayYaw = Math.sin(t * 1.12 + charSeed * 2.7) * 0.026;
  const secondaryLagArm = Math.sin(laggedTime(t, 0.085) * breathFreq + charSeed * 2.1) * 0.028;

  return {
    breathScaleY,
    breathScaleX,
    blink,
    headBobPitch,
    headDriftYaw,
    shoulderBobY,
    swayYaw,
    secondaryLagArm,
  };
}
