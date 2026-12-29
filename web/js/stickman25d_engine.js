// Pure-Code 2.5D Storytime White-Head Stickman Engine (v2.5.0)
// Aesthetic: Sunlit 3D Architectural Worlds + Crisp 2D Indigo-Outlined White-Head Stickman Characters
// Reference: "What If You Earned $1 for Every STEP You Took?" (PLCLZe3Wdm4) + Porch/Hallway Storytime GFX
// - Stepped 15fps ("on-twos") snappy animation clock inside smooth 30fps 3D camera world
// - Tapered 2-bone IK sleeves & trousers with two-tone shadows, creases & ribbed cuffs
// - 6 frame-switched 4-finger white cartoon hand sprites (splay_open, pinch_hold, relaxed_side, fist_clench, point_finger, cup_reach)
// - 8-frame cartoon mouth visemes & expressive big eyes
// - Cute 2D Puppy holding looped red leash, hand-held "$" cash & props, unflipped overhead tags & rolling "$" HUD!
import * as THREE from "three";

const INK = "#1d1259"; // Signature deep royal indigo outline ink
const FONT_STACK = `"Segoe UI", system-ui, "Malgun Gothic", "Yu Gothic", "Meiryo", "Microsoft YaHei", sans-serif`;

function stripKey(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutBack(x) {
  const t = clamp(x);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Analytic 2-bone 2D IK solver for smooth tapered cloth sleeves & trousers
function solveIK2D(ax, ay, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - ax;
  const dy = ty - ay;
  const maxD = Math.max(0.001, l1 + l2 - 0.5);
  const minD = Math.max(0.001, Math.abs(l1 - l2) + 0.5);
  const rawD = Math.hypot(dx, dy) || 0.001;
  const d = clamp(rawD, minD, maxD);
  const ex = ax + (dx / rawD) * d;
  const ey = ay + (dy / rawD) * d;
  const baseAng = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const jAng = baseAng + bendDir * Math.acos(cosA);
  return { jx: ax + Math.cos(jAng) * l1, jy: ay + Math.sin(jAng) * l1, ex, ey };
}

function resolveStickmanStyle(name, roleMeta = {}) {
  const k = stripKey(name);
  const r = stripKey(roleMeta.roleType || "");
  const tag = String(roleMeta.tag || "").trim();

  // Cute pet puppy holding coral-red leash!
  if (r.includes("cho") || r.includes("cun") || r.includes("dog") || r.includes("puppy") || k === "cun" || k === "cho" || k === "dog" || k === "milu") {
    return { species: "puppy", tag, scale: 0.92 };
  }

  // Yellow hoodie best friend with curly puffs hair (matches left character in porch screenshot!)
  if (r.includes("ao vang") || r.includes("toc xoan") || r.includes("curly") || k === "max" || k === "tom" || k === "ban") {
    return {
      species: "human", kind: "zip_hoodie",
      hairStyle: "curly_puffs", hair: "#252236", hairHi: "#49436b",
      shirt: "#f2a61d", shirtDark: "#cc850c", shirtHi: "#ffc64b",
      cord: "#ffffff", pants: "#161b2e", pantsHi: "#283254", shoe: "#f8fafc", shoeAcc: "#f2a61d",
      scale: 0.99, tag,
    };
  }

  // Bully with maroon/cream varsity jacket & brown swept hair (matches hallway screenshot!)
  if (r.includes("dau gau") || r.includes("bully") || k === "hung" || k === "khoi") {
    return {
      species: "human", kind: "varsity",
      hairStyle: "varsity_parted", hair: "#4a2c24", hairHi: "#6d453a",
      shirt: "#8c2428", shirtDark: "#69191c", shirtHi: "#b03237",
      sleeve: "#f3e6ce", sleeveDark: "#dfd0b6",
      cord: "#f3e6ce", pants: "#1e202b", pantsHi: "#32354a", stripe: "#f3e6ce", shoe: "#991b1b", shoeAcc: "#f3e6ce",
      scale: 1.07, tag,
    };
  }

  // Friend with purple open button jacket (hallway screenshot right)
  if (r.includes("ao tim") || k === "tuan") {
    return {
      species: "human", kind: "open_jacket",
      hairStyle: "dark_swept", hair: "#1f182e", hairHi: "#3b3052",
      shirt: "#6c3fa8", shirtDark: "#4e2d7a", shirtHi: "#8b5cf6",
      inner: "#f8fafc", cord: "#f8fafc", pants: "#1c1f2e", pantsHi: "#2f344d", shoe: "#6c3fa8", shoeAcc: "#f8fafc",
      scale: 1.0, tag,
    };
  }

  // Blonde classmate with green/white raglan jacket (hallway screenshot left)
  if (r.includes("ao xanh la") || k === "an") {
    return {
      species: "human", kind: "raglan",
      hairStyle: "blonde_crop", hair: "#d4a24c", hairHi: "#efd07d",
      shirt: "#f8fafc", shirtDark: "#e2e8f0", shirtHi: "#ffffff",
      sleeve: "#1b9e4b", sleeveDark: "#147a3a",
      cord: "#1b9e4b", pants: "#2b3445", pantsHi: "#425069", shoe: "#1b9e4b", shoeAcc: "#f8fafc",
      scale: 0.98, tag,
    };
  }

  // Female character
  if (r.includes("ban nu") || r.includes("nu") || r.includes("gai") || r.includes("me") || k === "linh") {
    return {
      species: "human", kind: "zip_hoodie",
      hairStyle: "long_girl", hair: "#3d2522", hairHi: "#64413c",
      shirt: "#ec4899", shirtDark: "#be185d", shirtHi: "#f472b6",
      cord: "#fbcfe8", pants: "#272347", pantsHi: "#3f3a6e", shoe: "#db2777", shoeAcc: "#f8fafc",
      scale: 0.94, tag,
    };
  }

  // Dad / Adult
  if (r.includes("bo") || r.includes("cha") || k === "bo") {
    return {
      species: "human", kind: "apron",
      hairStyle: "dad_short", hair: "#334155", hairHi: "#556882",
      shirt: "#64748b", shirtDark: "#475569", shirtHi: "#94a3b8",
      apron: "#15803d", cord: "#f8fafc", pants: "#1f2937", pantsHi: "#374151", shoe: "#382c25", shoeAcc: "#f8fafc",
      mustache: true, scale: 1.05, tag,
    };
  }

  // Robber
  if (r.includes("cuop") || r.includes("trom") || k === "cuop") {
    return {
      species: "human", kind: "pullover_hoodie",
      hairStyle: "bald_stickman", hair: "#141418", hairHi: "#27272f",
      shirt: "#272d3d", shirtDark: "#181c26", shirtHi: "#3b4359",
      cord: "#94a3b8", pants: "#11131a", pantsHi: "#222634", shoe: "#18181b", shoeAcc: "#94a3b8",
      mask: true, scale: 1.04, tag,
    };
  }

  // Protagonist: iconic bald white-head stickman in vibrant azure pullover hoodie (matches porch right!)
  if (r.includes("dau trang") || r.includes("stickman") || r.includes("ao xanh") || r.includes("ban nam") || k === "bi" || k === "minh" || k === "leo" || k === "nam") {
    return {
      species: "human", kind: "pullover_hoodie",
      hairStyle: "bald_stickman", hair: "#211b29", hairHi: "#443a54",
      shirt: "#0077ff", shirtDark: "#0055cc", shirtHi: "#2e97ff",
      cord: "#38bdf8", pants: "#161b2e", pantsHi: "#283254", shoe: "#f8fafc", shoeAcc: "#0077ff",
      scale: 0.99, tag,
    };
  }

  // Deterministic palette for any custom script name
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  const presets = [
    { kind: "pullover_hoodie", hairStyle: "bald_stickman", shirt: "#0077ff", shirtDark: "#0055cc", shirtHi: "#2e97ff", cord: "#38bdf8" },
    { kind: "zip_hoodie", hairStyle: "curly_puffs", shirt: "#f2a61d", shirtDark: "#cc850c", shirtHi: "#ffc64b", cord: "#ffffff" },
    { kind: "open_jacket", hairStyle: "dark_swept", shirt: "#6c3fa8", shirtDark: "#4e2d7a", shirtHi: "#8b5cf6", inner: "#f8fafc", cord: "#f8fafc" },
    { kind: "pullover_hoodie", hairStyle: "short_wave", shirt: "#0d9488", shirtDark: "#0f766e", shirtHi: "#2dd4bf", cord: "#ccfbf1" },
  ];
  const base = presets[Math.abs(h) % presets.length];
  return {
    species: "human",
    ...base,
    hair: "#252236", hairHi: "#49436b",
    pants: "#161b2e", pantsHi: "#283254", shoe: "#f8fafc", shoeAcc: base.shirt,
    scale: 0.98, tag,
  };
}

// Tapered filled cloth limb segment with two-tone shadow strip & crisp indigo outline!
function drawTaperedClothSegment(ctx, x1, y1, x2, y2, r1, r2, fill, darkFill, crease = false) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const a1 = Math.atan2(ny, nx);
  const a2 = Math.atan2(-ny, -nx);

  const traceCapsule = () => {
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.arc(x2, y2, r2, a1, a2, false);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.arc(x1, y1, r1, a2, a1, false);
    ctx.closePath();
  };

  ctx.save();
  traceCapsule();
  ctx.fillStyle = fill;
  ctx.fill();

  // Two-tone underside shadow strip (rebuild outer capsule path right after restore!)
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x1 - nx * r1 * 0.15, y1 - ny * r1 * 0.15);
  ctx.lineTo(x2 - nx * r2 * 0.15, y2 - ny * r2 * 0.15);
  ctx.lineTo(x2 - nx * r2 * 1.6, y2 - ny * r2 * 1.6);
  ctx.lineTo(x1 - nx * r1 * 1.6, y1 - ny * r1 * 1.6);
  ctx.closePath();
  ctx.fillStyle = darkFill;
  ctx.fill();
  ctx.restore();

  traceCapsule();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.stroke();

  if (crease) {
    ctx.strokeStyle = "rgba(29,18,89,0.48)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x2 - nx * r2 * 0.4, y2 - ny * r2 * 0.4);
    ctx.lineTo(x2 + nx * r2 * 0.2, y2 + ny * r2 * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

// 6 Frame-Switched 4-Finger White Cartoon Hand Sprites!
function drawStickmanHand(ctx, x, y, ang, handType, flipX = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(flipX, 1);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const drawCap = (fx, fy, fw, fh, rot) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    roundRect(ctx, -fw / 2, -fh / 2, fw, fh, fw / 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  if (handType === "splay_open") {
    // Wide splayed 4-finger white hand + thumb (blue hoodie left hand in reference!)
    drawCap(-10, -10, 9, 21, -0.82); // thumb
    drawCap(-6, -20, 8.5, 22, -0.34);
    drawCap(4, -22, 8.5, 24, 0.04);
    drawCap(13, -18, 8, 21, 0.42);
    ctx.beginPath(); ctx.ellipse(2, -2, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Soft palm shade
    ctx.fillStyle = "#e8e3f6";
    ctx.beginPath(); ctx.ellipse(4, 1, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else if (handType === "pinch_hold") {
    // Curled fingers pinching/holding dollar bill or prop at chest!
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0.1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      drawCap(4 - i * 4, 8 - i * 1.5, 7.5, 11, 0.25);
    }
    drawCap(-8, -6, 8, 13, -0.55);
  } else if (handType === "point_finger") {
    drawCap(13, -12, 7.8, 22, 0.85);
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    drawCap(2, 7, 7, 10, 0.1);
    drawCap(-5, 7, 7, 10, 0.1);
  } else if (handType === "fist_clench") {
    roundRect(ctx, -12, -11, 24, 21, 8);
    ctx.fill(); ctx.stroke();
    for (const fx of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(fx, -4); ctx.lineTo(fx, 8); ctx.stroke();
    }
    drawCap(-9, 1, 9, 14, 0.72);
  } else if (handType === "cup_reach") {
    drawCap(6, -15, 7.5, 18, 0.25);
    drawCap(-2, -16, 7.5, 17, 0.05);
    drawCap(-9, -12, 7.5, 15, -0.32);
    ctx.beginPath(); ctx.ellipse(0, -1, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else {
    // relaxed_side (yellow hoodie hanging hands!)
    drawCap(-9, 10, 7.2, 14, 0.36);
    drawCap(-3, 14, 7.4, 17, 0.12);
    drawCap(4, 14, 7.4, 17, -0.04);
    drawCap(10, 11, 6.8, 14, -0.24);
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export class Stickman25DEngine {
  constructor() {
    this.popups = [];
  }

  _drawBGExtras(ctx, loc, tStep, projectFn, W, H) {
    if (loc === "hanh_lang") {
      // Blue school backpack leaning against lockers (hallway screenshot!)
      const bp = projectFn(-1.85, 0, -2.6);
      if (bp) {
        const s = bp.scale * 0.92;
        ctx.save();
        ctx.translate(bp.x, bp.y);
        ctx.scale(s, s);
        ctx.fillStyle = "rgba(29,18,89,0.22)";
        ctx.beginPath(); ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
        roundRect(ctx, -22, -60, 44, 58, 14);
        ctx.fillStyle = "#1d4ed8"; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
        roundRect(ctx, -16, -28, 32, 22, 7);
        ctx.fillStyle = "#1e3a8a"; ctx.fill(); ctx.stroke();
        roundRect(ctx, -10, -70, 20, 12, 6);
        ctx.fillStyle = "#1e40af"; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      // 2-3 distant background stickman classmates watching
      const bgList = [
        { x: -3.45, z: -2.2, facing: 1, name: "bg_a", roleType: "ao xanh la" },
        { x: 3.55, z: -2.3, facing: -1, name: "bg_b", roleType: "ban nu" },
      ];
      for (const b of bgList) {
        const p = projectFn(b.x, 0, b.z);
        if (!p) continue;
        const st = resolveStickmanStyle(b.name, { roleType: b.roleType });
        this._drawStickmanHuman(ctx, st, p.x, p.y, p.scale * 0.86, b.facing, "idle", "binh_thuong", 0, tStep, 0, "", false);
      }
    }
  }

  _drawPuppy2D(ctx, x, y, scale, tStep) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Contact shadow
    ctx.fillStyle = "rgba(29,18,89,0.24)";
    ctx.beginPath(); ctx.ellipse(0, 2, 32, 8, 0, 0, Math.PI * 2); ctx.fill();

    // Wagging tail
    const wag = Math.sin(tStep * 10) * 0.35;
    ctx.save();
    ctx.translate(20, -28);
    ctx.rotate(-0.45 + wag);
    ctx.fillStyle = "#c98544"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(10, -8, 12, 6, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Body + sitting back legs
    ctx.fillStyle = "#b87439"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -26, 22, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f7e3c6";
    ctx.beginPath(); ctx.ellipse(0, -22, 12, 17, 0, 0, Math.PI * 2); ctx.fill();
    // Front paws
    for (const px of [-11, 11]) {
      roundRect(ctx, px - 6, -24, 12, 24, 5);
      ctx.fillStyle = "#c98544"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f7e3c6";
      ctx.beginPath(); ctx.ellipse(px, 0, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Blue collar
    roundRect(ctx, -16, -50, 32, 9, 4);
    ctx.fillStyle = "#0ea5e9"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(0, -41, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Head
    ctx.save();
    ctx.translate(0, -68 + Math.sin(tStep * 4) * 1.5);
    // Cute ears (one perked, one slightly floppy)
    ctx.fillStyle = "#8c4f20"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-28, -32); ctx.lineTo(-8, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -6); ctx.lineTo(31, -24); ctx.lineTo(10, -16); ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#c98544";
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Cream snout patch
    ctx.fillStyle = "#f7e3c6";
    ctx.beginPath(); ctx.ellipse(0, 8, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    // Big sparkling puppy eyes
    const blink = Math.sin(tStep * 1.1) > 0.96;
    for (const ex of [-10, 10]) {
      if (blink) {
        ctx.beginPath(); ctx.moveTo(ex - 5, -3); ctx.lineTo(ex + 5, -3); ctx.stroke();
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex, -4, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(ex, -4, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex - 2, -6, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Nose
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(0, 3, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    // Looped coral-red walking leash held playfully in mouth!
    ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, 9);
    ctx.bezierCurveTo(-18, 36, -6, 44, 0, 34);
    ctx.bezierCurveTo(6, 44, 18, 36, 4, 9);
    ctx.stroke();
    ctx.strokeStyle = "#e8635a"; ctx.lineWidth = 5.5;
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  _drawCashProp(ctx, x, y, ang = -0.15) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Crisp green "$" bill fan held in hand!
    for (const [ox, oy, rot] of [[-4, 2, -0.14], [0, 0, 0]]) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      roundRect(ctx, -18, -30, 36, 58, 4);
      ctx.fillStyle = "#4fa85b";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.fillStyle = "#d9f99d";
      ctx.beginPath(); ctx.ellipse(0, -2, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#166534";
      ctx.font = `900 18px ${FONT_STACK}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("$", 0, -1);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawPhoneProp(ctx, x, y, ang = 0.1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    roundRect(ctx, -14, -24, 28, 48, 5);
    ctx.fillStyle = "#1e293b"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    roundRect(ctx, -10, -18, 20, 34, 3); ctx.fill();
    ctx.fillStyle = "#22c55e";
    roundRect(ctx, -8, -8, 16, 12, 2); ctx.fill();
    ctx.restore();
  }

  _drawStickmanHair(ctx, st, headR, headMode) {
    if (st.hairStyle === "bald_stickman") return;
    ctx.save();
    ctx.fillStyle = st.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;

    if (st.hairStyle === "curly_puffs") {
      // Iconic 16 overlapping dark-indigo circular curls with crescent inner highlights (matches porch left!)
      const curls = [
        [-42, -26, 15], [-36, -42, 16], [-20, -52, 17], [0, -55, 18], [20, -52, 17],
        [36, -42, 16], [42, -24, 15], [-32, -16, 14], [-14, -34, 16], [4, -36, 17],
        [22, -33, 16], [36, -18, 14], [-4, -46, 16], [-22, -20, 14], [18, -18, 14],
        [-38, -2, 13],
      ];
      for (const [cx, cy, cr] of curls) {
        if (headMode === "threeQuarter" && cx > 30) continue;
        ctx.fillStyle = st.hair;
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = st.hairHi;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(cx, cy, cr * 0.62, Math.PI * 0.9, Math.PI * 1.65); ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
      }
    } else if (st.hairStyle === "varsity_parted") {
      ctx.beginPath();
      ctx.arc(0, -16, headR + 2, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(18, -38, -24, -34);
      ctx.quadraticCurveTo(-headR + 8, -26, -headR, -20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st.hairStyle === "blonde_crop") {
      ctx.beginPath();
      ctx.arc(0, -16, headR + 2, Math.PI * 1.04, Math.PI * 1.96);
      ctx.quadraticCurveTo(8, -36, -headR + 2, -26);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st.hairStyle === "long_girl") {
      ctx.beginPath();
      ctx.arc(0, -12, headR + 5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.lineTo(headR + 8, 28);
      ctx.quadraticCurveTo(headR - 8, 12, headR - 14, -22);
      ctx.quadraticCurveTo(0, -40, -headR + 14, -22);
      ctx.quadraticCurveTo(-headR + 8, 12, -headR - 8, 28);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      // dark_swept / short_wave: sleek swept crown cleanly ABOVE eyebrows!
      ctx.beginPath();
      ctx.arc(0, -14, headR + 3, Math.PI * 1.06, Math.PI * 1.94);
      ctx.quadraticCurveTo(22, -36, -8, -34);
      ctx.quadraticCurveTo(-36, -32, -headR + 2, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  _drawStickmanFace(ctx, st, emotion, mouthOpen, blink, headMode, tStep) {
    const offX = headMode === "profile" ? 18 : headMode === "threeQuarter" ? 10 : 0;
    const eyeSep = headMode === "profile" ? 12 : 16;
    const eyeY = -4;

    // Soft rosy cheek blush
    ctx.fillStyle = "rgba(255, 132, 158, 0.36)";
    ctx.beginPath(); ctx.ellipse(offX - 24, 14, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (headMode !== "profile") {
      ctx.beginPath(); ctx.ellipse(offX + 24, 14, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Thick expressive eyebrows + big dark-indigo cartoon eyes with catchlights
    const drawOneEye = (ex, side) => {
      ctx.save();
      ctx.translate(ex, eyeY);
      if (blink) {
        ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(0, 7, 10, 2); ctx.stroke();
      } else {
        const shock = emotion === "ngac_nhien" || emotion === "lo";
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.ellipse(0, 0, shock ? 10.5 : 9.2, shock ? 14 : 12.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(-3.2, -4.4, shock ? 4.2 : 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(2.5, 3.2, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      // Expressive flat brow above eye
      let dy = -21, ang = 0;
      if (emotion === "gian") { dy = -16; ang = side < 0 ? 0.34 : -0.34; }
      else if (emotion === "lo" || emotion === "khoc") { dy = -20; ang = side < 0 ? -0.30 : 0.30; }
      else if (emotion === "ngac_nhien") { dy = -26; }
      ctx.translate(0, dy);
      ctx.rotate(ang);
      ctx.strokeStyle = INK; ctx.lineWidth = 5.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.restore();
    };

    if (headMode === "profile") {
      drawOneEye(offX + 10, 1);
    } else {
      drawOneEye(offX - eyeSep, -1);
      drawOneEye(offX + eyeSep, 1);
    }

    // 8-Frame Cartoon Mouth Visemes (signature D-mouth with #c79ef0 lavender-pink tongue!)
    ctx.save();
    ctx.translate(offX + (headMode === "profile" ? 4 : 0), 21);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.lineJoin = "round";

    if (mouthOpen > 0.14) {
      const mh = 11 + mouthOpen * 13;
      const mw = 13 + mouthOpen * 7;
      ctx.beginPath();
      ctx.moveTo(-mw, -4);
      ctx.lineTo(mw, -4);
      ctx.quadraticCurveTo(mw, mh, 0, mh);
      ctx.quadraticCurveTo(-mw, mh, -mw, -4);
      ctx.closePath();
      ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "#c79ef0"; // soft lavender-pink tongue!
      ctx.beginPath(); ctx.ellipse(0, mh - 2, mw * 0.62, mh * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-mw, -5, mw * 2, 5.5);
      ctx.restore();
      ctx.stroke();
    } else if (emotion === "gian") {
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, -16, -6, 32, 13, 4);
      ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-16, 0.5); ctx.lineTo(16, 0.5); ctx.stroke();
    } else if (emotion === "ngac_nhien") {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(0, 2, 7.5, 10, 0, 0, Math.PI * 2); ctx.fill();
    } else if (emotion === "lo" || emotion === "khoc") {
      ctx.beginPath(); ctx.moveTo(-11, 5); ctx.quadraticCurveTo(0, -6, 11, 5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-11, -3); ctx.quadraticCurveTo(0, 10, 11, -3); ctx.stroke();
    }
    ctx.restore();
  }

  _drawStickmanHuman(ctx, st, x, y, scale, facing, pose, emotion, mouthOpen, tStep, u, activeProp, showCashDefault) {
    // Frame-snapped 15fps pose cycling for lively conversational Storytime feel!
    let effPose = pose;
    if (pose === "talk") {
      const cycle = Math.floor(tStep / 0.68) % 3;
      effPose = cycle === 0 ? (showCashDefault ? "show_cash" : "talk_open") : cycle === 1 ? "talk_explain" : "talk_point";
    }
    const breath = Math.sin(tStep * 3.0) * 2.5;
    let bodyY = breath, torsoAng = 0, headAng = Math.sin(tStep * 1.6) * 0.04;
    let headMode = facing !== 0 ? "threeQuarter" : "front";
    let handL = [-36, -64], handR = [38, -64];
    let handTypeL = "relaxed_side", handTypeR = "relaxed_side";
    let footL = [-16, 0], footR = [16, 0];
    let showCashHand = activeProp === "tien_do" || effPose === "show_cash";
    let showPhoneHand = activeProp === "dien_thoai";

    if (effPose === "show_cash") {
      // Iconic porch pose: right hand curled pinching green "$" bill at chest, left arm splayed open!
      handR = [20, -138 + Math.sin(tStep * 4) * 3];
      handTypeR = "pinch_hold";
      handL = [-68, -118 + Math.cos(tStep * 4) * 4];
      handTypeL = "splay_open";
      headMode = "front";
      torsoAng = -0.02;
    } else if (effPose === "talk_open" || effPose === "talk_explain") {
      handR = [62, -134 + Math.sin(tStep * 5.2) * 10]; handTypeR = "splay_open";
      handL = [-32, -104 + Math.cos(tStep * 4.4) * 6]; handTypeL = "relaxed_side";
      headMode = "threeQuarter";
    } else if (effPose === "talk_point" || effPose === "point") {
      handR = [72, -142]; handTypeR = "point_finger";
      handL = [-34, -84]; handTypeL = "relaxed_side";
    } else if (effPose === "grab_collar") {
      const sh = Math.sin(tStep * 10) * 3;
      torsoAng = 0.09;
      handR = [72 + sh, -148]; handTypeR = "fist_clench";
      handL = [-34, -82]; handTypeL = "fist_clench";
    } else if (effPose === "pinned") {
      torsoAng = -0.08;
      handL = [-28, -118]; handTypeL = "splay_open";
      handR = [28, -118]; handTypeR = "splay_open";
    } else if (effPose === "walk") {
      const s = Math.sin(tStep * 9.0);
      bodyY = -Math.abs(s) * 9;
      torsoAng = 0.06;
      footL = [s * 34, Math.min(0, -s * 16)];
      footR = [-s * 34, Math.min(0, s * 16)];
      handL = [-s * 34, -86]; handTypeL = "relaxed_side";
      handR = [s * 34, -86]; handTypeR = "relaxed_side";
    } else if (effPose === "run" || effPose === "run_treadmill") {
      const s = Math.sin(tStep * 14.5);
      bodyY = -Math.abs(s) * 14;
      torsoAng = 0.22;
      footL = [s * 42, Math.min(0, -s * 24)];
      footR = [-s * 42, Math.min(0, s * 24)];
      handL = [-s * 38, -124]; handTypeL = "fist_clench";
      handR = [s * 38, -124]; handTypeR = "fist_clench";
      headMode = "threeQuarter";
    } else if (effPose === "exhausted") {
      bodyY = 14 + Math.sin(tStep * 6) * 4;
      torsoAng = 0.34; headAng = 0.22;
      handL = [-22, -62]; handR = [28, -62];
      handTypeL = "splay_open"; handTypeR = "splay_open";
    } else if (effPose === "celebrate" || effPose === "jump_lunge" || effPose === "shout") {
      const arc = Math.abs(Math.sin(tStep * 7.5));
      bodyY = -arc * 24;
      handL = [-54, -220]; handTypeL = "fist_clench";
      handR = [54, -220]; handTypeR = "fist_clench";
    } else if (effPose === "hands_on_hips") {
      handL = [-46, -104]; handTypeL = "fist_clench";
      handR = [46, -104]; handTypeR = "fist_clench";
    } else if (effPose === "shrug") {
      handL = [-62, -138]; handTypeL = "splay_open";
      handR = [62, -138]; handTypeR = "splay_open";
    }

    const totalScale = scale * st.scale;
    ctx.save();
    ctx.translate(x, y + bodyY * totalScale);
    ctx.scale(facing * totalScale, totalScale);

    // Contact shadow on ground
    ctx.fillStyle = "rgba(29,18,89,0.26)";
    ctx.beginPath(); ctx.ellipse(0, 2, 42, 10, 0, 0, Math.PI * 2); ctx.fill();

    // --- Tapered 2-Bone IK Trousers & White Sneakers ---
    const isMoving = effPose === "walk" || effPose === "run" || effPose === "run_treadmill";
    const drawLeg = (hipX, foot, fill, hi) => {
      if (!isMoving) {
        // Clean straight sleek Storytime trousers!
        drawTaperedClothSegment(ctx, hipX, -106, foot[0], foot[1] - 12, 14, 12.5, fill, hi, false);
        ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(hipX + 4, -96); ctx.lineTo(foot[0] + 4, foot[1] - 24); ctx.stroke();
        if (st.stripe) {
          ctx.strokeStyle = st.stripe; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(hipX + 6, -102); ctx.lineTo(foot[0] + 5, foot[1] - 14); ctx.stroke();
        }
        ctx.save();
        ctx.translate(foot[0] + 4, foot[1] - 5);
        roundRect(ctx, -14, -6, 36, 15, 7);
        ctx.fillStyle = st.shoe; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
        ctx.strokeStyle = st.shoeAcc || "#0077ff"; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.restore();
        return;
      }
      const ik = solveIK2D(hipX, -106, foot[0], foot[1] - 12, 49, 48, 1);
      drawTaperedClothSegment(ctx, hipX, -106, ik.jx, ik.jy, 14, 12.5, fill, hi, true);
      drawTaperedClothSegment(ctx, ik.jx, ik.jy, ik.ex, ik.ey, 12.5, 11.5, fill, hi, false);
      if (st.stripe) {
        ctx.strokeStyle = st.stripe; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(hipX + 5, -102); ctx.lineTo(ik.jx + 4, ik.jy); ctx.lineTo(ik.ex + 4, ik.ey); ctx.stroke();
      }
      ctx.save();
      ctx.translate(ik.ex + 4, ik.ey + 6);
      roundRect(ctx, -14, -6, 36, 15, 7);
      ctx.fillStyle = st.shoe; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
      ctx.strokeStyle = st.shoeAcc || "#0077ff"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.restore();
    };
    drawLeg(-16, footL, st.pants, st.pantsHi);
    drawLeg(16, footR, st.pants, st.pantsHi);

    // --- Torso Pivot ---
    ctx.save();
    ctx.translate(0, -104);
    ctx.rotate(torsoAng);

    // Back arm (drawn behind torso)
    const armCol = st.sleeve || st.shirt;
    const armDark = st.sleeveDark || st.shirtDark;
    const ikL = solveIK2D(-30, -84, handL[0], handL[1] + 96, 44, 42, -1);
    drawTaperedClothSegment(ctx, -30, -84, ikL.jx, ikL.jy, 14.5, 12.5, armDark, armDark, true);
    drawTaperedClothSegment(ctx, ikL.jx, ikL.jy, ikL.ex, ikL.ey, 12.5, 10.5, armCol, armDark, false);
    drawStickmanHand(ctx, ikL.ex, ikL.ey, Math.atan2(ikL.ey - ikL.jy, ikL.ex - ikL.jx) + Math.PI / 2, handTypeL, -1);

    // Two-tone sculpted Hoodie / Jacket Torso
    roundRect(ctx, -38, -104, 76, 108, 22);
    ctx.fillStyle = st.shirt; ctx.fill();
    ctx.save(); ctx.clip();
    // Cel highlight left & shade right
    ctx.fillStyle = st.shirtHi || st.shirt;
    ctx.fillRect(-40, -106, 28, 114);
    ctx.fillStyle = st.shirtDark || st.shirt;
    ctx.fillRect(16, -106, 26, 114);

    if (st.kind === "pullover_hoodie") {
      // Kangaroo pocket + ribbed waist hem
      ctx.fillStyle = st.shirtDark;
      ctx.fillRect(-40, -16, 80, 18);
      roundRect(ctx, -26, -50, 52, 32, 8);
      ctx.fillStyle = st.shirt; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
    } else if (st.kind === "zip_hoodie") {
      // Center zipper line + side pocket
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, 4); ctx.stroke();
      ctx.fillStyle = st.shirtDark;
      ctx.fillRect(-40, -16, 80, 18);
      roundRect(ctx, 8, -48, 24, 30, 6);
      ctx.fillStyle = st.shirt; ctx.fill(); ctx.stroke();
    } else if (st.kind === "varsity") {
      ctx.fillStyle = "#f3e6ce";
      ctx.fillRect(-40, -68, 80, 10);
      ctx.fillRect(-40, -50, 80, 10);
      ctx.fillRect(-40, -16, 80, 14);
    } else if (st.kind === "open_jacket") {
      ctx.fillStyle = st.inner || "#f8fafc";
      ctx.fillRect(-16, -104, 32, 108);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-16, -104); ctx.lineTo(-16, 4); ctx.moveTo(16, -104); ctx.lineTo(16, 4); ctx.stroke();
    } else if (st.kind === "raglan") {
      ctx.fillStyle = "#1b9e4b";
      ctx.fillRect(-40, -58, 80, 9);
      ctx.fillRect(-40, -40, 80, 8);
    } else if (st.kind === "apron") {
      ctx.fillStyle = st.apron || "#15803d";
      ctx.fillRect(-26, -78, 52, 82);
    }
    ctx.restore();
    roundRect(ctx, -38, -104, 76, 108, 22);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.stroke();

    // Bunched 3D-feel hood collar & hanging drawstrings (with rectangular tips!)
    if (st.kind === "pullover_hoodie" || st.kind === "zip_hoodie") {
      ctx.fillStyle = st.shirt; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, -102, 34, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const [cx, dx, len] of [[-11, -6, 34], [11, 5, 30]]) {
        ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(cx, -94); ctx.quadraticCurveTo(cx + dx, -74, cx + dx * 0.4, -94 + len); ctx.stroke();
        ctx.strokeStyle = st.cord || "#38bdf8"; ctx.lineWidth = 4.2; ctx.stroke();
        roundRect(ctx, cx + dx * 0.4 - 4.5, -94 + len, 9, 10, 2);
        ctx.fillStyle = st.cord || "#38bdf8"; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      }
    }

    // Front arm (drawn over torso) + optional hand-held "$" bill or phone!
    const ikR = solveIK2D(28, -84, handR[0], handR[1] + 96, 44, 42, 1);
    drawTaperedClothSegment(ctx, 28, -84, ikR.jx, ikR.jy, 14.5, 12.5, armCol, armDark, true);
    drawTaperedClothSegment(ctx, ikR.jx, ikR.jy, ikR.ex, ikR.ey, 12.5, 10.5, armCol, armDark, false);

    if (showCashHand) {
      this._drawCashProp(ctx, ikR.ex + 4, ikR.ey + 4, -0.18);
    } else if (showPhoneHand) {
      this._drawPhoneProp(ctx, ikR.ex + 4, ikR.ey - 10, 0.12);
    }
    drawStickmanHand(ctx, ikR.ex, ikR.ey, Math.atan2(ikR.ey - ikR.jy, ikR.ex - ikR.jx) + Math.PI / 2, handTypeR, 1);

    // --- Pure White Round Stickman Head ---
    const headR = 54;
    ctx.save();
    ctx.translate(0, -156);
    ctx.rotate(headAng);

    if (st.mask) {
      ctx.fillStyle = "#181c28"; ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, -28, -14, 22, 10, 4); ctx.fill();
      roundRect(ctx, 6, -14, 22, 10, 4); ctx.fill();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.clip();
      // Soft cool lavender shadow crescent along lower-left curve
      ctx.fillStyle = "#dcd7ee";
      ctx.beginPath(); ctx.arc(10, -10, headR + 4, 0, Math.PI * 2);
      ctx.rect(headR + 20, -headR - 20, -(headR * 2 + 40), headR * 2 + 40);
      ctx.fill("evenodd");
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.stroke();

      const blink = Math.sin(tStep * 1.15 + st.scale * 13) > 0.968;
      this._drawStickmanFace(ctx, st, emotion, mouthOpen, blink, headMode, tStep);
      this._drawStickmanHair(ctx, st, headR, headMode);
    }

    ctx.restore(); // head
    ctx.restore(); // torso
    ctx.restore(); // root
  }

  _drawOverheadTag(ctx, text, x, y) {
    if (!text) return;
    ctx.save();
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#ffd43b";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  _drawMoneyStepHUD(ctx, ev, u, t, W, H) {
    if (!ev.counterHud && !ev.counterNum && ev.prevCounterNum === undefined) return;
    const targetNum = Number(ev.counterNum || 0);
    const startNum = Number(ev.prevCounterNum || 0);
    if (!ev.counterHud && targetNum <= 0) return;

    const dispNum = targetNum > startNum ? Math.round(lerp(startNum, targetNum, clamp(u * 1.15))) : targetNum;
    const labelStr = (dispNum > 0 || targetNum > startNum)
      ? `$${dispNum.toLocaleString("en-US")}`
      : String(ev.counterHud || "$0");

    const s = Math.max(0.75, Math.min(1.15, W / 1280));
    const px = W - Math.round(230 * s);
    const py = Math.round(24 * s);
    const pw = Math.round(204 * s);
    const ph = Math.round(64 * s);

    ctx.save();
    ctx.shadowColor = "rgba(34, 197, 94, 0.55)";
    ctx.shadowBlur = 16 * s;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRect(ctx, px, py, pw, ph, 14 * s);
    ctx.fill();
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#86efac";
    ctx.font = `800 ${Math.round(12 * s)}px ${FONT_STACK}`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("💰 STEP BALANCE", px + 16 * s, py + 8 * s);

    ctx.fillStyle = "#fde047";
    ctx.font = `900 ${Math.round(28 * s)}px "Consolas", "Segoe UI", monospace`;
    ctx.fillText(labelStr, px + 16 * s, py + 24 * s);
    ctx.restore();
  }

  _drawStepPopups(ctx, actorScreen, pose, t, showCash) {
    if (!actorScreen || !showCash) return;
    if (pose !== "walk" && pose !== "run" && pose !== "run_treadmill" && pose !== "show_cash") return;
    ctx.save();
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.textAlign = "center";
    const count = pose === "show_cash" ? 1 : 3;
    for (let i = 0; i < count; i++) {
      const p = (t * (pose === "run_treadmill" || pose === "run" ? 1.8 : 1.0) + i * 0.34) % 1.0;
      const sx = actorScreen.x + Math.sin(i * 2.1 + t * 2) * 38;
      const sy = actorScreen.y - 36 - p * 120;
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.strokeText("+$1", sx, sy);
      ctx.fillStyle = "#4ade80";
      ctx.fillText("+$1", sx, sy);
    }
    ctx.restore();
  }

  renderOverlay(ctx, opts) {
    const { ev, u, t, width: W, height: H, roles, charsMap, lip, camera, isFrozen, isRewind } = opts;
    const tStep = isFrozen ? 0 : Math.floor(t * 15) / 15;

    const projectFn = (wx, wy, wz) => {
      const v = new THREE.Vector3(wx, wy, wz);
      const dist = camera.position.distanceTo(v);
      v.project(camera);
      if (v.z < -1 || v.z > 1) return null;
      const refDist = 5.0;
      const scale = clamp((refDist / Math.max(1.8, dist)) * (H / 720) * (W > H ? 1.02 : 0.78), 0.45, 1.55);
      return {
        x: (v.x * 0.5 + 0.5) * W,
        y: (-v.y * 0.5 + 0.5) * H,
        scale,
        z: dist,
      };
    };

    ctx.save();
    // Draw background 2D stickman extras & hallway backpack
    this._drawBGExtras(ctx, ev.location, tStep, projectFn, W, H);

    // Build depth-sorted draw list (back-to-front by camera distance!)
    const drawItems = [];
    const showCashStory = Boolean(ev.counterHud || ev.counterNum > 0 || (ev.autoProp === "tien_do") || (ev.location === "hien_nha"));
    let activeScreen = null;
    let thoughtPos = null;

    charsMap.forEach((data, name) => {
      const proj = projectFn(data.x, data.y, data.z);
      if (!proj) return;
      const roleMeta = (roles && roles[name]) || {};
      const st = resolveStickmanStyle(name, roleMeta);
      const pose = data.poseOpts?.pose || "idle";
      const emotion = data.poseOpts?.emotion || "binh_thuong";
      const mouthOpen = ev.type === "dialogue" && ev.speaker === name ? (lip?.open || 0) : 0;
      const facing = data.rotY >= 0 ? 1 : -1;
      const isActive = name === (ev.activeActor || ev.speaker);
      const activeProp = isActive ? ((ev.prop && ev.prop.key) || ev.autoProp || "") : "";
      drawItems.push({ name, st, proj, facing, pose, emotion, mouthOpen, activeProp, isActive });
      if (isActive) activeScreen = proj;
      if (ev.type === "thought" && ev.speaker === name) {
        thoughtPos = { x: proj.x, y: proj.y - 315 * proj.scale };
      }
    });

    drawItems.sort((a, b) => b.proj.z - a.proj.z);

    for (const it of drawItems) {
      if (it.st.species === "puppy") {
        this._drawPuppy2D(ctx, it.proj.x, it.proj.y, it.proj.scale * 1.12, tStep);
      } else {
        this._drawStickmanHuman(
          ctx, it.st, it.proj.x, it.proj.y, it.proj.scale,
          it.facing, it.pose, it.emotion, it.mouthOpen, tStep, u, it.activeProp,
          it.isActive && showCashStory && it.activeProp === "tien_do"
        );
      }
      // Draw overhead nickname tag UNFLIPPED after restoring character transform!
      if (it.st.tag) {
        this._drawOverheadTag(ctx, it.st.tag, it.proj.x, it.proj.y - (it.st.species === "puppy" ? 130 : 352) * it.proj.scale);
      }
    }

    // Gamified "+$1" floating step popups & rolling corner balance card
    this._drawStepPopups(ctx, activeScreen, ev.inferredPose || "", t, showCashStory);
    this._drawMoneyStepHUD(ctx, ev, u, t, W, H);
    ctx.restore();

    return { thoughtPos };
  }
}
