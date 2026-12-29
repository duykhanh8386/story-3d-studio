// Module 1 — TOI Hand-Illustrated 2.5D/3D Vector Turnaround Puppet Engine (v3.3.0)
// Fuses authentic TOI channel finish (Ảnh 2) with Rule #0 Hero design (Ảnh 1):
//  - Crisp 1024x1280 Canvas2D vector rigs with refined Deep Plum-Indigo (#241B4B) outlines (5.2-5.6px outer, 2.6-3.4px inner)
//  - Room-matched warm porcelain-peach cel shading (clipped inside silhouettes for crisp alphaTest: 0.36)
//  - Analytic 2-bone IK (solveIK2D) -> tapered cloth sleeves/trousers & unified closed-Bezier muscular hero arms
//  - Hero (Rule #0): exact Ảnh 1 11-spike golden-blonde hair (ear notch + 4 diamond/M-sheens) + sculpted neck/clavicles
//    + V-tapered royal-blue muscle tank (double cyan/white piping, pecs, soft 3x2 abs) + striped dark-navy trousers
//  - Sofa Cast (Ảnh 2): hunched blue-hoodie bald guy (open U-hood collar, cyan drawstrings, phone, curved 4-finger knee hand, slides)
//    + Mom coral cardigan (sweeping bangs, braided top-bun, pearl+gold earring, pleated skirt) cradling apricot-onesie baby
//    WITH Mom's foreground coral sleeves & interlocked 4-finger hands wrapping IN FRONT of the baby's tummy!
//  - True sofa-cushion seated elevation (hipY=-368, knees=-295, shins down to floor y=0) vs sit_floor
import * as THREE from "three";
import { clamp01, lerp, smoothstep, snappyOvershoot, anticipationCurve, charHashSeed, computeIdleLayer } from "./toi_animation.js";

export const TOI_OUTLINE_HEX = 0x241b4b;
export const TOI_OUTLINE_CSS = "#241b4b";

export const FACE_STATE_TABLE = {
  binh_thuong: { eyes: "normal", brows: "neutral", mouth: "smile", blush: 0.30 },
  cuoi: { eyes: "happy", brows: "neutral", mouth: "smile_wide", blush: 0.50 },
  gian: { eyes: "squint", brows: "angry", mouth: "sad_grit", blush: 0.16 },
  ngac_nhien: { eyes: "wide", brows: "raised_one", mouth: "o_shock", blush: 0.36 },
  lo: { eyes: "half_lid", brows: "worried", mouth: "flat", blush: 0.22 },
  khoc: { eyes: "crying", brows: "worried", mouth: "sad", blush: 0.44 },
};

const CANVAS_W = 1024;
const CANVAS_H = 1280;
const GROUND_Y = 1185;
const CENTER_X = 512;
const INK = TOI_OUTLINE_CSS;
const OUTER_INK = 5.4;
const INNER_INK = 3.0;

const SIDE_ARCHETYPE_RE = /\b(cho|cun|dog|puppy|meo|cat|vit|duck|xe do|xe xanh|xe dua|red car|blue car|thuy quai|quai vat bien|kraken|thuyen|tau nho|boat|ao vang|toc xoan|curly|dau gau|bully|dau troc|bald|hoodie|ao khoac xanh|ban nu|tai nghe|headphone|me|ba|mom|mother|grandma|co giao|bo|cha|dad|cuop|trom|trum|mafia|giam doc|ceo|tong tai|vest|hai tac|cuop bien|pirate|thuy thu|sailor|bac si|khoa hoc|doctor|canh sat|bao ve|police|em be|toddler|baby|be|be gai|be trai|chi|co|braid|toc tet)\b/;
const HERO_EXPLICIT_RE = /\b(nhan vat chinh|main hero|main|co bap|toc vang gai|ao ba lo|spiky|muscle|muscular)\b/;
const HERO_NAME_KEYS = new Set(["bi", "leo", "nam", "minh", "hero", "main"]);

function stripKey(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function wrapPi(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

// Analytic 2-bone 2D IK solver (ported from stickman25d_engine.js)
function solveIK2D(ax, ay, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - ax;
  const dy = ty - ay;
  const maxD = Math.max(0.001, l1 + l2 - 0.5);
  const minD = Math.max(0.001, Math.abs(l1 - l2) + 0.5);
  const rawD = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(minD, Math.min(maxD, rawD));
  const ex = ax + (dx / rawD) * d;
  const ey = ay + (dy / rawD) * d;
  const baseAng = Math.atan2(dy, dx);
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const jAng = baseAng + bendDir * Math.acos(cosA);
  return { jx: ax + Math.cos(jAng) * l1, jy: ay + Math.sin(jAng) * l1, ex, ey };
}

function resolveToiOutfit(name, roleType = "", isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleType);
  const combo = `${k} ${r}`;

  const isToddler = /\b(em be|toddler|baby|be)\b/.test(combo) || k === "be" || /\b(be trai|be gai|be bo|be na)\b/.test(combo);
  const isHoodieBald = /\b(dau troc|bald|hoodie xanh|ao hoodie xanh|ao khoac xanh)\b/.test(combo) || (combo.includes("hoodie") && !combo.includes("vang"));
  const isHero = !isToddler && !isHoodieBald && (
    HERO_EXPLICIT_RE.test(combo)
    || isPrimaryHero
    || (!SIDE_ARCHETYPE_RE.test(combo) && (r.includes("dau trang") || r.includes("stickman") || r.includes("ban nam") || r.includes("ao xanh") || HERO_NAME_KEYS.has(k)))
  );

  if (isHoodieBald) {
    return {
      archetype: "blue_hoodie_bald",
      hairStyle: "bald",
      shirt: "#0b66e3", shirtShade: "#0742a6", shirtHi: "#3494ff", shirtTrim: "#4ad7f5",
      pants: "#181d33", pantsShade: "#101324", pantsStripe: "#273052",
      shoe: "#eef2ff", shoeAcc: "#2b6cd4",
      headScale: 1.07, height: 1.0, isChild: false, muscular: false, noBlush: true,
    };
  }
  if (isHero) {
    // Rule #0 Consistent Protagonist: Ảnh 1 hair + muscles + royal-blue tank + striped navy trousers!
    return {
      archetype: "hero_muscle",
      hairStyle: "spiky_blonde_hero",
      hair: "#ffd23f", hairShade: "#dfa022", hairHi: "#fff5a8",
      shirt: "#0068f0", shirtShade: "#0044b3", shirtHi: "#2e8eff", shirtTrim: "#42def7",
      pants: "#171d34", pantsShade: "#0f1324", pantsStripe: "#2a365e",
      shoe: "#f8fafc", shoeAcc: "#38bdf8",
      headScale: 1.05, height: 1.0, isChild: false, muscular: true, noBlush: true,
    };
  }
  if (isToddler) {
    const isGirl = /\b(gai|na|miu|hoa|benu)\b/.test(combo);
    return {
      archetype: "toddler",
      hairStyle: isGirl ? "twin_pigtails" : "baby_swirl",
      hair: isGirl ? "#352140" : "#4d2778", hairHi: isGirl ? "#583c6b" : "#7849a6",
      shirt: isGirl ? "#6e2e6f" : "#ee8a3e", shirtShade: isGirl ? "#4d1d4e" : "#c96420", shirtTrim: isGirl ? "#f5c842" : "#fbd085",
      pants: isGirl ? "#6e2e6f" : "#ee8a3e", pantsShade: isGirl ? "#4d1d4e" : "#c96420",
      shoe: isGirl ? "#f5c842" : "#dc6d26",
      headScale: 1.08, height: 0.58, isChild: true, muscular: false,
    };
  }
  if (/\b(toc tet|braid|chi|co)\b/.test(combo) || k === "mai" || k === "lan") {
    return {
      archetype: "braided_woman",
      hairStyle: "orange_braid",
      hair: "#d95f18", hairShade: "#ad420a", hairHi: "#f39249",
      shirt: "#1f6e4a", shirtShade: "#144b32", shirtTrim: "#e58a4f",
      pants: "#1f6e4a", pantsShade: "#144b32", shoe: "#6b3e26",
      dress: true, headScale: 0.96, height: 1.02, isChild: false, muscular: false,
    };
  }
  if (/\b(me|ba|mom|mother|grandma)\b/.test(combo)) {
    return {
      archetype: "mom_cardigan",
      hairStyle: "top_bun",
      hair: "#7c3e1b", hairShade: "#53260d", hairHi: "#a65f35",
      shirt: "#ea5b38", shirtShade: "#c44022", shirtHi: "#f57d5a", shirtInner: "#222b45", shirtTrim: "#f7a278",
      pants: "#222b45", pantsShade: "#161d31", shoe: "#763f24", shoeAcc: "#4d2715",
      earrings: true, cardigan: true, dressInner: true, headScale: 0.96, height: 1.01, isChild: false, muscular: false,
    };
  }
  if (/\b(ao vang|toc xoan|curly)\b/.test(combo) || k === "max") {
    return {
      archetype: "curly_yellow_hoodie",
      hairStyle: "curly_afro",
      hair: "#1f1836", hairShade: "#140f24", hairHi: "#3f3266",
      shirt: "#f0b429", shirtShade: "#c88d12", shirtHi: "#fcd34d", shirtTrim: "#f8fafc",
      pants: "#1e2640", pantsShade: "#13192c", shoe: "#f8fafc", shoeAcc: "#241b4b",
      hoodie: true, headScale: 1.0, height: 0.98, isChild: false, muscular: false,
    };
  }
  if (/\b(dau gau|bully)\b/.test(combo) || k === "hung" || k === "tuan") {
    return {
      archetype: "bully",
      hairStyle: "bowl_brown",
      hair: "#4c2f1f", hairShade: "#331e12", hairHi: "#6f4a35",
      shirt: "#c72d2d", shirtShade: "#961e1e", shirtHi: "#e04848", shirtStripe: "#f6ebd0", shirtTrim: "#7f1d1d",
      pants: "#23283d", pantsShade: "#151829", pantsStripe: "#384163", shoe: "#b91c1c", shoeAcc: "#f8fafc",
      headScale: 1.0, height: 1.04, isChild: false, muscular: false,
    };
  }
  if (/\b(ban nu|nu)\b/.test(combo) || k === "linh" || k === "hoa") {
    return {
      archetype: "girl_beanie",
      hairStyle: "bob_dark",
      hair: "#2b2440", hairShade: "#1b152c", hairHi: "#4c406b",
      shirt: "#ec4f82", shirtShade: "#be2a5b", shirtHi: "#f67aa2", shirtInner: "#fef08a", shirtTrim: "#f9a8d4",
      pants: "#32354f", pantsShade: "#202236", shoe: "#e11d48", shoeAcc: "#fdf2f8",
      beanie: true, beanieCol: "#f59e0b", headScale: 0.98, height: 0.95, isChild: false, muscular: false,
    };
  }
  if (/\b(trum|mafia|ceo|khanh|vest)\b/.test(combo)) {
    return {
      archetype: "villain_suit",
      hairStyle: "slick_dark",
      hair: "#221a33", hairShade: "#140e20", hairHi: "#3f335c",
      shirt: "#2c2944", shirtShade: "#1c1930", shirtHi: "#433e63", shirtInner: "#f8fafc", shirtTrim: "#e11d48",
      pants: "#19172b", pantsShade: "#0e0c1a", shoe: "#161224", shoeAcc: "#475569",
      suit: true, headScale: 0.98, height: 1.05, isChild: false, muscular: false,
    };
  }
  if (/\b(bo|cha|dad)\b/.test(combo)) {
    return {
      archetype: "dad",
      hairStyle: "short_dark",
      hair: "#3c3245", hairShade: "#261f2e", hairHi: "#5e4f6b",
      shirt: "#45688c", shirtShade: "#2e4966", shirtHi: "#6186ad", shirtTrim: "#e2e8f0",
      pants: "#232c3d", pantsShade: "#161d29", shoe: "#453024", shoeAcc: "#cbd5e1",
      headScale: 0.98, height: 1.06, isChild: false, muscular: false,
    };
  }
  const palettes = [
    { shirt: "#0ea5e9", shade: "#0284c7", hi: "#7dd3fc", hair: "#2e233b" },
    { shirt: "#f59e0b", shade: "#d97706", hi: "#fde68a", hair: "#3c2718" },
    { shirt: "#8b5cf6", shade: "#6d28d9", hi: "#c4b5fd", hair: "#231b35" },
    { shirt: "#10b981", shade: "#059669", hi: "#6ee7b7", hair: "#4a2e1f" },
  ];
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  const p = palettes[Math.abs(h) % palettes.length];
  return {
    archetype: "hoodie_default",
    hairStyle: "short_dark",
    hair: p.hair, hairShade: "#1b1426", hairHi: "#544769",
    shirt: p.shirt, shirtShade: p.shade, shirtHi: p.hi, shirtTrim: "#f8fafc",
    pants: "#212840", pantsShade: "#151a2c", shoe: "#f8fafc", shoeAcc: "#241b4b",
    hoodie: true, headScale: 1.0, height: 0.98, isChild: false, muscular: false,
  };
}

function getTonePalette(roomTone) {
  if (roomTone === "frozen") {
    return { skinLit: "#e8f7ff", skinMid: "#d8effc", skinShade: "#b0d6ee", rim: "rgba(186,230,253,0.90)" };
  }
  if (roomTone === "night") {
    return { skinLit: "#eaeffd", skinMid: "#dde5f7", skinShade: "#bac6e3", rim: "rgba(255,240,204,0.48)" };
  }
  if (roomTone === "lamp_cozy") {
    return { skinLit: "#f7e2d6", skinMid: "#efd3c8", skinShade: "#d9bccb", rim: "rgba(255,220,165,0.78)" };
  }
  if (roomTone === "daylight") {
    return { skinLit: "#fdfaf8", skinMid: "#f7f1ee", skinShade: "#dcd4ec", rim: "rgba(255,255,255,0.75)" };
  }
  return { skinLit: "#f9ece4", skinMid: "#f2dfd6", skinShade: "#dec7d6", rim: "rgba(255,232,190,0.65)" };
}

let SHARED_TOI_AO_DISC = null;
function getToiContactAO() {
  if (SHARED_TOI_AO_DISC) return SHARED_TOI_AO_DISC;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  g.addColorStop(0, "rgba(36,27,75,0.42)");
  g.addColorStop(0.55, "rgba(36,27,75,0.16)");
  g.addColorStop(1, "rgba(36,27,75,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  SHARED_TOI_AO_DISC = tex;
  return tex;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Tapered filled cloth limb segment with two-tone shadow strip, subtle highlight sheen & indigo crease tick
function drawTaperedClothSegment(ctx, x1, y1, x2, y2, r1, r2, fill, darkFill, opts = {}) {
  const { crease = false, hiBar = null, inkW = OUTER_INK, stripe = null, sideSign = 1 } = opts;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const a1 = Math.atan2(ny, nx);
  const a2 = Math.atan2(-ny, -nx);

  const traceCapsule = () => {
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.arc(x2, y2, r2, a1, a2, true);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.arc(x1, y1, r1, a2, a1, true);
    ctx.closePath();
  };

  ctx.save();
  traceCapsule();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  traceCapsule();
  ctx.clip();
  // Soft two-tone cel-shadow strip along one side
  const sDir = sideSign >= 0 ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1 * sDir * 0.22, y1 + ny * r1 * sDir * 0.22);
  ctx.lineTo(x2 + nx * r2 * sDir * 0.22, y2 + ny * r2 * sDir * 0.22);
  ctx.lineTo(x2 + nx * r2 * sDir * 1.65, y2 + ny * r2 * sDir * 1.65);
  ctx.lineTo(x1 + nx * r1 * sDir * 1.65, y1 + ny * r1 * sDir * 1.65);
  ctx.closePath();
  ctx.fillStyle = darkFill;
  ctx.fill();

  // Optional crisp trouser athletic stripe (Ảnh 1 dark-navy trousers!)
  if (stripe) {
    ctx.strokeStyle = stripe;
    ctx.lineWidth = Math.max(4, r1 * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1 - nx * r1 * 0.14, y1 - ny * r1 * 0.14);
    ctx.lineTo(x2 - nx * r2 * 0.14, y2 - ny * r2 * 0.14);
    ctx.stroke();
  }

  // Optional subtle crisp hoodie highlight bar (Ảnh 2 left blue hoodie!)
  if (hiBar) {
    ctx.strokeStyle = hiBar;
    ctx.lineWidth = Math.max(4.5, r1 * 0.20);
    ctx.lineCap = "round";
    ctx.beginPath();
    const ox = -nx * r1 * 0.36 * sDir;
    const oy = -ny * r1 * 0.36 * sDir;
    ctx.moveTo(lerp(x1, x2, 0.18) + ox, lerp(y1, y2, 0.18) + oy);
    ctx.lineTo(lerp(x1, x2, 0.68) + ox, lerp(y1, y2, 0.68) + oy);
    ctx.stroke();
  }
  ctx.restore();

  traceCapsule();
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  if (crease) {
    ctx.strokeStyle = "rgba(36,27,75,0.46)";
    ctx.lineWidth = INNER_INK;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x2 - nx * r2 * 0.44, y2 - ny * r2 * 0.44);
    ctx.lineTo(x2 + nx * r2 * 0.18, y2 + ny * r2 * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

// Unified smooth 2-bone IK cloth sleeve (NO ugly straight hotdog pipes!)
function drawTaperedClothArm(ctx, sx, sy, hx, hy, l1, l2, bendDir, rSh, rEl, rWr, fill, shade, opts = {}) {
  const { cuffColor = null, hiBar = null, skinTone = null, handType = "relaxed", sideSign = 1, handFlipX = 1, customJoint = null } = opts;
  const ik = customJoint
    ? { jx: customJoint[0], jy: customJoint[1], ex: hx, ey: hy }
    : solveIK2D(sx, sy, hx, hy, l1, l2, bendDir);
  const { jx, jy, ex, ey } = ik;

  const ux = jx - sx, uy = jy - sy;
  const uLen = Math.hypot(ux, uy) || 1;
  const unx = -uy / uLen, uny = ux / uLen;

  const fx = ex - jx, fy = ey - jy;
  const fLen = Math.hypot(fx, fy) || 1;
  const fnx = -fy / fLen, fny = fx / fLen;

  const cross = ux * fy - uy * fx;
  const sf = Math.abs(cross) < 40 ? sideSign : (cross >= 0 ? 1 : -1);

  const enx = (unx + fnx) * 0.5;
  const eny = (uny + fny) * 0.5;
  const eLen = Math.hypot(enx, eny) || 1;
  const enxn = enx / eLen;
  const enyn = eny / eLen;

  const pSOut = [sx - unx * sf * rSh, sy - uny * sf * rSh];
  const pEOut = [jx - enxn * sf * rEl * 1.06, jy - enyn * sf * rEl * 1.06];
  const pWOut = [ex - fnx * sf * rWr, ey - fny * sf * rWr];

  const pWIn = [ex + fnx * sf * rWr, ey + fny * sf * rWr];
  const pEIn = [jx + enxn * sf * rEl * 0.88, jy + enyn * sf * rEl * 0.88];
  const pSIn = [sx + unx * sf * rSh * 0.92, sy + uny * sf * rSh * 0.92];

  const sCapX = sx - (ux / uLen) * rSh * 0.72;
  const sCapY = sy - (uy / uLen) * rSh * 0.72;

  const traceSleeve = () => {
    ctx.beginPath();
    ctx.moveTo(pSIn[0], pSIn[1]);
    ctx.quadraticCurveTo(lerp(pSIn[0], pEIn[0], 0.5), lerp(pSIn[1], pEIn[1], 0.5), pEIn[0], pEIn[1]);
    ctx.quadraticCurveTo(lerp(pEIn[0], pWIn[0], 0.5), lerp(pEIn[1], pWIn[1], 0.5), pWIn[0], pWIn[1]);
    ctx.lineTo(pWOut[0], pWOut[1]);
    ctx.quadraticCurveTo(lerp(pWOut[0], pEOut[0], 0.5), lerp(pWOut[1], pEOut[1], 0.5), pEOut[0], pEOut[1]);
    ctx.quadraticCurveTo(lerp(pEOut[0], pSOut[0], 0.5), lerp(pEOut[1], pSOut[1], 0.5), pSOut[0], pSOut[1]);
    ctx.quadraticCurveTo(sCapX, sCapY, pSIn[0], pSIn[1]);
    ctx.closePath();
  };

  ctx.save();
  traceSleeve();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  traceSleeve();
  ctx.clip();
  // Underside cel-shadow band
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(pSIn[0] - unx * sf * 6, pSIn[1] - uny * sf * 6);
  ctx.lineTo(pEIn[0] - enxn * sf * 7, pEIn[1] - enyn * sf * 7);
  ctx.lineTo(pWIn[0] - fnx * sf * 6, pWIn[1] - fny * sf * 6);
  ctx.lineTo(pWIn[0] + fnx * sf * 36, pWIn[1] + fny * sf * 36);
  ctx.lineTo(pEIn[0] + enxn * sf * 36, pEIn[1] + enyn * sf * 36);
  ctx.lineTo(pSIn[0] + unx * sf * 36, pSIn[1] + uny * sf * 36);
  ctx.closePath();
  ctx.fill();

  if (hiBar) {
    ctx.strokeStyle = hiBar;
    ctx.lineWidth = 6.0;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(lerp(pSOut[0], pEOut[0], 0.24) + unx * sf * 8, lerp(pSOut[1], pEOut[1], 0.24) + uny * sf * 8);
    ctx.lineTo(lerp(pSOut[0], pEOut[0], 0.68) + unx * sf * 8, lerp(pSOut[1], pEOut[1], 0.68) + uny * sf * 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lerp(pEOut[0], pWOut[0], 0.28) + fnx * sf * 7, lerp(pEOut[1], pWOut[1], 0.28) + fny * sf * 7);
    ctx.lineTo(lerp(pEOut[0], pWOut[0], 0.56) + fnx * sf * 7, lerp(pEOut[1], pWOut[1], 0.56) + fny * sf * 7);
    ctx.stroke();
  }
  ctx.restore();

  traceSleeve();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  // Inner elbow cloth fold crease ticks (signature Ảnh 2 craft!)
  ctx.strokeStyle = "rgba(36,27,75,0.46)";
  ctx.lineWidth = INNER_INK;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pEIn[0], pEIn[1]);
  ctx.quadraticCurveTo(jx + enxn * sf * rEl * 0.26, jy + enyn * sf * rEl * 0.26, jx - enxn * sf * rEl * 0.14, jy - enyn * sf * rEl * 0.14);
  ctx.stroke();

  const ang2 = Math.atan2(ey - jy, ex - jx);
  if (cuffColor) {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang2);
    roundRectPath(ctx, -18, -rWr * 1.04, 22, rWr * 2.08, 7);
    ctx.fillStyle = cuffColor;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    // Subtle ribbed cuff stitch lines
    ctx.strokeStyle = "rgba(36,27,75,0.38)";
    ctx.lineWidth = 2.0;
    for (const ry of [-rWr * 0.45, 0, rWr * 0.45]) {
      ctx.beginPath(); ctx.moveTo(-14, ry); ctx.lineTo(1, ry); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  if (skinTone && handType !== "none") {
    drawToiHand(ctx, ex, ey, ang2, handType, skinTone, sideSign);
  }
  return { jx, jy, ex, ey, ang2 };
}

// Ported & scaled (~2.28x) from stickman25d_engine.js drawMuscularArm2D — EXACT Ảnh 1 sculpted arm in Ảnh 2 finish!
function drawMuscularArm(ctx, sx, sy, hx, hy, l1, l2, bendDir, tone, handType = "relaxed", sideSign = 1, handFlipX = 1, customJoint = null) {
  const { jx, jy, ex, ey } = customJoint
    ? { jx: customJoint[0], jy: customJoint[1], ex: hx, ey: hy }
    : solveIK2D(sx, sy, hx, hy, l1, l2, bendDir);
  const S = 2.28;
  const baseCol = tone.skinLit;
  const shadeCol = tone.skinShade;

  const ux = jx - sx, uy = jy - sy;
  const uLen = Math.hypot(ux, uy) || 1;
  const unx = -uy / uLen, uny = ux / uLen;

  const fx = ex - jx, fy = ey - jy;
  const fLen = Math.hypot(fx, fy) || 1;
  const fnx = -fy / fLen, fny = fx / fLen;

  const midU = { x: (sx + jx) * 0.5, y: (sy + jy) * 0.5 };
  const midF = { x: (jx + ex) * 0.5, y: (jy + ey) * 0.5 };
  const cross = ux * fy - uy * fx;
  const sideFlip = Math.abs(cross) < 200 ? sideSign : (cross >= 0 ? 1 : -1);
  const isStraight = Math.abs(cross) < 1100;

  const rSh = (isStraight ? 14.2 : 16.5) * S;
  const rBi = (isStraight ? 14.8 : 17.6) * S;
  const rEl = (isStraight ? 11.4 : 12.6) * S;
  const rFo = (isStraight ? 12.8 : 14.6) * S;
  const rWr = 9.6 * S;

  const pShOut = [sx + unx * sideFlip * -rSh, sy + uny * sideFlip * -rSh];
  const pBiOut = [midU.x + unx * sideFlip * -rBi * 1.14, midU.y + uny * sideFlip * -rBi * 1.14];
  const pElOut = [jx + (unx + fnx) * 0.5 * sideFlip * -rEl * 1.16, jy + (uny + fny) * 0.5 * sideFlip * -rEl * 1.16];
  const pFoOut = [midF.x + fnx * sideFlip * -rFo * 1.10, midF.y + fny * sideFlip * -rFo * 1.10];
  const pWrOut = [ex + fnx * sideFlip * -rWr, ey + fny * sideFlip * -rWr];

  const pWrIn = [ex + fnx * sideFlip * rWr, ey + fny * sideFlip * rWr];
  const pFoIn = [midF.x + fnx * sideFlip * rFo * 0.88, midF.y + fny * sideFlip * rFo * 0.88];
  const pElIn = [jx + (unx + fnx) * 0.5 * sideFlip * rEl * 0.72, jy + (uny + fny) * 0.5 * sideFlip * rEl * 0.72];
  const pBiIn = [midU.x + unx * sideFlip * rBi * 0.88, midU.y + uny * sideFlip * rBi * 0.88];
  const pShIn = [sx + unx * sideFlip * rSh * 0.85, sy + uny * sideFlip * rSh * 0.85];

  const sCapX = sx - (ux / uLen) * 14.2 * S;
  const sCapY = sy - (uy / uLen) * 14.2 * S;

  const traceUnifiedArm = () => {
    ctx.beginPath();
    ctx.moveTo(pShIn[0], pShIn[1]);
    ctx.quadraticCurveTo(pBiIn[0], pBiIn[1], pElIn[0], pElIn[1]);
    ctx.quadraticCurveTo(pFoIn[0], pFoIn[1], pWrIn[0], pWrIn[1]);
    ctx.lineTo(pWrOut[0], pWrOut[1]);
    ctx.quadraticCurveTo(pFoOut[0], pFoOut[1], pElOut[0], pElOut[1]);
    ctx.quadraticCurveTo(pBiOut[0], pBiOut[1], pShOut[0], pShOut[1]);
    ctx.quadraticCurveTo(sCapX, sCapY, pShIn[0], pShIn[1]);
    ctx.closePath();
  };

  ctx.save();
  traceUnifiedArm();
  ctx.fillStyle = baseCol;
  ctx.fill();

  // Warm room-matched cel-shadow crescent along underside
  ctx.save();
  traceUnifiedArm();
  ctx.clip();
  ctx.fillStyle = shadeCol;
  ctx.beginPath();
  ctx.moveTo(pShIn[0] + unx * sideFlip * 4, pShIn[1] + uny * sideFlip * 4);
  ctx.quadraticCurveTo(midU.x, midU.y, pElIn[0] + unx * sideFlip * 4, pElIn[1] + uny * sideFlip * 4);
  ctx.quadraticCurveTo(midF.x, midF.y, pWrIn[0] + fnx * sideFlip * 4, pWrIn[1] + fny * sideFlip * 4);
  ctx.lineTo(pWrIn[0] + fnx * sideFlip * 58, pWrIn[1] + fny * sideFlip * 58);
  ctx.lineTo(pElIn[0] + unx * sideFlip * 58, pElIn[1] + uny * sideFlip * 58);
  ctx.lineTo(pShIn[0] + unx * sideFlip * 58, pShIn[1] + uny * sideFlip * 58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  traceUnifiedArm();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 3 subtle open-ended comic muscle contour arcs (exact Ảnh 1!)
  ctx.strokeStyle = "rgba(36,27,75,0.48)";
  ctx.lineWidth = 2.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx + unx * sideFlip * -rSh * 0.42 + (ux / uLen) * 14 * S, sy + uny * sideFlip * -rSh * 0.42 + (uy / uLen) * 14 * S);
  ctx.quadraticCurveTo(sx + (ux / uLen) * 18 * S, sy + (uy / uLen) * 18 * S, sx + unx * sideFlip * rSh * 0.48 + (ux / uLen) * 10 * S, sy + uny * sideFlip * rSh * 0.48 + (uy / uLen) * 10 * S);
  ctx.moveTo(midU.x + unx * sideFlip * -rBi * 0.25, midU.y + uny * sideFlip * -rBi * 0.25);
  ctx.quadraticCurveTo(midU.x, midU.y, lerp(midU.x, jx, 0.55) + unx * sideFlip * rEl * 0.15, lerp(midU.y, jy, 0.55) + uny * sideFlip * rEl * 0.15);
  ctx.moveTo(lerp(jx, midF.x, 0.35), lerp(jy, midF.y, 0.35));
  ctx.lineTo(lerp(midF.x, ex, 0.32), lerp(midF.y, ey, 0.32));
  ctx.stroke();
  ctx.restore();

  const ang2 = Math.atan2(ey - jy, ex - jx);
  if (handType !== "none") {
    // Orient splay_open/wave cleanly upward beside head; all +X hands point outward from wrist to fingertips!
    const handAng = (handType === "splay_open" || handType === "wave") ? (ang2 + Math.PI * 0.5) : ang2;
    drawToiHand(ctx, ex, ey, handAng, handType, tone, sideSign);
  }
}

// Organic plump 4-finger TOI cartoon hands (Ảnh 1 raised hands + Ảnh 2 knee & cradled hands!)
function drawToiHand(ctx, x, y, ang, type, tone, sideSign = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // Mirror carefully so fingers NEVER flip backward into the wrist cuff!
  if (type === "splay_open" || type === "wave") {
    // Drawn pointing along -Y: mirror X so BOTH thumbs point symmetrically INWARD toward head!
    ctx.scale(sideSign > 0 ? 1 : -1, 1);
  } else if (type === "hold_phone") {
    ctx.scale(1, 1);
  } else {
    // Drawn pointing along +X: mirror Y (NEVER X!) so +X always extends outward from wrist to fingertips!
    ctx.scale(1, sideSign < 0 ? 1 : -1);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawFinger = (fx, fy, fw, fh, rot) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, fw / 2);
    ctx.fillStyle = tone.skinLit;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  };

  if (type === "hold_phone") {
    // Angled dark-slate smartphone with inner bezel + soft cyan glow (Ảnh 2 left!)
    ctx.save();
    ctx.rotate(-1.26);
    roundRectPath(ctx, -20, -56, 46, 82, 9);
    ctx.fillStyle = "#283848"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();
    roundRectPath(ctx, -14, -48, 34, 64, 6);
    ctx.fillStyle = "#4b6b78"; ctx.fill();
    roundRectPath(ctx, -11, -43, 28, 52, 4);
    ctx.fillStyle = "#88d4f7"; ctx.fill();
    ctx.restore();

    // Organic thumb on left + 3 plump wrapped fingers on right
    drawFinger(-12, -2, 16, 30, -0.68);
    drawFinger(16, -22, 28, 13.5, 0.06);
    drawFinger(17, -8, 30, 13.5, 0.04);
    drawFinger(15, 6, 28, 13.5, 0.08);
    drawFinger(10, 19, 24, 12.5, 0.16);
    ctx.restore();
    return;
  }

  if (type === "splay_open" || type === "wave") {
    // Exact Ảnh 1 plump wide 4-finger raised hand (thumb + 4 fanning rounded fingers!)
    ctx.save();
    ctx.scale(1.12, 1.12);
    drawFinger(-20, -18, 18, 38, -0.78);
    drawFinger(-11, -36, 16.5, 42, -0.32);
    drawFinger(4, -42, 16.5, 46, 0.02);
    drawFinger(19, -36, 15.8, 42, 0.34);
    drawFinger(28, -22, 14.5, 34, 0.64);
    ctx.beginPath(); ctx.ellipse(3, -4, 27, 23, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(7, 4, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(3, -4, 27, 23, 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (type === "open_talk") {
    drawFinger(22, -20, 32, 14, -0.45);
    drawFinger(28, -5, 36, 14, -0.06);
    drawFinger(26, 10, 34, 13.5, 0.28);
    drawFinger(14, -22, 24, 14, -1.05);
    ctx.beginPath(); ctx.ellipse(10, 0, 22, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "point") {
    drawFinger(32, -8, 44, 14.5, 0.02);
    drawFinger(18, 6, 22, 12.5, 0.12);
    drawFinger(14, 16, 20, 12, 0.18);
    ctx.beginPath(); ctx.ellipse(8, 0, 20, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "chest_curl" || type === "clasp") {
    drawFinger(18, -10, 19, 28, 0.26);
    drawFinger(22, 2, 19, 26, 0.34);
    drawFinger(18, 12, 18, 24, 0.42);
    ctx.beginPath(); ctx.ellipse(4, 2, 25, 21, -0.08, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(8, 8, 18, 13, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(4, 2, 25, 21, -0.08, 0, Math.PI * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.stroke();
    drawFinger(-10, -8, 17, 26, -0.62);
    ctx.restore();
    return;
  }

  if (type === "fist") {
    roundRectPath(ctx, -10, -21, 42, 42, 15);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.strokeStyle = "rgba(36,27,75,0.52)"; ctx.lineWidth = 2.8;
    for (const fy of [-8, 2, 12]) {
      ctx.beginPath(); ctx.moveTo(8, fy); ctx.lineTo(28, fy); ctx.stroke();
    }
    drawFinger(6, -15, 28, 14, -0.18);
    ctx.restore();
    return;
  }

  // "relaxed" — exact Ảnh 2 left dangling curved 4-finger TOI mitt over knee!
  ctx.save();
  ctx.scale(1.18, 1.18);
  drawFinger(22, -16, 26, 13.5, -0.52);
  drawFinger(32, -5, 32, 14, -0.14);
  drawFinger(32, 8, 30, 13.5, 0.14);
  drawFinger(24, 19, 25, 13, 0.42);
  ctx.beginPath(); ctx.ellipse(12, 1, 24, 21, 0, 0, Math.PI * 2);
  ctx.fillStyle = tone.skinLit; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.beginPath(); ctx.ellipse(16, 7, 17, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(12, 1, 24, 21, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// Mom's warm interlocked 4-finger clasped hands around baby's tummy (exact Ảnh 2 right!)
function drawInterlockedCradleHands(ctx, cx, cy, tone) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Left & right palms cupping behind/side of clasped fingers
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sx * 24, 2, 22, 25, sx * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = sx < 0 ? tone.skinLit : tone.skinMid;
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
  }
  // 4 overlapping interlocking fingers alternating gently
  const rows = [-16, -5, 6, 17];
  rows.forEach((ry, i) => {
    const ox = i % 2 === 0 ? -4 : 4;
    roundRectPath(ctx, -20 + ox, ry - 5.5, 40, 11.5, 5.8);
    ctx.fillStyle = i % 2 === 0 ? tone.skinLit : tone.skinMid;
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
  });
  ctx.restore();
}

function drawShoe(ctx, x, y, facing, color, accent, isSlide = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (isSlide) {
    // Cozy blue-and-white striped indoor slide sandals (Ảnh 2 left!)
    roundRectPath(ctx, -28, -16, 62, 21, 10);
    ctx.fillStyle = "#e8effc"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    roundRectPath(ctx, -16, -15, 28, 12, 4);
    ctx.fillStyle = accent; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-14, -10.5, 24, 3);
  } else {
    ctx.beginPath();
    ctx.moveTo(-25, 2);
    ctx.quadraticCurveTo(-27, -24, 0, -24);
    ctx.lineTo(26, -13);
    ctx.quadraticCurveTo(42, -9, 40, 4);
    ctx.lineTo(-25, 4);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(-25, -4, 66, 9);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function drawToiFace(ctx, hx, hy, rx, ry, view, emo, mouthOpen, blink, opts = {}) {
  if (view === "back" || view === "backQuarter") return;
  const { isChild = false, isPhonePose = false, isHero = false, isBaldHoodie = false, isMom = false, tone = getTonePalette("warm_indoor") } = opts;

  const preset = FACE_STATE_TABLE[emo] || FACE_STATE_TABLE.binh_thuong;
  let eyeMode = blink ? "blink" : preset.eyes;
  if (!blink && isPhonePose && (emo === "binh_thuong" || emo === "lo")) eyeMode = "half_lid";
  let mouthMode = preset.mouth;
  if (isPhonePose && (emo === "binh_thuong" || emo === "lo")) mouthMode = "flat";

  const shiftX = view === "threeQuarter" ? 22 : view === "profile" ? 56 : 0;
  const eyeY = hy + (isChild ? 10 : isBaldHoodie ? 24 : isHero ? 10 : 12);
  const browY = eyeY - (isChild ? 34 : isBaldHoodie ? 42 : isHero ? 40 : 40);
  const mouthY = hy + (isChild ? 44 : isBaldHoodie ? 66 : isHero ? 54 : 54);
  const eyeSep = view === "threeQuarter" ? (isBaldHoodie ? 38 : 34) : (isBaldHoodie ? 46 : 41);
  const eyeSlots = view === "profile"
    ? [{ ex: hx + shiftX, scX: 0.78 }]
    : [
      { ex: hx + shiftX - eyeSep, scX: view === "threeQuarter" ? 0.88 : 1.0 },
      { ex: hx + shiftX + eyeSep * (view === "threeQuarter" ? 0.88 : 1.0), scX: 1.0 },
    ];

  // Soft rosy airbrushed cheek blush (clipped subtle alpha inside head)
  if (!opts.noBlush && preset.blush > 0.05) {
    ctx.save();
    for (const sl of eyeSlots) {
      const bx = sl.ex + (sl.ex < hx + shiftX ? -18 : 18);
      const bg = ctx.createRadialGradient(bx, eyeY + 24, 2, bx, eyeY + 24, 22);
      bg.addColorStop(0, `rgba(244, 132, 146, ${preset.blush})`);
      bg.addColorStop(1, "rgba(244, 132, 146, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, eyeY + 24, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Expressive TOI eyebrows (medium-clean on Hero & Mom, thicker expressive on bald hoodie guy!)
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = isBaldHoodie ? 11.5 : isHero ? 8.5 : isChild ? 8.5 : 8.8;
  ctx.lineCap = "round";
  eyeSlots.forEach((sl, idx) => {
    const bw = (isChild ? 18 : isBaldHoodie ? 27 : 24) * sl.scX;
    let tilt = 0;
    let dy = 0;
    if (preset.brows === "angry") tilt = idx === 0 ? 7 : -7;
    else if (preset.brows === "worried") tilt = idx === 0 ? -5.5 : 5.5;
    else if (preset.brows === "raised_one" && idx === 1) dy = -10;
    else if (isBaldHoodie) tilt = idx === 0 ? -2.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(sl.ex - bw, browY + dy - tilt);
    ctx.quadraticCurveTo(sl.ex, browY + dy - (isChild ? 7 : isMom ? 6 : 3), sl.ex + bw, browY + dy + tilt);
    ctx.stroke();
  });
  ctx.restore();

  // Deep-indigo glossy oval eyes with violet lower bounce & dual catchlights
  eyeSlots.forEach((sl) => {
    const erx = (isChild ? 15.5 : isBaldHoodie ? 19.5 : 18.5) * sl.scX;
    const ery = eyeMode === "wide" ? (isChild ? 25 : 28) : (isChild ? 21 : isBaldHoodie ? 23 : 25);

    if (eyeMode === "blink") {
      ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sl.ex - erx, eyeY + 2);
      ctx.quadraticCurveTo(sl.ex, eyeY + 10, sl.ex + erx, eyeY + 2);
      ctx.stroke();
      return;
    }
    if (eyeMode === "happy") {
      ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(sl.ex, eyeY + 8, erx * 0.90, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = "#1b1046";
    ctx.fillRect(sl.ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, ery * 2 + 4);
    ctx.fillStyle = "#4b3b8f";
    ctx.beginPath();
    ctx.ellipse(sl.ex, eyeY + ery * 0.72, erx * 0.84, ery * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dual catchlights (big upper-left + crisp smaller lower-right!)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(sl.ex - erx * 0.30, eyeY - ery * 0.28, erx * 0.34, ery * 0.27, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sl.ex + erx * 0.30, eyeY + ery * 0.22, Math.max(3.0, erx * 0.17), 0, Math.PI * 2);
    ctx.fill();

    // Half-lidded flat upper lid (exact Ảnh 2 left guy look!)
    if (eyeMode === "half_lid" || eyeMode === "squint") {
      const lidY = eyeMode === "half_lid" ? eyeY - ery * 0.26 : eyeY - ery * 0.32;
      ctx.fillStyle = tone.skinMid;
      ctx.fillRect(sl.ex - erx - 4, eyeY - ery - 4, erx * 2 + 8, lidY - (eyeY - ery - 4));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9.0;
      ctx.beginPath();
      ctx.moveTo(sl.ex - erx - 4, lidY);
      ctx.lineTo(sl.ex + erx + 4, lidY + (eyeMode === "squint" ? 4 : 0));
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (eyeMode === "crying") {
      ctx.fillStyle = "#67e8f9";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(sl.ex + erx * 0.85, eyeY + ery * 0.9, 6, 11, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  });

  // Mouth / lip-sync D-mouth (refined crisp TOI curve, never a thick floating ring!)
  const mx = hx + shiftX;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (mouthOpen > 0.14 && !(emo === "lo" && mouthOpen < 0.32)) {
    const mw = 20 + mouthOpen * 10;
    const mh = 11 + mouthOpen * 16;
    ctx.beginPath();
    ctx.moveTo(mx - mw, mouthY - 3);
    ctx.lineTo(mx + mw, mouthY - 3);
    ctx.quadraticCurveTo(mx + mw * 0.85, mouthY + mh * 1.15, mx, mouthY + mh * 1.25);
    ctx.quadraticCurveTo(mx - mw * 0.85, mouthY + mh * 1.15, mx - mw, mouthY - 3);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + mh * 0.88, mw * 0.68, mh * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (mouthMode === "smile_wide") {
    ctx.beginPath();
    ctx.moveTo(mx - 23, mouthY - 3);
    ctx.quadraticCurveTo(mx, mouthY + 25, mx + 23, mouthY - 3);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 13, 14, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (mouthMode === "o_shock") {
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 4, 12, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 13, 7.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mouthMode === "flat") {
    ctx.lineWidth = 9.2;
    ctx.beginPath(); ctx.moveTo(mx - 14, mouthY + 2); ctx.lineTo(mx + 14, mouthY + 2); ctx.stroke();
  } else if (mouthMode === "sad" || mouthMode === "sad_grit") {
    ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.arc(mx, mouthY + 16, 16, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  } else {
    ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.arc(mx, mouthY - 12, 20, Math.PI * 0.24, Math.PI * 0.76); ctx.stroke();
  }
  ctx.restore();
}

// Exact Ảnh 1 11-spike golden-blonde hero hair (ported & scaled S=2.18 from stickman25d_engine.js!)
function drawHeroSpikyHair(ctx, hx, hy, ry, st, isBack) {
  ctx.save();
  ctx.translate(hx, hy);
  const S = 2.18;
  ctx.scale(S, S);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const traceHair = () => {
    ctx.beginPath();
    ctx.moveTo(-48, 12);
    ctx.lineTo(-56, -2);
    ctx.lineTo(-47, -14);
    ctx.lineTo(-68, -28);
    ctx.lineTo(-53, -44);
    ctx.lineTo(-64, -64);
    ctx.lineTo(-38, -64);
    ctx.lineTo(-38, -88);
    ctx.lineTo(-14, -72);
    ctx.lineTo(2, -96);
    ctx.lineTo(18, -72);
    ctx.lineTo(42, -88);
    ctx.lineTo(40, -64);
    ctx.lineTo(66, -62);
    ctx.lineTo(48, -42);
    ctx.lineTo(68, -28);
    ctx.lineTo(48, -16);
    ctx.lineTo(54, 4);
    if (isBack) {
      ctx.quadraticCurveTo(0, (ry / S) * 0.58 + 14, -48, 12);
    } else {
      // 5 organically arched forehead bangs cleanly above eyebrows + curved white ear notch!
      ctx.quadraticCurveTo(44, -14, 38, -22);
      ctx.lineTo(31, -8);
      ctx.quadraticCurveTo(22, -24, 16, -28);
      ctx.lineTo(8, -12);
      ctx.quadraticCurveTo(-2, -28, -8, -32);
      ctx.lineTo(-17, -13);
      ctx.quadraticCurveTo(-26, -26, -32, -26);
      ctx.lineTo(-38, -6);
      ctx.quadraticCurveTo(-42, 0, -48, 12);
    }
    ctx.closePath();
  };

  traceHair();
  const hg = ctx.createLinearGradient(0, -96, 0, 8);
  hg.addColorStop(0, "#ffea61");
  hg.addColorStop(0.58, "#ffd23f");
  hg.addColorStop(1, "#dfa022");
  ctx.fillStyle = hg;
  ctx.fill();

  ctx.save();
  traceHair();
  ctx.clip();
  // 4 separated pale-lemon diamond/M-shaped sheen clusters (exact Ảnh 1!)
  ctx.fillStyle = "#fff5a8";
  const clusters = [
    [[-46, -42], [-34, -56], [-24, -44], [-34, -36]],
    [[-18, -46], [-4, -62], [8, -48], [-4, -40]],
    [[14, -48], [28, -62], [40, -48], [28, -40]],
    [[38, -34], [52, -44], [58, -32], [46, -26]],
  ];
  for (const pts of clusters) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  traceHair();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK / S;
  ctx.stroke();
  ctx.restore();
}

function drawHeadAssembly(ctx, st, hx, hy, view, tone, emo, mouthOpen, blink, isPhonePose) {
  const isChild = Boolean(st.isChild);
  const isHero = st.archetype === "hero_muscle";
  const isBaldHoodie = st.archetype === "blue_hoodie_bald";
  const isMom = st.archetype === "mom_cardigan";

  // Tailored TOI cranium shapes: bald hoodie slightly taller smooth egg (Ảnh 2 left), hero compact round-chibi (Ảnh 1)
  const rx = (isChild ? 112 : isBaldHoodie ? 104 : isHero ? 106 : 106) * st.headScale;
  const ry = (isChild ? 102 : isBaldHoodie ? 113 : isHero ? 102 : 104) * st.headScale;
  const isBack = view === "back" || view === "backQuarter";

  // Delicate ear ONLY for Mom/earrings or side-view female (keeps Hero & bald hoodie silhouette clean!)
  if (st.earrings) {
    ctx.save();
    const drawEarAndDrop = (ex, sideSign) => {
      ctx.beginPath();
      ctx.ellipse(ex, hy + 10, 14, 21, sideSign * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinMid; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      // Lavender-pearl earlobe stud + gold oval drop pendant (exact Ảnh 2 Mom!)
      ctx.beginPath();
      ctx.ellipse(ex - sideSign * 2, hy + 30, 8, 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e0d8f5"; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(ex - sideSign * 4, hy + 46, 7.5, 11.5, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = "#f2b82e"; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
    };
    if (view === "front" || view === "back") {
      drawEarAndDrop(hx - rx + 2, -1);
      drawEarAndDrop(hx + rx - 2, 1);
    } else {
      const earX = view === "backQuarter" ? hx - rx * 0.35 : hx - rx * 0.94;
      drawEarAndDrop(earX, -1);
    }
    ctx.restore();
  }

  // Back hair layer for curly afro
  if (st.hairStyle === "curly_afro" && !isBack) {
    ctx.fillStyle = st.hair;
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.beginPath(); ctx.arc(hx + Math.cos(a) * rx * 0.92, hy - 18 + Math.sin(a) * ry * 0.85, 32, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // Head silhouette with warm porcelain-peach linear gradient + clipped lavender crescent & warm rim!
  const traceHead = () => {
    ctx.beginPath();
    if (isChild) {
      ctx.moveTo(hx, hy - ry);
      ctx.bezierCurveTo(hx + rx * 0.94, hy - ry, hx + rx * 1.12, hy + ry * 0.16, hx + rx * 0.96, hy + ry * 0.62);
      ctx.quadraticCurveTo(hx + rx * 0.72, hy + ry * 1.03, hx, hy + ry * 1.01);
      ctx.quadraticCurveTo(hx - rx * 0.72, hy + ry * 1.03, hx - rx * 0.96, hy + ry * 0.62);
      ctx.bezierCurveTo(hx - rx * 1.12, hy + ry * 0.16, hx - rx * 0.94, hy - ry, hx, hy - ry);
    } else {
      ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
    }
  };
  ctx.save();
  traceHead();
  const hg = ctx.createLinearGradient(hx + rx * 0.65, hy - ry * 0.75, hx - rx * 0.75, hy + ry * 0.85);
  hg.addColorStop(0, tone.skinLit);
  hg.addColorStop(0.65, tone.skinMid);
  hg.addColorStop(1, tone.skinMid);
  ctx.fillStyle = hg;
  ctx.fill();

  ctx.save();
  traceHead();
  ctx.clip();
  // Clipped soft crescent shadow on lower-left rim
  ctx.fillStyle = tone.skinShade;
  ctx.beginPath();
  ctx.ellipse(hx - rx * 0.24, hy + ry * 0.14, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(hx + rx * 0.10, hy - ry * 0.08, rx * 0.93, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  // Subtle warm rim arc on upper-right edge
  ctx.strokeStyle = tone.rim;
  ctx.lineWidth = 8.0;
  ctx.beginPath();
  ctx.arc(hx + 2, hy + 2, rx * 0.95, -Math.PI * 0.48, Math.PI * 0.08);
  ctx.stroke();
  ctx.restore();

  traceHead();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();
  ctx.restore();

  // Face features
  drawToiFace(ctx, hx, hy, rx, ry, view, emo, mouthOpen, blink, {
    isChild, isPhonePose, isHero, isBaldHoodie, isMom, noBlush: st.noBlush, tone,
  });

  if (st.hairStyle === "bald") return;

  if (st.hairStyle === "spiky_blonde_hero") {
    drawHeroSpikyHair(ctx, hx, hy, ry, st, isBack);
  } else if (st.hairStyle === "top_bun") {
    // Mom's signature sweeping chestnut side-part bangs + 3-coil braided top-bun (exact Ảnh 2 right!)
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // 3-coil braided top bun
    const bunX = hx - 4;
    const bunY = hy - ry - 18;
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    ctx.beginPath(); ctx.ellipse(bunX - 18, bunY + 4, 24, 20, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bunX + 18, bunY + 4, 24, 20, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bunX, bunY - 4, 34, 27, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = st.hairShade; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(bunX, bunY - 4, 20, Math.PI * 0.2, Math.PI * 1.15); ctx.stroke();

    // Sweeping diagonal side-part hair dome
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 5, ry * 0.88, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 6, rx + 4, Math.PI * 0.96, Math.PI * 2.04);
      ctx.quadraticCurveTo(hx + rx * 0.72, hy - ry * 0.42, hx + 18, hy - ry * 0.56);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.34, hx - rx - 3, hy - 4);
      ctx.closePath();
    }
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    // Fine curved brown hair-strand lines radiating from side part
    ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.0;
    for (const [sx, sy, cx, cy, ex, ey] of [
      [18, -ry + 6, -18, -ry * 0.76, -rx * 0.78, -26],
      [20, -ry + 8, 2, -ry * 0.72, -rx * 0.42, -48],
      [24, -ry + 10, 52, -ry * 0.76, rx * 0.82, -26],
      [28, -ry + 12, 66, -ry * 0.60, rx * 0.92, -6],
    ]) {
      ctx.beginPath(); ctx.moveTo(hx + sx, hy + sy); ctx.quadraticCurveTo(hx + cx, hy + cy, hx + ex, hy + ey); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "baby_swirl") {
    // Iconic curly purple-indigo top-knot swirl (Ảnh 2 right baby!)
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = INK; ctx.lineWidth = 21;
    ctx.beginPath();
    ctx.moveTo(hx, hy - ry + 8);
    ctx.bezierCurveTo(hx - 14, hy - ry - 52, hx + 46, hy - ry - 64, hx + 28, hy - ry - 18);
    ctx.stroke();
    ctx.strokeStyle = st.hair; ctx.lineWidth = 11.5;
    ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "twin_pigtails") {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + sx * (rx * 0.94), hy - ry * 0.46, 32, 46, sx * -0.55, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + sx * (rx * 0.72), hy - ry * 0.62, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#f5c842"; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(hx, hy - 14, rx * 0.98, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "orange_braid") {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy - 14, rx + 5, isBack ? ry * 0.88 : ry * 0.74, 0, isBack ? 0 : Math.PI * 1.02, isBack ? Math.PI * 2 : Math.PI * 1.98);
    ctx.closePath();
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    if (isBack) {
      for (let bi = 0; bi < 6; bi++) {
        const by = hy + 36 + bi * 32;
        ctx.beginPath();
        ctx.ellipse(hx + (bi % 2 === 0 ? -4 : 4), by, 22 - bi * 1.5, 19, 0, 0, Math.PI * 2);
        ctx.fillStyle = st.hair; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
      }
      roundRectPath(ctx, hx - 16, hy + 214, 32, 14, 6);
      ctx.fillStyle = "#e58a4f"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "curly_afro") {
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    const puffs = [[-72, -66, 35], [-33, -90, 37], [16, -96, 39], [62, -74, 35], [-84, -24, 29], [82, -28, 29], [0, -66, 42]];
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr * 0.56, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    });
    ctx.restore();
  } else {
    ctx.save();
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 5, ry * 0.88, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 10, rx + 3, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(hx + rx * 0.35, hy - ry * 0.44, hx, hy - ry * 0.52);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.42, hx - rx - 3, hy - 16);
    }
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    if (st.beanie) {
      ctx.beginPath();
      ctx.arc(hx, hy - 22, rx + 8, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath();
      ctx.fillStyle = st.beanieCol || "#f59e0b"; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      roundRectPath(ctx, hx - rx - 7, hy - 34, (rx + 7) * 2, 26, 11);
      ctx.fillStyle = "#fde68a"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

// Ported & scaled (S=2.35) from stickman25d_engine.js drawMuscularTorso2D — EXACT Ảnh 1 neck/clavicles & royal-blue tank!
function drawMuscularTorso(ctx, st, tx, botY, isBack, tone) {
  const S = 2.35;
  ctx.save();
  ctx.translate(tx, botY - 8);
  ctx.scale(S, S);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. Sculpted neck & clavicles
  const traceNeck = () => {
    ctx.beginPath();
    ctx.moveTo(-36, -80);
    ctx.quadraticCurveTo(-20, -90, -14, -99);
    ctx.lineTo(14, -99);
    ctx.quadraticCurveTo(20, -90, 36, -80);
    ctx.lineTo(32, -52);
    ctx.lineTo(-32, -52);
    ctx.closePath();
  };
  traceNeck();
  ctx.fillStyle = tone.skinLit;
  ctx.fill();
  ctx.save();
  traceNeck();
  ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.fillRect(-38, -101, 20, 48);
  ctx.fillRect(-16, -100, 32, 12);
  ctx.restore();
  traceNeck();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK / S;
  ctx.stroke();

  if (!isBack) {
    ctx.strokeStyle = "rgba(36,27,75,0.52)";
    ctx.lineWidth = 2.6 / S;
    ctx.beginPath();
    ctx.moveTo(-9, -95); ctx.lineTo(-4, -82);
    ctx.moveTo(9, -95); ctx.lineTo(4, -82);
    ctx.moveTo(-24, -77); ctx.quadraticCurveTo(-11, -74, -3, -79);
    ctx.moveTo(24, -77); ctx.quadraticCurveTo(11, -74, 3, -79);
    ctx.stroke();
  }

  // 2. V-tapered Royal-Blue Muscle Tank Top
  const traceTank = () => {
    ctx.beginPath();
    ctx.moveTo(-33, -84);
    ctx.lineTo(-20, -84);
    ctx.quadraticCurveTo(0, isBack ? -72 : -61, 20, -84);
    ctx.lineTo(33, -84);
    ctx.quadraticCurveTo(30, -56, 39, -49);
    ctx.lineTo(28, 4);
    ctx.quadraticCurveTo(0, 8, -28, 4);
    ctx.lineTo(-39, -49);
    ctx.quadraticCurveTo(-30, -56, -33, -84);
    ctx.closePath();
  };
  traceTank();
  const tg = ctx.createLinearGradient(-39, -84, 39, 8);
  tg.addColorStop(0, st.shirtHi || "#2e8eff");
  tg.addColorStop(0.55, st.shirt || "#0068f0");
  tg.addColorStop(1, st.shirtShade || "#0044b3");
  ctx.fillStyle = tg;
  ctx.fill();

  ctx.save();
  traceTank();
  ctx.clip();
  // Double Cyan + White athletic piping
  const drawTrimPath = (drawFn) => {
    ctx.strokeStyle = st.shirtTrim || "#42def7";
    ctx.lineWidth = 10.2;
    drawFn(); ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.8;
    drawFn(); ctx.stroke();
  };
  drawTrimPath(() => { ctx.beginPath(); ctx.moveTo(-20, -85); ctx.quadraticCurveTo(0, isBack ? -72 : -61, 20, -85); });
  drawTrimPath(() => { ctx.beginPath(); ctx.moveTo(-33, -85); ctx.quadraticCurveTo(-30, -56, -40, -48); });
  drawTrimPath(() => { ctx.beginPath(); ctx.moveTo(33, -85); ctx.quadraticCurveTo(30, -56, 40, -48); });

  if (!isBack) {
    // Shaded pectoral plates + glossy highlight ovals
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#0049b8";
      ctx.beginPath();
      ctx.moveTo(side * 2, -42);
      ctx.quadraticCurveTo(side * 19, -39, side * 28, -50);
      ctx.lineTo(side * 26, -41);
      ctx.quadraticCurveTo(side * 16, -34, side * 2, -38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(92,182,255,0.42)";
      ctx.beginPath();
      ctx.ellipse(side * 13, -51, 10.5, 6.8, side * -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft cel-shaded 3x2 abdominal tone blocks (NO heavy black boxes!)
    const abRows = [[-33, 11.5, 10.5], [-20, 11.0, 10.0], [-8, 9.8, 9.0]];
    for (const [ay, aw, ah] of abRows) {
      for (const side of [-1, 1]) {
        const bx = side < 0 ? -aw - 1.5 : 1.5;
        roundRectPath(ctx, bx, ay, aw, ah, 3.8);
        ctx.fillStyle = "#0055cc"; ctx.fill();
        ctx.fillStyle = "rgba(96,184,255,0.36)";
        roundRectPath(ctx, bx + 1.2, ay + 1.0, aw - 2.4, ah * 0.42, 2.2);
        ctx.fill();
        ctx.strokeStyle = "rgba(20,27,102,0.68)";
        ctx.lineWidth = 2.5 / S;
        roundRectPath(ctx, bx, ay, aw, ah, 3.8);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "#141b66";
    ctx.lineWidth = 3.2 / S;
    ctx.beginPath();
    ctx.moveTo(0, -60); ctx.lineTo(0, -37);
    ctx.moveTo(-2, -42); ctx.quadraticCurveTo(-18, -38, -28, -48);
    ctx.moveTo(2, -42); ctx.quadraticCurveTo(18, -38, 28, -48);
    ctx.stroke();
  }
  ctx.restore();

  traceTank();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK / S;
  ctx.stroke();
  ctx.restore();
}

function drawTorso(ctx, st, tx, topY, botY, view, tone, isChairSit) {
  const isBack = view === "back" || view === "backQuarter";
  if (st.muscular) {
    drawMuscularTorso(ctx, st, tx, botY, isBack, tone);
    return;
  }

  const w = st.isChild ? 156 : st.cardigan ? 168 : 172;
  const hw = w * 0.5;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (st.dress) {
    const hemY = isChairSit ? -92 : -62;
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.72, topY);
    ctx.lineTo(tx + hw * 0.72, topY);
    ctx.lineTo(tx + hw * 1.28, hemY);
    ctx.quadraticCurveTo(tx, hemY + 18, tx - hw * 1.28, hemY);
    ctx.closePath();
    ctx.fillStyle = st.shirt; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    roundRectPath(ctx, tx - hw * 0.78, topY + 108, w * 0.78, 22, 8);
    ctx.fillStyle = st.shirtTrim; ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  if (st.cardigan && st.dressInner) {
    // Mom's long pleated dark-navy skirt/dress with natural seated lap-to-knee bend (exact Ảnh 2 right!)
    const hemY = isChairSit ? -82 : -66;
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.76, topY + 6);
    ctx.lineTo(tx + hw * 0.76, topY + 6);
    if (isChairSit) {
      ctx.lineTo(tx + hw * 0.90, botY + 8);
      ctx.quadraticCurveTo(tx + hw * 1.18, botY + 42, tx + hw * 1.10, botY + 76);
      ctx.lineTo(tx + hw * 1.06 + 12, hemY);
      ctx.quadraticCurveTo(tx + 6, hemY + 14, tx - hw * 0.98 + 8, hemY);
      ctx.lineTo(tx - hw * 0.94, botY + 72);
      ctx.quadraticCurveTo(tx - hw * 0.98, botY + 38, tx - hw * 0.82, botY + 8);
    } else {
      ctx.lineTo(tx + hw * 1.06, hemY);
      ctx.quadraticCurveTo(tx, hemY + 14, tx - hw * 1.04, hemY);
    }
    ctx.closePath();
    ctx.fillStyle = st.pants; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = st.pantsShade;
    ctx.fillRect(tx - hw * 1.2, botY + 12, hw * 2.6, 24);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    // Soft curved pleat lines following seated knee contour
    ctx.strokeStyle = "rgba(10,14,28,0.55)"; ctx.lineWidth = 2.8;
    for (const ox of [-38, -12, 16, 42]) {
      ctx.beginPath();
      ctx.moveTo(tx + ox, botY + 16);
      if (isChairSit) {
        ctx.quadraticCurveTo(tx + ox * 1.12 + 8, botY + 72, tx + ox * 1.10 + 10, hemY - 2);
      } else {
        ctx.lineTo(tx + ox * 1.12, hemY - 2);
      }
      ctx.stroke();
    }

    // Coral-orange cardigan jacket body with smoothly rounded shoulders
    const traceCardigan = () => {
      ctx.beginPath();
      ctx.moveTo(tx - hw * 0.66, topY + 2);
      ctx.lineTo(tx + hw * 0.66, topY + 2);
      ctx.quadraticCurveTo(tx + hw * 0.94, topY + 8, tx + hw * 0.96, topY + 42);
      ctx.lineTo(tx + hw * 0.94, botY + 28);
      ctx.quadraticCurveTo(tx, botY + 34, tx - hw * 0.94, botY + 28);
      ctx.lineTo(tx - hw * 0.96, topY + 42);
      ctx.quadraticCurveTo(tx - hw * 0.94, topY + 8, tx - hw * 0.66, topY + 2);
      ctx.closePath();
    };
    traceCardigan();
    ctx.fillStyle = st.shirt; ctx.fill();
    ctx.save();
    traceCardigan();
    ctx.clip();
    ctx.fillStyle = st.shirtShade;
    ctx.fillRect(tx - hw - 4, topY, 34, botY - topY + 40);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    if (!isBack) {
      // Open front panel revealing navy inner dress
      ctx.fillStyle = st.shirtInner || st.pants;
      ctx.beginPath();
      ctx.moveTo(tx - 24, topY + 2); ctx.lineTo(tx + 24, topY + 2);
      ctx.lineTo(tx + 16, botY + 30); ctx.lineTo(tx - 16, botY + 30);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
      // Ribbed patch pockets & wooden button
      roundRectPath(ctx, tx - hw * 0.78, botY - 48, 36, 48, 7);
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(tx + 34, botY - 12, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = "#fde68a"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.0; ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Pullover Hoodie / Onesie / Sweater / Suit body
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.84, topY);
    ctx.quadraticCurveTo(tx, topY - 10, tx + hw * 0.84, topY);
    ctx.lineTo(tx + hw * 0.98, botY + 12);
    ctx.quadraticCurveTo(tx, botY + 24, tx - hw * 0.98, botY + 12);
    ctx.closePath();
  };
  traceBody();
  const bg = ctx.createLinearGradient(tx - hw, topY, tx + hw, botY);
  bg.addColorStop(0, st.shirtHi || st.shirt);
  bg.addColorStop(0.55, st.shirt);
  bg.addColorStop(1, st.shirtShade || st.shirt);
  ctx.fillStyle = bg; ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = st.shirtShade || st.shirt;
  ctx.fillRect(tx - hw - 6, topY, 32, botY - topY + 30);
  if (st.shirtStripe) {
    ctx.fillStyle = st.shirtStripe;
    ctx.fillRect(tx - hw - 4, topY + 58, w + 8, 28);
    ctx.fillRect(tx - hw - 4, topY + 122, w + 8, 28);
  }
  ctx.restore();

  traceBody(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

  if (st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie) {
    if (!isBack) {
      // Kangaroo pocket
      ctx.beginPath();
      ctx.moveTo(tx - 54, botY - 58);
      ctx.lineTo(tx + 54, botY - 58);
      ctx.lineTo(tx + 64, botY - 4);
      ctx.lineTo(tx - 64, botY - 4);
      ctx.closePath();
      ctx.fillStyle = st.shirtShade; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();

      // Organic wavy cyan drawstrings + rectangular aglets (exact Ảnh 2!)
      for (const sx of [-1, 1]) {
        ctx.strokeStyle = INK; ctx.lineWidth = 14.5; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx + sx * 20, topY + 18);
        ctx.bezierCurveTo(tx + sx * 42, topY + 56, tx + sx * 6, topY + 84, tx + sx * 26, topY + 118);
        ctx.stroke();
        ctx.strokeStyle = st.shirtTrim || "#4ad7f5"; ctx.lineWidth = 8.0;
        ctx.stroke();
        roundRectPath(ctx, tx + sx * 26 - 7, topY + 114, 14, 24, 4);
        ctx.fillStyle = st.shirtTrim || "#4ad7f5"; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
      }
    }
  } else if (st.suit && !isBack) {
    ctx.beginPath(); ctx.moveTo(tx - 24, topY); ctx.lineTo(tx, topY + 86); ctx.lineTo(tx + 24, topY); ctx.closePath();
    ctx.fillStyle = st.shirtInner; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
    ctx.fillStyle = st.shirtTrim;
    ctx.beginPath(); ctx.moveTo(tx - 8, topY + 12); ctx.lineTo(tx + 8, topY + 12); ctx.lineTo(tx, topY + 84); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Smooth crescent hood bowl behind lower third of head (exact Ảnh 2 left — zero pointy horns!)
function drawOpenHoodCollar(ctx, st, hx, topY, tone) {
  if (!(st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie)) return;
  const cy = topY - 12;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(hx, cy, 116, 58, 0, 0, Math.PI * 2);
  ctx.fillStyle = st.shirt;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = st.shirtShade || "#063b8e";
  ctx.beginPath();
  ctx.ellipse(hx, cy - 6, 94, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(hx, cy, 116, 58, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUTER_INK;
  ctx.stroke();
  ctx.restore();
}

// Chubby baby cradled directly inside Mom's arms (exact Ảnh 2 right — zero Z-fighting!)
function drawCradledBabyInArms(ctx, bx, by, tone, opts = {}) {
  const emo = opts.babyEmotion || "binh_thuong";
  const mouthOpen = opts.babyMouthOpen || 0;
  const blink = Boolean(opts.babyBlink);
  const babyHair = "#4d2778";
  const onesie = "#ee8a3e";
  const onesieShade = "#c96420";

  ctx.save();
  ctx.translate(bx, by);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Dangling chubby bent legs & orange booties resting over Mom's lap
  for (const sx of [-1, 1]) {
    drawTaperedClothSegment(ctx, sx * 24, 154, sx * 36, 198, 22, 18, onesie, onesieShade, { inkW: 4.6, sideSign: sx });
    ctx.beginPath(); ctx.ellipse(sx * 42, 206, 23, 14, sx * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = onesieShade; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
  }

  // Apricot onesie torso
  ctx.beginPath();
  ctx.ellipse(0, 118, 56, 62, 0, 0, Math.PI * 2);
  ctx.fillStyle = onesie; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = onesieShade;
  ctx.beginPath(); ctx.ellipse(-18, 130, 44, 54, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 118, 56, 62, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();

  // Pear-cheeked baby head (exact Ảnh 2!)
  const rx = 80;
  const ry = 76;
  const traceBabyHead = () => {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.94, -ry, rx * 1.12, ry * 0.16, rx * 0.96, ry * 0.62);
    ctx.quadraticCurveTo(rx * 0.72, ry * 1.03, 0, ry * 1.01);
    ctx.quadraticCurveTo(-rx * 0.72, ry * 1.03, -rx * 0.96, ry * 0.62);
    ctx.bezierCurveTo(-rx * 1.12, ry * 0.16, -rx * 0.94, -ry, 0, -ry);
  };
  traceBabyHead();
  const bhg = ctx.createLinearGradient(rx * 0.5, -ry * 0.7, -rx * 0.6, ry * 0.8);
  bhg.addColorStop(0, tone.skinLit);
  bhg.addColorStop(1, tone.skinMid);
  ctx.fillStyle = bhg; ctx.fill();
  ctx.save();
  traceBabyHead();
  ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.beginPath(); ctx.ellipse(-rx * 0.24, ry * 0.16, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bhg;
  ctx.beginPath(); ctx.ellipse(rx * 0.10, -ry * 0.08, rx * 0.92, ry * 0.90, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  traceBabyHead();
  ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();

  // Iconic purple-indigo curled hair swirl on baby's head
  ctx.strokeStyle = INK; ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(-2, -ry + 6);
  ctx.bezierCurveTo(-14, -ry - 42, 34, -ry - 50, 22, -ry - 14);
  ctx.stroke();
  ctx.strokeStyle = babyHair; ctx.lineWidth = 8.5;
  ctx.stroke();

  // Tiny sweet baby face scaled cleanly
  ctx.save();
  ctx.translate(0, 6);
  ctx.scale(0.72, 0.72);
  drawToiFace(ctx, 0, 0, 100, 96, "front", emo, mouthOpen, blink, { isChild: true, tone });
  ctx.restore();

  ctx.restore();
}

function renderToiPuppet(ctx, st, view, flipX, poseName, opts, tone) {
  const { t = 0, u = 0, emotion = "binh_thuong", mouthOpen = 0, blink = false, seed = 0, cradleBaby = false } = opts;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const isChild = Boolean(st.isChild);
  const isPhone = poseName === "use_phone" || poseName === "phone";
  const isFloorSit = poseName === "sit_floor";
  const isChairSit = poseName === "sit" || isPhone || poseName === "cradle_baby";
  const isSit = isFloorSit || isChairSit;
  const isCradling = poseName === "cradle_baby" && st.archetype === "mom_cardigan" && cradleBaby;
  const idle = computeIdleLayer(seed, t, mouthOpen, poseName === "talk" || mouthOpen > 0.08, false);
  const pop = anticipationCurve(u, 0.10, 0.40);

  ctx.save();
  ctx.translate(CENTER_X, GROUND_Y);

  // Full-body rotation for slips/falls
  let bodyRot = 0;
  let bodyYOff = 0;
  if (poseName === "slip_trash") {
    if (u < 0.20) { const k = clamp01(u / 0.20); bodyRot = -0.68 * k * k; bodyYOff = -36 * k; }
    else if (u < 0.46) { const k = clamp01((u - 0.20) / 0.26); bodyRot = lerp(-0.68, 1.38, smoothstep(0, 1, k)); bodyYOff = lerp(-36, -64, k); }
    else { const p = clamp01((u - 0.46) / 0.54); bodyRot = 1.44 + Math.exp(-p * 5) * Math.sin(p * 24) * 0.12; bodyYOff = -58; }
  } else if (poseName === "fall") {
    const k = snappyOvershoot(clamp01(u * 2.0));
    bodyRot = 1.38 * clamp01(k);
    bodyYOff = -48 * clamp01(k);
  }
  ctx.translate(0, bodyYOff);
  ctx.rotate(bodyRot);

  // Horizontal turnaround flip + subtle breathing squash-and-stretch
  ctx.scale(flipX * idle.breathScaleX, idle.breathScaleY);

  const charScale = isChild ? 0.62 : 1.0;
  ctx.scale(charScale, charScale);

  // True sofa-cushion sitting anatomy: hipY = -368 sits ON TOP of the 3D sofa cushion, shins drop to floor y=0!
  const hipY = isChild
    ? (isFloorSit ? -120 : isChairSit ? -245 : -138)
    : (isFloorSit ? -190 : isChairSit ? -368 : st.muscular ? -345 : -355);
  const torsoH = isChild ? 178 : (st.muscular ? 215 : 238);
  const topY = hipY - torsoH;
  const hunchDrop = (isPhone && st.archetype === "blue_hoodie_bald") ? 24 : 0;
  const headY = topY - (isChild ? 92 : st.muscular ? 104 : 104) + hunchDrop + idle.headBobPitch * 34;
  const walkS = poseName === "walk" ? Math.sin(t * 7.8 + seed) : poseName === "run" ? Math.sin(t * 13 + seed) : 0;

  // --- 1. LEGS & SHOES ---
  const legSpread = isChild ? 46 : 46;
  const isSlide = st.archetype === "blue_hoodie_bald";
  if (isChairSit && !st.dress && !st.cardigan) {
    // Plush foreshortened forward thighs resting ON cushion -> full-length shins dropping down to floor y=0!
    for (const sx of [-1, 1]) {
      const kneeX = sx * (legSpread + 12);
      const kneeY = hipY + 76;
      const ankleX = sx * (legSpread + 20);
      const ankleY = -18;
      drawTaperedClothSegment(ctx, sx * legSpread, hipY + 6, kneeX, kneeY, 40, 39, st.pantsShade, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawTaperedClothSegment(ctx, kneeX, kneeY, ankleX, ankleY, 39, 31, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: sx });
      drawShoe(ctx, ankleX, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (isFloorSit) {
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(ctx, sx * legSpread, hipY + 12, sx * (legSpread + 24), -22, 34, 30, st.pants, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawShoe(ctx, sx * (legSpread + 28), 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (!st.dress && !st.cardigan) {
    const stride = walkS * 72;
    drawTaperedClothSegment(ctx, -legSpread, hipY + 2, -legSpread - stride, -18, 36, 28, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: -1 });
    drawShoe(ctx, -legSpread - stride, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    drawTaperedClothSegment(ctx, legSpread, hipY + 2, legSpread + stride, -18, 36, 28, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: 1 });
    drawShoe(ctx, legSpread + stride, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
  } else {
    // Ankles & brown flat loafers peeking below Mom's/Mai's pleated midi skirt!
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(ctx, sx * 36, -98, sx * 36, -16, 17, 14, tone.skinMid, tone.skinShade, { inkW: 4.8, sideSign: sx });
      drawShoe(ctx, sx * 36, 0, 1, st.shoe, st.shoeAcc || st.shirtTrim, false);
    }
  }

  // --- 2. OPEN HOOD COLLAR BEHIND HEAD (for blue hoodie!) ---
  if (!st.muscular) {
    drawOpenHoodCollar(ctx, st, 0, topY + (isPhone ? 20 : 12), tone);
  }

  // --- 3. TORSO ---
  drawTorso(ctx, st, 0, topY, hipY, view, tone, isChairSit);

  // --- 4. HEAD (drawn before raised/cradled foreground arms!) ---
  drawHeadAssembly(ctx, st, 0, headY, view, tone, emotion, mouthOpen, blink, isPhone);

  // --- 5. ARMS & HANDS (or Mom's composite cradled baby with foreground arms!) ---
  const shY = topY + (isChild ? 36 : st.muscular ? 42 : 42);
  const shX = isChild ? 56 : (st.muscular ? 78 : 74);
  const l1 = isChild ? 86 : (st.muscular ? 116 : 114);
  const l2 = isChild ? 80 : (st.muscular ? 112 : 110);
  const cuffCol = (!st.muscular && !st.isChild && (st.archetype === "blue_hoodie_bald" || st.cardigan || st.hoodie)) ? st.shirtShade : null;
  const sleeveHi = (st.archetype === "blue_hoodie_bald" || st.hoodie) ? "rgba(186,230,253,0.58)" : null;

  if (isCradling) {
    // 1. Mom's back right coral arm curving smoothly behind baby's far side
    drawTaperedClothArm(ctx, shX - 6, shY + 12, 114, topY + 148, 0, 0, 1, 29, 25, 22, st.shirtShade, st.shirtShade, {
      cuffColor: st.shirtShade, skinTone: tone, handType: "none", sideSign: 1,
      customJoint: [shX + 68, topY + 114],
    });
    // 2. Baby nestled warmly right against Mom's front-right chest (raised slightly so Mom's smile & eyes peek clearly!)
    ctx.save();
    ctx.translate(78, topY + 10);
    if (flipX < 0) ctx.scale(-1, 1);
    drawCradledBabyInArms(ctx, 0, 0, tone, opts);
    ctx.restore();
    // 3. Mom's foreground left coral sleeve sweeping smoothly UNDER her armpit & across baby's tummy (exact Ảnh 2!)
    drawTaperedClothArm(ctx, -shX + 6, shY + 12, 62, topY + 150, 0, 0, -1, 31, 28, 24, st.shirt, st.shirtShade, {
      cuffColor: st.shirtShade, skinTone: tone, handType: "none", sideSign: -1,
      customJoint: [-50, topY + 152],
    });
    // 4. Clasped interlocking 4-finger hands holding baby securely in front!
    drawInterlockedCradleHands(ctx, 88, topY + 150, tone);
    ctx.restore();
    return;
  }

  // [wristX, wristY, handType, customJointOrNull]
  let armL = [-shX - 24, shY + 206, "relaxed", [-shX - 30, shY + 106]];
  let armR = [shX + 24, shY + 206, "relaxed", [shX + 30, shY + 106]];

  if (isPhone) {
    // Ảnh 2 left guy scrolling phone on sofa: right hand holds angled phone at chest, left arm drops smoothly over knee!
    armL = [-14, shY + 118, "hold_phone", [-shX - 38, shY + 122]];
    armR = [54, hipY + 72, "relaxed", [shX + 42, shY + 124]];
  } else if (poseName === "cradle_baby") {
    armL = [38, shY + 120, "clasp", [-46, shY + 124]];
    armR = [66, shY + 124, "clasp", [shX + 40, shY + 112]];
  } else if (poseName === "wave_hand") {
    const wv = Math.sin(t * 10) * 30;
    armR = [shX + 106 + wv, shY - 122, "wave", [shX + 118, shY + 6]];
  } else if (poseName === "talk" || poseName === "point") {
    const g = Math.sin(t * 4.2 + seed) * 16;
    armR = [shX + 112 * clamp01(pop), shY + 38 + g, poseName === "point" ? "point" : "open_talk", [shX + 54, shY + 92]];
    armL = [-shX - 20, shY + 178 - g * 0.5, "open_talk", [-shX - 34, shY + 98]];
  } else if (poseName === "wake_up" || poseName === "celebrate" || poseName === "shout") {
    // Exact Ảnh 1 wide raised flexed biceps + plump 4-finger splay hands beside head!
    armL = [-shX - 88, shY - 94, "splay_open", [-shX - 110, shY + 8]];
    armR = [shX + 88, shY - 94, "splay_open", [shX + 110, shY + 8]];
  } else if (poseName === "hold_head" || poseName === "cover_mouth") {
    armL = [-48, headY + 18, "clasp", [-shX - 58, shY + 34]];
    armR = [48, headY + 18, "clasp", [shX + 58, shY + 34]];
  } else if (poseName === "walk" || poseName === "run") {
    armL = [-shX - 28 + walkS * 58, shY + 194, "relaxed", [-shX - 26, shY + 98]];
    armR = [shX + 28 - walkS * 58, shY + 194, "relaxed", [shX + 26, shY + 98]];
  } else if (poseName === "punch") {
    const ext = snappyOvershoot(clamp01(u * 2.2));
    armR = [shX + 182 * ext, shY + 12, "fist", [shX + 84, shY + 26]];
    armL = [-shX + 12, shY + 102, "fist", [-shX - 40, shY + 72]];
  } else if (poseName === "flinch_back" || poseName === "surprised_back" || poseName === "dodge") {
    armL = [-shX - 102, shY - 36, "splay_open", [-shX - 72, shY + 48]];
    armR = [shX + 102, shY - 36, "splay_open", [shX + 72, shY + 48]];
  } else if (poseName === "hug") {
    armL = [42, shY + 86, "open_talk", [-shX - 26, shY + 76]];
    armR = [-42, shY + 86, "open_talk", [shX + 26, shY + 76]];
  } else if (poseName === "think_chin") {
    armR = [22, headY + 76, "chest_curl", [shX + 48, shY + 88]];
  } else if (poseName === "cross_arms") {
    armL = [52, shY + 96, "clasp", [-shX - 28, shY + 84]];
    armR = [-52, shY + 96, "clasp", [shX + 28, shY + 84]];
  } else if (isChairSit) {
    armL = [-shX + 14, hipY + 74, "relaxed", [-shX - 26, shY + 106]];
    armR = [shX - 14, hipY + 74, "relaxed", [shX + 26, shY + 106]];
  }

  if (st.muscular) {
    // Ảnh 1 unified closed-Bezier muscular arms with exact anatomical elbow joints!
    drawMuscularArm(ctx, -shX, shY, armL[0], armL[1], l1, l2, -1, tone, armL[2], -1, 1, armL[3]);
    drawMuscularArm(ctx, shX, shY, armR[0], armR[1], l1, l2, 1, tone, armR[2], 1, -1, armR[3]);
  } else {
    drawTaperedClothArm(ctx, -shX, shY, armL[0], armL[1], l1, l2, -1, isChild ? 24 : 33, isChild ? 22 : 29, isChild ? 19 : 25, st.shirt, st.shirtShade, {
      cuffColor: cuffCol, hiBar: sleeveHi, skinTone: tone, handType: armL[2], sideSign: -1, handFlipX: 1, customJoint: armL[3],
    });
    drawTaperedClothArm(ctx, shX, shY, armR[0], armR[1], l1, l2, 1, isChild ? 24 : 33, isChild ? 22 : 29, isChild ? 19 : 25, st.shirt, st.shirtShade, {
      cuffColor: cuffCol, hiBar: sleeveHi, skinTone: tone, handType: armR[2], sideSign: 1, handFlipX: -1, customJoint: armR[3],
    });
  }

  ctx.restore();
}

export function createToiCharacter3D(name, roleType = "", isPrimaryHero = false) {
  const st = resolveToiOutfit(name, roleType, isPrimaryHero);
  const seed = charHashSeed(name);

  const root = new THREE.Group();
  const body = new THREE.Group();
  const pelvis = new THREE.Group();
  const torso = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38 * st.height, 0);
  body.add(pelvis, headGroup);
  pelvis.add(torso);
  root.add(body);

  // Ground Contact AO shadow disc (excluded from BokehPass depth buffer!)
  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95 * (st.isChild ? 0.72 : 1.0), 0.56 * (st.isChild ? 0.72 : 1.0)),
    new THREE.MeshBasicMaterial({ map: getToiContactAO(), transparent: true, depthWrite: false })
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.012;
  contactAO.userData.noDepthFX = true;
  root.add(contactAO);

  // High-resolution offscreen Canvas2D vector turnaround puppet
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;

  // Depth-writing, shadow-casting alphaTest 3D plane (NO transparent sorting artifacts!)
  const planeW = 1.72;
  const planeH = 2.15;
  const puppetMat = new THREE.MeshBasicMaterial({
    map: tex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
  });
  const puppetGeo = new THREE.PlaneGeometry(planeW, planeH);
  const puppetMesh = new THREE.Mesh(puppetGeo, puppetMat);
  const footLift = ((CANVAS_H - GROUND_Y) / CANVAS_H) * planeH;
  puppetMesh.position.y = planeH * 0.5 - footLift;
  puppetMesh.castShadow = true;
  puppetMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.36,
  });
  body.add(puppetMesh);

  renderToiPuppet(ctx, st, "front", 1, "idle", { t: 0, u: 0, emotion: "binh_thuong", mouthOpen: 0, blink: false, seed }, getTonePalette("warm_indoor"));
  tex.needsUpdate = true;

  const ch = {
    name,
    isToi3D: true,
    seed,
    st,
    root,
    body,
    pelvis,
    torso,
    headGroup,
    puppetMesh,
    puppetCanvas: canvas,
    puppetCtx: ctx,
    puppetTex: tex,
    contactAO,
    lastPoseOpts: { pose: "idle", emotion: "binh_thuong", mouthOpen: 0, blink: false, t: 0, u: 0, frozen: false, cradleBaby: false, babyEmotion: "binh_thuong", babyMouthOpen: 0, babyBlink: false },
    curView: "front",
    curFlipX: 1,
    curTone: "warm_indoor",
    lastDrawKey: "",
    setVisualStyle() {},
    setStasisAura({ frozen = false }) {
      ch.lastPoseOpts.frozen = Boolean(frozen);
    },
    updateViewForCamera(camera, envOpts = {}) {
      if (!camera) return;
      const wp = new THREE.Vector3();
      root.getWorldPosition(wp);
      const dx = camera.position.x - wp.x;
      const dz = camera.position.z - wp.z;
      const camAzimuth = Math.atan2(dx, dz);
      puppetMesh.rotation.y = camAzimuth - root.rotation.y;

      const relYaw = wrapPi(root.rotation.y - camAzimuth);
      const absY = Math.abs(relYaw);
      let view = "front";
      let flipX = 1;
      if (absY < 0.38) { view = "front"; flipX = 1; }
      else if (absY < 1.38) { view = "threeQuarter"; flipX = relYaw >= 0 ? 1 : -1; }
      else if (absY < 2.02) { view = "profile"; flipX = relYaw >= 0 ? 1 : -1; }
      else if (absY < 2.72) { view = "backQuarter"; flipX = relYaw >= 0 ? 1 : -1; }
      else { view = "back"; flipX = 1; }

      let tone = "warm_indoor";
      if (envOpts.isFrozen || ch.lastPoseOpts.frozen) tone = "frozen";
      else if (envOpts.timeOfDay === "toi") tone = "night";
      else if (envOpts.location === "phong_khach") tone = "lamp_cozy";
      else if (envOpts.location === "san_truong" || envOpts.location === "hien_nha" || envOpts.timeOfDay === "sang") tone = "daylight";

      ch.curView = view;
      ch.curFlipX = flipX;
      ch.curTone = tone;
      ch._redrawIfNeeded();
    },
    _redrawIfNeeded() {
      const o = ch.lastPoseOpts;
      const isStatic = o.pose === "idle" || o.pose === "sit" || o.pose === "use_phone" || o.pose === "cradle_baby";
      const tQ = Math.floor((o.t || 0) * (isStatic ? 10 : 18));
      const uQ = Math.floor(clamp01(o.u || 0) * 24);
      const mQ = Math.round(clamp01(o.mouthOpen || 0) * 8);
      const bmQ = Math.round(clamp01(o.babyMouthOpen || 0) * 8);
      const key = `${ch.curView}|${ch.curFlipX}|${ch.curTone}|${o.pose}|${o.emotion}|${mQ}|${o.blink ? 1 : 0}|${o.cradleBaby ? 1 : 0}|${o.babyEmotion || ""}|${bmQ}|${o.babyBlink ? 1 : 0}|${tQ}|${uQ}`;
      if (key === ch.lastDrawKey) return;
      ch.lastDrawKey = key;
      renderToiPuppet(ctx, st, ch.curView, ch.curFlipX, o.pose || "idle", { ...o, seed }, getTonePalette(ch.curTone));
      tex.needsUpdate = true;
    },
  };
  return ch;
}

export function computeToiPoseState(c, opts = {}) {
  const { pose = "idle", u = 0, t = 0, frozen = false, emotion = "binh_thuong", mouthOpen = 0 } = opts;
  const idle = computeIdleLayer(c.seed, t, mouthOpen, pose === "talk" || mouthOpen > 0.08, frozen);
  const babyIdle = computeIdleLayer(c.seed + 7.1, t, opts.babyMouthOpen || 0, (opts.babyMouthOpen || 0) > 0.08, frozen);
  return {
    pose,
    u,
    t,
    emotion,
    mouthOpen,
    blink: idle.blink,
    frozen: Boolean(frozen),
    cradleBaby: Boolean(opts.cradleBaby),
    babyEmotion: opts.babyEmotion || "binh_thuong",
    babyMouthOpen: opts.babyMouthOpen || 0,
    babyBlink: babyIdle.blink,
  };
}

export function applyToiPoseState(c, st, opts = {}) {
  const pose = opts.pose || st.pose || "idle";
  const isChairSit = pose === "sit" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby";
  const isFloorSit = pose === "sit_floor";
  const isFall = pose === "fall" || pose === "slip_trash";
  const h = (c.st && c.st.height) || 1.0;

  // Elevated seated headCenter matches hipY=-368 sofa cushion elevation for DoF focus & overhead badges!
  const headY = isFall ? 0.42 : isFloorSit ? 0.94 * h : isChairSit ? 1.28 * h : 1.44 * h;
  c.headGroup.position.set(0, headY, 0);

  c.lastPoseOpts = {
    pose,
    emotion: opts.emotion || st.emotion || "binh_thuong",
    mouthOpen: opts.mouthOpen !== undefined ? opts.mouthOpen : (st.mouthOpen || 0),
    blink: Boolean(st.blink),
    t: opts.t !== undefined ? opts.t : (st.t || 0),
    u: opts.u !== undefined ? opts.u : (st.u || 0),
    frozen: Boolean(opts.frozen || st.frozen),
    cradleBaby: opts.cradleBaby !== undefined ? Boolean(opts.cradleBaby) : Boolean(st.cradleBaby),
    babyEmotion: opts.babyEmotion || st.babyEmotion || "binh_thuong",
    babyMouthOpen: opts.babyMouthOpen !== undefined ? opts.babyMouthOpen : (st.babyMouthOpen || 0),
    babyBlink: Boolean(st.babyBlink),
  };
  c._redrawIfNeeded();
}

export function applyToiBlendedPose(c, _sA, sB, _blend, opts = {}) {
  applyToiPoseState(c, sB, opts);
}
