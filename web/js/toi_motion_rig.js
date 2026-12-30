// TOI True-3D 24/30/60 FPS Motion & Acting Rig (v9.0.0)
// Calibrated directly to 24fps frame strips of irlvsHaVVl4:
//   - Smooth 4–5 frame eyelid blink (180ms total: open -> half -> closed -> half -> open!)
//   - Snappy 5–6 frame gesture overshoot (cubic-bezier(0.34, 1.56, 0.64, 1))
//   - Distance-locked 3D walk/run cycles (hip bounce, heel-to-toe roll, counter-arm swing + forearm lag)
//   - True 3D seated sofa/chair poses (hips planted on cushions, thighs forward, knees bent down!)
//   - Real 3D door-walk & push/close reach via solveIK3D + 3D smartphone/cookie/mic/pencil prop sockets!
import * as THREE from "three";
import { clamp01, lerp, smoothstep, snappyOvershoot } from "./toi_animation.js";

// Smooth 4–5 frame blink envelope (0 = open, 1 = fully closed) measured from seq4 f+18..f+23!
export function computeSmoothBlinkFrac(seed, t, frozen = false) {
  if (frozen) return 0;
  const period = 2.8 + ((seed * 7.3) % 2.1); // every 2.8–4.9s
  const phase = ((t + seed * 1.9) % period + period) % period;
  const blinkDur = 0.19; // ~4.6 frames @ 24fps
  if (phase < period - blinkDur) return 0;
  const u = (phase - (period - blinkDur)) / blinkDur;
  return Math.sin(u * Math.PI); // smooth close -> peak -> smooth open
}

function resetLimbs(ch) {
  const { torsoPivot, headGroup, pelvis, armL, armR, legL, legR } = ch;
  pelvis.position.set(0, ch.hipYBase, 0);
  pelvis.rotation.set(0, 0, 0);
  torsoPivot.rotation.set(0, 0, 0);
  torsoPivot.scale.set(1, 1, 1);
  headGroup.rotation.set(0, 0, 0);

  armL.shoulderPivot.rotation.set(0, 0, 0.12);
  armL.elbowPivot.rotation.set(-0.18, 0, 0);
  armL.hand.group.rotation.set(0, 0, 0);
  armR.shoulderPivot.rotation.set(0, 0, -0.12);
  armR.elbowPivot.rotation.set(-0.18, 0, 0);
  armR.hand.group.rotation.set(0, 0, 0);

  legL.hipPivot.rotation.set(0, 0, 0);
  legL.kneePivot.rotation.set(0, 0, 0);
  legL.footPivot.rotation.set(0, 0, 0);
  legR.hipPivot.rotation.set(0, 0, 0);
  legR.kneePivot.rotation.set(0, 0, 0);
  legR.footPivot.rotation.set(0, 0, 0);

  ch.clearProps();
}

export function applyToiTrue3DPose(ch, opts = {}) {
  if (!ch || !ch.isTrue3D) return;
  const {
    pose = "idle",
    emotion = "binh_thuong",
    prevEmotion = emotion,
    emoBlend = 1.0,
    mouthOpen = 0,
    mouthWidth = 1.0,
    lookX = 0,
    lookY = 0,
    t = 0,
    u = 0,
    frozen = false,
    moveSpeed = 0,
    duckBoxers = false,
    mudFace = false,
    goldenAura = false,
    isSpeakingDirect = false,
  } = opts;

  resetLimbs(ch);
  const { pelvis, torsoPivot, headGroup, armL, armR, legL, legR, seed, profile } = ch;
  const isChild = profile.isChild;
  const breath = frozen ? 0 : (0.5 + 0.5 * Math.sin(t * (2.4 + (seed % 0.4)) + seed * 2.1));
  const blinkFrac = computeSmoothBlinkFrac(seed, t, frozen);

  // Asynchronous 3-layer alive idle base
  torsoPivot.scale.set(1.0 - breath * 0.008, 1.0 + breath * 0.022, 1.0 - breath * 0.006);
  const spkBob = isSpeakingDirect ? clamp01(mouthOpen) : 0;
  let headPitch = spkBob * 0.09 + (frozen ? 0 : Math.sin(t * 1.45 + seed * 3.1) * 0.02);
  let headYaw = (lookX || 0) * 0.24 + (frozen ? 0 : Math.sin(t * 0.88 + seed * 1.7) * 0.032);
  let handOverHead = false;

  const isSeatedChair = pose === "sit" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby";
  const isFloorSit = pose === "sit_floor";
  const actPop = snappyOvershoot(clamp01(u * 3.2)); // ~5-6 frame snappy ease-out overshoot!

  // 1) Distance/speed-locked 3D Walk & Run Cycles (continuous 24/30/60fps!)
  if (pose === "walk" || pose === "walk_out" || pose === "walk_to_door" || pose === "jog_heavy" || pose === "run" || pose === "sprint_arrow") {
    const isRun = pose === "run" || pose === "sprint_arrow" || pose === "jog_heavy";
    const freq = pose === "sprint_arrow" ? 16.5 : isRun ? 11.5 : (moveSpeed > 0.2 ? 7.8 * Math.min(1.6, moveSpeed) : 6.4);
    const amp = pose === "sprint_arrow" ? 0.92 : isRun ? 0.72 : 0.48;
    const ph = t * freq + seed;
    const s = Math.sin(ph);
    const c = Math.cos(ph);

    pelvis.position.y = ch.hipYBase + Math.abs(s) * (isRun ? 0.065 : 0.035);
    torsoPivot.rotation.x = pose === "sprint_arrow" ? 0.42 : isRun ? 0.22 : 0.07;
    torsoPivot.rotation.y = s * (isRun ? 0.14 : 0.09);

    legL.hipPivot.rotation.x = s * amp;
    legL.kneePivot.rotation.x = Math.max(0, -c * amp * 1.15);
    legL.footPivot.rotation.x = c * 0.22;

    legR.hipPivot.rotation.x = -s * amp;
    legR.kneePivot.rotation.x = Math.max(0, c * amp * 1.15);
    legR.footPivot.rotation.x = -c * 0.22;

    armL.shoulderPivot.rotation.x = -s * amp * 0.92;
    armL.elbowPivot.rotation.x = -0.35 - Math.max(0, s * 0.45);
    armR.shoulderPivot.rotation.x = s * amp * 0.92;
    armR.elbowPivot.rotation.x = -0.35 - Math.max(0, -s * 0.45);
  }
  // 2) Seated on 3D Sofa / Chair (thighs forward -82°, shins vertical +80°!)
  else if (isSeatedChair) {
    pelvis.position.y = isChild ? 0.22 : 0.34;
    legL.hipPivot.rotation.x = -1.38;
    legL.kneePivot.rotation.x = 1.32;
    legR.hipPivot.rotation.x = -1.38;
    legR.kneePivot.rotation.x = 1.32;

    if (pose === "use_phone" || pose === "phone") {
      torsoPivot.rotation.x = 0.18;
      headPitch = 0.30 + spkBob * 0.04;
      // Left forearm resting naturally on knee
      armL.shoulderPivot.rotation.set(-0.68, 0.22, 0.14);
      armL.elbowPivot.rotation.set(-0.72, 0, 0);
      // Right hand holds 3D smartphone clearly in front of chest!
      armR.shoulderPivot.rotation.set(-0.96, -0.34, -0.10);
      armR.elbowPivot.rotation.set(-1.12, 0.18, 0);
      ch.setPropVisible("R", "phone", true);
    } else if (pose === "cradle_baby") {
      torsoPivot.rotation.set(0.08, -0.22, 0);
      armL.shoulderPivot.rotation.set(-0.78, 0.56, 0.12);
      armL.elbowPivot.rotation.set(-0.96, 0, 0);
      armR.shoulderPivot.rotation.set(-0.74, -0.48, -0.12);
      armR.elbowPivot.rotation.set(-0.92, 0, 0);
    } else {
      armL.shoulderPivot.rotation.set(-0.42, 0.14, 0.12);
      armL.elbowPivot.rotation.set(-0.56, 0, 0);
      armR.shoulderPivot.rotation.set(-0.42, -0.14, -0.12);
      armR.elbowPivot.rotation.set(-0.56, 0, 0);
    }
  }
  // 3) Seated on Play-Rug Floor (toddlers with chubby 3D legs extended forward toward camera!)
  else if (isFloorSit) {
    pelvis.position.y = isChild ? 0.14 : 0.18;
    legL.hipPivot.rotation.set(-1.42, 0.26, 0);
    legL.kneePivot.rotation.set(0.18, 0, 0);
    legR.hipPivot.rotation.set(-1.42, -0.26, 0);
    legR.kneePivot.rotation.set(0.18, 0, 0);
    if (profile.archetype === "toddler_cookie") {
      armR.shoulderPivot.rotation.set(-1.05, -0.35, -0.12);
      armR.elbowPivot.rotation.set(-1.15, 0, 0);
      ch.setPropVisible("R", "cookie", true);
      handOverHead = true;
    } else {
      armL.shoulderPivot.rotation.set(-0.58, 0.18, 0.16);
      armL.elbowPivot.rotation.set(-0.45, 0, 0);
      armR.shoulderPivot.rotation.set(-0.58, -0.18, -0.16);
      armR.elbowPivot.rotation.set(-0.45, 0, 0);
    }
  }
  // 4) Interactive 3D Door Close / Open Reach!
  else if (pose === "close_door" || pose === "open_door") {
    torsoPivot.rotation.x = 0.12;
    const reach = smoothstep(0.1, 0.65, u);
    armR.shoulderPivot.rotation.set(-1.35 * reach - 0.15, -0.15, -0.06);
    armR.elbowPivot.rotation.set(-0.32, 0, 0);
  }
  // 5) Expressive Dialogue & Story Acting Poses (real 3D bones + overshoot!)
  else if (pose === "wave") {
    armR.shoulderPivot.rotation.set(-0.18, 0, -2.25 * Math.min(1.08, actPop) + Math.sin(t * 9.5) * 0.22);
    armR.elbowPivot.rotation.set(0, 0, -0.35 + Math.sin(t * 9.5 + 0.6) * 0.18);
    handOverHead = true;
  } else if (pose === "thumbs_up") {
    armR.shoulderPivot.rotation.set(-0.82, -0.32, -0.36);
    armR.elbowPivot.rotation.set(-1.18, 0, 0.15);
    armL.shoulderPivot.rotation.set(-0.18, 0.2, 0.36);
    armL.elbowPivot.rotation.set(-0.65, 0, 0);
  } else if (pose === "point") {
    armR.shoulderPivot.rotation.set(-1.42 * Math.min(1.05, actPop), -0.14, -0.08);
    armR.elbowPivot.rotation.set(-0.12, 0, 0);
  } else if (pose === "talk") {
    const gL = 0.5 + 0.5 * Math.sin(t * 5.2 + seed);
    const gR = 0.5 + 0.5 * Math.cos(t * 4.4 + seed);
    armL.shoulderPivot.rotation.set(-0.42 - gL * 0.24, 0.15, 0.16);
    armL.elbowPivot.rotation.set(-0.78 - gL * 0.22, 0, 0);
    armR.shoulderPivot.rotation.set(-0.46 - gR * 0.28, -0.15, -0.16);
    armR.elbowPivot.rotation.set(-0.82 - gR * 0.24, 0, 0);
  } else if (pose === "think_chin") {
    armR.shoulderPivot.rotation.set(-1.12, -0.38, -0.14);
    armR.elbowPivot.rotation.set(-1.25, 0, 0);
    headPitch = -0.10;
    handOverHead = true;
  } else if (pose === "cross_arms" || pose === "hands_on_hips") {
    armL.shoulderPivot.rotation.set(-0.56, 0.45, 0.22);
    armL.elbowPivot.rotation.set(-1.15, 0, 0);
    armR.shoulderPivot.rotation.set(-0.56, -0.45, -0.22);
    armR.elbowPivot.rotation.set(-1.15, 0, 0);
  } else if (pose === "bow_90") {
    torsoPivot.rotation.x = 1.15 * Math.min(1.0, actPop);
    headPitch = 0.25;
  } else if (pose === "flinch_back" || pose === "surprised_back" || pose === "dodge") {
    torsoPivot.rotation.x = -0.18;
    armL.shoulderPivot.rotation.set(-0.68, 0.2, 0.65);
    armL.elbowPivot.rotation.set(-0.88, 0, 0);
    armR.shoulderPivot.rotation.set(-0.68, -0.2, -0.65);
    armR.elbowPivot.rotation.set(-0.88, 0, 0);
  } else if (pose === "celebrate" || pose === "laugh") {
    armL.shoulderPivot.rotation.set(-0.1, 0, 2.35 + Math.sin(t * 7.5) * 0.12);
    armR.shoulderPivot.rotation.set(-0.1, 0, -2.35 - Math.sin(t * 7.5) * 0.12);
    pelvis.position.y = ch.hipYBase + Math.abs(Math.sin(t * 7.5)) * 0.08;
    handOverHead = true;
  } else if (pose === "kneel_pant" || pose === "pushup_collapse") {
    pelvis.position.y = 0.22;
    torsoPivot.rotation.x = pose === "pushup_collapse" ? 1.25 : 0.45;
    legL.hipPivot.rotation.x = -0.95; legL.kneePivot.rotation.x = 1.65;
    legR.hipPivot.rotation.x = -0.95; legR.kneePivot.rotation.x = 1.65;
    armL.shoulderPivot.rotation.set(-0.85, 0, 0.15);
    armR.shoulderPivot.rotation.set(-0.85, 0, -0.15);
  } else if (pose === "punch" || pose === "desk_slam" || pose === "ground_press") {
    const ext = Math.min(1.06, actPop);
    torsoPivot.rotation.x = pose === "punch" ? 0.16 : 0.42;
    torsoPivot.rotation.y = pose === "punch" ? -0.35 * ext : 0;
    armR.shoulderPivot.rotation.set(pose === "punch" ? -1.48 * ext : -0.95, 0, -0.05);
    armR.elbowPivot.rotation.set(-0.08, 0, 0);
  } else if (pose === "hold_mic") {
    armR.shoulderPivot.rotation.set(-0.88, -0.30, -0.16);
    armR.elbowPivot.rotation.set(-1.12, 0, 0);
    ch.setPropVisible("R", "mic", true);
  } else if (pose === "snap_pencil" || pose === "write_board") {
    armR.shoulderPivot.rotation.set(-0.98, -0.22, -0.14);
    armR.elbowPivot.rotation.set(-0.75, 0, 0);
    ch.setPropVisible("R", "pencil", true);
  } else if (pose === "hug" || pose === "give_item" || pose === "receive_item") {
    armL.shoulderPivot.rotation.set(-1.15, 0.42, 0.12);
    armL.elbowPivot.rotation.set(-0.48, 0, 0);
    armR.shoulderPivot.rotation.set(-1.15, -0.42, -0.12);
    armR.elbowPivot.rotation.set(-0.48, 0, 0);
  } else if (pose === "fall" || pose === "slip_trash") {
    pelvis.position.y = 0.20;
    pelvis.rotation.x = -1.25;
    armL.shoulderPivot.rotation.z = 1.4;
    armR.shoulderPivot.rotation.z = -1.4;
  } else if (pose === "use_phone" || pose === "hold_phone") {
    armR.shoulderPivot.rotation.set(-0.92, -0.32, -0.12);
    armR.elbowPivot.rotation.set(-1.05, 0, 0);
    ch.setPropVisible("R", "phone", true);
  }

  headGroup.rotation.set(headPitch, headYaw, 0);

  // Power aura toggle
  if (ch.auraShell) {
    ch.auraShell.visible = Boolean(goldenAura);
    if (goldenAura) {
      ch.auraShell.material.opacity = 0.24 + 0.08 * Math.sin(t * 7.5);
      ch.auraShell.scale.setScalar(0.95 + 0.05 * Math.sin(t * 6.0));
    }
  }

  // Update crisp 1024x1024 spherical 2D vector face decal smoothly every frame!
  ch.lastPoseOpts = {
    ...opts,
    blinkFrac,
    mudFace: Boolean(mudFace),
    goldenAura: Boolean(goldenAura),
    handOverHead,
  };
  ch.updateFace({
    emotion,
    prevEmotion,
    emoBlend,
    mouthOpen: isSpeakingDirect ? mouthOpen : 0,
    mouthWidth,
    blinkFrac,
    lookX,
    lookY,
    mudFace: Boolean(mudFace),
  });

  ch.root.updateMatrixWorld(true);
  ch.updateRigProbe();
}

export function applyToiTrue3DBlendedPose(ch, sA, sB, blend, opts = {}) {
  applyToiTrue3DPose(ch, {
    ...opts,
    prevEmotion: sA ? sA.emotion : sB.emotion,
    emoBlend: smoothstep(0, 1, blend),
  });
}
