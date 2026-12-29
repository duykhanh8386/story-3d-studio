// Module 1 — TOI Hand-Illustrated 2.5D Vector Turnaround Puppet Engine (v3.2.0)
// Matches the authentic TOI YouTube channel style (Ảnh 2 + hero reference):
//  - Crisp 1024x1280 hand-illustrated Canvas2D vector rigs with Deep Indigo (#241B4B) round-capped strokes
//  - Mounted on depth-writing, shadow-casting 3D planes (alphaTest: 0.36 + MeshDepthMaterial) inside 3D rooms
//    so 3D furniture occlusion, soft floor shadows & speaker-tracked BokehPass DoF all work natively!
//  - 5-angle camera-relative turnaround (front, threeQuarter, profile, backQuarter, back)
//  - Lower-mid expressive deep-indigo oval eyes with violet lower crescent, dual catchlights & half-lid emotions
//  - Seamless articulated limbs (zero detached sausage gaps) + chunky 4-finger cartoon hands
//  - Rule #0 consistent spiky-blonde muscular blue-tank hero + blue-hoodie bald guy + Mom coral cardigan + baby swirl tuft + braided woman
import * as THREE from "three";
import { clamp01, lerp, smoothstep, snappyOvershoot, anticipationCurve, charHashSeed, computeIdleLayer } from "./toi_animation.js";

export const TOI_OUTLINE_HEX = 0x241b4b;
export const TOI_OUTLINE_CSS = "#241b4b";

export const FACE_STATE_TABLE = {
  binh_thuong: { eyes: "normal", brows: "neutral", mouth: "smile", blush: 0.34 },
  cuoi: { eyes: "happy", brows: "neutral", mouth: "smile_wide", blush: 0.56 },
  gian: { eyes: "squint", brows: "angry", mouth: "sad_grit", blush: 0.18 },
  ngac_nhien: { eyes: "wide", brows: "raised_one", mouth: "o_shock", blush: 0.42 },
  lo: { eyes: "half_lid", brows: "worried", mouth: "flat", blush: 0.25 },
  khoc: { eyes: "crying", brows: "worried", mouth: "sad", blush: 0.48 },
};

const CANVAS_W = 1024;
const CANVAS_H = 1280;
const GROUND_Y = 1185;
const CENTER_X = 512;
const INK = TOI_OUTLINE_CSS;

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
      shirt: "#0b61dc", shirtShade: "#0742a3", shirtHi: "#358eff", shirtTrim: "#52d9fa",
      pants: "#181e36", pantsShade: "#101426", shoe: "#eef2ff", shoeAcc: "#2b6cd4",
      headScale: 1.04, height: 1.0, isChild: false, muscular: false,
    };
  }
  if (isHero) {
    // Rule #0 Consistent Protagonist: spiky golden-blonde hair + sculpted muscular arms + royal-blue tank!
    return {
      archetype: "hero_muscle",
      hairStyle: "spiky_blonde_hero",
      hair: "#ffd84d", hairShade: "#e69c1e", hairHi: "#fff3a6",
      shirt: "#0c6bf0", shirtShade: "#0848b3", shirtHi: "#3793ff", shirtTrim: "#42def7",
      pants: "#19213c", pantsShade: "#101629", shoe: "#f8fafc", shoeAcc: "#38bdf8",
      headScale: 1.0, height: 1.0, isChild: false, muscular: true,
    };
  }
  if (isToddler) {
    const isGirl = /\b(gai|na|miu|hoa|benu)\b/.test(combo);
    return {
      archetype: "toddler",
      hairStyle: isGirl ? "twin_pigtails" : "baby_swirl",
      hair: isGirl ? "#352140" : "#5a325c", hairHi: isGirl ? "#583c6b" : "#824f86",
      shirt: isGirl ? "#6e2e6f" : "#f28c45", shirtShade: isGirl ? "#4d1d4e" : "#d96c27", shirtTrim: isGirl ? "#f5c842" : "#fbd085",
      pants: isGirl ? "#6e2e6f" : "#f28c45", pantsShade: isGirl ? "#4d1d4e" : "#d96c27", shoe: isGirl ? "#f5c842" : "#e27834",
      headScale: 1.12, height: 0.58, isChild: true, muscular: false,
    };
  }
  if (/\b(toc tet|braid|chi|co)\b/.test(combo) || k === "mai" || k === "lan") {
    return {
      archetype: "braided_woman",
      hairStyle: "orange_braid",
      hair: "#d95f18", hairShade: "#b0450c", hairHi: "#f39249",
      shirt: "#1f6e4a", shirtShade: "#144b32", shirtTrim: "#e58a4f",
      pants: "#1f6e4a", pantsShade: "#144b32", shoe: "#6b3e26",
      dress: true, headScale: 0.96, height: 1.02, isChild: false, muscular: false,
    };
  }
  if (/\b(me|ba|mom|mother|grandma)\b/.test(combo)) {
    return {
      archetype: "mom_cardigan",
      hairStyle: "top_bun",
      hair: "#7c3f1c", hairShade: "#592b11", hairHi: "#a35e34",
      shirt: "#ea5a39", shirtShade: "#c43f22", shirtInner: "#263452", shirtTrim: "#f7a278",
      pants: "#232e4a", pantsShade: "#171f33", shoe: "#733f26",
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
      headScale: 1.0, height: 0.98, isChild: false, muscular: false,
    };
  }
  if (/\b(dau gau|bully)\b/.test(combo) || k === "hung" || k === "tuan") {
    return {
      archetype: "bully",
      hairStyle: "bowl_brown",
      hair: "#4c2f1f", hairShade: "#331e12", hairHi: "#6f4a35",
      shirt: "#c72d2d", shirtShade: "#961e1e", shirtStripe: "#f6ebd0", shirtTrim: "#7f1d1d",
      pants: "#23283d", pantsShade: "#151829", shoe: "#b91c1c", shoeAcc: "#f8fafc",
      headScale: 1.0, height: 1.04, isChild: false, muscular: false,
    };
  }
  if (/\b(ban nu|nu)\b/.test(combo) || k === "linh" || k === "hoa") {
    return {
      archetype: "girl_beanie",
      hairStyle: "bob_dark",
      hair: "#2b2440", hairShade: "#1b152c", hairHi: "#4c406b",
      shirt: "#ec4f82", shirtShade: "#be2a5b", shirtInner: "#fef08a", shirtTrim: "#f9a8d4",
      pants: "#32354f", pantsShade: "#202236", shoe: "#e11d48", shoeAcc: "#fdf2f8",
      beanie: true, beanieCol: "#f59e0b", headScale: 0.98, height: 0.95, isChild: false, muscular: false,
    };
  }
  if (/\b(trum|mafia|ceo|khanh|vest)\b/.test(combo)) {
    return {
      archetype: "villain_suit",
      hairStyle: "slick_dark",
      hair: "#221a33", hairShade: "#140e20", hairHi: "#3f335c",
      shirt: "#2c2944", shirtShade: "#1c1930", shirtInner: "#f8fafc", shirtTrim: "#e11d48",
      pants: "#19172b", pantsShade: "#0e0c1a", shoe: "#161224", shoeAcc: "#475569",
      suit: true, headScale: 0.98, height: 1.05, isChild: false, muscular: false,
    };
  }
  if (/\b(bo|cha|dad)\b/.test(combo)) {
    return {
      archetype: "dad",
      hairStyle: "short_dark",
      hair: "#3c3245", hairShade: "#261f2e", hairHi: "#5e4f6b",
      shirt: "#45688c", shirtShade: "#2e4966", shirtTrim: "#e2e8f0",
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
    return { skin: "#e6f6ff", skinShade: "#b8dcf2", rim: "rgba(186,230,253,0.9)" };
  }
  if (roomTone === "night") {
    return { skin: "#e9effc", skinShade: "#c2cee8", rim: "rgba(255,242,214,0.45)" };
  }
  if (roomTone === "lamp_cozy") {
    return { skin: "#fcf0e6", skinShade: "#e0cfe5", rim: "rgba(255,232,179,0.75)" };
  }
  if (roomTone === "daylight") {
    return { skin: "#faf4f0", skinShade: "#dfd2e8", rim: "rgba(255,255,255,0.72)" };
  }
  return { skin: "#faf0ea", skinShade: "#dfd0e6", rim: "rgba(255,242,214,0.68)" };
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
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCapsuleLimb(ctx, x1, y1, x2, y2, thickness, fill, shade, inkW = 8.0, highlightBar = null) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const r = thickness * 0.5;

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(len, -r);
    ctx.arc(len, 0, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(0, r);
    ctx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
  };

  trace();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  trace();
  ctx.clip();
  // Bottom/inner cel-shadow stripe
  ctx.fillStyle = shade;
  ctx.fillRect(-r, r * 0.24, len + thickness, r);
  if (highlightBar) {
    ctx.fillStyle = highlightBar;
    ctx.globalAlpha = 0.55;
    roundRectPath(ctx, len * 0.14, -r * 0.62, len * 0.62, Math.max(6, r * 0.32), 4);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  trace();
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

function drawTwoBoneArm(ctx, sx, sy, ex, ey, hx, hy, upperW, foreW, fill, shade, cuffColor = null, hiBar = null, skinTone = null, handType = "relaxed", sideSign = 1, isMuscular = false) {
  // Smooth continuous path (no ugly sausage gap between upper & lower arm!)
  const ang1 = Math.atan2(ey - sy, ex - sx);
  const ang2 = Math.atan2(hy - ey, hx - ex);

  // Outer indigo stroke silhouette pass for a single unified sleeve contour!
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = INK;
  ctx.lineWidth = upperW + 15;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.lineWidth = foreW + 15;
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();

  // Fill pass
  ctx.strokeStyle = shade;
  ctx.lineWidth = upperW;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.lineWidth = foreW;
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();

  // Lit offset inner pass (cel-shading!)
  ctx.strokeStyle = fill;
  ctx.lineWidth = upperW * 0.72;
  ctx.beginPath();
  ctx.moveTo(sx - sideSign * 4, sy - 3);
  ctx.lineTo(ex - sideSign * 3, ey - 2);
  ctx.stroke();
  ctx.lineWidth = foreW * 0.72;
  ctx.beginPath();
  ctx.moveTo(ex - sideSign * 3, ey - 2);
  ctx.lineTo(hx - sideSign * 2, hy - 2);
  ctx.stroke();

  // Vertical crisp anime highlight bar (signature hoodie sheen from Ảnh 2!)
  if (hiBar) {
    ctx.strokeStyle = hiBar;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(lerp(sx, ex, 0.25) - sideSign * 8, lerp(sy, ey, 0.25));
    ctx.lineTo(lerp(sx, ex, 0.75) - sideSign * 8, lerp(sy, ey, 0.75));
    ctx.stroke();
  }

  // Muscular bicep definition line for Rule #0 hero!
  if (isMuscular) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(lerp(sx, ex, 0.36) + Math.cos(ang1 + 1.57) * 14, lerp(sy, ey, 0.36) + Math.sin(ang1 + 1.57) * 14);
    ctx.quadraticCurveTo(lerp(sx, ex, 0.56) + Math.cos(ang1 + 1.57) * 22, lerp(sy, ey, 0.56) + Math.sin(ang1 + 1.57) * 22, ex + Math.cos(ang1 + 1.57) * 6, ey + Math.sin(ang1 + 1.57) * 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex - Math.cos(ang2 + 1.57) * 8, ey - Math.sin(ang2 + 1.57) * 8);
    ctx.lineTo(ex + Math.cos(ang2 + 1.57) * 11, ey + Math.sin(ang2 + 1.57) * 11);
    ctx.stroke();
  }

  // Ribbed sleeve cuff near wrist
  if (cuffColor) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang2);
    roundRectPath(ctx, -18, -foreW * 0.52, 22, foreW * 1.04, 7);
    ctx.fillStyle = cuffColor;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  if (skinTone) {
    drawChunkyHand(ctx, hx, hy, ang2, handType, skinTone, sideSign);
  }
}

function drawChunkyHand(ctx, x, y, ang, type, tone, sideSign = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (type === "hold_phone") {
    // Crisp dark smartphone angled right in palm (Ảnh 2 left!)
    ctx.save();
    ctx.rotate(-1.32);
    roundRectPath(ctx, -16, -54, 46, 78, 8);
    ctx.fillStyle = "#2b3d54";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.stroke();
    roundRectPath(ctx, -10, -45, 34, 58, 5);
    ctx.fillStyle = "#7dd3fc";
    ctx.fill();
    ctx.restore();
    // Chunky wrapped fingers gripping side of phone
    for (let i = 0; i < 3; i++) {
      roundRectPath(ctx, -2, -26 + i * 16, 30, 14, 7);
      ctx.fillStyle = tone.skin;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Big expressive 4-finger TOI cartoon hand (matching Ảnh 2!)
  ctx.beginPath();
  ctx.ellipse(16, 0, 24, 21, 0, 0, Math.PI * 2);
  ctx.fillStyle = tone.skin;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.5;
  ctx.stroke();

  if (type === "open_talk" || type === "wave") {
    const fAngs = [-0.45, -0.05, 0.35];
    fAngs.forEach((fa) => {
      ctx.save();
      ctx.rotate(fa);
      roundRectPath(ctx, 20, -7, 26, 13, 6.5);
      ctx.fillStyle = tone.skin; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.stroke();
      ctx.restore();
    });
    // Thumb
    ctx.save();
    ctx.rotate(-sideSign * 1.1);
    roundRectPath(ctx, 12, -7, 22, 13, 6.5);
    ctx.fillStyle = tone.skin; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.restore();
  } else if (type === "point") {
    roundRectPath(ctx, 22, -8, 34, 14, 7);
    ctx.fillStyle = tone.skin; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.stroke();
    for (let i = 0; i < 2; i++) {
      roundRectPath(ctx, 16, 3 + i * 10, 18, 11, 5.5);
      ctx.fillStyle = tone.skin; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    }
  } else if (type === "clasp" || type === "fist") {
    for (let i = -1; i <= 1; i++) {
      roundRectPath(ctx, 14, i * 12 - 6, 20, 12, 6);
      ctx.fillStyle = tone.skin; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    }
  } else {
    // Relaxed dangling 4-finger TOI mitt (Ảnh 2 left dangling hand!)
    for (let i = -1; i <= 1; i++) {
      roundRectPath(ctx, 20, i * 11 - 5.5, 22, 11.5, 5.5);
      ctx.fillStyle = tone.skin; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.save();
    ctx.rotate(-sideSign * 0.9);
    roundRectPath(ctx, 12, -6, 18, 11, 5.5);
    ctx.fillStyle = tone.skin; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawShoe(ctx, x, y, facing, color, accent, isSlide = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (isSlide) {
    roundRectPath(ctx, -32, -16, 68, 22, 10);
    ctx.fillStyle = "#eef4ff"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-16, -15, 28, 11);
    ctx.strokeRect(-16, -15, 28, 11);
  } else {
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.quadraticCurveTo(-28, -26, 0, -26);
    ctx.lineTo(28, -14);
    ctx.quadraticCurveTo(44, -10, 42, 4);
    ctx.lineTo(-26, 4);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-25, -4, 66, 8);
    ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function drawToiFace(ctx, hx, hy, rx, ry, view, emo, mouthOpen, blink, isChild, isPhonePose) {
  if (view === "back" || view === "backQuarter") return;

  const preset = FACE_STATE_TABLE[emo] || FACE_STATE_TABLE.binh_thuong;
  let eyeMode = blink ? "blink" : preset.eyes;
  if (!blink && isPhonePose && (emo === "binh_thuong" || emo === "lo")) eyeMode = "half_lid";
  let mouthMode = preset.mouth;
  if (isPhonePose && emo === "binh_thuong") mouthMode = "flat";

  const shiftX = view === "threeQuarter" ? 26 : view === "profile" ? 64 : 0;
  const eyeY = hy + (isChild ? 10 : 12);
  const browY = eyeY - (isChild ? 34 : 42);
  const mouthY = hy + (isChild ? 44 : 56);
  const eyeSlots = view === "profile"
    ? [{ ex: hx + shiftX, scX: 0.78 }]
    : [
      { ex: hx + shiftX - (view === "threeQuarter" ? 36 : 42), scX: view === "threeQuarter" ? 0.86 : 1.0 },
      { ex: hx + shiftX + (view === "threeQuarter" ? 30 : 42), scX: 1.0 },
    ];

  // Soft rosy cheek blush
  if (preset.blush > 0.05) {
    ctx.save();
    for (const sl of eyeSlots) {
      const bx = sl.ex + (sl.ex < hx + shiftX ? -18 : 18);
      const bg = ctx.createRadialGradient(bx, eyeY + 26, 2, bx, eyeY + 26, 22);
      bg.addColorStop(0, `rgba(244, 136, 148, ${preset.blush})`);
      bg.addColorStop(1, "rgba(244, 136, 148, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, eyeY + 26, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Thick rounded deep-indigo eyebrows
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = isChild ? 9.5 : 11.5;
  ctx.lineCap = "round";
  eyeSlots.forEach((sl, idx) => {
    const bw = (isChild ? 20 : 26) * sl.scX;
    let tilt = 0;
    let dy = 0;
    if (preset.brows === "angry") tilt = idx === 0 ? 7 : -7;
    else if (preset.brows === "worried") tilt = idx === 0 ? -6 : 6;
    else if (preset.brows === "raised_one" && idx === 1) dy = -10;
    ctx.beginPath();
    ctx.moveTo(sl.ex - bw, browY + dy - tilt);
    ctx.quadraticCurveTo(sl.ex, browY + dy - (isChild ? 6 : 4), sl.ex + bw, browY + dy + tilt);
    ctx.stroke();
  });
  ctx.restore();

  // Large deep-indigo vertical-oval TOI eyes with violet crescent & dual catchlights!
  eyeSlots.forEach((sl) => {
    const erx = (isChild ? 16 : 18) * sl.scX;
    const ery = eyeMode === "wide" ? (isChild ? 26 : 29) : (isChild ? 22 : 26);

    if (eyeMode === "blink") {
      ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sl.ex - erx, eyeY + 2);
      ctx.quadraticCurveTo(sl.ex, eyeY + 10, sl.ex + erx, eyeY + 2);
      ctx.stroke();
      return;
    }
    if (eyeMode === "happy") {
      ctx.strokeStyle = INK; ctx.lineWidth = 9.5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(sl.ex, eyeY + 8, erx * 0.92, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    ctx.clip();

    // Dark indigo iris base
    ctx.fillStyle = "#1d1445";
    ctx.fillRect(sl.ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, ery * 2 + 4);
    // Violet lower crescent glow
    ctx.fillStyle = "#6656ad";
    ctx.beginPath();
    ctx.ellipse(sl.ex, eyeY + ery * 0.65, erx * 0.85, ery * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dual crisp white catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(sl.ex - erx * 0.30, eyeY - ery * 0.25, erx * 0.32, ery * 0.26, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sl.ex + erx * 0.32, eyeY + ery * 0.22, Math.max(3, erx * 0.16), 0, Math.PI * 2);
    ctx.fill();

    // Half-lidded flat upper-lid cut (exact Ảnh 2 left guy look!)
    if (eyeMode === "half_lid" || eyeMode === "squint") {
      const lidY = eyeMode === "half_lid" ? eyeY - ery * 0.18 : eyeY - ery * 0.28;
      ctx.fillStyle = "#faf0ea";
      ctx.fillRect(sl.ex - erx - 4, eyeY - ery - 4, erx * 2 + 8, lidY - (eyeY - ery - 4));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(sl.ex - erx - 4, lidY);
      ctx.lineTo(sl.ex + erx + 4, lidY + (eyeMode === "squint" ? 4 : 0));
      ctx.stroke();
    }
    ctx.restore();

    // Crisp outer lash rim on eyes
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (eyeMode === "crying") {
      ctx.fillStyle = "#67e8f9";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sl.ex + erx * 0.85, eyeY + ery * 0.9, 6, 11, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  });

  // Mouth / lip-sync D-mouth
  const mx = hx + shiftX;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (mouthOpen > 0.16) {
    const mw = 18 + mouthOpen * 12;
    const mh = 10 + mouthOpen * 19;
    ctx.beginPath();
    ctx.moveTo(mx - mw, mouthY - 2);
    ctx.quadraticCurveTo(mx, mouthY + mh * 1.45, mx + mw, mouthY - 2);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#f47280";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + mh * 0.82, mw * 0.62, mh * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (mouthMode === "smile_wide") {
    ctx.beginPath();
    ctx.moveTo(mx - 24, mouthY - 4);
    ctx.quadraticCurveTo(mx, mouthY + 26, mx + 24, mouthY - 4);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#f47280";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 14, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.stroke();
  } else if (mouthMode === "o_shock") {
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 4, 13, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = "#f47280";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 14, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mouthMode === "flat") {
    ctx.lineWidth = 10.5;
    ctx.beginPath(); ctx.moveTo(mx - 14, mouthY + 2); ctx.lineTo(mx + 14, mouthY + 2); ctx.stroke();
  } else if (mouthMode === "sad" || mouthMode === "sad_grit") {
    ctx.beginPath(); ctx.arc(mx, mouthY + 16, 17, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(mx, mouthY - 12, 22, Math.PI * 0.24, Math.PI * 0.76); ctx.stroke();
  }
  ctx.restore();
}

function drawHeroSpikyHair(ctx, hx, hy, rx, ry, st, isBack) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const traceCrown = () => {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.96, -12);
    ctx.lineTo(-rx * 1.38, -74);
    ctx.lineTo(-rx * 0.88, -94);
    ctx.lineTo(-rx * 1.08, -168);
    ctx.lineTo(-rx * 0.44, -142);
    ctx.lineTo(-rx * 0.04, -228);
    ctx.lineTo(rx * 0.34, -142);
    ctx.lineTo(rx * 0.98, -172);
    ctx.lineTo(rx * 0.82, -96);
    ctx.lineTo(rx * 1.34, -76);
    ctx.lineTo(rx * 0.94, -10);
    if (isBack) {
      ctx.quadraticCurveTo(0, ry * 0.56, -rx * 0.96, -12);
    } else {
      // Forehead jagged anime bangs!
      ctx.lineTo(rx * 0.62, -26);
      ctx.lineTo(rx * 0.36, -6);
      ctx.lineTo(rx * 0.14, -46);
      ctx.lineTo(-rx * 0.02, -4);
      ctx.lineTo(-rx * 0.28, -42);
      ctx.lineTo(-rx * 0.54, -8);
      ctx.lineTo(-rx * 0.74, -28);
      ctx.closePath();
    }
  };

  traceCrown();
  const hg = ctx.createLinearGradient(-rx, -210, rx, 20);
  hg.addColorStop(0, st.hairHi || "#fff3a6");
  hg.addColorStop(0.55, st.hair || "#ffd84d");
  hg.addColorStop(1, st.hairShade || "#e69c1e");
  ctx.fillStyle = hg;
  ctx.fill();

  // Signature zig-zag golden mid-crown sheen band
  ctx.save();
  traceCrown();
  ctx.clip();
  ctx.fillStyle = st.hairHi || "#fff3a6";
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(-rx * 1.2, -95);
  ctx.lineTo(-rx * 0.5, -125);
  ctx.lineTo(0, -90);
  ctx.lineTo(rx * 0.48, -128);
  ctx.lineTo(rx * 1.2, -95);
  ctx.lineTo(rx * 1.2, -62);
  ctx.lineTo(rx * 0.48, -94);
  ctx.lineTo(0, -56);
  ctx.lineTo(-rx * 0.5, -92);
  ctx.lineTo(-rx * 1.2, -62);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  traceCrown();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8.5;
  ctx.stroke();
  ctx.restore();
}

function drawHeadAssembly(ctx, st, hx, hy, view, tone, emo, mouthOpen, blink, isPhonePose) {
  const isChild = Boolean(st.isChild);
  const rx = (isChild ? 116 : 112) * st.headScale;
  const ry = (isChild ? 105 : 106) * st.headScale;
  const isBack = view === "back" || view === "backQuarter";

  // Ears (drawn behind head cranium)
  ctx.save();
  if (view === "front" || view === "back") {
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + sx * (rx + 4), hy + 6, 17, 24, sx * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = tone.skin; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.stroke();
      if (st.earrings) {
        ctx.beginPath();
        ctx.ellipse(hx + sx * (rx + 9), hy + 38, 10, 15, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#f5b82e"; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
      }
    }
  } else {
    // Side ear visible on back/left rim
    const earX = view === "backQuarter" ? hx - rx * 0.35 : hx - rx * 0.88;
    ctx.beginPath();
    ctx.ellipse(earX, hy + 8, 18, 25, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = tone.skin; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.stroke();
    if (st.earrings) {
      ctx.beginPath();
      ctx.ellipse(earX - 3, hy + 40, 10, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#f5b82e"; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    }
  }
  ctx.restore();

  // Back hair layer (behind head for bob / long orange braid / curly halo)
  if (st.hairStyle === "curly_afro" && !isBack) {
    ctx.fillStyle = st.hair;
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.beginPath(); ctx.arc(hx + Math.cos(a) * rx * 0.92, hy - 18 + Math.sin(a) * ry * 0.85, 34, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // Head Oval with crisp TOI cel-shadow crescent (exact Ảnh 2 porcelain shading!)
  const traceHead = () => {
    ctx.beginPath();
    if (isChild) {
      // Adorable pear-cheeked baby head (Ảnh 2 right baby!)
      ctx.moveTo(hx, hy - ry);
      ctx.bezierCurveTo(hx + rx * 0.95, hy - ry, hx + rx * 1.12, hy + ry * 0.15, hx + rx * 0.96, hy + ry * 0.62);
      ctx.quadraticCurveTo(hx + rx * 0.72, hy + ry * 1.04, hx, hy + ry * 1.02);
      ctx.quadraticCurveTo(hx - rx * 0.72, hy + ry * 1.04, hx - rx * 0.96, hy + ry * 0.62);
      ctx.bezierCurveTo(hx - rx * 1.12, hy + ry * 0.15, hx - rx * 0.95, hy - ry, hx, hy - ry);
    } else {
      ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2);
    }
  };
  ctx.save();
  traceHead();
  ctx.fillStyle = tone.skin;
  ctx.fill();
  ctx.save();
  traceHead();
  ctx.clip();
  // Lavender cel-shaded crescent along bottom-left rim
  ctx.fillStyle = tone.skinShade;
  ctx.beginPath();
  ctx.ellipse(hx - rx * 0.24, hy + ry * 0.12, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tone.skin;
  ctx.beginPath();
  ctx.ellipse(hx + rx * 0.12, hy - ry * 0.10, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  traceHead();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8.5;
  ctx.stroke();
  ctx.restore();

  // Face features (hidden automatically in back & backQuarter views!)
  drawToiFace(ctx, hx, hy, rx, ry, view, emo, mouthOpen, blink, isChild, isPhonePose);

  // Foreground Hair Styles
  if (st.hairStyle === "bald") return;

  if (st.hairStyle === "spiky_blonde_hero") {
    drawHeroSpikyHair(ctx, hx, hy, rx, ry, st, isBack);
  } else if (st.hairStyle === "top_bun") {
    // Mom's signature fluffy chestnut top-bun with seamless full upper hair dome (NO white scalp gap!)
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    // Top bun
    ctx.beginPath(); ctx.ellipse(hx - 2, hy - ry - 18, 46, 36, -0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hx - 2, hy - ry - 26, 26, 18, 0, 0, Math.PI * 2);
    ctx.strokeStyle = st.hairShade; ctx.lineWidth = 4; ctx.stroke();
    // Solid full crown hair dome covering top of head cleanly
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 6, ry * 0.90, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 8, rx + 5, Math.PI * 0.98, Math.PI * 2.02);
      ctx.quadraticCurveTo(hx + rx * 0.55, hy - ry * 0.34, hx, hy - ry * 0.44);
      ctx.quadraticCurveTo(hx - rx * 0.55, hy - ry * 0.34, hx - rx - 5, hy - 2);
      ctx.closePath();
    }
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    // Drawn curved hair-strand sheen lines
    ctx.strokeStyle = st.hairHi; ctx.lineWidth = 4.5;
    for (const ox of [-48, -20, 12, 42]) {
      ctx.beginPath();
      ctx.moveTo(hx + ox * 0.42, hy - ry + 8);
      ctx.quadraticCurveTo(hx + ox * 1.12, hy - ry * 0.72, hx + ox * 1.32, hy - ry * 0.44);
      ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "baby_swirl") {
    // Signature curly purple-brown top-knot swirl (Ảnh 2 right baby!)
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx, hy - ry + 8);
    ctx.bezierCurveTo(hx - 14, hy - ry - 52, hx + 46, hy - ry - 64, hx + 30, hy - ry - 18);
    ctx.stroke();
    ctx.strokeStyle = st.hair;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "twin_pigtails") {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + sx * (rx * 0.96), hy - ry * 0.48, 34, 48, sx * -0.55, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + sx * (rx * 0.74), hy - ry * 0.64, 13, 0, Math.PI * 2);
      ctx.fillStyle = "#f5c842"; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(hx, hy - 14, rx * 0.98, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "orange_braid") {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy - 14, rx + 5, isBack ? ry * 0.88 : ry * 0.74, 0, isBack ? 0 : Math.PI * 1.02, isBack ? Math.PI * 2 : Math.PI * 1.98);
    ctx.closePath();
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    if (isBack) {
      // Iconic long segmented braided plait down back!
      for (let bi = 0; bi < 6; bi++) {
        const by = hy + 36 + bi * 32;
        ctx.beginPath();
        ctx.ellipse(hx + (bi % 2 === 0 ? -4 : 4), by, 23 - bi * 1.6, 20, 0, 0, Math.PI * 2);
        ctx.fillStyle = st.hair; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.stroke();
      }
      roundRectPath(ctx, hx - 16, hy + 214, 32, 14, 6);
      ctx.fillStyle = "#e58a4f"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "curly_afro") {
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = 7.5;
    const puffs = [[-74, -68, 36], [-34, -92, 38], [16, -98, 40], [64, -76, 36], [-86, -26, 30], [84, -30, 30], [0, -68, 44]];
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr * 0.56, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 7.5;
    });
    ctx.restore();
  } else {
    // Neat rounded stylized hair dome (bully / dad / beanie / suit / hoodie)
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
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();

    if (st.beanie) {
      ctx.beginPath();
      ctx.arc(hx, hy - 22, rx + 9, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath();
      ctx.fillStyle = st.beanieCol || "#f59e0b"; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
      roundRectPath(ctx, hx - rx - 8, hy - 34, (rx + 8) * 2, 28, 12);
      ctx.fillStyle = "#fde68a"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawTorso(ctx, st, tx, topY, botY, view, tone) {
  const w = st.isChild ? 164 : st.muscular ? 178 : st.cardigan ? 168 : 166;
  const hw = w * 0.5;
  const isBack = view === "back" || view === "backQuarter";

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (st.dress) {
    // Emerald flared midi dress (Mai)
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.72, topY);
    ctx.lineTo(tx + hw * 0.72, topY);
    ctx.lineTo(tx + hw * 1.38, botY + 148);
    ctx.quadraticCurveTo(tx, botY + 168, tx - hw * 1.38, botY + 148);
    ctx.closePath();
    ctx.fillStyle = st.shirt; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    // Terracotta waist belt
    roundRectPath(ctx, tx - hw * 0.78, topY + 108, w * 0.78, 22, 8);
    ctx.fillStyle = st.shirtTrim; ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  if (st.cardigan && st.dressInner) {
    // Mom's navy pleated inner dress peeking below coral cardigan (Ảnh 2 right!)
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.78, topY + 6);
    ctx.lineTo(tx + hw * 0.78, topY + 6);
    ctx.lineTo(tx + hw * 1.04, botY + 132);
    ctx.quadraticCurveTo(tx, botY + 146, tx - hw * 1.04, botY + 132);
    ctx.closePath();
    ctx.fillStyle = st.pants; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    // Pleat lines
    ctx.strokeStyle = st.pantsShade; ctx.lineWidth = 4.5;
    for (const ox of [-40, 0, 40]) {
      ctx.beginPath(); ctx.moveTo(tx + ox, botY - 8); ctx.lineTo(tx + ox * 1.15, botY + 130); ctx.stroke();
    }
    // Coral cardigan jacket left/right panels
    const traceCardigan = () => {
      ctx.beginPath();
      ctx.moveTo(tx - hw * 0.92, topY + 2);
      ctx.lineTo(tx + hw * 0.92, topY + 2);
      ctx.lineTo(tx + hw * 0.96, botY + 22);
      ctx.lineTo(tx - hw * 0.96, botY + 22);
      ctx.closePath();
    };
    traceCardigan();
    ctx.fillStyle = st.shirt; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
    if (!isBack) {
      // Open inner front gap showing navy dress
      ctx.fillStyle = st.shirtInner || st.pants;
      ctx.beginPath();
      ctx.moveTo(tx - 24, topY); ctx.lineTo(tx + 24, topY);
      ctx.lineTo(tx + 18, botY + 22); ctx.lineTo(tx - 18, botY + 22);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.stroke();
      // Ribbed patch pockets & buttons
      roundRectPath(ctx, tx - hw * 0.82, botY - 46, 36, 44, 6);
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(tx + 34, botY - 22, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#fde68a"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (st.muscular) {
    // Rule #0 Hero: sculpted white neck/clavicles + V-taper royal blue muscle tank with cyan/white piping & 6-pack abs!
    ctx.beginPath();
    ctx.moveTo(tx - 32, topY - 26); ctx.lineTo(tx + 32, topY - 26);
    ctx.lineTo(tx + hw, topY + 12); ctx.lineTo(tx - hw, topY + 12); ctx.closePath();
    ctx.fillStyle = tone.skin; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.stroke();

    const traceTank = () => {
      ctx.beginPath();
      ctx.moveTo(tx - hw * 0.72, topY - 4);
      ctx.lineTo(tx - 32, topY - 4);
      ctx.quadraticCurveTo(tx, topY + (isBack ? 24 : 58), tx + 32, topY - 4);
      ctx.lineTo(tx + hw * 0.72, topY - 4);
      ctx.quadraticCurveTo(tx + hw * 0.68, topY + 42, tx + hw * 0.94, topY + 62);
      ctx.lineTo(tx + hw * 0.68, botY + 8);
      ctx.quadraticCurveTo(tx, botY + 18, tx - hw * 0.68, botY + 8);
      ctx.lineTo(tx - hw * 0.94, topY + 62);
      ctx.quadraticCurveTo(tx - hw * 0.68, topY + 42, tx - hw * 0.72, topY - 4);
      ctx.closePath();
    };
    traceTank();
    const tg = ctx.createLinearGradient(tx - hw, topY, tx + hw, botY);
    tg.addColorStop(0, st.shirtHi || "#3793ff");
    tg.addColorStop(0.55, st.shirt);
    tg.addColorStop(1, st.shirtShade);
    ctx.fillStyle = tg; ctx.fill();

    // Double cyan + white athletic piping!
    ctx.save();
    traceTank();
    ctx.clip();
    const pipe = (fn) => {
      ctx.strokeStyle = st.shirtTrim; ctx.lineWidth = 17; fn(); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6.5; fn(); ctx.stroke();
    };
    pipe(() => { ctx.beginPath(); ctx.moveTo(tx - 32, topY - 4); ctx.quadraticCurveTo(tx, topY + (isBack ? 24 : 58), tx + 32, topY - 4); });
    pipe(() => { ctx.beginPath(); ctx.moveTo(tx - hw * 0.72, topY - 4); ctx.quadraticCurveTo(tx - hw * 0.68, topY + 42, tx - hw * 0.96, topY + 62); });
    pipe(() => { ctx.beginPath(); ctx.moveTo(tx + hw * 0.72, topY - 4); ctx.quadraticCurveTo(tx + hw * 0.68, topY + 42, tx + hw * 0.96, topY + 62); });
    if (!isBack) {
      // Shaded pecs & 6-pack abs contours (matching hero reference!)
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(tx - 54, topY + 86); ctx.quadraticCurveTo(tx - 24, topY + 106, tx - 4, topY + 96); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx + 54, topY + 86); ctx.quadraticCurveTo(tx + 24, topY + 106, tx + 4, topY + 96); ctx.stroke();
      for (let row = 0; row < 3; row++) {
        const ay = topY + 124 + row * 32;
        roundRectPath(ctx, tx - 30, ay, 25, 24, 7);
        ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
        roundRectPath(ctx, tx + 5, ay, 25, 24, 7);
        ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
    traceTank(); ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.stroke();
    ctx.restore();
    return;
  }

  // Pullover Hoodie / Onesie / Sweater / Suit body
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.85, topY);
    ctx.quadraticCurveTo(tx, topY - 10, tx + hw * 0.85, topY);
    ctx.lineTo(tx + hw, botY + 12);
    ctx.quadraticCurveTo(tx, botY + 24, tx - hw, botY + 12);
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
  if (st.shirtStripe) {
    ctx.fillStyle = st.shirtStripe;
    ctx.fillRect(tx - hw - 4, topY + 58, w + 8, 28);
    ctx.fillRect(tx - hw - 4, topY + 122, w + 8, 28);
  }
  ctx.restore();

  traceBody(); ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.stroke();

  // Signature Blue Hoodie wrap collar + TWO CYAN DRAWSTRINGS with rectangular aglets (Ảnh 2 left!)
  if (st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie) {
    // Hood rim behind neck
    ctx.beginPath();
    ctx.ellipse(tx, topY + 2, hw * 0.82, 34, 0, 0, Math.PI * 2);
    ctx.fillStyle = st.shirt; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();

    if (!isBack) {
      // Kangaroo pocket
      ctx.beginPath();
      ctx.moveTo(tx - 52, botY - 56);
      ctx.lineTo(tx + 52, botY - 56);
      ctx.lineTo(tx + 62, botY - 4);
      ctx.lineTo(tx - 62, botY - 4);
      ctx.closePath();
      ctx.fillStyle = st.shirtShade; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();

      // Cyan drawstrings + rectangular aglets (exact Ảnh 2!)
      for (const sx of [-1, 1]) {
        ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx + sx * 18, topY + 26);
        ctx.bezierCurveTo(tx + sx * 36, topY + 66, tx + sx * 8, topY + 86, tx + sx * 22, topY + 114);
        ctx.stroke();
        ctx.strokeStyle = st.shirtTrim || "#52d9fa"; ctx.lineWidth = 9;
        ctx.stroke();
        // Aglet tip
        roundRectPath(ctx, tx + sx * 22 - 7, topY + 110, 14, 22, 4);
        ctx.fillStyle = st.shirtTrim || "#52d9fa"; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
      }
    }
  } else if (st.suit && !isBack) {
    ctx.beginPath(); ctx.moveTo(tx - 24, topY); ctx.lineTo(tx, topY + 86); ctx.lineTo(tx + 24, topY); ctx.closePath();
    ctx.fillStyle = st.shirtInner; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = st.shirtTrim;
    ctx.beginPath(); ctx.moveTo(tx - 8, topY + 12); ctx.lineTo(tx + 8, topY + 12); ctx.lineTo(tx, topY + 84); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function renderToiPuppet(ctx, st, view, flipX, poseName, opts, tone) {
  const { t = 0, u = 0, emotion = "binh_thuong", mouthOpen = 0, blink = false, seed = 0 } = opts;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const isChild = Boolean(st.isChild);
  const isSit = poseName === "sit" || poseName === "sit_floor" || poseName === "use_phone" || poseName === "phone" || poseName === "cradle_baby";
  const isPhone = poseName === "use_phone" || poseName === "phone";
  const isFall = poseName === "fall" || poseName === "slip_trash";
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

  // Scale down baby/toddler proportionally on the SAME 1024x1280 canvas
  const charScale = isChild ? 0.62 : 1.0;
  ctx.scale(charScale, charScale);

  // Anchor coordinates (local feet at y = 0)
  const hipY = isChild ? (isSit ? -125 : -138) : (isSit ? -245 : -355);
  const torsoH = isChild ? 182 : 250;
  const topY = hipY - torsoH;
  const headY = topY - (isChild ? 94 : 108) + idle.headBobPitch * 38;
  const walkS = poseName === "walk" ? Math.sin(t * 7.8 + seed) : poseName === "run" ? Math.sin(t * 13 + seed) : 0;

  // --- 1. LEGS & SHOES ---
  const legSpread = isChild ? 50 : (isSit ? 48 : 48);
  const legLen = isChild ? (isSit ? 92 : 112) : (isSit ? 198 : 325);
  const legW = isChild ? 70 : 82;
  const isSlide = st.archetype === "blue_hoodie_bald";
  if (isSit) {
    // Seated thighs coming forward & lower shins dropping straight down cleanly (Ảnh 2!)
    for (const sx of [-1, 1]) {
      const lx = sx * legSpread;
      drawCapsuleLimb(ctx, lx, hipY + 8, lx * 1.05, hipY + legLen, legW, st.pants, st.pantsShade, 8.5, "rgba(255,255,255,0.12)");
      drawShoe(ctx, lx * 1.05, hipY + legLen + 26, sx >= 0 ? 1 : 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (!st.dress) {
    const stride = walkS * 72;
    drawCapsuleLimb(ctx, -legSpread, hipY, -legSpread - stride, -14, legW, st.pants, st.pantsShade, 8.5, "rgba(255,255,255,0.12)");
    drawShoe(ctx, -legSpread - stride, 0, view === "profile" || view === "threeQuarter" ? 1 : 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    drawCapsuleLimb(ctx, legSpread, hipY, legSpread + stride, -14, legW, st.pants, st.pantsShade, 8.5, "rgba(255,255,255,0.12)");
    drawShoe(ctx, legSpread + stride, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
  } else {
    // Shoes peeking under midi dress hem
    for (const sx of [-1, 1]) {
      drawCapsuleLimb(ctx, sx * 36, -92, sx * 36, -12, 34, tone.skin, tone.skinShade, 7.5);
      drawShoe(ctx, sx * 36, 0, 1, st.shoe, st.shirtTrim, false);
    }
  }

  // --- 2. TORSO ---
  drawTorso(ctx, st, 0, topY, hipY, view, tone);

  // --- 3. SEAMLESS ARTICULATED ARMS & CHUNKY 4-FINGER HANDS ---
  const shY = topY + (isChild ? 38 : 42);
  const shX = isChild ? 56 : (st.muscular ? 82 : 72);
  const armW = isChild ? 44 : (st.muscular ? 58 : 50);
  const foreW = isChild ? 40 : (st.muscular ? 50 : 45);
  const armFill = st.muscular ? tone.skin : st.shirt;
  const armShade = st.muscular ? tone.skinShade : (st.shirtShade || st.shirt);
  const sleeveHi = (st.archetype === "blue_hoodie_bald" || st.hoodie) ? "rgba(186,230,253,0.72)" : null;
  const cuffCol = (!st.muscular && !st.isChild && (st.archetype === "blue_hoodie_bald" || st.cardigan)) ? st.shirtShade : null;

  let armL = [-shX - 28, shY + 115, -shX - 24, shY + 235, "relaxed"];
  let armR = [shX + 28, shY + 115, shX + 24, shY + 235, "relaxed"];

  if (isPhone) {
    // Ảnh 2 left guy scrolling phone on sofa: left arm bent holding phone, right arm resting loosely down!
    armL = [-shX - 38, shY + 118, -14, shY + 132, "hold_phone"];
    armR = [shX + 42, shY + 124, shX + 8, shY + 260, "relaxed"];
  } else if (poseName === "cradle_baby") {
    armL = [-shX - 26, shY + 106, 48, shY + 124, "clasp"];
    armR = [shX + 36, shY + 108, 66, shY + 128, "clasp"];
  } else if (poseName === "wave_hand") {
    const wv = Math.sin(t * 10) * 32;
    armR = [shX + 78, shY - 38, shX + 108 + wv, shY - 148, "wave"];
  } else if (poseName === "talk" || poseName === "point") {
    const g = Math.sin(t * 4.2 + seed) * 18;
    armR = [shX + 68, shY + 56, shX + 136 * clamp01(pop), shY + 28 + g, poseName === "point" ? "point" : "open_talk"];
    armL = [-shX - 48, shY + 86, -shX - 18, shY + 168 - g * 0.5, "open_talk"];
  } else if (poseName === "wake_up") {
    armL = [-shX - 58, shY - 62, -shX - 44, shY - 178, "open_talk"];
    armR = [shX + 58, shY - 62, shX + 44, shY - 178, "open_talk"];
  } else if (poseName === "celebrate" || poseName === "shout") {
    armL = [-shX - 66, shY - 46, -shX - 92, shY - 168, "open_talk"];
    armR = [shX + 66, shY - 46, shX + 92, shY - 168, "open_talk"];
  } else if (poseName === "hold_head" || poseName === "cover_mouth") {
    armL = [-shX - 56, shY + 10, -48, headY + 18, "clasp"];
    armR = [shX + 56, shY + 10, 48, headY + 18, "clasp"];
  } else if (poseName === "walk" || poseName === "run") {
    armL = [-shX - 24, shY + 104, -shX - 32 + walkS * 58, shY + 206, "relaxed"];
    armR = [shX + 24, shY + 104, shX + 32 - walkS * 58, shY + 206, "relaxed"];
  } else if (poseName === "punch") {
    const ext = snappyOvershoot(clamp01(u * 2.2));
    armR = [shX + 76, shY + 26, shX + 186 * ext, shY + 12, "fist"];
    armL = [-shX - 44, shY + 72, -shX + 12, shY + 102, "fist"];
  } else if (poseName === "flinch_back" || poseName === "surprised_back" || poseName === "dodge") {
    armL = [-shX - 62, shY + 34, -shX - 110, shY - 38, "open_talk"];
    armR = [shX + 62, shY + 34, shX + 110, shY - 38, "open_talk"];
  } else if (poseName === "hug") {
    armL = [-shX - 26, shY + 76, 42, shY + 86, "open_talk"];
    armR = [shX + 26, shY + 76, -42, shY + 86, "open_talk"];
  } else if (poseName === "think_chin") {
    armR = [shX + 46, shY + 88, 22, headY + 76, "clasp"];
  } else if (poseName === "cross_arms") {
    armL = [-shX - 28, shY + 84, 52, shY + 96, "clasp"];
    armR = [shX + 28, shY + 84, -52, shY + 96, "clasp"];
  } else if (isSit) {
    armL = [-shX - 30, shY + 106, -shX + 14, shY + 198, "relaxed"];
    armR = [shX + 30, shY + 106, shX - 14, shY + 198, "relaxed"];
  }

  drawTwoBoneArm(ctx, -shX, shY, armL[0], armL[1], armL[2], armL[3], armW, foreW, armFill, armShade, cuffCol, sleeveHi, tone, armL[4], -1, st.muscular);
  drawTwoBoneArm(ctx, shX, shY, armR[0], armR[1], armR[2], armR[3], armW, foreW, armFill, armShade, cuffCol, sleeveHi, tone, armR[4], 1, st.muscular);

  // --- 4. HEAD & 5-ANGLE FACE ---
  drawHeadAssembly(ctx, st, 0, headY, view, tone, emotion, mouthOpen, blink, isPhone);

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
  // Shift bottom of plane slightly below y=0 matching GROUND_Y=1185/1280 so feet touch floor y=0 exactly!
  const footLift = ((CANVAS_H - GROUND_Y) / CANVAS_H) * planeH;
  puppetMesh.position.y = planeH * 0.5 - footLift;
  puppetMesh.castShadow = true;
  puppetMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.36,
  });
  body.add(puppetMesh);

  // Initial default front draw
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
    lastPoseOpts: { pose: "idle", emotion: "binh_thuong", mouthOpen: 0, blink: false, t: 0, u: 0, frozen: false },
    curView: "front",
    curFlipX: 1,
    curTone: "warm_indoor",
    lastDrawKey: "",
    setVisualStyle() {
      // Turnaround vector puppet stays clean in TOI mode
    },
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
      // Billboard puppet plane horizontally around world Y toward camera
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
      const key = `${ch.curView}|${ch.curFlipX}|${ch.curTone}|${o.pose}|${o.emotion}|${mQ}|${o.blink ? 1 : 0}|${tQ}|${uQ}`;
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
  return {
    pose,
    u,
    t,
    emotion,
    mouthOpen,
    blink: idle.blink,
    frozen: Boolean(frozen),
  };
}

export function applyToiPoseState(c, st, opts = {}) {
  const pose = opts.pose || st.pose || "idle";
  const isSit = pose === "sit" || pose === "sit_floor" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby";
  const isFall = pose === "fall" || pose === "slip_trash";
  const h = (c.st && c.st.height) || 1.0;

  // Keep headGroup accurately at character's 3D head center for DoF focus & overhead badges ("100", "98")!
  const headY = isFall ? 0.42 : isSit ? 1.12 * h : 1.44 * h;
  c.headGroup.position.set(0, headY, 0);

  c.lastPoseOpts = {
    pose,
    emotion: opts.emotion || st.emotion || "binh_thuong",
    mouthOpen: opts.mouthOpen !== undefined ? opts.mouthOpen : (st.mouthOpen || 0),
    blink: Boolean(st.blink),
    t: opts.t !== undefined ? opts.t : (st.t || 0),
    u: opts.u !== undefined ? opts.u : (st.u || 0),
    frozen: Boolean(opts.frozen || st.frozen),
  };
  c._redrawIfNeeded();
}

export function applyToiBlendedPose(c, _sA, sB, _blend, opts = {}) {
  applyToiPoseState(c, sB, opts);
}
