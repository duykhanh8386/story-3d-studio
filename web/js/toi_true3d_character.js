// TOI True-3D Articulated Character Engine (v9.0.0)
// Replaces flat 2D billboard cutouts with 100% TRUE 3D rotatable stylized toon characters
// modeled directly on 1080p frames & 24fps motion strips of irlvsHaVVl4:
//   - Big smooth 3D ellipsoid/pear-cheeked cranium with deep plum-indigo (#2A1F4D) inverted-hull outlines
//   - Conforming 3D curved spherical front face cap (1024x1024 transparent CanvasTexture @ full 24/30/60fps!)
//   - 3D hair geometry (7-spike golden crown NaruTOI hair w/ 3 diamond facets, top bun, pigtails, curly, bangs, hats!)
//   - Articulated 3D spine, neck, head, shoulders, upper/lower arms, 5-fingered 3D hands + propSocket,
//     hips, thighs, shins, knees & stylized 3D shoes/slides
//   - 3D analytic two-bone IK (solveIK3D) & live geometric QA rig probes (head_safe_zone & L001 forearm clearance)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  TOI_INK_CSS,
  TOI_INK_HEX,
  TOI_SKIN_HEX,
  TOI_SKIN_SHADOW,
  createToiToonMaterial,
  attachToiInvertedHullOutline,
  makeToiMesh,
} from "./toi_toon_pipeline.js";
import { FACE_STATE_TABLE } from "./toi3d_character.js";
import { clamp01, lerp, smoothstep, charHashSeed } from "./toi_animation.js";

const FACE_W = 1024;
const FACE_H = 1024;
const RBOX = (w, h, d, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w * 0.42, h * 0.42, d * 0.42));

function stripKey(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function blendFace(a, b, k) {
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

// Resolve rich 3D visual profile for ANY screenplay character (built-in archetypes + procedural fallback)
export function resolveToi3DProfile(name, roleType = "", isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleType);
  const combo = `${k} ${r}`;

  const base = {
    archetype: "student_casual",
    isChild: false,
    isFemale: false,
    muscular: false,
    isHero: false,
    headScale: 1.0,
    height: 1.0,
    skinHex: TOI_SKIN_HEX,
    skinShadowHex: TOI_SKIN_SHADOW,
    hairStyle: "short_cap",
    hairHex: 0x3b2820,
    shirtHex: 0x3b82f6,
    shirtAccentHex: 0x60a5fa,
    pantsHex: 0x20263b,
    shoeHex: 0x334155,
    shoeSoleHex: 0xeef2f6,
    hoodie: false,
    cardigan: false,
    suit: false,
    overalls: false,
    tankTop: false,
    glasses: false,
    sunglasses: false,
    earrings: false,
    bigEars: false,
    whistle: false,
    hat: "",
    mustache: false,
    cookieCrumb: false,
    drawstrings: false,
    skirt: false,
    apron: false,
    noBlush: false,
    slideShoes: false,
    bareFeet: false,
  };

  if (/\b(narutoi|co bap|toc vang gai|ao ba lo|spiky|muscle)\b/.test(combo) || (isPrimaryHero && !/\b(hoodie|dau troc|bald|em be|baby|toddler|me|mom|nu|girl|co giao|thay|long|hung|bo|dad)\b/.test(combo))) {
    if (/\b(hoodie|dau troc|bald|phong|anh hai|anh trai)\b/.test(combo)) {
      return {
        ...base,
        archetype: "blue_hoodie_bald",
        hairStyle: "bald",
        shirtHex: 0x0b58d4,
        shirtAccentHex: 0x38d0e8,
        pantsHex: 0x1c2036,
        shoeHex: 0x2a4f8a,
        shoeSoleHex: 0xeef4fc,
        hoodie: true,
        drawstrings: true,
        slideShoes: true,
        height: 1.03,
      };
    }
    return {
      ...base,
      archetype: "hero_muscle",
      isHero: true,
      muscular: true,
      skinHex: 0xffffff,
      skinShadowHex: 0xcad6f0,
      hairStyle: "hero_spiky_gold",
      hairHex: 0xffc82c,
      shirtHex: 0x0e7ce8,
      shirtAccentHex: 0x38adff,
      pantsHex: 0x1c2238,
      shoeHex: 0x2563eb,
      tankTop: true,
      noBlush: true,
      height: 1.0,
    };
  }
  if (/\b(dau troc|bald|hoodie xanh|ao khoac xanh|blue hoodie|phong|anh hai|anh trai)\b/.test(combo)) {
    return {
      ...base,
      archetype: "blue_hoodie_bald",
      hairStyle: "bald",
      shirtHex: 0x0b58d4,
      shirtAccentHex: 0x38d0e8,
      pantsHex: 0x1c2036,
      shoeHex: 0x2a4f8a,
      shoeSoleHex: 0xeef4fc,
      hoodie: true,
      drawstrings: true,
      slideShoes: true,
      height: 1.03,
    };
  }
  if (/\b(em be an banh|be leo|cookie|toddler_cookie)\b/.test(combo)) {
    return {
      ...base,
      archetype: "toddler_cookie",
      isChild: true,
      height: 0.62,
      headScale: 1.06,
      hairStyle: "toddler_tuft_brown",
      hairHex: 0x9b643b,
      shirtHex: 0xa6c470,
      shirtAccentHex: 0xead480,
      pantsHex: 0x8c6239,
      shoeHex: 0xf0dcd0,
      bareFeet: true,
      cookieCrumb: true,
    };
  }
  if (/\b(be gai|pigtail|hai chum|be na)\b/.test(combo)) {
    return {
      ...base,
      archetype: "toddler_pigtails",
      isChild: true,
      isFemale: true,
      height: 0.62,
      headScale: 1.04,
      hairStyle: "pigtails",
      hairHex: 0x321c44,
      shirtHex: 0x622b52,
      shirtAccentHex: 0xf2c94c,
      pantsHex: 0x4c1f40,
      shoeHex: 0xd9a838,
    };
  }
  if (/\b(ao yem|cau be yem|tai to|kid_overalls)\b/.test(combo)) {
    return {
      ...base,
      archetype: "kid_overalls",
      isChild: true,
      bigEars: true,
      overalls: true,
      height: 0.68,
      hairStyle: "spiky_brown_flat",
      hairHex: 0x6e4128,
      shirtHex: 0xeee4cf,
      shirtAccentHex: 0xc95532,
      pantsHex: 0xc95532,
      shoeHex: 0x4a2f22,
    };
  }
  if (/\b(em be|baby|toddler|be bo|\bbe\b)\b/.test(combo)) {
    return {
      ...base,
      archetype: "toddler",
      isChild: true,
      height: 0.60,
      headScale: 1.05,
      hairStyle: "baby_curl_purple",
      hairHex: 0x4e2e7e,
      shirtHex: 0xf08c3a,
      shirtAccentHex: 0xf6efe6,
      pantsHex: 0xe67c2c,
      shoeHex: 0xd96e26,
    };
  }
  if (/\b(me|mom|mother|ba|\bmom\b|cardigan)\b/.test(combo)) {
    return {
      ...base,
      archetype: "mom_cardigan",
      isFemale: true,
      cardigan: true,
      earrings: true,
      skirt: true,
      height: 0.99,
      hairStyle: "top_bun",
      hairHex: 0x8a4526,
      shirtHex: 0xe6683c,
      shirtAccentHex: 0x353b4a,
      pantsHex: 0x303647,
      shoeHex: 0x8c4728,
    };
  }
  if (/\b(chi|co|toc tet|braid)\b/.test(combo) && !/\b(co giao|co chu nhiem)\b/.test(combo)) {
    return {
      ...base,
      archetype: "braided_woman",
      isFemale: true,
      earrings: true,
      skirt: true,
      height: 1.01,
      hairStyle: "braid_orange",
      hairHex: 0xd65e20,
      shirtHex: 0x246b4c,
      shirtAccentHex: 0xe6a856,
      pantsHex: 0x1d543c,
      shoeHex: 0x6e3d28,
    };
  }
  if (/\b(co giao|teacher_glasses)\b/.test(combo)) {
    return {
      ...base,
      archetype: "teacher_glasses",
      isFemale: true,
      glasses: true,
      earrings: true,
      cardigan: true,
      height: 1.02,
      hairStyle: "top_bun",
      hairHex: 0x69422c,
      shirtHex: 0x4d7c66,
      shirtAccentHex: 0xf4eee0,
      pantsHex: 0x2d3240,
      shoeHex: 0x422f26,
    };
  }
  if (/\b(thay giao|thay|the duc|teacher_male)\b/.test(combo)) {
    return {
      ...base,
      archetype: "teacher_male",
      glasses: true,
      whistle: true,
      suit: true,
      noBlush: true,
      height: 1.04,
      hairStyle: "parted_neat",
      hairHex: 0x242838,
      shirtHex: 0x1f487e,
      shirtAccentHex: 0xd93829,
      pantsHex: 0x1c2538,
      shoeHex: 0x1f222c,
    };
  }
  if (/\b(long|vo thuat|cao thu|chuyen truong|martial)\b/.test(combo)) {
    return {
      ...base,
      archetype: "martial_prodigy",
      suit: true,
      noBlush: true,
      height: 1.06,
      hairStyle: "sharp_anime_dark",
      hairHex: 0x15192e,
      shirtHex: 0x1c233a,
      shirtAccentHex: 0xe0323e,
      pantsHex: 0x14182a,
      shoeHex: 0x1a1a24,
    };
  }
  if (/\b(hung|dau gau|bully)\b/.test(combo)) {
    return {
      ...base,
      archetype: "bully",
      noBlush: true,
      height: 1.06,
      hairStyle: "bowl_dark",
      hairHex: 0x3b241c,
      shirtHex: 0xa62626,
      shirtAccentHex: 0xf0e8d8,
      pantsHex: 0x242530,
      shoeHex: 0x1f2026,
    };
  }
  if (/\b(linh|ban nu|nu sinh|beanie|girl)\b/.test(combo)) {
    return {
      ...base,
      archetype: "girl_beanie",
      isFemale: true,
      height: 0.96,
      hairStyle: "long_bob",
      hairHex: 0x3b2824,
      hat: "beanie_yellow",
      shirtHex: 0xe6658c,
      shirtAccentHex: 0xf8fafc,
      pantsHex: 0x2e3154,
      shoeHex: 0xc9426c,
      skirt: true,
    };
  }
  if (/\b(bo|cha|dad|bao ve|tap vu)\b/.test(combo)) {
    return {
      ...base,
      archetype: "dad",
      noBlush: true,
      height: 1.05,
      hairStyle: "parted_neat",
      hairHex: 0x2b2936,
      shirtHex: 0x2d4e73,
      shirtAccentHex: 0x6b92b5,
      pantsHex: 0x1f2636,
      shoeHex: 0x2c2420,
    };
  }
  if (/\b(cuop|trom|trum|ceo|giam doc|villain|vest|canh sat|police)\b/.test(combo)) {
    const isPolice = /\b(canh sat|police)\b/.test(combo);
    return {
      ...base,
      archetype: isPolice ? "police" : "villain_suit",
      suit: true,
      noBlush: true,
      sunglasses: !isPolice && /\b(cuop|trum|villain)\b/.test(combo),
      glasses: isPolice,
      height: 1.05,
      hairStyle: "parted_neat",
      hairHex: isPolice ? 0x5c422c : 0x1b1a24,
      shirtHex: isPolice ? 0x1f2c4c : 0x252230,
      shirtAccentHex: isPolice ? 0xd9b45a : 0xd63038,
      pantsHex: isPolice ? 0x182138 : 0x181622,
      shoeHex: 0x14121a,
    };
  }

  // Deterministic colorful outfit synthesis for ANY arbitrary character name in a brand-new script!
  let hash = 0;
  for (let i = 0; i < k.length; i++) hash = (hash * 31 + k.charCodeAt(i)) | 0;
  const palettes = [
    { shirt: 0x3b82f6, acc: 0x93c5fd, hair: 0x3a261f },
    { shirt: 0xe67e3e, acc: 0xfde68a, hair: 0x241d2e },
    { shirt: 0x4b9470, acc: 0xc2e6cc, hair: 0x593a24 },
    { shirt: 0x7b5aa6, acc: 0xd9c2f0, hair: 0x292236 },
    { shirt: 0xd95970, acc: 0xf7cad2, hair: 0x4d3124 },
  ];
  const p = palettes[Math.abs(hash) % palettes.length];
  return {
    ...base,
    archetype: "auto_cast",
    isFemale: /\b(chi|co|em gai|nu|ba|woman|lady|girl)\b/.test(combo),
    shirtHex: p.shirt,
    shirtAccentHex: p.acc,
    hairHex: p.hair,
    hoodie: Math.abs(hash) % 2 === 0,
    drawstrings: Math.abs(hash) % 2 === 0,
    height: 0.96 + (Math.abs(hash) % 8) * 0.012,
  };
}

// 3D Two-Bone Analytic Limb IK solver in parent local coordinates
export function solveIK3D(shoulder, target, l1, l2, bendHint) {
  const toT = target.clone().sub(shoulder);
  const rawDist = toT.length();
  const maxD = Math.max(0.01, l1 + l2 - 0.004);
  const minD = Math.max(0.01, Math.abs(l1 - l2) + 0.004);
  const d = Math.max(minD, Math.min(maxD, rawDist));
  const dir = rawDist > 1e-5 ? toT.clone().divideScalar(rawDist) : new THREE.Vector3(0, -1, 0);

  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Project bendHint perpendicular to dir
  const perp = bendHint.clone().addScaledVector(dir, -bendHint.dot(dir));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, -1).addScaledVector(dir, -dir.z);
  perp.normalize();

  const elbow = shoulder.clone()
    .addScaledVector(dir, cosA * l1)
    .addScaledVector(perp, sinA * l1);
  const wrist = shoulder.clone().addScaledVector(dir, d);
  return { elbow, wrist };
}

// Orient a pivot group (bone along -Y) to point from `origin` to `dest`
function aimBoneNegY(pivot, destLocal, outQuat) {
  const v = destLocal.clone().normalize();
  if (v.lengthSq() < 1e-6) return;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), v);
  if (outQuat) outQuat.copy(q);
  pivot.quaternion.copy(q);
}

// Draw crisp TOI 2D vector facial features onto a TRANSPARENT 1024x1024 spherical decal canvas!
// Because canvas background is transparent, the real 3D cranium cel-shading wraps cleanly behind eyes/brows/mouth!
function drawFaceDecal(ctx, profile, opts = {}) {
  ctx.clearRect(0, 0, FACE_W, FACE_H);
  const {
    emotion = "binh_thuong",
    prevEmotion = "binh_thuong",
    emoBlend = 1.0,
    mouthOpen = 0,
    mouthWidth = 1.0,
    blinkFrac = 0, // continuous 0..1 blink (smooth 4–5 frame eyelid drop!)
    lookX = 0,
    lookY = 0,
    mudFace = false,
  } = opts;
  const face = blendFace(prevEmotion, emotion, emoBlend);
  const isChild = profile.isChild;
  const isHero = profile.isHero;
  const isBaldHoodie = profile.archetype === "blue_hoodie_bald";
  const isFemale = profile.isFemale;
  const inkC = TOI_INK_CSS;

  const cx = FACE_W * 0.5;
  // True TOI chibi proportions: big adorable low-set eyes spanning ~50% head width!
  const eyeY = FACE_H * (isChild ? 0.585 : isBaldHoodie ? 0.565 : 0.555);
  const eyeSep = isChild ? 226 : isBaldHoodie ? 216 : 206;
  const browY = eyeY - (isChild ? 192 : isBaldHoodie ? 206 : 196) + face.browY * 48;
  const mouthY = eyeY + (isChild ? 146 : isBaldHoodie ? 168 : 154);

  const gx = (lookX || 0) * 28;
  const gy = (lookY || 0) * 22;

  // 1) Soft rosy airbrushed cheek blush (matched to irlvsHaVVl4 babies & moms)
  if (!profile.noBlush && face.blush > 0.04) {
    for (const sx of [-1, 1]) {
      const bx = cx + sx * (eyeSep + (isChild ? 86 : 80));
      const by = eyeY + (isChild ? 94 : 102);
      const rg = ctx.createRadialGradient(bx, by, 10, bx, by, 128);
      rg.addColorStop(0, `rgba(244, 122, 144, ${Math.min(0.68, face.blush * 1.25)})`);
      rg.addColorStop(1, "rgba(244, 122, 144, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(bx, by, 128, 76, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Optional mud splatter dots on cheeks only (never covering eyes!)
  if (mudFace) {
    ctx.fillStyle = "#5c3d28";
    for (const [mx, my, mr] of [[-245, 585, 22], [-220, 622, 13], [238, 578, 24], [212, 620, 14]]) {
      ctx.beginPath(); ctx.ellipse(cx + mx, my, mr, mr * 0.72, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 2) Expressive Eyebrows (sculpted tapered V-brows on NaruTOI hero, bold capsule brows on TOI cast)
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const ex = cx + s * eyeSep;
    if (isHero) {
      ctx.fillStyle = inkC;
      const bw = 104;
      let innerY = browY + 22;
      let outerY = browY - 34;
      if (face.brows === "worried") { innerY = browY - 26; outerY = browY + 22; }
      else if (face.brows === "angry") { innerY = browY + 34; outerY = browY - 34; }
      else if (face.brows === "raised_one" && i === 1) { innerY -= 30; outerY -= 40; }
      const ix = ex - s * bw * 0.62;
      const ox = ex + s * bw * 1.08;
      ctx.beginPath();
      ctx.moveTo(ix, innerY - 24);
      ctx.lineTo(ox, outerY - 14);
      ctx.quadraticCurveTo(ox + s * 14, outerY + 4, ox - s * 12, outerY + 18);
      ctx.lineTo(ix - s * 6, innerY + 24);
      ctx.quadraticCurveTo(ix - s * 22, innerY + 4, ix, innerY - 24);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = inkC;
      ctx.lineWidth = isBaldHoodie ? 54 : 42;
      const bw = isChild ? 92 : isBaldHoodie ? 126 : 112;
      let tilt = face.browTilt * 36 * (i === 0 ? 1 : -1);
      let dy = 0;
      if (face.brows === "raised_one" && i === 1) dy = -42;
      else if (face.brows === "smug") { dy = i === 1 ? -34 : 12; tilt = i === 0 ? 16 : -20; }
      else if (isBaldHoodie && Math.abs(face.browTilt) < 0.1) tilt = i === 0 ? -12 : 12;
      ctx.beginPath();
      ctx.moveTo(ex - bw, browY + dy - tilt);
      ctx.quadraticCurveTo(ex, browY + dy - (isChild ? 30 : isFemale ? 26 : 18), ex + bw, browY + dy + tilt);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3) Glossy Deep-Indigo Oval Eyes with violet/blue lower glow, dual white catchlights & smooth 5-frame eyelid blink!
  const skinMatch = isHero ? "#FFFFFF" : "#FDF6FA";
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const ex = cx + s * eyeSep;
    const keepHeroOpen = isHero && face.eyes === "happy";
    const baseOpen = (face.eyes === "closed") ? 0.0 : clamp01((keepHeroOpen ? 0.98 : face.mo) * (i === 1 ? (face.moP || 1) : 1));
    const open = baseOpen * (1.0 - clamp01(blinkFrac));
    const erx = isChild ? 108 : isHero ? 114 : isBaldHoodie ? 110 : 102;
    const ery = (isChild ? 134 : isHero ? 142 : isBaldHoodie ? 136 : 130) * (face.eyes === "wide" ? 1.10 : 1.0);

    if (open <= 0.12) {
      ctx.strokeStyle = inkC;
      ctx.lineWidth = isBaldHoodie ? 21 : 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (face.eyes === "happy" && !isHero) {
        ctx.arc(ex, eyeY + 18, erx * 0.88, Math.PI * 1.14, Math.PI * 1.86);
      } else {
        ctx.moveTo(ex - erx * 0.95, eyeY + 4);
        ctx.quadraticCurveTo(ex, eyeY + 24, ex + erx * 0.95, eyeY + 4);
      }
      ctx.stroke();
      continue;
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    ctx.clip();

    const irisSc = face.co || 1.0;
    const ix = ex + gx;
    const iy = eyeY + gy;
    ctx.fillStyle = isHero ? "#161942" : "#1c1248";
    ctx.fillRect(ex - erx - 4, eyeY - ery - 4, erx * 2 + 8, ery * 2 + 8);
    if (irisSc < 0.85) {
      ctx.fillStyle = "#fffdf9";
      ctx.fillRect(ex - erx - 4, eyeY - ery - 4, erx * 2 + 8, ery * 2 + 8);
      ctx.fillStyle = isHero ? "#161942" : "#1c1248";
      ctx.beginPath(); ctx.ellipse(ix, iy, erx * irisSc, ery * irisSc, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Signature TOI lower violet/blue iris gradient glow
    ctx.fillStyle = isHero ? "#2a5ec4" : "#5644a6";
    ctx.beginPath();
    ctx.ellipse(ix, iy + ery * 0.66 * irisSc, erx * 0.86 * irisSc, ery * 0.44 * irisSc, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crisp dual white catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(ix - erx * 0.30 * irisSc, iy - ery * 0.28 * irisSc, erx * 0.35 * irisSc, ery * 0.29 * irisSc, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix + erx * 0.30 * irisSc, iy + ery * 0.22 * irisSc, Math.max(7, erx * 0.17 * irisSc), 0, Math.PI * 2);
    ctx.fill();

    // Smooth variable upper eyelid drop (matching 5-frame blink measured in seq4!)
    if (open < 0.84) {
      const lidY = eyeY - ery + 2 * ery * (1 - open) * 0.86;
      ctx.fillStyle = skinMatch;
      ctx.fillRect(ex - erx - 8, eyeY - ery - 8, erx * 2 + 16, lidY - (eyeY - ery - 8));
      ctx.strokeStyle = inkC;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(ex - erx - 8, lidY);
      ctx.lineTo(ex + erx + 8, lidY + (face.eyes === "squint" ? 10 : 0));
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = inkC;
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, erx, ery, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Cute outer eyelash flicks on female & pigtail toddler characters
    if (isFemale) {
      ctx.strokeStyle = inkC;
      ctx.lineWidth = 9.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex + s * (erx - 4), eyeY - ery * 0.35);
      ctx.lineTo(ex + s * (erx + 20), eyeY - ery * 0.65);
      ctx.moveTo(ex + s * erx, eyeY - ery * 0.04);
      ctx.lineTo(ex + s * (erx + 17), eyeY - ery * 0.22);
      ctx.stroke();
    }

    // Tear streams on khoc / buon
    if (face.le > 0.15) {
      const dropLen = 62 * face.le;
      ctx.fillStyle = "rgba(130, 214, 250, 0.88)";
      ctx.beginPath();
      ctx.moveTo(ex - 11, eyeY + ery * 0.78);
      ctx.lineTo(ex + 11, eyeY + ery * 0.78);
      ctx.lineTo(ex + 16, eyeY + ery * 0.78 + dropLen);
      ctx.lineTo(ex - 16, eyeY + ery * 0.78 + dropLen);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + ery * 0.78 + dropLen + 8, 17, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4180a8";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }

  // Sweat drop on soc / hoang / ngai
  if (face.moHoi > 0.2) {
    const sx = cx + 258;
    const sy = eyeY - 68 + face.moHoi * 20;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 46);
    ctx.quadraticCurveTo(sx + 34, sy + 10, sx, sy + 36);
    ctx.quadraticCurveTo(sx - 34, sy + 10, sx, sy - 46);
    ctx.fillStyle = "#b5e7fa";
    ctx.fill();
    ctx.strokeStyle = "#3a6e91";
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  // 4) Lip-sync phoneme D-mouth & hero smirk
  const mOpen = emotion === "ngu" ? Math.min(mouthOpen, 0.05) : clamp01(mouthOpen);
  const wMul = Math.max(0.62, Math.min(1.22, mouthWidth || 1.0));
  const keepFlat = face.mouth === "flat" && mOpen < 0.32;
  ctx.save();
  ctx.strokeStyle = inkC;
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (mOpen > 0.14 && !keepFlat) {
    const mw = (68 + mOpen * 40) * wMul;
    const mh = 42 + mOpen * 62;
    ctx.beginPath();
    if (["flat", "sad", "sad_open", "sad_grit"].includes(face.mouth)) {
      ctx.ellipse(cx, mouthY + 10, mw * 0.64, mh * 0.48, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(cx - mw, mouthY - 6);
      ctx.lineTo(cx + mw, mouthY - 6);
      ctx.quadraticCurveTo(cx + mw * 0.85, mouthY + mh * 1.15, cx, mouthY + mh * 1.24);
      ctx.quadraticCurveTo(cx - mw * 0.85, mouthY + mh * 1.15, cx - mw, mouthY - 6);
      ctx.closePath();
    }
    ctx.fillStyle = inkC;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#e884b4";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + mh * 0.84, mw * 0.64, mh * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 10;
    ctx.stroke();
  } else if (face.mouth === "smile_wide" || face.mouth === "laugh_open" || face.mouth === "shout") {
    const isShout = face.mouth === "shout";
    const mw = (isShout ? 58 : 50) * wMul;
    const mh = isShout ? 64 : 50;
    ctx.beginPath();
    ctx.moveTo(cx - mw, mouthY - 6);
    ctx.quadraticCurveTo(cx, mouthY + mh, cx + mw, mouthY - 6);
    ctx.closePath();
    ctx.fillStyle = inkC;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#e884b4";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + mh * 0.56, mw * 0.60, mh * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    if (face.mouth === "laugh_open" || isShout) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - mw, mouthY - 8, mw * 2, 16);
    }
    ctx.restore();
    ctx.lineWidth = 10;
    ctx.stroke();
  } else if (face.mouth === "o_shock") {
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 12, 28 * wMul, 38, 0, 0, Math.PI * 2);
    ctx.fillStyle = inkC;
    ctx.fill();
    ctx.fillStyle = "#e884b4";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 30, 16 * wMul, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (face.mouth === "smirk") {
    ctx.beginPath();
    ctx.moveTo(cx - 38, mouthY + 4);
    ctx.quadraticCurveTo(cx + 8, mouthY + 10, cx + 44, mouthY - 18);
    ctx.stroke();
  } else if (isHero && (face.mouth === "smile" || face.mouth === "smile_wide")) {
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(cx - 96, mouthY - 22);
    ctx.quadraticCurveTo(cx - 6, mouthY + 46, cx + 92, mouthY + 6);
    ctx.stroke();
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(cx - 108, mouthY - 40);
    ctx.lineTo(cx - 84, mouthY - 6);
    ctx.stroke();
  } else if (face.mouth === "flat") {
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(cx - 56, mouthY + 8);
    ctx.lineTo(cx + 56, mouthY + 8);
    ctx.stroke();
  } else if (face.mouth === "sad" || face.mouth === "sad_grit" || face.mouth === "sad_open") {
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, mouthY + 62, 62, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else {
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, mouthY - 32, 68, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();
  }
  ctx.restore();

  if (profile.cookieCrumb) {
    ctx.fillStyle = "#e0a54c";
    ctx.strokeStyle = inkC;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + 50, mouthY + 18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// Build a curved spherical face patch sitting snugly on the front (+Z) of the 3D head
function buildFaceCapGeometry(rx, ry, rz) {
  // Three.js SphereGeometry: phi=PI/2 points straight at +Z! Keep wider arc so bold chibi eyes wrap naturally in 3D!
  const geo = new THREE.SphereGeometry(1.0, 32, 24, Math.PI * 0.5 - 0.86, 1.72, Math.PI * 0.5 - 0.74, 1.48);
  const pos = geo.attributes.position;
  const off = 0.008;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x * (rx + off), y * (ry + off), z * (rz + off));
  }
  geo.computeVertexNormals();
  return geo;
}

// Build an articulated 3D TOI cartoon hand (sculpted palm + 4 curled/open fingers + thumb + propSocket)
function buildHand3D(skinMat, outlineOpts, sideSign = 1, handScale = 1.0) {
  const g = new THREE.Group();
  const palm = makeToiMesh(RBOX(0.115 * handScale, 0.125 * handScale, 0.088 * handScale, 0.036 * handScale), skinMat.color.getHex(), { isSkin: true }, outlineOpts);
  palm.position.set(0, -0.058 * handScale, 0);
  g.add(palm);

  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const fx = (-0.042 + i * 0.028) * handScale;
    const fl = (i === 1 || i === 2 ? 0.076 : 0.064) * handScale;
    const fp = new THREE.Group();
    fp.position.set(fx, -0.105 * handScale, 0.008 * handScale);
    const fm = makeToiMesh(new THREE.CapsuleGeometry(0.019 * handScale, fl * 0.62, 4, 8), skinMat.color.getHex(), { isSkin: true }, outlineOpts);
    fm.position.set(0, -fl * 0.45, 0);
    fp.add(fm);
    g.add(fp);
    fingers.push(fp);
  }
  const thumb = new THREE.Group();
  thumb.position.set(sideSign * 0.056 * handScale, -0.048 * handScale, 0.022 * handScale);
  const tm = makeToiMesh(new THREE.CapsuleGeometry(0.021 * handScale, 0.048 * handScale, 4, 8), skinMat.color.getHex(), { isSkin: true }, outlineOpts);
  tm.position.set(sideSign * 0.016 * handScale, -0.022 * handScale, 0);
  tm.rotation.z = sideSign * 0.55;
  thumb.add(tm);
  g.add(thumb);

  const propSocket = new THREE.Group();
  propSocket.position.set(0, -0.075 * handScale, 0.045 * handScale);
  g.add(propSocket);

  // Built-in lightweight 3D smartphone prop inside right/left hand socket!
  const phone = new THREE.Group();
  const body = makeToiMesh(RBOX(0.078, 0.142, 0.014, 0.01), 0x243447, {}, { thickness: 0.004 });
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.064, 0.122),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  scr.position.z = 0.008;
  scr.userData.noDepthFX = true;
  phone.add(body, scr);
  phone.visible = false;
  propSocket.add(phone);

  // Built-in yummy golden cookie prop for toddler_cookie
  const cookie = makeToiMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.024, 14), 0xde9e4c, {}, { thickness: 0.004 });
  cookie.rotation.x = Math.PI / 2;
  cookie.visible = false;
  propSocket.add(cookie);

  // Built-in microphone prop for stadium Long / speakers
  const mic = new THREE.Group();
  const mHandle = makeToiMesh(new THREE.CylinderGeometry(0.016, 0.014, 0.16, 8), 0x1e293b, {}, { thickness: 0.003 });
  const mHead = makeToiMesh(new THREE.SphereGeometry(0.036, 10, 8), 0x94a3b8, {}, { thickness: 0.003 });
  mHead.position.y = 0.095;
  mic.add(mHandle, mHead);
  mic.visible = false;
  propSocket.add(mic);

  // Built-in yellow pencil prop
  const pencil = makeToiMesh(new THREE.CylinderGeometry(0.011, 0.011, 0.19, 8), 0xfacc15, {}, { thickness: 0.003 });
  pencil.rotation.x = Math.PI / 2;
  pencil.visible = false;
  propSocket.add(pencil);

  return { group: g, fingers, thumb, propSocket, props: { phone, cookie, mic, pencil } };
}

// Build 3D Hair Assemblies for EVERY TOI archetype (including 7-spike golden crown NaruTOI hair!)
function buildHair3D(headGroup, profile, rx, ry, rz) {
  const hairCol = profile.hairHex;
  const out = { thickness: 0.010 };
  const hg = new THREE.Group();

  if (profile.hairStyle === "bald") {
    return hg;
  }
  // Helper: Add sculpted curved 3D parted curtain-bang locks matching Mom in irlvsHaVVl4 #16 & #33!
  const addCurtainBangs = () => {
    for (const sx of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, ry * 0.80, rz * 0.68),
        new THREE.Vector3(sx * rx * 0.48, ry * 0.68, rz * 0.80),
        new THREE.Vector3(sx * rx * 0.86, ry * 0.36, rz * 0.62),
        new THREE.Vector3(sx * rx * 0.98, ry * 0.08, rz * 0.24),
      ]);
      const lock = makeToiMesh(new THREE.TubeGeometry(curve, 16, 0.068, 8, false), hairCol, {}, { thickness: 0.008 });
      hg.add(lock);
    }
  };

  if (profile.hairStyle === "hero_spiky_gold") {
    // True 3D 7-spike golden crown hair tilted back for full golden skull + 3 diamond facets (NaruTOI Ảnh 2!)
    const cap = makeToiMesh(
      new THREE.SphereGeometry(rx * 1.04, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairCol, {}, { thickness: 0.011 }
    );
    cap.scale.set(1.0, ry / rx * 1.03, rz / rx * 1.03);
    cap.position.set(0, 0.03, -0.02);
    cap.rotation.x = -0.32;
    hg.add(cap);
    const spikeDefs = [
      [0, ry * 1.38, 0.02, 0.15, 0.34, 0, 0, 0],
      [-rx * 0.72, ry * 1.04, 0.02, 0.13, 0.28, 0.05, 0, 0.62],
      [ rx * 0.72, ry * 1.04, 0.02, 0.13, 0.28, 0.05, 0, -0.62],
      [-rx * 1.02, ry * 0.52, -0.02, 0.12, 0.26, 0.0, 0, 1.24],
      [ rx * 1.02, ry * 0.52, -0.02, 0.12, 0.26, 0.0, 0, -1.24],
      [-rx * 0.56, ry * 0.80, -rz * 0.72, 0.12, 0.25, -0.65, 0, 0.45],
      [ rx * 0.56, ry * 0.80, -rz * 0.72, 0.12, 0.25, -0.65, 0, -0.45],
    ];
    for (const [sx, sy, sz, sr, sh, rxr, ryr, rzr] of spikeDefs) {
      const sp = makeToiMesh(new THREE.ConeGeometry(sr, sh, 5), hairCol, {}, { thickness: 0.010 });
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rxr, ryr, rzr);
      sp.scale.set(1.32, 1.05, 0.58);
      hg.add(sp);
    }
    // Left & right golden cheek sideburn spikes
    for (const sx of [-1, 1]) {
      const sb = makeToiMesh(new THREE.ConeGeometry(0.068, 0.20, 4), hairCol, {}, { thickness: 0.007 });
      sb.position.set(sx * rx * 0.94, ry * 0.18, rz * 0.46);
      sb.rotation.set(Math.PI + 0.18, 0, sx * -0.22);
      sb.scale.set(1.1, 1.0, 0.55);
      hg.add(sb);
    }
    // 5 bold sharp front bangs cleanly ABOVE eyebrows!
    for (let i = -2; i <= 2; i++) {
      const bg = makeToiMesh(new THREE.ConeGeometry(0.072, i === 0 ? 0.16 : 0.14, 4), hairCol, {}, { thickness: 0.007 });
      bg.position.set(i * 0.095, ry * 0.66 + Math.abs(i) * 0.014, rz * 0.80 - Math.abs(i) * 0.032);
      bg.rotation.set(Math.PI + 0.36, 0, i * 0.16);
      bg.scale.set(1.15, 1.0, 0.62);
      hg.add(bg);
    }
    // 3 Signature crisp pale-lemon diamond highlight facets (#FFF59E) on front crown!
    const diaMat = new THREE.MeshBasicMaterial({ color: 0xfff59e });
    for (const [dx, dy, dz, ds] of [[-0.145, ry * 0.74, rz * 0.82, 0.056], [0, ry * 0.84, rz * 0.84, 0.064], [0.145, ry * 0.74, rz * 0.82, 0.056]]) {
      const dm = new THREE.Mesh(new THREE.OctahedronGeometry(ds, 0), diaMat);
      dm.scale.set(0.9, 1.15, 0.32);
      dm.position.set(dx, dy, dz);
      dm.rotation.x = -0.32;
      dm.userData.noDepthFX = true;
      hg.add(dm);
    }
    headGroup.add(hg);
    return hg;
  }
  if (profile.hairStyle === "baby_curl_purple") {
    // Iconic TOI purple ahoge spiral curl tuft on top of baby's egg head!
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, ry * 0.90, 0.02),
      new THREE.Vector3(0.02, ry * 1.18, 0.03),
      new THREE.Vector3(0.11, ry * 1.32, 0.02),
      new THREE.Vector3(0.12, ry * 1.18, 0.02),
      new THREE.Vector3(0.05, ry * 1.15, 0.02),
    ]);
    const curl = makeToiMesh(new THREE.TubeGeometry(curve, 18, 0.026, 8, false), hairCol, {}, { thickness: 0.008 });
    hg.add(curl);
    headGroup.add(hg);
    return hg;
  }
  if (profile.hairStyle === "toddler_tuft_brown") {
    for (const [ax, ay, az, r, h, rzRot] of [[-0.04, ry * 1.06, 0.06, 0.055, 0.17, 0.35], [0.05, ry * 1.04, 0.08, 0.05, 0.15, -0.45], [0.0, ry * 1.02, -0.02, 0.048, 0.14, 0.08]]) {
      const tuft = makeToiMesh(new THREE.ConeGeometry(r, h, 8), hairCol, {}, { thickness: 0.008 });
      tuft.position.set(ax, ay, az);
      tuft.rotation.z = rzRot;
      hg.add(tuft);
    }
    headGroup.add(hg);
    return hg;
  }
  if (profile.hairStyle === "pigtails") {
    const cap = makeToiMesh(new THREE.SphereGeometry(rx * 1.02, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), hairCol, {}, out);
    cap.scale.set(1.0, ry / rx * 1.04, rz / rx * 1.03);
    cap.position.y = 0.03;
    hg.add(cap);
    for (const sx of [-1, 1]) {
      const tie = makeToiMesh(new THREE.SphereGeometry(0.05, 10, 8), 0xf2c94c, {}, { thickness: 0.005 });
      tie.position.set(sx * rx * 0.96, ry * 0.46, -0.02);
      const tail = makeToiMesh(new THREE.ConeGeometry(0.11, 0.30, 10), hairCol, {}, out);
      tail.position.set(sx * (rx * 1.24), ry * 0.56, -0.04);
      tail.rotation.z = sx * -1.05;
      hg.add(tie, tail);
    }
    headGroup.add(hg);
    return hg;
  }
  if (profile.hairStyle === "top_bun") {
    const cap = makeToiMesh(new THREE.SphereGeometry(rx * 1.04, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), hairCol, {}, out);
    cap.scale.set(1.0, ry / rx * 1.04, rz / rx * 1.04);
    cap.position.set(0, 0.03, -0.02);
    cap.rotation.x = -0.38;
    hg.add(cap);
    addCurtainBangs();
    const bun = makeToiMesh(new THREE.SphereGeometry(0.145, 20, 16), hairCol, {}, { thickness: 0.010 });
    bun.position.set(0, ry * 0.96, -0.14);
    hg.add(bun);
    headGroup.add(hg);
    return hg;
  }
  if (profile.hairStyle === "braid_orange") {
    const cap = makeToiMesh(new THREE.SphereGeometry(rx * 1.04, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), hairCol, {}, out);
    cap.scale.set(1.0, ry / rx * 1.04, rz / rx * 1.04);
    cap.position.set(0, 0.03, -0.02);
    cap.rotation.x = -0.38;
    hg.add(cap);
    addCurtainBangs();
    for (let i = 0; i < 5; i++) {
      const seg = makeToiMesh(new THREE.SphereGeometry(0.068 - i * 0.005, 10, 8), hairCol, {}, { thickness: 0.006 });
      seg.position.set(0.04, ry * 0.08 - i * 0.11, -rz * 0.95 - (i % 2) * 0.018);
      hg.add(seg);
    }
    headGroup.add(hg);
    return hg;
  }
  if (profile.hairStyle === "sharp_anime_dark" || profile.hairStyle === "spiky_brown_flat") {
    const cap = makeToiMesh(new THREE.SphereGeometry(rx * 1.04, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), hairCol, {}, out);
    cap.scale.set(1.0, ry / rx * 1.03, rz / rx * 1.04);
    cap.position.set(0, 0.03, -0.02);
    cap.rotation.x = -0.38;
    hg.add(cap);
    for (let i = -2; i <= 2; i++) {
      const bg = makeToiMesh(new THREE.ConeGeometry(0.068, 0.13, 4), hairCol, {}, { thickness: 0.006 });
      bg.position.set(i * 0.09, ry * 0.64, rz * 0.80 - Math.abs(i) * 0.03);
      bg.rotation.set(Math.PI + 0.34, 0, i * 0.12);
      hg.add(bg);
    }
    headGroup.add(hg);
    return hg;
  }

  // Tilted full-back cap covering skull down to nape while keeping chibi forehead open!
  const cap = makeToiMesh(
    new THREE.SphereGeometry(rx * 1.04, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairCol, {}, out
  );
  cap.scale.set(1.0, ry / rx * 1.03, rz / rx * 1.04);
  cap.position.set(0, 0.03, -0.02);
  cap.rotation.x = -0.38;
  hg.add(cap);
  if (profile.isFemale) addCurtainBangs();
  if (profile.hat === "beanie_yellow") {
    const beanie = makeToiMesh(new THREE.SphereGeometry(rx * 1.06, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), 0xf2c94c, {}, out);
    beanie.position.y = 0.075;
    hg.add(beanie);
  }
  headGroup.add(hg);
  return hg;
}

export function createToiTrue3DCharacter(name, roleType = "", isPrimaryHero = false) {
  const profile = resolveToi3DProfile(name, roleType, isPrimaryHero);
  const seed = charHashSeed(name);
  const isChild = profile.isChild;
  const sc = profile.height;
  const outChar = { thickness: 0.0115 };
  const outLimb = { thickness: 0.0095 };

  // Root -> body (pelvis/hips control height & ground position)
  const root = new THREE.Group();
  root.name = `toi3d_${name}`;
  const body = new THREE.Group();
  root.add(body);

  // Soft purple-plum grounded contact shadow disc right under shoes
  const aoC = document.createElement("canvas");
  aoC.width = 128; aoC.height = 128;
  const actx = aoC.getContext("2d");
  const ag = actx.createRadialGradient(64, 64, 6, 64, 64, 58);
  ag.addColorStop(0, "rgba(42, 31, 77, 0.42)");
  ag.addColorStop(1, "rgba(42, 31, 77, 0.0)");
  actx.fillStyle = ag;
  actx.fillRect(0, 0, 128, 128);
  const aoTex = new THREE.CanvasTexture(aoC);
  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86 * (isChild ? 0.72 : 1.0), 0.56 * (isChild ? 0.72 : 1.0)),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.010;
  contactAO.userData.noDepthFX = true;
  root.add(contactAO);

  // Dimensions calibrated to irlvsHaVVl4 (~1:2.35 adult, ~1:1.58 toddler!)
  const legLen = (isChild ? 0.19 : 0.45) * (isChild ? 1.0 : sc);
  const hipYBase = (isChild ? 0.24 : 0.52) * (isChild ? 1.0 : sc);
  const torsoH = (isChild ? 0.26 : 0.46) * (isChild ? 1.0 : sc);
  const torsoW = (isChild ? 0.30 : profile.muscular ? 0.44 : 0.36) * (isChild ? 1.0 : sc);
  const torsoD = (isChild ? 0.23 : profile.muscular ? 0.26 : 0.24) * (isChild ? 1.0 : sc);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, hipYBase, 0);
  body.add(pelvis);

  const torsoPivot = new THREE.Group();
  pelvis.add(torsoPivot);

  // Pelvis/hips rounded base
  const pelvisMesh = makeToiMesh(RBOX(torsoW * 0.94, isChild ? 0.14 : 0.16, torsoD * 0.94, 0.06), profile.pantsHex, {}, outLimb);
  pelvisMesh.position.set(0, 0.03, 0);
  torsoPivot.add(pelvisMesh);

  // Torso sculpted shell
  const torsoMesh = makeToiMesh(
    RBOX(torsoW, torsoH, torsoD, profile.muscular ? 0.075 : 0.095),
    profile.shirtHex, {}, outChar
  );
  torsoMesh.position.set(0, torsoH * 0.50 + 0.04, 0);
  torsoPivot.add(torsoMesh);

  // Optional 3D outfit details (Hoodie hood & cyan drawstrings, NaruTOI pecs/abs, cardigan, blazer tie, whistle!)
  if (profile.hoodie) {
    const hoodCollar = makeToiMesh(new THREE.TorusGeometry(torsoW * 0.44, 0.065, 10, 18), profile.shirtHex, {}, outLimb);
    hoodCollar.rotation.x = Math.PI * 0.46;
    hoodCollar.position.set(0, torsoH + 0.05, -0.025);
    torsoPivot.add(hoodCollar);
    // Dark-navy inner hood rim detail
    const innerRim = makeToiMesh(new THREE.TorusGeometry(torsoW * 0.35, 0.025, 8, 16), 0x07398a, {}, { thickness: 0.003 });
    innerRim.rotation.x = Math.PI * 0.46;
    innerRim.position.set(0, torsoH + 0.065, -0.01);
    torsoPivot.add(innerRim);
    const pocket = makeToiMesh(RBOX(torsoW * 0.62, torsoH * 0.30, 0.055, 0.022), profile.shirtHex, {}, { thickness: 0.005 });
    pocket.position.set(0, torsoH * 0.24 + 0.04, torsoD * 0.48);
    torsoPivot.add(pocket);
    if (profile.drawstrings) {
      for (const sx of [-1, 1]) {
        const dsCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * 0.058, torsoH + 0.02, torsoD * 0.52),
          new THREE.Vector3(sx * 0.072, torsoH * 0.72, torsoD * 0.57),
          new THREE.Vector3(sx * 0.052, torsoH * 0.50, torsoD * 0.54),
        ]);
        const ds = makeToiMesh(new THREE.TubeGeometry(dsCurve, 12, 0.018, 6, false), profile.shirtAccentHex, {}, { thickness: 0.004 });
        const aglet = makeToiMesh(new THREE.CylinderGeometry(0.016, 0.024, 0.042, 6), 0x07398a, {}, { thickness: 0.003 });
        aglet.position.set(sx * 0.052, torsoH * 0.47, torsoD * 0.54);
        torsoPivot.add(ds, aglet);
      }
    }
  }
  if (profile.tankTop && profile.muscular) {
    // NaruTOI sculpted 3D pecs & 6-pack abs relief!
    for (const sx of [-1, 1]) {
      const pec = makeToiMesh(RBOX(0.14, 0.11, 0.05, 0.025), profile.shirtHex, {}, { thickness: 0.005 });
      pec.position.set(sx * 0.085, torsoH * 0.72 + 0.04, torsoD * 0.48);
      torsoPivot.add(pec);
    }
    for (let r = 0; r < 3; r++) {
      for (const sx of [-1, 1]) {
        const ab = makeToiMesh(RBOX(0.068, 0.055, 0.036, 0.016), profile.shirtAccentHex, {}, { thickness: 0.004 });
        ab.position.set(sx * 0.042, torsoH * (0.48 - r * 0.13) + 0.04, torsoD * 0.48);
        torsoPivot.add(ab);
      }
    }
  }
  if (profile.cardigan) {
    const inner = makeToiMesh(RBOX(torsoW * 0.44, torsoH * 0.92, torsoD * 0.96, 0.03), profile.shirtAccentHex, {}, { thickness: 0.004 });
    inner.position.set(0, torsoH * 0.48 + 0.04, 0.02);
    torsoPivot.add(inner);
    // Vertical cardigan lapels, small front pockets & buttons (Mom in irlvsHaVVl4!)
    for (const sx of [-1, 1]) {
      const lapel = makeToiMesh(RBOX(0.048, torsoH * 0.88, 0.036, 0.012), profile.shirtHex, {}, { thickness: 0.003 });
      lapel.position.set(sx * torsoW * 0.23, torsoH * 0.48 + 0.04, torsoD * 0.48);
      const pocket = makeToiMesh(RBOX(0.075, 0.08, 0.024, 0.012), profile.shirtHex, {}, { thickness: 0.003 });
      pocket.position.set(sx * torsoW * 0.34, torsoH * 0.22 + 0.04, torsoD * 0.49);
      torsoPivot.add(lapel, pocket);
    }
    for (const by of [0.34, 0.52]) {
      const btn = makeToiMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 8), 0xf6efe0, {}, { thickness: 0.002 });
      btn.rotation.x = Math.PI / 2;
      btn.position.set(torsoW * 0.23, torsoH * by + 0.04, torsoD * 0.51);
      torsoPivot.add(btn);
    }
  }
  if (profile.suit) {
    const vShirt = makeToiMesh(RBOX(0.12, torsoH * 0.56, 0.04, 0.015), 0xf8fafc, {}, { thickness: 0.003 });
    vShirt.position.set(0, torsoH * 0.72 + 0.04, torsoD * 0.48);
    const tie = makeToiMesh(RBOX(0.042, torsoH * 0.46, 0.048, 0.01), profile.shirtAccentHex, {}, { thickness: 0.003 });
    tie.position.set(0, torsoH * 0.66 + 0.04, torsoD * 0.50);
    torsoPivot.add(vShirt, tie);
    if (profile.whistle) {
      const lanyard = makeToiMesh(new THREE.TorusGeometry(0.085, 0.009, 6, 14, Math.PI), 0xd93829, {}, { thickness: 0.002 });
      lanyard.rotation.z = Math.PI;
      lanyard.position.set(0, torsoH + 0.02, torsoD * 0.50);
      const wh = makeToiMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.036, 8), 0xdbeafe, {}, { thickness: 0.002 });
      wh.position.set(0, torsoH * 0.66 + 0.04, torsoD * 0.54);
      wh.rotation.z = Math.PI / 2;
      torsoPivot.add(lanyard, wh);
    }
  }
  if (profile.skirt) {
    const sk = makeToiMesh(new THREE.CylinderGeometry(torsoW * 0.46, torsoW * 0.62, 0.24, 16), profile.pantsHex, {}, outLimb);
    sk.position.set(0, 0.0, 0);
    torsoPivot.add(sk);
  }

  // Head assembly (Big spherical 3D cranium + conforming 1024x1024 spherical 2D vector face cap!)
  const rx = (isChild ? 0.30 : profile.archetype === "blue_hoodie_bald" ? 0.325 : 0.315) * profile.headScale;
  const ry = (isChild ? 0.285 : profile.archetype === "blue_hoodie_bald" ? 0.335 : 0.305) * profile.headScale;
  const rz = rx * 0.96;
  const headGroup = new THREE.Group();
  headGroup.position.set(0, torsoH + 0.08 + ry * 0.86, 0.01);
  torsoPivot.add(headGroup);

  const skinMatRef = createToiToonMaterial(profile.skinHex, { isSkin: true, shadowTint: profile.skinShadowHex });
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 48, 36), skinMatRef);
  headMesh.scale.set(rx, ry, rz);
  headMesh.castShadow = true;
  headMesh.receiveShadow = false;
  headGroup.add(headMesh);
  attachToiInvertedHullOutline(headMesh, { thickness: 0.028, minDistScale: 0.72, maxDistScale: 1.75 });

  // Conforming 3D curved spherical front face decal (TRUE 24/30/60 FPS crisp vector expressions!)
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = FACE_W;
  faceCanvas.height = FACE_H;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const faceCap = new THREE.Mesh(buildFaceCapGeometry(rx, ry, rz), faceMat);
  faceCap.name = "toiFaceCap";
  faceCap.userData.noDepthFX = true;
  headGroup.add(faceCap);

  // Ears, earrings, glasses, sunglasses, hair!
  if (profile.bigEars || profile.earrings) {
    for (const sx of [-1, 1]) {
      const ear = makeToiMesh(new THREE.SphereGeometry(profile.bigEars ? 0.095 : 0.045, 12, 10), profile.skinHex, { isSkin: true, shadowTint: profile.skinShadowHex }, { thickness: 0.008 });
      ear.scale.set(0.7, 1.0, 0.55);
      ear.position.set(sx * (rx + (profile.bigEars ? 0.03 : -0.01)), -0.02, 0.0);
      headGroup.add(ear);
      if (profile.earrings) {
        const drop = makeToiMesh(new THREE.SphereGeometry(0.024, 8, 8), 0xf2b82e, {}, { thickness: 0.004 });
        drop.position.set(sx * (rx + 0.012), -0.085, 0.01);
        headGroup.add(drop);
      }
    }
  }
  if (profile.glasses || profile.sunglasses) {
    const gg = new THREE.Group();
    const gCol = profile.sunglasses ? 0x161224 : 0x2a1f4d;
    for (const sx of [-1, 1]) {
      const rim = makeToiMesh(new THREE.TorusGeometry(0.072, 0.012, 8, 18), gCol, {}, { thickness: 0.003 });
      rim.position.set(sx * 0.11, -0.02, rz + 0.016);
      gg.add(rim);
      if (profile.sunglasses) {
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 16), new THREE.MeshBasicMaterial({ color: 0x161224 }));
        lens.position.set(sx * 0.11, -0.02, rz + 0.015);
        lens.userData.noDepthFX = true;
        gg.add(lens);
      }
    }
    const bridge = makeToiMesh(new THREE.BoxGeometry(0.08, 0.014, 0.014), gCol, {}, { thickness: 0.002 });
    bridge.position.set(0, -0.02, rz + 0.018);
    gg.add(bridge);
    headGroup.add(gg);
  }
  buildHair3D(headGroup, profile, rx, ry, rz);

  // Articulated 3D Arms (upper arm -> elbow pivot -> forearm -> 3D hand + propSocket)
  const buildArm = (sideSign) => {
    const shX = sideSign * (torsoW * 0.5 + (profile.muscular ? 0.045 : 0.025));
    const shY = torsoH - (isChild ? 0.04 : 0.06);
    const l1 = (isChild ? 0.13 : 0.23) * (isChild ? 1.0 : sc);
    const l2 = (isChild ? 0.12 : 0.22) * (isChild ? 1.0 : sc);
    const radU = isChild ? 0.044 : profile.muscular ? 0.078 : 0.056;
    const radF = isChild ? 0.039 : profile.muscular ? 0.066 : 0.050;
    const armCol = profile.tankTop ? profile.skinHex : profile.shirtHex;
    const armOpts = profile.tankTop ? { isSkin: true, shadowTint: profile.skinShadowHex } : {};

    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(shX, shY, 0);
    torsoPivot.add(shoulderPivot);

    const upperMesh = makeToiMesh(new THREE.CapsuleGeometry(radU, l1 * 0.65, 6, 12), armCol, armOpts, outLimb);
    upperMesh.position.set(0, -l1 * 0.5, 0);
    shoulderPivot.add(upperMesh);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -l1, 0);
    shoulderPivot.add(elbowPivot);

    const foreMesh = makeToiMesh(new THREE.CapsuleGeometry(radF, l2 * 0.62, 6, 12), armCol, armOpts, outLimb);
    foreMesh.position.set(0, -l2 * 0.5, 0);
    elbowPivot.add(foreMesh);

    if (profile.hoodie) {
      const cuff = makeToiMesh(new THREE.CylinderGeometry(radF * 1.06, radF * 1.04, 0.045, 10), 0x07398a, {}, { thickness: 0.004 });
      cuff.position.set(0, -l2 * 0.84, 0);
      elbowPivot.add(cuff);
    }

    const hand = buildHand3D(skinMatRef, { thickness: 0.006 }, sideSign, isChild ? 1.05 : 1.28);
    hand.group.position.set(0, -l2 * 0.94, 0);
    elbowPivot.add(hand.group);

    return { sideSign, shX, shY, l1, l2, shoulderPivot, elbowPivot, hand };
  };

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // Articulated 3D Legs (hip -> thigh -> knee pivot -> shin -> stylized 3D shoe/slide)
  const buildLeg = (sideSign) => {
    const lx = sideSign * (torsoW * 0.25);
    const l1 = legLen * 0.52;
    const l2 = legLen * 0.48;
    const radT = isChild ? 0.056 : 0.068;
    const radS = isChild ? 0.048 : 0.058;

    const hipPivot = new THREE.Group();
    hipPivot.position.set(lx, 0, 0);
    pelvis.add(hipPivot);

    const thigh = makeToiMesh(new THREE.CapsuleGeometry(radT, l1 * 0.55, 6, 10), profile.pantsHex, {}, outLimb);
    thigh.position.set(0, -l1 * 0.5, 0);
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -l1, 0);
    hipPivot.add(kneePivot);

    const shin = makeToiMesh(new THREE.CapsuleGeometry(radS, l2 * 0.55, 6, 10), profile.pantsHex, {}, outLimb);
    shin.position.set(0, -l2 * 0.5, 0);
    kneePivot.add(shin);

    const footPivot = new THREE.Group();
    footPivot.position.set(0, -l2, 0);
    const shoeCol = profile.bareFeet ? profile.skinHex : profile.shoeHex;
    const shoe = makeToiMesh(RBOX(isChild ? 0.11 : 0.13, isChild ? 0.075 : 0.09, isChild ? 0.16 : 0.21, 0.03), shoeCol, profile.bareFeet ? { isSkin: true } : {}, { thickness: 0.007 });
    shoe.position.set(0, -0.028, 0.04);
    footPivot.add(shoe);
    if (!profile.bareFeet) {
      const sole = makeToiMesh(RBOX(isChild ? 0.115 : 0.136, 0.028, isChild ? 0.168 : 0.218, 0.01), profile.shoeSoleHex || 0xeef4fc, {}, { thickness: 0.004 });
      sole.position.set(0, -0.068, 0.04);
      footPivot.add(sole);
    }
    kneePivot.add(footPivot);

    return { sideSign, lx, l1, l2, hipPivot, kneePivot, footPivot };
  };

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Golden power aura shell (for NaruTOI awakening beats!)
  const auraShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.0, side: THREE.BackSide, depthWrite: false })
  );
  auraShell.position.set(0, hipYBase + torsoH * 0.85, 0);
  auraShell.visible = false;
  auraShell.userData.noDepthFX = true;
  body.add(auraShell);

  // Face rendering cache (updates smoothly EVERY frame whenever anything changes!)
  let lastFaceKey = "";
  const updateFace = (opts = {}) => {
    const k = `${opts.emotion || ""}|${opts.prevEmotion || ""}|${Math.round((opts.emoBlend ?? 1) * 20)}|${Math.round((opts.mouthOpen || 0) * 16)}|${Math.round((opts.mouthWidth || 1) * 10)}|${Math.round((opts.blinkFrac || 0) * 12)}|${Math.round((opts.lookX || 0) * 8)}|${Math.round((opts.lookY || 0) * 8)}|${opts.mudFace ? 1 : 0}`;
    if (k === lastFaceKey) return;
    lastFaceKey = k;
    drawFaceDecal(faceCtx, profile, opts);
    faceTex.needsUpdate = true;
  };
  updateFace({ emotion: "binh_thuong" });

  // Screen-space QA rig probe calculator (compatible with qa_validator_25d.js!)
  const updateRigProbe = () => {
    const headWP = new THREE.Vector3();
    headGroup.getWorldPosition(headWP);
    const toLocal2D = (obj) => {
      const wp = new THREE.Vector3();
      obj.getWorldPosition(wp);
      return wp.sub(headWP);
    };
    const mkArm = (arm) => {
      const s = toLocal2D(arm.shoulderPivot);
      const e = toLocal2D(arm.elbowPivot);
      const h = toLocal2D(arm.hand.group);
      return { sx: s.x, sy: -s.y, ex: e.x, ey: -e.y, hx: h.x, hy: -h.y };
    };
    ch.lastRigProbe = {
      R: rx * 0.95,
      headCX: 0,
      headCY: 0,
      handOverHead: Boolean(ch.lastPoseOpts?.handOverHead),
      front: mkArm(armR),
      back: mkArm(armL),
    };
  };

  const ch = {
    name,
    isToi3D: true,
    isTrue3D: true,
    profile,
    st: {
      archetype: profile.archetype,
      height: profile.height,
      isChild: profile.isChild,
      muscular: profile.muscular,
    },
    seed,
    root,
    body,
    pelvis,
    torso: torsoPivot,
    torsoPivot,
    headGroup,
    headMesh,
    faceCap,
    armL,
    armR,
    legL,
    legR,
    hipYBase,
    torsoH,
    torsoW,
    auraShell,
    contactAO,
    visualStyle: "stickman_25d",
    lastPoseOpts: {
      pose: "idle",
      emotion: "binh_thuong",
      prevEmotion: "binh_thuong",
      emoBlend: 1.0,
      mouthOpen: 0,
      mouthWidth: 1.0,
      blinkFrac: 0,
      lookX: 0,
      lookY: 0,
      t: 0,
      u: 0,
      frozen: false,
      goldenAura: false,
      mudFace: false,
      handOverHead: false,
    },
    lastRigProbe: null,
    setVisualStyle(mode) {
      ch.visualStyle = mode || "stickman_25d";
    },
    setStasisAura({ frozen = false }) {
      ch.lastPoseOpts.frozen = Boolean(frozen);
    },
    setPropVisible(side, propName, visible) {
      const arm = side === "L" ? armL : armR;
      Object.entries(arm.hand.props).forEach(([k, obj]) => {
        obj.visible = Boolean(visible && k === propName);
      });
    },
    clearProps() {
      Object.values(armL.hand.props).forEach((o) => { o.visible = false; });
      Object.values(armR.hand.props).forEach((o) => { o.visible = false; });
    },
    updateFace,
    updateRigProbe,
    aimArmIK(side, targetLocalToTorso, bendHint) {
      const arm = side === "L" ? armL : armR;
      const sh = arm.shoulderPivot.position;
      const ik = solveIK3D(sh, targetLocalToTorso, arm.l1, arm.l2, bendHint);
      const uVec = ik.elbow.clone().sub(sh);
      aimBoneNegY(arm.shoulderPivot, uVec);
      const invSh = arm.shoulderPivot.quaternion.clone().invert();
      const fVec = ik.wrist.clone().sub(ik.elbow).applyQuaternion(invSh);
      aimBoneNegY(arm.elbowPivot, fVec);
    },
    updateViewForCamera() {
      // True 3D rig rotates naturally in full 360° — no flat billboard swapping required!
    },
    _redrawIfNeeded() {
      updateFace(ch.lastPoseOpts);
    },
  };

  return ch;
}
