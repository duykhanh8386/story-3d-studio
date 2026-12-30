// Module 1 — TOI Big-Head 2.5D/3D Vector Turnaround Puppet Engine (v4.0.0)
// Distilled from Ảnh 1 + Ảnh 2 + Ảnh 6 + youtube-machine (nguoi.js/phim.js/roi-giay.js) + hoat-hinh-2.5d-blender (make_chars.py):
//  - TRUE Big-Head Chibi Proportions:
//      * Adults: headW ≈ 1.48x torsoW, ~1:2.45 heads tall (rx=148, ry=140; bald hoodie egg rx=152, ry=158)
//      * Toddlers/Babies: ~1:1.65 heads tall (pear-cheeked giant head, compact romper, splayed bare/bootie feet on floor!)
//  - Low-set Chibi Facial Rig: eyes in lower half leaving ~58% forehead dome, tucked mouth, 2D gaze (lookX, lookY),
//    asymmetric eyelids (mo/moP), pupil shrink (co), tears (le), sweat drop (moHoi), eyelash flicks & phoneme mouthWidth!
//  - 16 continuous blendable expressions (FACE_STATE_TABLE + blendFaceParams)
//  - 14 TOI Character Archetypes including hero_muscle (Ảnh 1 exact hair/tank/muscles), blue_hoodie_bald (Ảnh 2 left),
//    mom_cardigan + composite cradled baby (Ảnh 2 right), toddler_cookie, toddler_pigtails, kid_overalls, teacher_glasses (Ảnh 6!)
//  - 3 pure-code rendering styles:
//      * stickman_25d    — crisp #241B4B Deep Plum-Indigo vector + warm room-matched cel shading
//      * paper_cut_25d   — tactile die-cut cream paper border (#F6EEDD) + brass joint rivets (roi-giay.js)
//      * clay_stopmo_25d — 12fps stop-motion quantization + warm sculpted clay sheen (dat-set-studio.js)
//  - Exported renderToiSpriteDataUrl() for 1-click Blender 2.5D Scene Pack export!
import * as THREE from "three";
import { clamp01, lerp, smoothstep, snappyOvershoot, anticipationCurve, charHashSeed, computeIdleLayer } from "./toi_animation.js";

export const TOI_OUTLINE_HEX = 0x241b4b;
export const TOI_OUTLINE_CSS = "#241b4b";

// 16 rich continuous facial states (modeled on youtube-machine phim.js MT + make_chars.py)
export const FACE_STATE_TABLE = {
  binh_thuong: { mo: 0.88, moP: 1.0, brows: "neutral", browY: 0.0, browTilt: 0.0, mouth: "smile", co: 1.0, blush: 0.30, le: 0.0, moHoi: 0.0, eyes: "normal" },
  cuoi:        { mo: 0.04, moP: 1.0, brows: "raised",  browY: -0.25, browTilt: -0.1, mouth: "smile_wide", co: 1.0, blush: 0.50, le: 0.0, moHoi: 0.0, eyes: "happy" },
  haha:        { mo: 0.04, moP: 1.0, brows: "raised",  browY: -0.45, browTilt: -0.15, mouth: "laugh_open", co: 1.0, blush: 0.56, le: 0.0, moHoi: 0.0, eyes: "happy" },
  nua:         { mo: 0.62, moP: 0.78, brows: "smug",   browY: -0.1, browTilt: 0.15, mouth: "smirk", co: 0.96, blush: 0.24, le: 0.0, moHoi: 0.0, eyes: "normal" },
  khinh:       { mo: 0.48, moP: 0.72, brows: "smug",   browY: -0.15, browTilt: 0.25, mouth: "smirk", co: 0.90, blush: 0.12, le: 0.0, moHoi: 0.0, eyes: "half_lid" },
  lanh:        { mo: 0.46, moP: 1.0, brows: "angry",   browY: 0.15, browTilt: 0.32, mouth: "flat", co: 0.90, blush: 0.06, le: 0.0, moHoi: 0.0, eyes: "half_lid" },
  lo:          { mo: 0.50, moP: 1.0, brows: "worried", browY: -0.1, browTilt: -0.45, mouth: "flat", co: 0.95, blush: 0.22, le: 0.0, moHoi: 0.0, eyes: "half_lid" },
  buon:        { mo: 0.58, moP: 1.0, brows: "worried", browY: -0.15, browTilt: -0.75, mouth: "sad", co: 0.98, blush: 0.28, le: 0.32, moHoi: 0.0, eyes: "normal" },
  khoc:        { mo: 0.72, moP: 1.0, brows: "worried", browY: -0.25, browTilt: -0.85, mouth: "sad_open", co: 1.02, blush: 0.46, le: 1.0, moHoi: 0.0, eyes: "crying" },
  gian:        { mo: 0.68, moP: 1.0, brows: "angry",   browY: 0.30, browTilt: 0.85, mouth: "sad_grit", co: 0.88, blush: 0.16, le: 0.0, moHoi: 0.0, eyes: "squint" },
  ngac_nhien:  { mo: 1.05, moP: 1.0, brows: "raised_one", browY: -0.55, browTilt: -0.1, mouth: "o_shock", co: 0.86, blush: 0.36, le: 0.0, moHoi: 0.0, eyes: "wide" },
  soc:         { mo: 1.12, moP: 1.0, brows: "raised",  browY: -0.75, browTilt: -0.2, mouth: "o_shock", co: 0.68, blush: 0.14, le: 0.0, moHoi: 0.55, eyes: "wide" },
  hoang:       { mo: 1.14, moP: 1.0, brows: "worried", browY: -0.60, browTilt: -0.70, mouth: "shout", co: 0.64, blush: 0.16, le: 0.20, moHoi: 0.95, eyes: "wide" },
  het:         { mo: 1.06, moP: 1.0, brows: "angry",   browY: -0.35, browTilt: 0.65, mouth: "shout", co: 0.82, blush: 0.32, le: 0.0, moHoi: 0.15, eyes: "wide" },
  ngai:        { mo: 0.68, moP: 1.0, brows: "worried", browY: -0.15, browTilt: -0.35, mouth: "wavy_smile", co: 0.96, blush: 0.68, le: 0.0, moHoi: 0.45, eyes: "normal" },
  nghi:        { mo: 0.72, moP: 0.92, brows: "raised_one", browY: -0.25, browTilt: -0.2, mouth: "flat", co: 0.94, blush: 0.20, le: 0.0, moHoi: 0.0, eyes: "normal" },
};

function blendFaceParams(a, b, k) {
  const t = clamp01(k);
  const pa = FACE_STATE_TABLE[a] || FACE_STATE_TABLE.binh_thuong;
  const pb = FACE_STATE_TABLE[b] || FACE_STATE_TABLE.binh_thuong;
  if (t >= 0.99 || a === b) return pb;
  if (t <= 0.01) return pa;
  return {
    mo: lerp(pa.mo, pb.mo, t),
    moP: lerp(pa.moP, pb.moP, t),
    browY: lerp(pa.browY, pb.browY, t),
    browTilt: lerp(pa.browTilt, pb.browTilt, t),
    co: lerp(pa.co, pb.co, t),
    blush: lerp(pa.blush, pb.blush, t),
    le: lerp(pa.le, pb.le, t),
    moHoi: lerp(pa.moHoi, pb.moHoi, t),
    brows: t < 0.5 ? pa.brows : pb.brows,
    mouth: t < 0.5 ? pa.mouth : pb.mouth,
    eyes: t < 0.5 ? pa.eyes : pb.eyes,
  };
}

const CANVAS_W = 1024;
const CANVAS_H = 1280;
const GROUND_Y = 1185;
const CENTER_X = 512;
const INK = TOI_OUTLINE_CSS;
const OUTER_INK = 5.4;
const INNER_INK = 3.0;
const PAPER_CREAM = "#f6eedd";

const SIDE_ARCHETYPE_RE = /\b(cho|cun|dog|puppy|meo|cat|vit|duck|xe do|xe xanh|xe dua|red car|blue car|thuy quai|quai vat bien|kraken|thuyen|tau nho|boat|ao vang|toc xoan|curly|dau gau|bully|dau troc|bald|hoodie|ao khoac xanh|ban nu|tai nghe|headphone|me|ba|mom|mother|grandma|co giao|giao vien|teacher|bo|cha|dad|cuop|trom|trum|mafia|giam doc|ceo|tong tai|vest|hai tac|cuop bien|pirate|thuy thu|sailor|bac si|khoa hoc|doctor|canh sat|bao ve|police|em be|toddler|baby|be|be gai|be trai|be leo|be na|be bo|cau be yem|ao yem|overalls|chi|co|braid|toc tet)\b/;
const HERO_EXPLICIT_RE = /\b(nhan vat chinh|main hero|main|co bap|toc vang gai|ao ba lo|spiky|muscle|muscular)\b/;
const HERO_NAME_KEYS = new Set(["bi", "nam", "minh", "hero", "main"]);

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

export const TOI_ARCHETYPE_LABELS = [
  { key: "", label: "Tự động theo kịch bản" },
  { key: "nhan vat chinh", label: "Hero Cơ Bắp (Ảnh 1 — Tóc vàng gai)" },
  { key: "dau troc, ao hoodie xanh", label: "Hoodie Xanh Đầu Trọc (Ảnh 2)" },
  { key: "me", label: "Mẹ Áo Len Cam (Ảnh 2/6)" },
  { key: "em be an banh", label: "Bé Léo Ăn Bánh Yếm Xanh (Ảnh 6)" },
  { key: "be gai toc hai chum", label: "Bé Gái Tóc Hai Chùm Tím (Ảnh 6)" },
  { key: "em be", label: "Bé Bo Tóc Xoắn Áo Cam (Ảnh 2)" },
  { key: "cau be ao yem", label: "Cậu Bé Áo Yếm Tai To (Ảnh 6)" },
  { key: "chi toc tet", label: "Chị Tóc Tết Cam Váy Xanh (Ảnh 6)" },
  { key: "co giao", label: "Cô Giáo Kính Tròn Vest" },
  { key: "ao vang toc xoan", label: "Bạn Áo Vàng Tóc Xoăn" },
  { key: "dau gau", label: "Đầu Gấu Áo Đỏ Sọc" },
  { key: "ban nu", label: "Bạn Nữ Mũ Len" },
  { key: "bo", label: "Bố Áo Xanh Than" },
  { key: "trum vest", label: "Trùm / CEO Vest Đen" },
];

function resolveToiOutfit(name, roleType = "", isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleType);
  const combo = `${k} ${r}`;

  const isCookieBaby = /\b(an banh|yem xanh|be leo|cookie baby)\b/.test(combo) || (k === "leo" && /\b(em be|baby|toddler|be)\b/.test(combo));
  const isPigtailGirl = /\b(be gai|hai chum|pigtails|be na)\b/.test(combo);
  const isOverallsKid = /\b(ao yem|cau be yem|overalls|be ti)\b/.test(combo);
  const isTeacher = /\b(co giao|giao vien|teacher)\b/.test(combo);
  const isToddler = isCookieBaby || isPigtailGirl || /\b(em be|toddler|baby|be)\b/.test(combo) || k === "be" || /\b(be trai|be bo)\b/.test(combo);
  const isHoodieBald = /\b(dau troc|bald|hoodie xanh|ao hoodie xanh|ao khoac xanh)\b/.test(combo) || (combo.includes("hoodie") && !combo.includes("vang"));
  const isHero = !isToddler && !isOverallsKid && !isTeacher && !isHoodieBald && (
    HERO_EXPLICIT_RE.test(combo)
    || isPrimaryHero
    || (!SIDE_ARCHETYPE_RE.test(combo) && (r.includes("dau trang") || r.includes("stickman") || r.includes("ban nam") || r.includes("ao xanh") || HERO_NAME_KEYS.has(k) || k === "leo"))
  );

  if (isCookieBaby) {
    // Ảnh 6 left foreground baby: giant pear-cheeked head, double-leaf golden-brown tuft, pastel green bib, bare feet + cookie!
    return {
      archetype: "toddler_cookie",
      hairStyle: "double_sprout",
      hair: "#9e6231", hairShade: "#75441d", hairHi: "#cf8c4e",
      shirt: "#f0dfa8", shirtShade: "#d4c082", shirtBib: "#a5c882", shirtTrim: "#8eb36a",
      pants: "#8c6137", pantsShade: "#694523",
      shoe: "#f2ddd5", shoeAcc: "#f2ddd5", bareFeet: true, hasCookie: true,
      headScale: 1.0, height: 0.66, isChild: true, muscular: false,
    };
  }
  if (isPigtailGirl) {
    // Ảnh 6 center-right foreground girl: giant pear-cheeked head, twin dark-plum pigtails + yellow ties, purple romper!
    return {
      archetype: "toddler_pigtails",
      hairStyle: "twin_pigtails",
      hair: "#362040", hairShade: "#22122b", hairHi: "#5b3b6b",
      shirt: "#6e2e6f", shirtShade: "#4d1d4e", shirtTrim: "#f5c842",
      pants: "#6e2e6f", pantsShade: "#4d1d4e",
      shoe: "#e8b93a", shoeAcc: "#c9971c",
      headScale: 1.0, height: 0.66, isChild: true, isFemale: true, muscular: false,
    };
  }
  if (isOverallsKid) {
    // Ảnh 6 far-right boy: big round ears, spiky brown brush top, cream/yellow striped tee under orange overalls!
    return {
      archetype: "kid_overalls",
      hairStyle: "brush_brown",
      hair: "#6e4228", hairShade: "#4a2a18", hairHi: "#945f3e",
      shirt: "#f0e3bd", shirtShade: "#d6c596", overalls: "#d95b2b", overallsShade: "#a84019",
      pants: "#d95b2b", pantsShade: "#a84019",
      shoe: "#d95b2b", shoeAcc: "#f8fafc", bigEars: true,
      headScale: 1.02, height: 0.78, isChild: true, muscular: false,
    };
  }
  if (isHoodieBald) {
    return {
      archetype: "blue_hoodie_bald",
      hairStyle: "bald",
      shirt: "#0b66e3", shirtShade: "#0742a6", shirtHi: "#3494ff", shirtTrim: "#4ad7f5",
      pants: "#181d33", pantsShade: "#101324", pantsStripe: "#273052",
      shoe: "#eef2ff", shoeAcc: "#2b6cd4",
      headScale: 1.02, height: 1.0, isChild: false, muscular: false, noBlush: true,
    };
  }
  if (isHero) {
    // Rule #0 Consistent Protagonist: Ảnh 1 exact spiky blonde hair + muscles + royal-blue tank in BIG-HEAD TOI style!
    return {
      archetype: "hero_muscle",
      hairStyle: "spiky_blonde_hero",
      hair: "#ffd23f", hairShade: "#dfa022", hairHi: "#fff5a8",
      shirt: "#0068f0", shirtShade: "#0044b3", shirtHi: "#2e8eff", shirtTrim: "#42def7",
      pants: "#171d34", pantsShade: "#0f1324", pantsStripe: "#2a365e",
      shoe: "#f8fafc", shoeAcc: "#38bdf8",
      headScale: 1.0, height: 1.0, isChild: false, muscular: true, noBlush: true,
    };
  }
  if (isToddler) {
    return {
      archetype: "toddler",
      hairStyle: "baby_swirl",
      hair: "#4d2778", hairHi: "#7849a6",
      shirt: "#ee8a3e", shirtShade: "#c96420", shirtTrim: "#fbd085",
      pants: "#ee8a3e", pantsShade: "#c96420",
      shoe: "#dc6d26", shoeAcc: "#b85517",
      headScale: 1.0, height: 0.64, isChild: true, muscular: false,
    };
  }
  if (isTeacher) {
    return {
      archetype: "teacher_glasses",
      hairStyle: "top_bun",
      hair: "#5c3420", hairShade: "#3d2113", hairHi: "#875338",
      shirt: "#5e2f56", shirtShade: "#421e3c", shirtHi: "#7a4270", shirtInner: "#f5ebd6", shirtTrim: "#e5c15c",
      pants: "#32354f", pantsShade: "#202236", shoe: "#2a2232", shoeAcc: "#4d3e59",
      glasses: true, hairband: "#3d8274", cardigan: true, dressInner: true,
      headScale: 0.98, height: 1.02, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(toc tet|braid|chi|co)\b/.test(combo) || k === "mai" || k === "lan") {
    return {
      archetype: "braided_woman",
      hairStyle: "orange_braid",
      hair: "#d95f18", hairShade: "#ad420a", hairHi: "#f39249",
      shirt: "#1f6e4a", shirtShade: "#144b32", shirtTrim: "#e58a4f",
      pants: "#1f6e4a", pantsShade: "#144b32", shoe: "#6b3e26",
      dress: true, headScale: 0.98, height: 1.02, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(me|ba|mom|mother|grandma)\b/.test(combo)) {
    return {
      archetype: "mom_cardigan",
      hairStyle: "top_bun",
      hair: "#7c3e1b", hairShade: "#53260d", hairHi: "#a65f35",
      shirt: "#ea5b38", shirtShade: "#c44022", shirtHi: "#f57d5a", shirtInner: "#222b45", shirtTrim: "#f7a278",
      pants: "#222b45", pantsShade: "#161d31", shoe: "#763f24", shoeAcc: "#4d2715",
      earrings: true, cardigan: true, dressInner: true, headScale: 0.98, height: 1.01, isChild: false, isFemale: true, muscular: false,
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
      headScale: 1.0, height: 1.03, isChild: false, muscular: false,
    };
  }
  if (/\b(ban nu|nu)\b/.test(combo) || k === "linh" || k === "hoa") {
    return {
      archetype: "girl_beanie",
      hairStyle: "bob_dark",
      hair: "#2b2440", hairShade: "#1b152c", hairHi: "#4c406b",
      shirt: "#ec4f82", shirtShade: "#be2a5b", shirtHi: "#f67aa2", shirtInner: "#fef08a", shirtTrim: "#f9a8d4",
      pants: "#32354f", pantsShade: "#202236", shoe: "#e11d48", shoeAcc: "#fdf2f8",
      beanie: true, beanieCol: "#f59e0b", headScale: 0.98, height: 0.96, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(trum|mafia|ceo|khanh|vest)\b/.test(combo)) {
    return {
      archetype: "villain_suit",
      hairStyle: "slick_dark",
      hair: "#221a33", hairShade: "#140e20", hairHi: "#3f335c",
      shirt: "#2c2944", shirtShade: "#1c1930", shirtHi: "#433e63", shirtInner: "#f8fafc", shirtTrim: "#e11d48",
      pants: "#19172b", pantsShade: "#0e0c1a", shoe: "#161224", shoeAcc: "#475569",
      suit: true, headScale: 0.98, height: 1.04, isChild: false, muscular: false,
    };
  }
  if (/\b(bo|cha|dad)\b/.test(combo)) {
    return {
      archetype: "dad",
      hairStyle: "short_dark",
      hair: "#3c3245", hairShade: "#261f2e", hairHi: "#5e4f6b",
      shirt: "#45688c", shirtShade: "#2e4966", shirtHi: "#6186ad", shirtTrim: "#e2e8f0",
      pants: "#232c3d", pantsShade: "#161d29", shoe: "#453024", shoeAcc: "#cbd5e1",
      headScale: 0.98, height: 1.05, isChild: false, muscular: false,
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

function getTonePalette(roomTone, visualStyle = "stickman_25d") {
  let base;
  if (roomTone === "frozen") {
    base = { skinLit: "#e8f7ff", skinMid: "#d8effc", skinShade: "#b0d6ee", rim: "rgba(186,230,253,0.90)" };
  } else if (roomTone === "night") {
    base = { skinLit: "#eaeffd", skinMid: "#dde5f7", skinShade: "#bac6e3", rim: "rgba(255,240,204,0.48)" };
  } else if (roomTone === "lamp_cozy") {
    base = { skinLit: "#f7e2d6", skinMid: "#efd3c8", skinShade: "#d9bccb", rim: "rgba(255,220,165,0.78)" };
  } else if (roomTone === "daylight") {
    base = { skinLit: "#fdfaf8", skinMid: "#f7f1ee", skinShade: "#dcd4ec", rim: "rgba(255,255,255,0.75)" };
  } else {
    base = { skinLit: "#f9ece4", skinMid: "#f2dfd6", skinShade: "#dec7d6", rim: "rgba(255,232,190,0.65)" };
  }
  if (visualStyle === "clay_stopmo_25d") {
    return { skinLit: "#fae4d0", skinMid: "#eecdb5", skinShade: "#c99f8d", rim: "rgba(255,246,220,0.88)" };
  }
  return base;
}

let SHARED_TOI_AO_DISC = null;
function getToiContactAO() {
  if (SHARED_TOI_AO_DISC) return SHARED_TOI_AO_DISC;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  g.addColorStop(0, "rgba(36,27,75,0.44)");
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

function drawBrassRivet(ctx, x, y, r = 5.5) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#e8c47a"; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = "#fff8dc"; ctx.fill();
  ctx.restore();
}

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
  const sDir = sideSign >= 0 ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1 * sDir * 0.22, y1 + ny * r1 * sDir * 0.22);
  ctx.lineTo(x2 + nx * r2 * sDir * 0.22, y2 + ny * r2 * sDir * 0.22);
  ctx.lineTo(x2 + nx * r2 * sDir * 1.65, y2 + ny * r2 * sDir * 1.65);
  ctx.lineTo(x1 + nx * r1 * sDir * 1.65, y1 + ny * r1 * sDir * 1.65);
  ctx.closePath();
  ctx.fillStyle = darkFill;
  ctx.fill();

  if (stripe) {
    ctx.strokeStyle = stripe;
    ctx.lineWidth = Math.max(4, r1 * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1 - nx * r1 * 0.14, y1 - ny * r1 * 0.14);
    ctx.lineTo(x2 - nx * r2 * 0.14, y2 - ny * r2 * 0.14);
    ctx.stroke();
  }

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

function drawTaperedClothArm(ctx, sx, sy, hx, hy, l1, l2, bendDir, rSh, rEl, rWr, fill, shade, opts = {}) {
  const { cuffColor = null, hiBar = null, skinTone = null, handType = "relaxed", sideSign = 1, customJoint = null, paperRivets = false } = opts;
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
    ctx.strokeStyle = hiBar; ctx.lineWidth = 6.0; ctx.lineCap = "round";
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
  ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();

  ctx.strokeStyle = "rgba(36,27,75,0.46)"; ctx.lineWidth = INNER_INK; ctx.lineCap = "round";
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
    ctx.fillStyle = cuffColor; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.strokeStyle = "rgba(36,27,75,0.38)"; ctx.lineWidth = 2.0;
    for (const ry of [-rWr * 0.45, 0, rWr * 0.45]) {
      ctx.beginPath(); ctx.moveTo(-14, ry); ctx.lineTo(1, ry); ctx.stroke();
    }
    ctx.restore();
  }
  if (paperRivets) {
    drawBrassRivet(ctx, sx, sy, 6.0);
    drawBrassRivet(ctx, jx, jy, 4.8);
  }
  ctx.restore();

  if (skinTone && handType !== "none") {
    drawToiHand(ctx, ex, ey, ang2, handType, skinTone, sideSign);
  }
  return { jx, jy, ex, ey, ang2 };
}

function drawMuscularArm(ctx, sx, sy, hx, hy, l1, l2, bendDir, tone, handType = "relaxed", sideSign = 1, customJoint = null, paperRivets = false) {
  const { jx, jy, ex, ey } = customJoint
    ? { jx: customJoint[0], jy: customJoint[1], ex: hx, ey: hy }
    : solveIK2D(sx, sy, hx, hy, l1, l2, bendDir);
  const S = 2.22;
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

  const rSh = (isStraight ? 14.0 : 16.2) * S;
  const rBi = (isStraight ? 14.6 : 17.4) * S;
  const rEl = (isStraight ? 11.2 : 12.4) * S;
  const rFo = (isStraight ? 12.6 : 14.4) * S;
  const rWr = 9.5 * S;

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
  const sCapX = sx - (ux / uLen) * 14.0 * S;
  const sCapY = sy - (uy / uLen) * 14.0 * S;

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
  ctx.fillStyle = baseCol; ctx.fill();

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
  ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round"; ctx.stroke();

  ctx.strokeStyle = "rgba(36,27,75,0.48)"; ctx.lineWidth = 2.8; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx + unx * sideFlip * -rSh * 0.42 + (ux / uLen) * 14 * S, sy + uny * sideFlip * -rSh * 0.42 + (uy / uLen) * 14 * S);
  ctx.quadraticCurveTo(sx + (ux / uLen) * 18 * S, sy + (uy / uLen) * 18 * S, sx + unx * sideFlip * rSh * 0.48 + (ux / uLen) * 10 * S, sy + uny * sideFlip * rSh * 0.48 + (uy / uLen) * 10 * S);
  ctx.moveTo(midU.x + unx * sideFlip * -rBi * 0.25, midU.y + uny * sideFlip * -rBi * 0.25);
  ctx.quadraticCurveTo(midU.x, midU.y, lerp(midU.x, jx, 0.55) + unx * sideFlip * rEl * 0.15, lerp(midU.y, jy, 0.55) + uny * sideFlip * rEl * 0.15);
  ctx.moveTo(lerp(jx, midF.x, 0.35), lerp(jy, midF.y, 0.35));
  ctx.lineTo(lerp(midF.x, ex, 0.32), lerp(midF.y, ey, 0.32));
  ctx.stroke();

  if (paperRivets) {
    drawBrassRivet(ctx, sx, sy, 6.0);
    drawBrassRivet(ctx, jx, jy, 4.8);
  }
  ctx.restore();

  const ang2 = Math.atan2(ey - jy, ex - jx);
  if (handType !== "none") {
    const handAng = (handType === "splay_open" || handType === "wave") ? (ang2 + Math.PI * 0.5) : ang2;
    drawToiHand(ctx, ex, ey, handAng, handType, tone, sideSign);
  }
}

function drawToiHand(ctx, x, y, ang, type, tone, sideSign = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  if (type === "splay_open" || type === "wave") {
    ctx.scale(sideSign > 0 ? 1 : -1, 1);
  } else if (type === "hold_phone" || type === "hold_cookie") {
    ctx.scale(1, 1);
  } else {
    // Y-mirror ONLY so +X ALWAYS extends outward from wrist to fingertips!
    ctx.scale(1, sideSign < 0 ? 1 : -1);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawFinger = (fx, fy, fw, fh, rot) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, fw / 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.restore();
  };

  if (type === "hold_cookie") {
    // Ảnh 6 foreground baby holding a yummy golden bitten chocolate-chip cookie!
    ctx.save();
    ctx.translate(18, -6);
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0.35, Math.PI * 1.92);
    ctx.quadraticCurveTo(6, 4, 24, 10);
    ctx.closePath();
    ctx.fillStyle = "#e0a95e"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.fillStyle = "#5c341d";
    for (const [cx, cy, cr] of [[-8, -10, 4.5], [4, -14, 3.8], [-12, 8, 4.0], [2, 12, 3.5]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(4, 2, 20, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "hold_phone") {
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
    drawFinger(-12, -2, 16, 30, -0.68);
    drawFinger(16, -22, 28, 13.5, 0.06);
    drawFinger(17, -8, 30, 13.5, 0.04);
    drawFinger(15, 6, 28, 13.5, 0.08);
    drawFinger(10, 19, 24, 12.5, 0.16);
    ctx.restore();
    return;
  }

  if (type === "splay_open" || type === "wave") {
    ctx.save();
    ctx.scale(1.14, 1.14);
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

  // "relaxed" — plump curved 4-finger TOI mitt!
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

function drawInterlockedCradleHands(ctx, cx, cy, tone) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sx * 24, 2, 22, 25, sx * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = sx < 0 ? tone.skinLit : tone.skinMid; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
  }
  [-16, -5, 6, 17].forEach((ry, i) => {
    const ox = i % 2 === 0 ? -4 : 4;
    roundRectPath(ctx, -20 + ox, ry - 5.5, 40, 11.5, 5.8);
    ctx.fillStyle = i % 2 === 0 ? tone.skinLit : tone.skinMid; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
  });
  ctx.restore();
}

function drawShoe(ctx, x, y, facing, color, accent, isSlide = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (isSlide) {
    roundRectPath(ctx, -30, -16, 66, 21, 10);
    ctx.fillStyle = "#e8effc"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    roundRectPath(ctx, -18, -15, 30, 12, 4);
    ctx.fillStyle = accent; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-16, -10.5, 26, 3);
  } else {
    ctx.beginPath();
    ctx.moveTo(-27, 2);
    ctx.quadraticCurveTo(-29, -24, 0, -24);
    ctx.lineTo(28, -13);
    ctx.quadraticCurveTo(44, -9, 42, 4);
    ctx.lineTo(-27, 4);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(-28, -4, 70, 9);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

// Chubby baby feet facing camera for sit_floor toddlers (Ảnh 6!)
function drawBabyFloorFoot(ctx, x, y, tone, isBare = false, shoeColor = "#e8b93a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 38, 0, 0, Math.PI * 2);
  ctx.fillStyle = isBare ? tone.skinLit : shoeColor; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.stroke();
  if (isBare) {
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(0, 14, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
    for (const [tx, ty, tr] of [[-14, -18, 6], [-4, -22, 6.2], [7, -21, 5.8], [16, -16, 5]]) {
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinShade; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "rgba(36,27,75,0.35)"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 2, 18, 0.3, Math.PI - 0.3); ctx.stroke();
  }
  ctx.restore();
}

// Big-Head Low-Set TOI Facial Rig with 2D Gaze Tracking, 16 continuous expressions & phoneme mouthWidth!
function drawToiFace(ctx, hx, hy, rx, ry, view, face, mouthOpen, mouthWidth, blink, opts = {}) {
  if (view === "back" || view === "backQuarter") return;
  const { isChild = false, isPhonePose = false, isHero = false, isBaldHoodie = false, isFemale = false, hasCookieCrumb = false, glasses = false, tone = getTonePalette("warm_indoor"), lookX = 0, lookY = 0, t = 0 } = opts;

  const shiftX = view === "threeQuarter" ? 28 : view === "profile" ? 68 : 0;
  // Low-set chibi eyes leaving ~58% upper forehead dome (exact Ảnh 2 & Ảnh 6 secret!)
  const eyeY = hy + ry * (isChild ? 0.21 : isBaldHoodie ? 0.22 : 0.19);
  const browY = eyeY - (isChild ? 46 : isBaldHoodie ? 54 : 50) + face.browY * 24;
  // Tucked chibi mouth close to the lower eye line
  const mouthY = eyeY + (isChild ? 36 : isBaldHoodie ? 48 : 44);
  const eyeSep = view === "threeQuarter" ? (isChild ? 44 : 48) : (isChild ? 56 : isBaldHoodie ? 58 : 54);
  const eyeSlots = view === "profile"
    ? [{ ex: hx + shiftX, scX: 0.78, idx: 0 }]
    : [
      { ex: hx + shiftX - eyeSep, scX: view === "threeQuarter" ? 0.88 : 1.0, idx: 0 },
      { ex: hx + shiftX + eyeSep * (view === "threeQuarter" ? 0.86 : 1.0), scX: 1.0, idx: 1 },
    ];

  // Gaze vector (auto-look down at phone in isPhonePose!)
  const gx = (lookX || 0) * 11;
  const gy = (isPhonePose ? Math.max(lookY || 0, 0.38) : (lookY || 0)) * 9;

  // Soft rosy airbrushed cheek blush (clipped inside head cranium)
  if (!opts.noBlush && face.blush > 0.04) {
    ctx.save();
    for (const sl of eyeSlots) {
      const bx = sl.ex + (sl.idx === 0 ? -24 : 24);
      const bg = ctx.createRadialGradient(bx, eyeY + 28, 2, bx, eyeY + 28, 28);
      bg.addColorStop(0, `rgba(244, 128, 144, ${face.blush})`);
      bg.addColorStop(1, "rgba(244, 128, 144, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(bx, eyeY + 28, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Expressive eyebrows
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = isBaldHoodie ? 13.5 : isHero ? 10.2 : isChild ? 9.5 : 10.0;
  ctx.lineCap = "round";
  eyeSlots.forEach((sl) => {
    const bw = (isChild ? 20 : isBaldHoodie ? 31 : 27) * sl.scX;
    let tilt = face.browTilt * 11 * (sl.idx === 0 ? 1 : -1);
    let dy = 0;
    if (face.brows === "raised_one" && sl.idx === 1) dy = -12;
    else if (face.brows === "smug") { dy = sl.idx === 1 ? -11 : 4; tilt = sl.idx === 0 ? 5 : -6; }
    else if (isBaldHoodie && Math.abs(face.browTilt) < 0.1) tilt = sl.idx === 0 ? -3.5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(sl.ex - bw, browY + dy - tilt);
    ctx.quadraticCurveTo(sl.ex, browY + dy - (isChild ? 9 : isFemale ? 8 : 4), sl.ex + bw, browY + dy + tilt);
    ctx.stroke();
  });
  ctx.restore();

  // Deep-indigo glossy oval eyes with 2D gaze, violet lower bounce, variable eyelids & eyelash flicks!
  eyeSlots.forEach((sl) => {
    const open = blink ? 0.02 : clamp01(face.mo * (sl.idx === 1 ? (face.moP || 1) : 1) * (isPhonePose && face.eyes === "normal" ? 0.56 : 1.0));
    const erx = (isChild ? 21 : isBaldHoodie ? 24 : 23) * sl.scX;
    const ery = (isChild ? 27 : isBaldHoodie ? 28 : 30) * (face.eyes === "wide" ? 1.12 : 1.0);

    if (open <= 0.10) {
      ctx.strokeStyle = INK; ctx.lineWidth = 9.0; ctx.lineCap = "round";
      ctx.beginPath();
      if (face.eyes === "happy") {
        ctx.arc(sl.ex, eyeY + 10, erx * 0.90, Math.PI * 1.12, Math.PI * 1.88);
      } else {
        ctx.moveTo(sl.ex - erx, eyeY + 3);
        ctx.quadraticCurveTo(sl.ex, eyeY + 11, sl.ex + erx, eyeY + 3);
      }
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.beginPath(); ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2); ctx.clip();
    // Deep indigo iris base scaled by co (shrinks cleanly in soc/hoang panic!)
    const irisSc = face.co || 1.0;
    const ix = sl.ex + gx;
    const iy = eyeY + gy;
    ctx.fillStyle = "#1b1046";
    ctx.fillRect(sl.ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, ery * 2 + 4);
    if (irisSc < 0.85) {
      // Subtle panic sclera rim when pupils shrink (soc / hoang!)
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(sl.ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, ery * 2 + 4);
      ctx.fillStyle = "#1b1046";
      ctx.beginPath(); ctx.ellipse(ix, iy, erx * irisSc, ery * irisSc, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#4d3c94";
    ctx.beginPath(); ctx.ellipse(ix, iy + ery * 0.68 * irisSc, erx * 0.84 * irisSc, ery * 0.38 * irisSc, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(ix - erx * 0.30 * irisSc, iy - ery * 0.28 * irisSc, erx * 0.34 * irisSc, ery * 0.27 * irisSc, -0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ix + erx * 0.30 * irisSc, iy + ery * 0.22 * irisSc, Math.max(3.2, erx * 0.17 * irisSc), 0, Math.PI * 2); ctx.fill();

    // Variable upper eyelid drop (half-lid / smug / phone gaze!)
    if (open < 0.78) {
      const lidY = eyeY - ery + 2 * ery * (1 - open) * 0.84;
      ctx.fillStyle = tone.skinMid;
      ctx.fillRect(sl.ex - erx - 4, eyeY - ery - 4, erx * 2 + 8, lidY - (eyeY - ery - 4));
      ctx.strokeStyle = INK; ctx.lineWidth = 10.5;
      ctx.beginPath();
      ctx.moveTo(sl.ex - erx - 4, lidY);
      ctx.lineTo(sl.ex + erx + 4, lidY + (face.eyes === "squint" ? 5 : 0));
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2); ctx.stroke();

    // Delicate outer eyelash flicks on female & pigtail toddler archetypes (Ảnh 6!)
    if (isFemale) {
      const sideDir = sl.idx === 0 ? -1 : 1;
      ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sl.ex + sideDir * (erx - 2), eyeY - ery * 0.35);
      ctx.lineTo(sl.ex + sideDir * (erx + 9), eyeY - ery * 0.65);
      ctx.moveTo(sl.ex + sideDir * erx, eyeY - ery * 0.05);
      ctx.lineTo(sl.ex + sideDir * (erx + 8), eyeY - ery * 0.22);
      ctx.stroke();
    }

    // Glossy tear streams (khoc / buon)
    if (face.le > 0.15) {
      const dropLen = 28 * face.le;
      ctx.save();
      ctx.fillStyle = "rgba(135, 218, 250, 0.85)";
      ctx.beginPath();
      ctx.moveTo(sl.ex - 5, eyeY + ery * 0.8);
      ctx.lineTo(sl.ex + 5, eyeY + ery * 0.8);
      ctx.lineTo(sl.ex + 8, eyeY + ery * 0.8 + dropLen);
      ctx.lineTo(sl.ex - 8, eyeY + ery * 0.8 + dropLen);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sl.ex, eyeY + ery * 0.8 + dropLen + 4, 8.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.strokeStyle = "#4886ab"; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    }
  });

  // Teacher round gold-rimmed glasses with animated white diagonal sheen!
  if (glasses) {
    ctx.save();
    eyeSlots.forEach((sl) => {
      const gr = 38 * sl.scX;
      ctx.beginPath(); ctx.arc(sl.ex, eyeY, gr, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
      ctx.save(); ctx.clip();
      const sw = ((t * 0.65) % 2.4) - 0.6;
      ctx.strokeStyle = "rgba(255,255,255,0.58)"; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(sl.ex - gr + sw * gr * 1.4, eyeY + gr); ctx.lineTo(sl.ex - gr * 0.2 + sw * gr * 1.4, eyeY - gr); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "#d9a940"; ctx.lineWidth = 6.2; ctx.stroke();
    });
    if (eyeSlots.length === 2) {
      ctx.strokeStyle = "#d9a940"; ctx.lineWidth = 5.6;
      ctx.beginPath(); ctx.moveTo(eyeSlots[0].ex + 38, eyeY - 2); ctx.quadraticCurveTo(hx + shiftX, eyeY - 12, eyeSlots[1].ex - 38, eyeY - 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Temple sweat drop when anxious/shocked (soc / hoang / ngai)
  if (face.moHoi > 0.2) {
    ctx.save();
    const sx = hx + rx * 0.66;
    const sy = hy - ry * 0.06 + (face.moHoi * 8);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 24);
    ctx.quadraticCurveTo(sx + 18, sy + 6, sx, sy + 18);
    ctx.quadraticCurveTo(sx - 18, sy + 6, sx, sy - 24);
    ctx.fillStyle = "#b5e7fa"; ctx.fill();
    ctx.strokeStyle = "#3a6e91"; ctx.lineWidth = 3.8; ctx.stroke();
    ctx.restore();
  }

  // Crimson 4-arc anime anger vein (💢) on gian / het (learned from stickman-shorts draw.js!)
  if (opts.emotion === "gian" || opts.emotion === "het") {
    ctx.save();
    const vx = hx - rx * 0.48;
    const vy = hy - ry * 0.50;
    const vr = Math.max(8, rx * 0.08);
    ctx.strokeStyle = "#c3262e";
    ctx.lineWidth = 7.4;
    ctx.lineCap = "round";
    for (const [ax, ay, sa] of [[-1, -1, 0], [1, -1, Math.PI * 0.5], [1, 1, Math.PI], [-1, 1, Math.PI * 1.5]]) {
      ctx.beginPath();
      ctx.arc(vx + ax * vr * 1.32, vy + ay * vr * 1.32, vr, sa, sa + Math.PI * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Mouth / phoneme-modulated lip-sync D-mouth
  const mx = hx + shiftX;
  const wMul = Math.max(0.62, Math.min(1.22, mouthWidth || 1.0));
  const keepFlatMood = (face.mouth === "flat" && mouthOpen < 0.34);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (mouthOpen > 0.14 && !keepFlatMood) {
    const mw = (20 + mouthOpen * 11) * wMul;
    const mh = 11 + mouthOpen * 18;
    const isSombre = ["flat", "sad", "sad_open", "sad_grit"].includes(face.mouth);
    if (isSombre) {
      ctx.beginPath();
      ctx.ellipse(mx, mouthY + 5, mw * 0.62, mh * 0.46, 0, 0, Math.PI * 2);
      ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "#e580b2";
      ctx.beginPath(); ctx.ellipse(mx, mouthY + 5 + mh * 0.34, mw * 0.44, mh * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.lineWidth = 4.6; ctx.stroke();
    } else {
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
      ctx.lineWidth = 5.0; ctx.stroke();
    }
  } else if (face.mouth === "smile_wide" || face.mouth === "laugh_open" || face.mouth === "shout") {
    const isShout = face.mouth === "shout";
    const mw = (isShout ? 28 : 24) * wMul;
    const mh = isShout ? 32 : 25;
    ctx.beginPath();
    ctx.moveTo(mx - mw, mouthY - 4);
    ctx.quadraticCurveTo(mx, mouthY + mh, mx + mw, mouthY - 4);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + mh * 0.58, mw * 0.62, mh * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    if (face.mouth === "laugh_open" || isShout) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(mx - mw, mouthY - 5, mw * 2, 7);
    }
    ctx.restore();
    ctx.lineWidth = 5.0; ctx.stroke();
  } else if (face.mouth === "o_shock") {
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 5, 13 * wMul, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 14, 8 * wMul, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (face.mouth === "smirk") {
    ctx.beginPath();
    ctx.moveTo(mx - 18, mouthY + 2);
    ctx.quadraticCurveTo(mx + 4, mouthY + 5, mx + 22, mouthY - 9);
    ctx.stroke();
  } else if (face.mouth === "wavy_smile") {
    ctx.beginPath();
    ctx.moveTo(mx - 18, mouthY);
    ctx.quadraticCurveTo(mx - 9, mouthY + 6, mx, mouthY);
    ctx.quadraticCurveTo(mx + 9, mouthY - 6, mx + 18, mouthY);
    ctx.stroke();
  } else if (face.mouth === "flat") {
    ctx.lineWidth = 10.2;
    ctx.beginPath(); ctx.moveTo(mx - 16, mouthY + 2); ctx.lineTo(mx + 16, mouthY + 2); ctx.stroke();
  } else if (face.mouth === "sad" || face.mouth === "sad_grit" || face.mouth === "sad_open") {
    ctx.beginPath(); ctx.arc(mx, mouthY + 18, 18, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(mx, mouthY - 12, 22, Math.PI * 0.24, Math.PI * 0.76); ctx.stroke();
  }
  ctx.restore();

  // Cute cookie crumb stuck near corner of mouth (Ảnh 6 baby eating cookie!)
  if (hasCookieCrumb) {
    ctx.fillStyle = "#d99d4e"; ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(mx + 22, mouthY + 8, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

// Exact Ảnh 1 11-spike golden-blonde hair scaled to BIG-HEAD chibi (S=2.96!)
function drawHeroSpikyHair(ctx, hx, hy, ry, st, isBack) {
  ctx.save();
  ctx.translate(hx, hy - 6);
  const S = 2.96;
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
      ctx.quadraticCurveTo(0, (ry / S) * 0.62 + 12, -48, 12);
    } else {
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
  ctx.fillStyle = hg; ctx.fill();

  ctx.save();
  traceHair();
  ctx.clip();
  ctx.fillStyle = "#fff5a8";
  const clusters = [
    [[-46, -42], [-34, -56], [-24, -44], [-34, -36]],
    [[-18, -46], [-4, -62], [8, -48], [-4, -40]],
    [[14, -48], [28, -62], [40, -48], [28, -40]],
    [[38, -34], [52, -44], [58, -32], [46, -26]],
  ];
  for (const pts of clusters) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  traceHair();
  ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK / S; ctx.stroke();
  ctx.restore();
}

function drawHeadAssembly(ctx, st, hx, hy, view, tone, face, mouthOpen, mouthWidth, blink, opts = {}) {
  const isChild = Boolean(st.isChild);
  const isHero = st.archetype === "hero_muscle";
  const isBaldHoodie = st.archetype === "blue_hoodie_bald";
  const isMom = st.archetype === "mom_cardigan";
  const isBack = view === "back" || view === "backQuarter";

  // TRUE BIG-HEAD CHIBI RADII (~1.48x torso width!)
  const rx = (isChild ? (st.bigEars ? 156 : 166) : isBaldHoodie ? 152 : isHero ? 148 : 144) * st.headScale;
  const ry = (isChild ? 148 : isBaldHoodie ? 158 : isHero ? 140 : 138) * st.headScale;

  // Big cute round ears (Ảnh 6 overalls kid!)
  if (st.bigEars) {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(hx + sx * (rx + 18), hy + 18, 36, 40, sx * -0.1, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinMid; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(hx + sx * (rx + 18), hy + 20, 18, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinShade; ctx.fill();
    }
    ctx.restore();
  }

  // Mom's / Teacher's delicate ear + lavender-pearl stud & gold drop earring (Ảnh 2 right!)
  if (st.earrings) {
    ctx.save();
    const drawEarAndDrop = (ex, sideSign) => {
      ctx.beginPath(); ctx.ellipse(ex, hy + 16, 17, 24, sideSign * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinMid; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ex - sideSign * 2, hy + 38, 9, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e0d8f5"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ex - sideSign * 4, hy + 58, 8.5, 13, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = "#f2b82e"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
    };
    if (view === "front" || view === "back") {
      drawEarAndDrop(hx - rx + 2, -1);
      drawEarAndDrop(hx + rx - 2, 1);
    } else {
      drawEarAndDrop(view === "backQuarter" ? hx - rx * 0.35 : hx - rx * 0.94, -1);
    }
    ctx.restore();
  }

  if (st.hairStyle === "curly_afro" && !isBack) {
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.beginPath(); ctx.arc(hx + Math.cos(a) * rx * 0.94, hy - 20 + Math.sin(a) * ry * 0.85, 42, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // Head silhouette with warm porcelain-peach gradient + clipped shadow crescent & warm rim
  const traceHead = (yOff = 0, pad = 0) => {
    const rpx = rx + pad;
    const rpy = ry + pad;
    const hyy = hy + yOff;
    ctx.beginPath();
    if (isChild && !st.bigEars) {
      // Adorable pear-cheeked giant baby head (Ảnh 2 & Ảnh 6!)
      ctx.moveTo(hx, hyy - rpy);
      ctx.bezierCurveTo(hx + rpx * 0.94, hyy - rpy, hx + rpx * 1.12, hyy + rpy * 0.18, hx + rpx * 0.96, hyy + rpy * 0.64);
      ctx.quadraticCurveTo(hx + rpx * 0.72, hyy + rpy * 1.03, hx, hyy + rpy * 1.01);
      ctx.quadraticCurveTo(hx - rpx * 0.72, hyy + rpy * 1.03, hx - rpx * 0.96, hyy + rpy * 0.64);
      ctx.bezierCurveTo(hx - rpx * 1.12, hyy + rpy * 0.18, hx - rpx * 0.94, hyy - rpy, hx, hyy - rpy);
    } else {
      ctx.ellipse(hx, hyy, rpx, rpy, 0, 0, Math.PI * 2);
    }
  };
  ctx.save();
  // Shifted-ellipse tapered outline (v5.0.0 — slightly heavier under the chin like stickman-shorts!)
  traceHead(2.2, OUTER_INK * 0.56);
  ctx.fillStyle = INK; ctx.fill();

  traceHead(0, 0);
  const hg = ctx.createLinearGradient(hx + rx * 0.65, hy - ry * 0.75, hx - rx * 0.75, hy + ry * 0.85);
  hg.addColorStop(0, tone.skinLit); hg.addColorStop(0.65, tone.skinMid); hg.addColorStop(1, tone.skinMid);
  ctx.fillStyle = hg; ctx.fill();

  ctx.save();
  traceHead(0, 0);
  ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.beginPath(); ctx.ellipse(hx - rx * 0.24, hy + ry * 0.14, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(hx + rx * 0.10, hy - ry * 0.08, rx * 0.93, ry * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = tone.rim; ctx.lineWidth = 9.0;
  ctx.beginPath(); ctx.arc(hx + 2, hy + 2, rx * 0.95, -Math.PI * 0.48, Math.PI * 0.08); ctx.stroke();
  ctx.restore();

  traceHead(0, 0); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK * 0.88; ctx.stroke();
  ctx.restore();

  drawToiFace(ctx, hx, hy, rx, ry, view, face, mouthOpen, mouthWidth, blink, {
    isChild, isHero, isBaldHoodie, isFemale: Boolean(st.isFemale), noBlush: st.noBlush,
    hasCookieCrumb: Boolean(st.hasCookie), glasses: Boolean(st.glasses), tone, ...opts,
  });

  if (st.hairStyle === "bald") return;

  if (st.hairStyle === "spiky_blonde_hero") {
    drawHeroSpikyHair(ctx, hx, hy, ry, st, isBack);
  } else if (st.hairStyle === "double_sprout") {
    // Ảnh 6 foreground baby golden-brown double-leaf sprout hair tuft!
    ctx.save();
    ctx.translate(hx, hy - ry + 10);
    ctx.lineJoin = "round";
    for (const [ang, lx, ly, rw, rh] of [[-0.55, -24, -22, 22, 46], [0.22, 16, -34, 28, 56]]) {
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (st.hairStyle === "brush_brown") {
    // Ảnh 6 overalls kid spiky flat-top brown brush hair!
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(hx - rx * 0.86, hy - ry * 0.45);
    const spikes = 7;
    for (let i = 0; i <= spikes; i++) {
      const t = i / spikes;
      const sx = lerp(hx - rx * 0.86, hx + rx * 0.86, t);
      ctx.lineTo(sx, hy - ry * 1.06 - (i % 2 === 0 ? 18 : 2));
    }
    ctx.lineTo(hx + rx * 0.86, hy - ry * 0.45);
    ctx.quadraticCurveTo(hx, hy - ry * 0.72, hx - rx * 0.86, hy - ry * 0.45);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "top_bun") {
    // Mom / Teacher sweeping chestnut side-part bangs + 3-coil braided top-bun!
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const bunX = hx - 4;
    const bunY = hy - ry - 24;
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    ctx.beginPath(); ctx.ellipse(bunX - 24, bunY + 4, 30, 25, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bunX + 24, bunY + 4, 30, 25, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bunX, bunY - 6, 42, 34, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (st.hairband) {
      ctx.strokeStyle = st.hairband; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(bunX, bunY + 18, 28, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    ctx.strokeStyle = st.hairShade; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(bunX, bunY - 6, 26, Math.PI * 0.2, Math.PI * 1.15); ctx.stroke();

    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 5, ry * 0.90, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 6, rx + 5, Math.PI * 0.96, Math.PI * 2.04);
      ctx.quadraticCurveTo(hx + rx * 0.72, hy - ry * 0.42, hx + 22, hy - ry * 0.56);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.34, hx - rx - 4, hy - 4);
      ctx.closePath();
    }
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.2;
    for (const [sx, sy, cx, cy, ex, ey] of [
      [22, -ry + 8, -22, -ry * 0.76, -rx * 0.78, -28],
      [24, -ry + 10, 4, -ry * 0.72, -rx * 0.42, -52],
      [28, -ry + 12, 64, -ry * 0.76, rx * 0.82, -28],
      [34, -ry + 14, 78, -ry * 0.60, rx * 0.92, -6],
    ]) {
      ctx.beginPath(); ctx.moveTo(hx + sx, hy + sy); ctx.quadraticCurveTo(hx + cx, hy + cy, hx + ex, hy + ey); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "baby_swirl") {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = INK; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.moveTo(hx, hy - ry + 8); ctx.bezierCurveTo(hx - 18, hy - ry - 58, hx + 52, hy - ry - 70, hx + 32, hy - ry - 20); ctx.stroke();
    ctx.strokeStyle = st.hair; ctx.lineWidth = 13.5; ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "twin_pigtails") {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(hx + sx * (rx * 0.98), hy - ry * 0.48, 42, 58, sx * -0.58, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + sx * (rx * 0.72), hy - ry * 0.62, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#f5c842"; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(hx, hy - 14, rx * 0.98, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath(); ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    // Cute pastel hair clip on right temple (Ảnh 6 girl!)
    if (!isBack) {
      ctx.save(); ctx.translate(hx + rx * 0.56, hy - ry * 0.54); ctx.rotate(0.45);
      roundRectPath(ctx, -18, -8, 36, 16, 5);
      ctx.fillStyle = "#f5c842"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (st.hairStyle === "orange_braid") {
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    // Side braid draped down shoulder (drawn slightly behind/beside crown)
    const bx = isBack ? hx : hx + rx * 0.78;
    const nSeg = isBack ? 6 : 4;
    for (let bi = 0; bi < nSeg; bi++) {
      const by = hy + (isBack ? 40 : 66) + bi * 32;
      ctx.beginPath(); ctx.ellipse(bx + (bi % 2 === 0 ? -4 : 4), by, 24 - bi * 1.6, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    }
    roundRectPath(ctx, bx - 16, hy + (isBack ? 220 : 184), 32, 14, 6);
    ctx.fillStyle = "#e58a4f"; ctx.fill(); ctx.stroke();
    // Full top-crown coverage (matching top_bun — NO bald forehead dome!)
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 7, ry * 0.94, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 6, rx + 6, Math.PI * 0.94, Math.PI * 2.06);
      ctx.quadraticCurveTo(hx + rx * 0.65, hy - ry * 0.42, hx + 18, hy - ry * 0.56);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.34, hx - rx - 5, hy - 2);
      ctx.closePath();
    }
    ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    // Glossy sunlit hair strand highlights
    ctx.strokeStyle = st.hairHi || "#f5a55e"; ctx.lineWidth = 3.6;
    for (const [sx, sy, cx, cy, ex, ey] of [
      [18, -ry + 8, -28, -ry * 0.78, -rx * 0.78, -28],
      [24, -ry + 10, 62, -ry * 0.76, rx * 0.80, -28],
    ]) {
      ctx.beginPath(); ctx.moveTo(hx + sx, hy + sy); ctx.quadraticCurveTo(hx + cx, hy + cy, hx + ex, hy + ey); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "curly_afro") {
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    const puffs = [[-96, -86, 46], [-44, -118, 48], [22, -124, 52], [82, -96, 46], [-110, -32, 38], [108, -36, 38], [0, -86, 54]];
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr * 0.56, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    });
    ctx.restore();
  } else {
    ctx.save();
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 6, ry * 0.88, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 10, rx + 4, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(hx + rx * 0.35, hy - ry * 0.44, hx, hy - ry * 0.52);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.42, hx - rx - 4, hy - 16);
    }
    ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    if (st.beanie) {
      ctx.beginPath(); ctx.arc(hx, hy - 22, rx + 10, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath(); ctx.fillStyle = st.beanieCol || "#f59e0b"; ctx.fill(); ctx.stroke();
      roundRectPath(ctx, hx - rx - 9, hy - 36, (rx + 9) * 2, 30, 12);
      ctx.fillStyle = "#fde68a"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMuscularTorso(ctx, st, tx, botY, isBack, tone) {
  const S = 2.18;
  ctx.save();
  ctx.translate(tx, botY - 6);
  ctx.scale(S, S);
  ctx.lineJoin = "round"; ctx.lineCap = "round";

  const traceNeck = () => {
    ctx.beginPath();
    ctx.moveTo(-36, -80); ctx.quadraticCurveTo(-20, -90, -14, -99);
    ctx.lineTo(14, -99); ctx.quadraticCurveTo(20, -90, 36, -80);
    ctx.lineTo(32, -52); ctx.lineTo(-32, -52); ctx.closePath();
  };
  traceNeck(); ctx.fillStyle = tone.skinLit; ctx.fill();
  ctx.save(); traceNeck(); ctx.clip(); ctx.fillStyle = tone.skinShade;
  ctx.fillRect(-38, -101, 20, 48); ctx.fillRect(-16, -100, 32, 12); ctx.restore();
  traceNeck(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK / S; ctx.stroke();

  if (!isBack) {
    ctx.strokeStyle = "rgba(36,27,75,0.52)"; ctx.lineWidth = 2.6 / S;
    ctx.beginPath();
    ctx.moveTo(-9, -95); ctx.lineTo(-4, -82); ctx.moveTo(9, -95); ctx.lineTo(4, -82);
    ctx.moveTo(-24, -77); ctx.quadraticCurveTo(-11, -74, -3, -79);
    ctx.moveTo(24, -77); ctx.quadraticCurveTo(11, -74, 3, -79); ctx.stroke();
  }

  const traceTank = () => {
    ctx.beginPath();
    ctx.moveTo(-33, -84); ctx.lineTo(-20, -84);
    ctx.quadraticCurveTo(0, isBack ? -72 : -61, 20, -84);
    ctx.lineTo(33, -84); ctx.quadraticCurveTo(30, -56, 39, -49);
    ctx.lineTo(28, 4); ctx.quadraticCurveTo(0, 8, -28, 4);
    ctx.lineTo(-39, -49); ctx.quadraticCurveTo(-30, -56, -33, -84); ctx.closePath();
  };
  traceTank();
  const tg = ctx.createLinearGradient(-39, -84, 39, 8);
  tg.addColorStop(0, st.shirtHi || "#2e8eff"); tg.addColorStop(0.55, st.shirt || "#0068f0"); tg.addColorStop(1, st.shirtShade || "#0044b3");
  ctx.fillStyle = tg; ctx.fill();

  ctx.save(); traceTank(); ctx.clip();
  const drawTrimPath = (fn) => {
    ctx.strokeStyle = st.shirtTrim || "#42def7"; ctx.lineWidth = 10.2; fn(); ctx.stroke();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.8; fn(); ctx.stroke();
  };
  drawTrimPath(() => { ctx.beginPath(); ctx.moveTo(-20, -85); ctx.quadraticCurveTo(0, isBack ? -72 : -61, 20, -85); });
  drawTrimPath(() => { ctx.beginPath(); ctx.moveTo(-33, -85); ctx.quadraticCurveTo(-30, -56, -40, -48); });
  drawTrimPath(() => { ctx.beginPath(); ctx.moveTo(33, -85); ctx.quadraticCurveTo(30, -56, 40, -48); });

  if (!isBack) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#0049b8";
      ctx.beginPath();
      ctx.moveTo(side * 2, -42); ctx.quadraticCurveTo(side * 19, -39, side * 28, -50);
      ctx.lineTo(side * 26, -41); ctx.quadraticCurveTo(side * 16, -34, side * 2, -38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(92,182,255,0.42)";
      ctx.beginPath(); ctx.ellipse(side * 13, -51, 10.5, 6.8, side * -0.15, 0, Math.PI * 2); ctx.fill();
    }
    const abRows = [[-33, 11.5, 10.5], [-20, 11.0, 10.0], [-8, 9.8, 9.0]];
    for (const [ay, aw, ah] of abRows) {
      for (const side of [-1, 1]) {
        const bx = side < 0 ? -aw - 1.5 : 1.5;
        roundRectPath(ctx, bx, ay, aw, ah, 3.8);
        ctx.fillStyle = "#0055cc"; ctx.fill();
        ctx.fillStyle = "rgba(96,184,255,0.36)";
        roundRectPath(ctx, bx + 1.2, ay + 1.0, aw - 2.4, ah * 0.42, 2.2); ctx.fill();
        ctx.strokeStyle = "rgba(20,27,102,0.68)"; ctx.lineWidth = 2.5 / S;
        roundRectPath(ctx, bx, ay, aw, ah, 3.8); ctx.stroke();
      }
    }
    ctx.strokeStyle = "#141b66"; ctx.lineWidth = 3.2 / S;
    ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, -37);
    ctx.moveTo(-2, -42); ctx.quadraticCurveTo(-18, -38, -28, -48);
    ctx.moveTo(2, -42); ctx.quadraticCurveTo(18, -38, 28, -48); ctx.stroke();
  }
  ctx.restore();

  traceTank(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK / S; ctx.stroke();
  ctx.restore();
}

function drawTorso(ctx, st, tx, topY, botY, view, tone, isChairSit) {
  const isBack = view === "back" || view === "backQuarter";
  if (st.muscular) {
    drawMuscularTorso(ctx, st, tx, botY, isBack, tone);
    return;
  }

  const w = st.isChild ? 156 : 196;
  const hw = w * 0.5;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";

  if (st.dress) {
    const hemY = isChairSit ? -72 : -56;
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.68, topY); ctx.lineTo(tx + hw * 0.68, topY);
    ctx.lineTo(tx + hw * 1.18, hemY); ctx.quadraticCurveTo(tx, hemY + 18, tx - hw * 1.18, hemY); ctx.closePath();
    ctx.fillStyle = st.shirt; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    roundRectPath(ctx, tx - hw * 0.72, topY + 96, w * 0.72, 20, 8);
    ctx.fillStyle = st.shirtTrim; ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  if (st.cardigan && st.dressInner) {
    const hemY = isChairSit ? -78 : -60;
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.72, topY + 6); ctx.lineTo(tx + hw * 0.72, topY + 6);
    if (isChairSit) {
      ctx.lineTo(tx + hw * 0.86, botY + 8);
      ctx.quadraticCurveTo(tx + hw * 1.10, botY + 38, tx + hw * 1.04, botY + 68);
      ctx.lineTo(tx + hw * 1.00 + 10, hemY);
      ctx.quadraticCurveTo(tx + 4, hemY + 14, tx - hw * 0.94 + 6, hemY);
      ctx.lineTo(tx - hw * 0.90, botY + 64);
      ctx.quadraticCurveTo(tx - hw * 0.94, botY + 34, tx - hw * 0.78, botY + 8);
    } else {
      ctx.lineTo(tx + hw * 1.00, hemY); ctx.quadraticCurveTo(tx, hemY + 14, tx - hw * 1.00, hemY);
    }
    ctx.closePath();
    ctx.fillStyle = st.pants; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = st.pantsShade; ctx.fillRect(tx - hw * 1.2, botY + 10, hw * 2.6, 22); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    ctx.strokeStyle = "rgba(10,14,28,0.55)"; ctx.lineWidth = 2.8;
    for (const ox of [-40, -14, 14, 40]) {
      ctx.beginPath(); ctx.moveTo(tx + ox, botY + 14);
      if (isChairSit) ctx.quadraticCurveTo(tx + ox * 1.1 + 6, botY + 64, tx + ox * 1.06 + 8, hemY - 2);
      else ctx.lineTo(tx + ox * 1.08, hemY - 2);
      ctx.stroke();
    }

    const traceCardigan = () => {
      ctx.beginPath();
      ctx.moveTo(tx - hw * 0.64, topY + 2); ctx.lineTo(tx + hw * 0.64, topY + 2);
      ctx.quadraticCurveTo(tx + hw * 0.92, topY + 8, tx + hw * 0.94, topY + 38);
      ctx.lineTo(tx + hw * 0.92, botY + 24);
      ctx.quadraticCurveTo(tx, botY + 30, tx - hw * 0.92, botY + 24);
      ctx.lineTo(tx - hw * 0.94, topY + 38);
      ctx.quadraticCurveTo(tx - hw * 0.92, topY + 8, tx - hw * 0.64, topY + 2); ctx.closePath();
    };
    traceCardigan(); ctx.fillStyle = st.shirt; ctx.fill();
    ctx.save(); traceCardigan(); ctx.clip(); ctx.fillStyle = st.shirtShade; ctx.fillRect(tx - hw - 4, topY, 36, botY - topY + 40); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    if (!isBack) {
      ctx.fillStyle = st.shirtInner || st.pants;
      ctx.beginPath(); ctx.moveTo(tx - 24, topY + 2); ctx.lineTo(tx + 24, topY + 2);
      ctx.lineTo(tx + 16, botY + 26); ctx.lineTo(tx - 16, botY + 26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
      roundRectPath(ctx, tx - hw * 0.78, botY - 46, 36, 44, 7);
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(tx + 34, botY - 12, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = st.glasses ? st.shirtTrim : "#fde68a"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.0; ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Pullover Hoodie / Overalls / Baby Romper / Sweater / Suit
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.80, topY);
    ctx.quadraticCurveTo(tx, topY - 10, tx + hw * 0.80, topY);
    ctx.lineTo(tx + hw * 0.96, botY + 12);
    ctx.quadraticCurveTo(tx, botY + 24, tx - hw * 0.96, botY + 12);
    ctx.closePath();
  };
  traceBody();
  const bg = ctx.createLinearGradient(tx - hw, topY, tx + hw, botY);
  bg.addColorStop(0, st.shirtHi || st.shirt); bg.addColorStop(0.55, st.shirt); bg.addColorStop(1, st.shirtShade || st.shirt);
  ctx.fillStyle = bg; ctx.fill();

  ctx.save(); traceBody(); ctx.clip();
  ctx.fillStyle = st.shirtShade || st.shirt; ctx.fillRect(tx - hw - 6, topY, 34, botY - topY + 30);
  if (st.shirtStripe) {
    ctx.fillStyle = st.shirtStripe;
    ctx.fillRect(tx - hw - 4, topY + 54, w + 8, 26); ctx.fillRect(tx - hw - 4, topY + 114, w + 8, 26);
  }
  if (st.overalls && !isBack) {
    ctx.fillStyle = "#e8c448";
    ctx.fillRect(tx - hw - 4, topY + 42, w + 8, 22);
    ctx.fillStyle = st.overalls;
    ctx.fillRect(tx - hw * 0.72, topY + 62, w * 0.72, botY - topY);
    ctx.fillRect(tx - hw * 0.62, topY, 24, 68);
    ctx.fillRect(tx + hw * 0.62 - 24, topY, 24, 68);
    ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    for (const bx of [tx - hw * 0.50, tx + hw * 0.50]) {
      ctx.beginPath(); ctx.arc(bx, topY + 68, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  if (st.shirtBib && !isBack) {
    // Ảnh 6 baby pastel green bib!
    ctx.beginPath(); ctx.ellipse(tx, topY + 58, hw * 0.68, 52, 0, 0, Math.PI * 2);
    ctx.fillStyle = st.shirtBib; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
  }
  if (st.archetype === "toddler_pigtails" && !isBack) {
    // Yellow V-collar trim on purple romper (Ảnh 6 girl!)
    ctx.beginPath(); ctx.moveTo(tx - 46, topY + 2); ctx.lineTo(tx, topY + 48); ctx.lineTo(tx + 46, topY + 2);
    ctx.closePath(); ctx.fillStyle = st.shirtTrim; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
  }
  ctx.restore();

  traceBody(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

  if (st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie) {
    if (!isBack) {
      ctx.beginPath();
      ctx.moveTo(tx - 58, botY - 56); ctx.lineTo(tx + 58, botY - 56);
      ctx.lineTo(tx + 68, botY - 4); ctx.lineTo(tx - 68, botY - 4); ctx.closePath();
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
      for (const sx of [-1, 1]) {
        ctx.strokeStyle = INK; ctx.lineWidth = 14.5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(tx + sx * 22, topY + 18);
        ctx.bezierCurveTo(tx + sx * 46, topY + 52, tx + sx * 8, topY + 80, tx + sx * 28, topY + 112); ctx.stroke();
        ctx.strokeStyle = st.shirtTrim || "#4ad7f5"; ctx.lineWidth = 8.0; ctx.stroke();
        roundRectPath(ctx, tx + sx * 28 - 7, topY + 108, 14, 24, 4);
        ctx.fillStyle = st.shirtTrim || "#4ad7f5"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
      }
    }
  } else if (st.suit && !isBack) {
    ctx.beginPath(); ctx.moveTo(tx - 24, topY); ctx.lineTo(tx, topY + 82); ctx.lineTo(tx + 24, topY); ctx.closePath();
    ctx.fillStyle = st.shirtInner; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
    ctx.fillStyle = st.shirtTrim;
    ctx.beginPath(); ctx.moveTo(tx - 8, topY + 12); ctx.lineTo(tx + 8, topY + 12); ctx.lineTo(tx, topY + 80); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawOpenHoodCollar(ctx, st, hx, topY) {
  if (!(st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie)) return;
  const cy = topY - 12;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.beginPath(); ctx.ellipse(hx, cy, 134, 64, 0, 0, Math.PI * 2);
  ctx.fillStyle = st.shirt; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = st.shirtShade || "#063b8e";
  ctx.beginPath(); ctx.ellipse(hx, cy - 6, 110, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(hx, cy, 134, 64, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
  ctx.restore();
}

function drawCradledBabyInArms(ctx, bx, by, tone, opts = {}) {
  const bFace = FACE_STATE_TABLE[opts.babyEmotion || "binh_thuong"] || FACE_STATE_TABLE.binh_thuong;
  const mouthOpen = opts.babyMouthOpen || 0;
  const blink = Boolean(opts.babyBlink);
  const babyHair = "#4d2778";
  const onesie = "#ee8a3e";
  const onesieShade = "#c96420";

  ctx.save();
  ctx.translate(bx, by);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  for (const sx of [-1, 1]) {
    drawTaperedClothSegment(ctx, sx * 24, 152, sx * 36, 196, 22, 18, onesie, onesieShade, { inkW: 4.6, sideSign: sx });
    ctx.beginPath(); ctx.ellipse(sx * 42, 204, 23, 14, sx * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = onesieShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(0, 116, 56, 62, 0, 0, Math.PI * 2);
  ctx.fillStyle = onesie; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = onesieShade; ctx.beginPath(); ctx.ellipse(-18, 128, 44, 54, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 116, 56, 62, 0, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();

  const rx = 98; const ry = 90;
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
  bhg.addColorStop(0, tone.skinLit); bhg.addColorStop(1, tone.skinMid);
  ctx.fillStyle = bhg; ctx.fill();
  ctx.save(); traceBabyHead(); ctx.clip();
  ctx.fillStyle = tone.skinShade; ctx.beginPath(); ctx.ellipse(-rx * 0.24, ry * 0.16, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bhg; ctx.beginPath(); ctx.ellipse(rx * 0.10, -ry * 0.08, rx * 0.92, ry * 0.90, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  traceBabyHead(); ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();

  ctx.strokeStyle = INK; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(-2, -ry + 8); ctx.bezierCurveTo(-18, -ry - 48, 40, -ry - 56, 26, -ry - 16); ctx.stroke();
  ctx.strokeStyle = babyHair; ctx.lineWidth = 9.5; ctx.stroke();

  ctx.save(); ctx.translate(0, 6); ctx.scale(0.68, 0.68);
  drawToiFace(ctx, 0, 0, 120, 110, "front", bFace, mouthOpen, 1.0, blink, { isChild: true, tone });
  ctx.restore();
  ctx.restore();
}

function renderToiPuppet(ctx, st, view, flipX, poseName, opts, tone) {
  const { t = 0, u = 0, emotion = "binh_thuong", prevEmotion = emotion, emoBlend = 1.0, mouthOpen = 0, mouthWidth = 1.0, blink = false, seed = 0, cradleBaby = false, visualStyle = "stickman_25d", lookX = 0, lookY = 0 } = opts;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const isPaper = visualStyle === "paper_cut_25d";
  const isChild = Boolean(st.isChild);
  const isPhone = poseName === "use_phone" || poseName === "phone";
  const isFloorSit = poseName === "sit_floor";
  const isChairSit = poseName === "sit" || isPhone || poseName === "cradle_baby";
  const isCradling = poseName === "cradle_baby" && st.archetype === "mom_cardigan" && cradleBaby;
  const idle = computeIdleLayer(seed, t, mouthOpen, poseName === "talk" || mouthOpen > 0.08, false);
  const pop = anticipationCurve(u, 0.10, 0.40);
  const face = blendFaceParams(prevEmotion, emotion, emoBlend);

  // Offscreen draw first when paper_cut_25d so we can paint a solid die-cut #F6EEDD cream halo cleanly!
  const targetCanvas = isPaper ? document.createElement("canvas") : null;
  if (isPaper) { targetCanvas.width = CANVAS_W; targetCanvas.height = CANVAS_H; }
  const d = isPaper ? targetCanvas.getContext("2d") : ctx;

  d.save();
  d.translate(CENTER_X, GROUND_Y);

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
  d.translate(0, bodyYOff);
  d.rotate(bodyRot);
  d.scale(flipX * idle.breathScaleX, idle.breathScaleY);

  const charScale = isChild ? (st.bigEars ? 0.90 : 0.82) : 1.0;
  d.scale(charScale, charScale);

  // TRUE BIG-HEAD CHIBI PROPORTIONS (~1:2.45 adults, ~1:1.65 toddlers!)
  const hipY = isChild
    ? (isFloorSit ? -88 : isChairSit ? -205 : -124)
    : (isFloorSit ? -160 : isChairSit ? -335 : st.muscular ? -235 : -245);
  const torsoH = isChild ? 148 : (st.muscular ? 198 : 210);
  const topY = hipY - torsoH;
  const hunchDrop = (isPhone && st.archetype === "blue_hoodie_bald") ? 26 : 0;
  const headY = topY - (isChild ? 116 : 122) + hunchDrop + idle.headBobPitch * 32;
  const walkS = poseName === "walk" ? Math.sin(t * 7.8 + seed) : poseName === "run" ? Math.sin(t * 13 + seed) : 0;

  // --- 1. LEGS & SHOES ---
  const legSpread = isChild ? 44 : 48;
  const isSlide = st.archetype === "blue_hoodie_bald";
  if (isChairSit && !st.dress && !st.cardigan) {
    for (const sx of [-1, 1]) {
      const kneeX = sx * (legSpread + 14);
      const kneeY = hipY + 68;
      const ankleX = sx * (legSpread + 20);
      const ankleY = -18;
      drawTaperedClothSegment(d, sx * legSpread, hipY + 6, kneeX, kneeY, 42, 41, st.pantsShade, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawTaperedClothSegment(d, kneeX, kneeY, ankleX, ankleY, 41, 33, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: sx });
      drawShoe(d, ankleX, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (isFloorSit && isChild) {
    // Ảnh 6 cute splayed toddler legs & rounded soles facing camera on the play-rug!
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(d, sx * 44, hipY + 18, sx * 76, -38, 38, 34, st.pants, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawBabyFloorFoot(d, sx * 80, -38, tone, Boolean(st.bareFeet), st.shoe);
    }
  } else if (isFloorSit) {
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(d, sx * legSpread, hipY + 12, sx * (legSpread + 26), -22, 36, 32, st.pants, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawShoe(d, sx * (legSpread + 30), 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (!st.dress && !st.cardigan) {
    const stride = walkS * 66;
    drawTaperedClothSegment(d, -legSpread, hipY + 2, -legSpread - stride, -18, 38, 30, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: -1 });
    drawShoe(d, -legSpread - stride, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    drawTaperedClothSegment(d, legSpread, hipY + 2, legSpread + stride, -18, 38, 30, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: 1 });
    drawShoe(d, legSpread + stride, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
  } else {
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(d, sx * 38, -88, sx * 38, -16, 18, 15, tone.skinMid, tone.skinShade, { inkW: 4.8, sideSign: sx });
      drawShoe(d, sx * 38, 0, 1, st.shoe, st.shoeAcc || st.shirtTrim, false);
    }
  }

  // --- 2. HOOD COLLAR ---
  if (!st.muscular) {
    drawOpenHoodCollar(d, st, 0, topY + (isPhone ? 24 : 14));
  }

  // --- 3. TORSO ---
  drawTorso(d, st, 0, topY, hipY, view, tone, isChairSit);

  // --- 4. HEAD ---
  drawHeadAssembly(d, st, 0, headY, view, tone, face, mouthOpen, mouthWidth, blink, {
    isPhonePose: isPhone, lookX, lookY, t, emotion,
  });

  // --- 5. ARMS & HANDS ---
  const shY = topY + (isChild ? 34 : 40);
  const shX = isChild ? 58 : (st.muscular ? 76 : 82);
  const l1 = isChild ? 78 : (st.muscular ? 104 : 108);
  const l2 = isChild ? 72 : (st.muscular ? 100 : 102);
  const cuffCol = (!st.muscular && !st.isChild && (st.archetype === "blue_hoodie_bald" || st.cardigan || st.hoodie)) ? st.shirtShade : null;
  const sleeveHi = (st.archetype === "blue_hoodie_bald" || st.hoodie) ? "rgba(186,230,253,0.58)" : null;

  if (isCradling) {
    drawTaperedClothArm(d, shX - 6, shY + 10, 114, topY + 144, 0, 0, 1, 29, 25, 22, st.shirtShade, st.shirtShade, {
      cuffColor: st.shirtShade, skinTone: tone, handType: "none", sideSign: 1, customJoint: [shX + 70, topY + 110], paperRivets: isPaper,
    });
    d.save(); d.translate(82, topY + 10); if (flipX < 0) d.scale(-1, 1);
    drawCradledBabyInArms(d, 0, 0, tone, opts); d.restore();
    drawTaperedClothArm(d, -shX + 6, shY + 10, 62, topY + 146, 0, 0, -1, 31, 28, 24, st.shirt, st.shirtShade, {
      cuffColor: st.shirtShade, skinTone: tone, handType: "none", sideSign: -1, customJoint: [-52, topY + 148], paperRivets: isPaper,
    });
    drawInterlockedCradleHands(d, 88, topY + 146, tone);
  } else {
    let armL = [-shX - 24, shY + 190, "relaxed", [-shX - 30, shY + 98]];
    let armR = [shX + 24, shY + 190, "relaxed", [shX + 30, shY + 98]];
    if (st.hasCookie && (isFloorSit || poseName === "idle" || poseName === "eat_cookie")) {
      armL = [-shX - 18, shY + 128, "relaxed", [-shX - 38, shY + 72]];
      armR = [30, shY + 74, "hold_cookie", [shX + 42, shY + 92]];
    } else if (isPhone) {
      armL = [-14, shY + 114, "hold_phone", [-shX - 36, shY + 118]];
      armR = [56, hipY + 66, "relaxed", [shX + 40, shY + 118]];
    } else if (poseName === "cradle_baby") {
      armL = [38, shY + 118, "clasp", [-48, shY + 120]];
      armR = [66, shY + 122, "clasp", [shX + 40, shY + 110]];
    } else if (poseName === "wave_hand") {
      const wv = Math.sin(t * 10) * 32;
      armR = [shX + 108 + wv, shY - 122, "wave", [shX + 118, shY + 6]];
    } else if (poseName === "talk" || poseName === "point") {
      const g = Math.sin(t * 4.2 + seed) * 16;
      armR = [shX + 112 * clamp01(pop), shY + 34 + g, poseName === "point" ? "point" : "open_talk", [shX + 52, shY + 86]];
      armL = [-shX - 20, shY + 168 - g * 0.5, "open_talk", [-shX - 34, shY + 92]];
    } else if (poseName === "wake_up" || poseName === "celebrate" || poseName === "shout") {
      armL = [-shX - 102, shY - 82, "splay_open", [-shX - 118, shY + 12]];
      armR = [shX + 102, shY - 82, "splay_open", [shX + 118, shY + 12]];
    } else if (poseName === "hold_head" || poseName === "cover_mouth") {
      armL = [-54, headY + 28, "clasp", [-shX - 64, shY + 28]];
      armR = [54, headY + 28, "clasp", [shX + 64, shY + 28]];
    } else if (poseName === "walk" || poseName === "run") {
      armL = [-shX - 28 + walkS * 54, shY + 182, "relaxed", [-shX - 26, shY + 92]];
      armR = [shX + 28 - walkS * 54, shY + 182, "relaxed", [shX + 26, shY + 92]];
    } else if (poseName === "punch") {
      const ext = snappyOvershoot(clamp01(u * 2.2));
      armR = [shX + 178 * ext, shY + 12, "fist", [shX + 82, shY + 26]];
      armL = [-shX + 12, shY + 98, "fist", [-shX - 40, shY + 68]];
    } else if (poseName === "flinch_back" || poseName === "surprised_back" || poseName === "dodge") {
      armL = [-shX - 106, shY - 32, "splay_open", [-shX - 72, shY + 46]];
      armR = [shX + 106, shY - 32, "splay_open", [shX + 72, shY + 46]];
    } else if (poseName === "hug") {
      armL = [42, shY + 82, "open_talk", [-shX - 26, shY + 72]];
      armR = [-42, shY + 82, "open_talk", [shX + 26, shY + 72]];
    } else if (poseName === "think_chin") {
      armR = [22, headY + 94, "chest_curl", [shX + 48, shY + 84]];
    } else if (poseName === "cross_arms") {
      armL = [52, shY + 92, "clasp", [-shX - 28, shY + 80]];
      armR = [-52, shY + 92, "clasp", [shX + 28, shY + 80]];
    } else if (isChairSit) {
      armL = [-shX + 14, hipY + 66, "relaxed", [-shX - 26, shY + 98]];
      armR = [shX - 14, hipY + 66, "relaxed", [shX + 26, shY + 98]];
    }

    // Lesson L001 anti-overlap hand clamp for non-face-touching poses
    const faceTouchPose = poseName === "hold_head" || poseName === "cover_mouth" || poseName === "think_chin";
    if (!faceTouchPose) {
      const hRx = (isChild ? (st.bigEars ? 156 : 166) : st.archetype === "blue_hoodie_bald" ? 152 : st.muscular ? 148 : 144) * st.headScale;
      const hRy = (isChild ? 148 : st.archetype === "blue_hoodie_bald" ? 158 : st.muscular ? 140 : 138) * st.headScale;
      const safeBottom = headY + hRy + 14;
      const clampArm = (arm, sgn) => {
        if (arm[1] < safeBottom && Math.abs(arm[0]) < hRx + 24) {
          arm[0] = sgn * Math.max(Math.abs(arm[0]), hRx + 24);
        }
      };
      clampArm(armL, -1);
      clampArm(armR, 1);
    }

    if (st.muscular) {
      drawMuscularArm(d, -shX, shY, armL[0], armL[1], l1, l2, -1, tone, armL[2], -1, armL[3], isPaper);
      drawMuscularArm(d, shX, shY, armR[0], armR[1], l1, l2, 1, tone, armR[2], 1, armR[3], isPaper);
    } else {
      drawTaperedClothArm(d, -shX, shY, armL[0], armL[1], l1, l2, -1, isChild ? 26 : 34, isChild ? 24 : 30, isChild ? 20 : 26, st.shirt, st.shirtShade, {
        cuffColor: cuffCol, hiBar: sleeveHi, skinTone: tone, handType: armL[2], sideSign: -1, customJoint: armL[3], paperRivets: isPaper,
      });
      drawTaperedClothArm(d, shX, shY, armR[0], armR[1], l1, l2, 1, isChild ? 26 : 34, isChild ? 24 : 30, isChild ? 20 : 26, st.shirt, st.shirtShade, {
        cuffColor: cuffCol, hiBar: sleeveHi, skinTone: tone, handType: armR[2], sideSign: 1, customJoint: armR[3], paperRivets: isPaper,
      });
    }
  }
  d.restore();

  // Tactile die-cut cream paper halo for paper_cut_25d style (roi-giay.js)!
  if (isPaper && targetCanvas) {
    const borderC = document.createElement("canvas");
    borderC.width = CANVAS_W; borderC.height = CANVAS_H;
    const bx = borderC.getContext("2d");
    bx.drawImage(targetCanvas, 0, 0);
    bx.globalCompositeOperation = "source-in";
    bx.fillStyle = PAPER_CREAM;
    bx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const pad = 12;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.drawImage(borderC, Math.cos(a) * pad, Math.sin(a) * pad);
    }
    ctx.drawImage(targetCanvas, 0, 0);
  }
}

// Standalone PNG sprite exporter for 1-click Blender 2.5D Scene Pack!
export function renderToiSpriteDataUrl(name, roleType = "", isPrimaryHero = false, poseName = "idle", emotion = "binh_thuong", roomTone = "lamp_cozy", visualStyle = "stickman_25d") {
  const st = resolveToiOutfit(name, roleType, isPrimaryHero);
  const c = document.createElement("canvas");
  c.width = 512; c.height = 640;
  const full = document.createElement("canvas");
  full.width = CANVAS_W; full.height = CANVAS_H;
  renderToiPuppet(full.getContext("2d"), st, "front", 1, poseName, {
    t: 0, u: 0.5, emotion, prevEmotion: emotion, emoBlend: 1.0,
    mouthOpen: poseName === "talk" ? 0.55 : 0, mouthWidth: 1.0, blink: false,
    seed: charHashSeed(name), cradleBaby: poseName === "cradle_baby", visualStyle,
  }, getTonePalette(roomTone, visualStyle));
  const ctx = c.getContext("2d");
  ctx.drawImage(full, 0, 0, 512, 640);
  return c.toDataURL("image/png");
}

export function createToiCharacter3D(name, roleType = "", isPrimaryHero = false) {
  const st = resolveToiOutfit(name, roleType, isPrimaryHero);
  const seed = charHashSeed(name);

  const root = new THREE.Group();
  const body = new THREE.Group();
  const pelvis = new THREE.Group();
  const torso = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32 * st.height, 0);
  body.add(pelvis, headGroup);
  pelvis.add(torso);
  root.add(body);

  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0 * (st.isChild ? 0.72 : 1.0), 0.56 * (st.isChild ? 0.72 : 1.0)),
    new THREE.MeshBasicMaterial({ map: getToiContactAO(), transparent: true, depthWrite: false })
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.012;
  contactAO.userData.noDepthFX = true;
  root.add(contactAO);

  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W; canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;

  const EMISSIVE_SHARE = 0.80;
  const planeW = 1.82;
  const planeH = 2.18;
  const puppetMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(1 - EMISSIVE_SHARE, 1 - EMISSIVE_SHARE, 1 - EMISSIVE_SHARE),
    emissive: new THREE.Color(EMISSIVE_SHARE, EMISSIVE_SHARE, EMISSIVE_SHARE),
    emissiveMap: tex,
    map: tex,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
  });
  const tiltUniforms = { uTiltOn: { value: 0 }, uUpright: { value: new THREE.Matrix4() } };
  puppetMat.customProgramCacheKey = () => "toi-billboard-tilt-v5";
  puppetMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, tiltUniforms);
    sh.vertexShader = "uniform float uTiltOn;\nuniform mat4 uUpright;\n" + sh.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
  if (uTiltOn > 0.5) {
    vec4 upClip = projectionMatrix * viewMatrix * uUpright * vec4(transformed, 1.0);
    gl_Position.z = upClip.z / max(0.0001, upClip.w) * gl_Position.w;
  }`
    );
  };
  const puppetMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), puppetMat);
  const footLift = ((CANVAS_H - GROUND_Y) / CANVAS_H) * planeH;
  puppetMesh.position.y = planeH * 0.5 - footLift;
  puppetMesh.rotation.order = "YXZ";
  puppetMesh.castShadow = true;
  puppetMesh.receiveShadow = false;
  puppetMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.42,
  });
  const _yawOnly = new THREE.Matrix4();
  let _curTilt = 0;
  puppetMesh.onBeforeRender = () => {
    tiltUniforms.uTiltOn.value = _curTilt > 1e-4 ? 1.0 : 0.0;
    if (tiltUniforms.uTiltOn.value > 0.5) {
      _yawOnly.makeRotationY(puppetMesh.rotation.y).setPosition(puppetMesh.position);
      tiltUniforms.uUpright.value.multiplyMatrices(body.matrixWorld, _yawOnly);
    }
  };
  body.add(puppetMesh);

  renderToiPuppet(ctx, st, "front", 1, "idle", { t: 0, u: 0, emotion: "binh_thuong", mouthOpen: 0, blink: false, seed, visualStyle: "stickman_25d" }, getTonePalette("warm_indoor", "stickman_25d"));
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
    visualStyle: "stickman_25d",
    lastPoseOpts: { pose: "idle", emotion: "binh_thuong", prevEmotion: "binh_thuong", emoBlend: 1.0, mouthOpen: 0, mouthWidth: 1.0, blink: false, t: 0, u: 0, frozen: false, cradleBaby: false, babyEmotion: "binh_thuong", babyMouthOpen: 0, babyBlink: false, lookX: 0, lookY: 0 },
    curView: "front",
    curFlipX: 1,
    curTone: "warm_indoor",
    lastDrawKey: "",
    setVisualStyle(mode) {
      ch.visualStyle = (mode === "paper_cut_25d" || mode === "clay_stopmo_25d") ? mode : "stickman_25d";
      ch.lastDrawKey = "";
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
      const dy = camera.position.y - (wp.y + 0.92 * st.height);
      const horizD = Math.max(0.01, Math.hypot(dx, dz));
      const camAzimuth = Math.atan2(dx, dz);
      puppetMesh.rotation.y = camAzimuth - root.rotation.y;

      // Billboard tilt for high / top-down cameras (stickman-shorts 35° → 75°, max 45°)
      const elev = Math.atan2(dy, horizD);
      const tStart = 35 * Math.PI / 180;
      const tFull = 75 * Math.PI / 180;
      const tu = Math.max(0, Math.min(1, (elev - tStart) / (tFull - tStart)));
      _curTilt = (45 * Math.PI / 180) * tu * tu * (3 - 2 * tu);
      puppetMesh.rotation.x = _curTilt > 1e-4 ? -_curTilt : 0;
      if (contactAO) contactAO.rotation.z = -(camAzimuth - root.rotation.y);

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
      const isClay = ch.visualStyle === "clay_stopmo_25d";
      const isStatic = o.pose === "idle" || o.pose === "sit" || o.pose === "sit_floor" || o.pose === "use_phone" || o.pose === "cradle_baby";
      const fpsQ = isClay ? 12 : (isStatic ? 10 : 18);
      const tQ = Math.floor((o.t || 0) * fpsQ);
      const uQ = Math.floor(clamp01(o.u || 0) * (isClay ? 12 : 24));
      const mQ = Math.round(clamp01(o.mouthOpen || 0) * 8);
      const mwQ = Math.round((o.mouthWidth || 1.0) * 5);
      const bmQ = Math.round(clamp01(o.babyMouthOpen || 0) * 8);
      const key = `${ch.visualStyle}|${ch.curView}|${ch.curFlipX}|${ch.curTone}|${o.pose}|${o.emotion}|${o.prevEmotion}|${Math.round((o.emoBlend ?? 1) * 5)}|${mQ}|${mwQ}|${o.blink ? 1 : 0}|${o.cradleBaby ? 1 : 0}|${o.babyEmotion || ""}|${bmQ}|${o.babyBlink ? 1 : 0}|${Math.round((o.lookX || 0) * 3)}|${Math.round((o.lookY || 0) * 3)}|${tQ}|${uQ}`;
      if (key === ch.lastDrawKey) return;
      ch.lastDrawKey = key;
      const tUse = isClay ? (tQ / 12) : (o.t || 0);
      const uUse = isClay ? (uQ / 12) : (o.u || 0);
      renderToiPuppet(ctx, st, ch.curView, ch.curFlipX, o.pose || "idle", {
        ...o, t: tUse, u: uUse, seed, visualStyle: ch.visualStyle,
      }, getTonePalette(ch.curTone, ch.visualStyle));
      tex.needsUpdate = true;
    },
  };
  return ch;
}

export function computeToiPoseState(c, opts = {}) {
  const { pose = "idle", u = 0, t = 0, frozen = false, emotion = "binh_thuong", mouthOpen = 0, mouthWidth = 1.0, lookX = 0, lookY = 0 } = opts;
  const idle = computeIdleLayer(c.seed, t, mouthOpen, pose === "talk" || mouthOpen > 0.08, frozen);
  const babyIdle = computeIdleLayer(c.seed + 7.1, t, opts.babyMouthOpen || 0, (opts.babyMouthOpen || 0) > 0.08, frozen);
  return {
    pose, u, t, emotion, mouthOpen, mouthWidth,
    blink: idle.blink,
    frozen: Boolean(frozen),
    cradleBaby: Boolean(opts.cradleBaby),
    babyEmotion: opts.babyEmotion || "binh_thuong",
    babyMouthOpen: opts.babyMouthOpen || 0,
    babyBlink: babyIdle.blink,
    lookX, lookY,
  };
}

export function applyToiPoseState(c, st, opts = {}) {
  const pose = opts.pose || st.pose || "idle";
  const isChairSit = pose === "sit" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby";
  const isFloorSit = pose === "sit_floor";
  const isFall = pose === "fall" || pose === "slip_trash";
  const h = (c.st && c.st.height) || 1.0;

  const headY = isFall ? 0.42 : isFloorSit ? 0.68 * h : isChairSit ? 1.20 * h : 1.32 * h;
  c.headGroup.position.set(0, headY, 0);

  c.lastPoseOpts = {
    pose,
    emotion: opts.emotion || st.emotion || "binh_thuong",
    prevEmotion: opts.prevEmotion || opts.emotion || st.emotion || "binh_thuong",
    emoBlend: opts.emoBlend !== undefined ? opts.emoBlend : 1.0,
    mouthOpen: opts.mouthOpen !== undefined ? opts.mouthOpen : (st.mouthOpen || 0),
    mouthWidth: opts.mouthWidth !== undefined ? opts.mouthWidth : (st.mouthWidth || 1.0),
    blink: Boolean(st.blink),
    t: opts.t !== undefined ? opts.t : (st.t || 0),
    u: opts.u !== undefined ? opts.u : (st.u || 0),
    frozen: Boolean(opts.frozen || st.frozen),
    cradleBaby: opts.cradleBaby !== undefined ? Boolean(opts.cradleBaby) : Boolean(st.cradleBaby),
    babyEmotion: opts.babyEmotion || st.babyEmotion || "binh_thuong",
    babyMouthOpen: opts.babyMouthOpen !== undefined ? opts.babyMouthOpen : (st.babyMouthOpen || 0),
    babyBlink: Boolean(st.babyBlink),
    lookX: opts.lookX !== undefined ? opts.lookX : (st.lookX || 0),
    lookY: opts.lookY !== undefined ? opts.lookY : (st.lookY || 0),
  };
  c._redrawIfNeeded();
}

export function applyToiBlendedPose(c, sA, sB, blend, opts = {}) {
  applyToiPoseState(c, sB, {
    ...opts,
    prevEmotion: sA ? sA.emotion : sB.emotion,
    emoBlend: smoothstep(0, 1, blend),
  });
}
