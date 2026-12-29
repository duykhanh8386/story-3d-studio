// Module 1 — TOI-Style 2.5D/3D Stylized Toon Character Rig + 2D Sprite Face System (v3.0.0)
// Matches reference channel TOI (irlvsHaVVl4 / Ảnh 2):
//  - True 3D rounded capsule/sphere geometry rotating cleanly 360° in space (front, 3/4, profile & back!)
//  - Deep Indigo Inverted-Hull Outlines (#241B4B, NEVER pure black #000000)
//  - 2-Step TOI Cel-Shader with cool lavender-indigo shadows & warm window Fresnel Rim Light (#FFF2D6)
//  - Big 3D white head with pear-cheeked child variant + front-hemisphere 1024x1024 2D Sprite Face Texture
//    driven by structured FACE_STATE_TABLE (eyes / brows / mouth / blush)
//  - Ball-jointed capsule limbs with indigo outline rings & chunky 3D white cartoon hands
//  - Rule #0 Signature Protagonist: spiky anime golden-blonde 3D hair + muscular white arms + blue muscle tank!
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clamp01, lerp, smoothstep, snappyOvershoot, anticipationCurve, charHashSeed, computeIdleLayer } from "./toi_animation.js";

export const TOI_OUTLINE_HEX = 0x241b4b;
export const TOI_OUTLINE_CSS = "#241b4b";

// Structured 2D Sprite Face State Table (swapped instantaneously on UV texture!)
export const FACE_STATE_TABLE = {
  binh_thuong: { eyes: "normal", brows: "neutral", mouth: "smile", blush: 0.45 },
  cuoi: { eyes: "happy", brows: "neutral", mouth: "smile_wide", blush: 0.65 },
  gian: { eyes: "squint", brows: "angry", mouth: "sad_grit", blush: 0.25 },
  ngac_nhien: { eyes: "wide", brows: "raised_one", mouth: "o_shock", blush: 0.50 },
  lo: { eyes: "wide", brows: "worried", mouth: "sad", blush: 0.35 },
  khoc: { eyes: "crying", brows: "worried", mouth: "sad", blush: 0.55 },
};

const SIDE_ARCHETYPE_RE = /cho|cun|dog|puppy|meo|cat|vit|duck|xe do|xe xanh|xe dua|red car|blue car|thuy quai|quai vat bien|kraken|thuyen|tau nho|boat|ao vang|toc xoan|curly|dau gau|bully|ao tim|ao xanh la|ban nu|tai nghe|headphone|me\b|ba\b|grandma|co giao|bo\b|cha\b|cuop|trom|trum|mafia|giam doc|ceo|tong tai|vest|hai tac|cuop bien|pirate|thuy thu|sailor|bac si|khoa hoc|doctor|canh sat|bao ve|police|em be|toddler|be gai|be trai|chi\b|braid|toc tet/;
const HERO_EXPLICIT_RE = /nhan vat chinh|main hero|\bmain\b|co bap|toc vang gai|ao ba lo|spiky|muscle|muscular/;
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

function resolveToiOutfit(name, roleType = "", isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleType);
  const combo = `${k} ${r}`;

  const isToddler = combo.includes("em be") || combo.includes("toddler") || combo.includes("baby") || k === "be" || combo.includes("be trai") || combo.includes("be gai");
  const isHero = !isToddler && !combo.includes("hoodie") && (
    HERO_EXPLICIT_RE.test(combo)
    || isPrimaryHero
    || (!SIDE_ARCHETYPE_RE.test(combo) && (r.includes("dau trang") || r.includes("stickman") || r.includes("ban nam") || r.includes("ao xanh") || HERO_NAME_KEYS.has(k)))
  );

  if (isHero) {
    // Rule #0 Consistent Signature Protagonist (3D spiky golden-blonde hair + sculpted muscular white arms + royal-blue tank!)
    return {
      archetype: "hero_muscle",
      hairStyle: "spiky_blonde_hero",
      hair: 0xffd43b, hairShade: 0xe59a1a,
      shirt: 0x0b6ef6, shirtTrim: 0x45dcff,
      pants: 0x161d38, shoe: 0xf8fafc, shoeAcc: 0x241b4b,
      headScale: 1.0, height: 1.0, isChild: false, muscular: true,
    };
  }
  if (isToddler) {
    const isGirl = combo.includes("gai") || k.includes("na") || k.includes("bé na") || k.includes("miu") || k.includes("hoa");
    return {
      archetype: "toddler",
      hairStyle: isGirl ? "twin_pigtails" : "baby_tuft",
      hair: isGirl ? 0x3a2440 : 0xa66530,
      shirt: isGirl ? 0x6b2f6c : 0xb2d46e,
      shirtTrim: isGirl ? 0xf5c842 : 0xe9cf74,
      pants: isGirl ? 0x6b2f6c : 0x7c5432,
      shoe: isGirl ? 0xf5c842 : 0xf4ece1,
      headScale: 1.24, height: 0.62, isChild: true, muscular: false,
      clips: isGirl,
    };
  }
  if (/\b(toc tet|braid|chi|co)\b/.test(combo) || k === "mai" || k === "lan") {
    return {
      archetype: "braided_woman",
      hairStyle: "orange_braid",
      hair: 0xd95f18,
      shirt: 0x1f6e4a, shirtTrim: 0xe58a4f,
      pants: 0x1f6e4a, shoe: 0x5d3a24,
      dress: true, headScale: 0.96, height: 1.04, isChild: false, muscular: false,
    };
  }
  if (/\b(me|ba|mom|mother|grandma)\b/.test(combo)) {
    return {
      archetype: "mom_cardigan",
      hairStyle: "top_bun",
      hair: 0x7a4326,
      shirt: 0xe85a3c, shirtInner: 0x243456, shirtTrim: 0xf4a261,
      pants: 0x2d3a5c, shoe: 0x5c3624,
      earrings: true, headScale: 0.96, height: 1.04, isChild: false, muscular: false,
    };
  }
  if (combo.includes("dau gau") || combo.includes("bully") || k === "hung" || k === "tuan") {
    return {
      archetype: "bully",
      hairStyle: "bowl_brown",
      hair: 0x4d3020,
      shirt: 0xc22b2b, shirtStripe: 0xf4e8c9, shirtTrim: 0x7f1d1d,
      pants: 0x25283a, shoe: 0x991b1b,
      headScale: 1.02, height: 1.05, isChild: false, muscular: false,
    };
  }
  if (combo.includes("ban nu") || combo.includes("nu") || k === "linh" || k === "hoa") {
    return {
      archetype: "girl_beanie",
      hairStyle: "bob_dark",
      hair: 0x2a243d,
      shirt: 0xe8487c, shirtInner: 0xfef08a, shirtTrim: 0xbe185d,
      pants: 0x3b3d54, shoe: 0xbe123c,
      beanie: true, headScale: 1.0, height: 0.95, isChild: false, muscular: false,
    };
  }
  if (combo.includes("trum") || combo.includes("mafia") || combo.includes("ceo") || combo.includes("khanh") || combo.includes("vest")) {
    return {
      archetype: "villain_suit",
      hairStyle: "slick_dark",
      hair: 0x221b33,
      shirt: 0x2c2944, shirtInner: 0xf8fafc, shirtTrim: 0xe11d48,
      pants: 0x1b182e, shoe: 0x161224,
      headScale: 0.98, height: 1.06, isChild: false, muscular: false,
    };
  }
  if (/\b(bo|cha|dad)\b/.test(combo)) {
    return {
      archetype: "dad",
      hairStyle: "short_dark",
      hair: 0x3a3242,
      shirt: 0x4b6a88, shirtTrim: 0x1f6e4a,
      pants: 0x253042, shoe: 0x3d2e24,
      headScale: 0.98, height: 1.08, isChild: false, muscular: false,
    };
  }
  // Distinct colorful hoodie default for any other character
  const palettes = [
    { shirt: 0x0ea5e9, hair: 0x2e233b },
    { shirt: 0xf59e0b, hair: 0x3c2718 },
    { shirt: 0x8b5cf6, hair: 0x231b35 },
    { shirt: 0x10b981, hair: 0x4a2e1f },
  ];
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  const p = palettes[Math.abs(h) % palettes.length];
  return {
    archetype: "hoodie",
    hairStyle: "short_dark",
    hair: p.hair,
    shirt: p.shirt, shirtTrim: 0xf8fafc,
    pants: 0x262e48, shoe: 0xf8fafc,
    headScale: 1.0, height: 0.98, isChild: false, muscular: false,
  };
}

// --- Shared 2-Step TOI Cel-Shade Gradient Ramp ---
let SHARED_TOI_RAMP = null;
function getToiToonRamp() {
  if (SHARED_TOI_RAMP) return SHARED_TOI_RAMP;
  const data = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    // Crisp 2-step cel ramp: cool shadow band (0.58) + clean sunlit lit band (1.00) with narrow anti-aliased transition
    const v = t < 0.34 ? 0.58 : t < 0.42 ? lerp(0.58, 1.0, smoothstep(0.34, 0.42, t)) : 1.0;
    data[i] = Math.round(clamp01(v) * 255);
  }
  const tex = new THREE.DataTexture(data, 256, 1, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  SHARED_TOI_RAMP = tex;
  return tex;
}

// Custom TOI 2-Step Cel-Shader Material: cool lavender shadow tint + warm #FFF2D6 Fresnel Rim Light!
function makeToiCelMat(colorHex, opts = {}, uniforms = null) {
  const mat = new THREE.MeshToonMaterial({
    color: colorHex,
    map: opts.map || null,
    gradientMap: getToiToonRamp(),
  });
  const shadowTint = new THREE.Color(opts.shadowTint ?? 0x625a94);
  const shadowAmt = opts.shadowAmt ?? 0.34;
  const rimCol = uniforms ? uniforms.uRimColor : { value: new THREE.Color(0xfff2d6) };
  const rimStr = uniforms ? uniforms.uRimStrength : { value: 0.34 };
  const frostMix = uniforms ? uniforms.uFrostMix : { value: 0.0 };

  mat.customProgramCacheKey = () => `toi_cel_v300_${shadowTint.getHexString()}_${Math.round(shadowAmt * 100)}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTint };
    shader.uniforms.uShadowAmt = { value: shadowAmt };
    shader.uniforms.uRimColor = rimCol;
    shader.uniforms.uRimStrength = rimStr;
    shader.uniforms.uFrostMix = frostMix;
    shader.fragmentShader =
      `uniform vec3 uShadowTint;\nuniform float uShadowAmt;\nuniform vec3 uRimColor;\nuniform float uRimStrength;\nuniform float uFrostMix;\n` +
      shader.fragmentShader.replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        `vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
{
  vec3 _tn = normalize( normal );
  vec3 _tv = normalize( vViewPosition );
  float _tlum = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float _tsh = clamp( 1.0 - _tlum * 1.45, 0.0, 1.0 );
  outgoingLight = mix( outgoingLight, diffuseColor.rgb * uShadowTint * 1.18, _tsh * uShadowAmt );
  float _tfres = pow( 1.0 - clamp( dot( _tn, _tv ), 0.0, 1.0 ), 2.6 );
  float _tmask = smoothstep( -0.25, 0.65, _tn.y + _tn.x * 0.35 );
  outgoingLight += uRimColor * _tfres * _tmask * uRimStrength;
  if ( uFrostMix > 0.001 ) {
    outgoingLight = mix( outgoingLight, diffuseColor.rgb * vec3( 0.72, 0.90, 1.0 ), uFrostMix * 0.75 );
    outgoingLight += vec3( 0.4, 0.85, 1.0 ) * _tfres * uFrostMix * 0.9;
  }
}`
      );
  };
  return mat;
}

// Smooth-normal extruded BackSide Inverted-Hull outline (#241B4B Deep Indigo — NEVER #000000!)
function makeToiOutlineGeo(baseGeo, thickness = 0.015) {
  const key = `toi_out_${Math.round(thickness * 10000)}`;
  if (!baseGeo.userData._toiOut) baseGeo.userData._toiOut = {};
  if (baseGeo.userData._toiOut[key]) return baseGeo.userData._toiOut[key];

  const geo = baseGeo.clone();
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const acc = new Map();
  for (let i = 0; i < pos.count; i++) {
    const gk = `${Math.round(pos.getX(i) * 5000)}_${Math.round(pos.getY(i) * 5000)}_${Math.round(pos.getZ(i) * 5000)}`;
    let e = acc.get(gk);
    if (!e) { e = [0, 0, 0]; acc.set(gk, e); }
    e[0] += norm.getX(i);
    e[1] += norm.getY(i);
    e[2] += norm.getZ(i);
  }
  for (const e of acc.values()) {
    const len = Math.hypot(e[0], e[1], e[2]) || 1;
    e[0] /= len; e[1] /= len; e[2] /= len;
  }
  for (let i = 0; i < pos.count; i++) {
    const gk = `${Math.round(pos.getX(i) * 5000)}_${Math.round(pos.getY(i) * 5000)}_${Math.round(pos.getZ(i) * 5000)}`;
    const sn = acc.get(gk);
    pos.setXYZ(i, pos.getX(i) + sn[0] * thickness, pos.getY(i) + sn[1] * thickness, pos.getZ(i) + sn[2] * thickness);
  }
  pos.needsUpdate = true;
  baseGeo.userData._toiOut[key] = geo;
  return geo;
}

// Soft warm-indigo AO contact shadow disc pinned at character's feet
let SHARED_TOI_AO_DISC = null;
function getToiContactAO() {
  if (SHARED_TOI_AO_DISC) return SHARED_TOI_AO_DISC;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0.0, "rgba(36, 27, 75, 0.44)");
  g.addColorStop(0.5, "rgba(36, 27, 75, 0.18)");
  g.addColorStop(1.0, "rgba(36, 27, 75, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  SHARED_TOI_AO_DISC = new THREE.CanvasTexture(c);
  return SHARED_TOI_AO_DISC;
}

// --- 1024×512 Equirectangular Front-Hemisphere 2D Sprite Face Texture ---
// With headMesh.rotation.y = -Math.PI / 2, canvas center (x=512, y=256) sits dead-center on +Z (FRONT)
// while the back hemisphere (x < 256 or x > 768) stays pure #FFFFFF (zero bleed on back views!).
function drawToiFaceSprite(ctx, W, H, state) {
  const {
    eyes = "normal",
    brows = "neutral",
    mouth = "smile",
    blush = 0.5,
    blink = false,
    mouthOpen = 0,
    lookX = 0,
    lookY = 0,
    isChild = false,
    tears = false,
  } = state;

  // Pure white porcelain cartoon skin fill + subtle cool lavender lower-chin shade band
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const cg = ctx.createLinearGradient(0, H * 0.58, 0, H);
  cg.addColorStop(0, "rgba(205, 198, 232, 0.0)");
  cg.addColorStop(0.55, "rgba(205, 198, 232, 0.24)");
  cg.addColorStop(1, "rgba(182, 174, 218, 0.46)");
  ctx.fillStyle = cg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * (isChild ? 0.56 : 0.51);
  const eyeDX = isChild ? 56 : 48;
  const eyeY = cy - (isChild ? 6 : 12);
  const gx = clamp01(lookX * 0.5 + 0.5) * 14 - 7;
  const gy = clamp01(lookY * 0.5 + 0.5) * 8 - 4;

  // Soft rosy oval blush cheeks (#F9A8B8 — signature TOI warmth!)
  if (blush > 0.05) {
    ctx.save();
    for (const side of [-1, 1]) {
      const bx = cx + side * (eyeDX + 26);
      const by = eyeY + (isChild ? 34 : 30);
      const bg = ctx.createRadialGradient(bx, by, 4, bx, by, isChild ? 30 : 24);
      bg.addColorStop(0, `rgba(249, 148, 170, ${(blush * 0.72).toFixed(2)})`);
      bg.addColorStop(1, "rgba(249, 148, 170, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, by, isChild ? 30 : 24, isChild ? 18 : 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Cute Indigo Eyes (#241B4B with crisp dual white catchlights!)
  ctx.strokeStyle = TOI_OUTLINE_CSS;
  ctx.fillStyle = TOI_OUTLINE_CSS;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    const ex = cx + side * eyeDX + gx * 0.6;
    const ey = eyeY + gy * 0.4;
    if (blink || eyes === "happy") {
      ctx.lineWidth = 10;
      ctx.beginPath();
      if (eyes === "happy" && !blink) {
        ctx.arc(ex, ey + 6, 17, Math.PI * 1.15, Math.PI * 1.85);
      } else {
        ctx.moveTo(ex - 16, ey + 2);
        ctx.quadraticCurveTo(ex, ey + 10, ex + 16, ey + 2);
      }
      ctx.stroke();
    } else if (eyes === "squint") {
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 17, 13, side * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 4, ey - 2, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = TOI_OUTLINE_CSS;
    } else {
      const rx = eyes === "wide" ? 19 : isChild ? 17 : 15;
      const ry = eyes === "wide" ? 25 : isChild ? 23 : 21;
      ctx.fillStyle = TOI_OUTLINE_CSS;
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Indigo iris tint at bottom
      ctx.fillStyle = "#4b388f";
      ctx.beginPath();
      ctx.ellipse(ex, ey + ry * 0.25, rx * 0.66, ry * 0.50, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dual crisp white anime catchlights
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - rx * 0.30, ey - ry * 0.32, isChild ? 7.2 : 6.2, 0, Math.PI * 2);
      ctx.arc(ex + rx * 0.28, ey + ry * 0.28, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (tears || eyes === "crying") {
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.ellipse(ex + side * 6, ey + 26, 7, 12, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Expressive Tapered Eyebrows
  ctx.strokeStyle = TOI_OUTLINE_CSS;
  ctx.lineWidth = isChild ? 7.5 : 8.5;
  for (const side of [-1, 1]) {
    const bx = cx + side * eyeDX;
    const by = eyeY - (eyes === "wide" ? 42 : 34);
    ctx.beginPath();
    if (brows === "angry") {
      ctx.moveTo(bx - side * 16, by - 4);
      ctx.lineTo(bx + side * 16, by + 10);
    } else if (brows === "worried") {
      ctx.moveTo(bx - side * 16, by + 9);
      ctx.quadraticCurveTo(bx, by - 3, bx + side * 16, by - 7);
    } else if (brows === "raised_one") {
      const lift = side === 1 ? -10 : -2;
      ctx.moveTo(bx - 14, by + lift + 4);
      ctx.quadraticCurveTo(bx, by + lift - 7, bx + 14, by + lift + 4);
    } else {
      ctx.moveTo(bx - 14, by + 2);
      ctx.quadraticCurveTo(bx, by - 5, bx + 14, by + 2);
    }
    ctx.stroke();
  }

  // Crisp Discrete Mouth Viseme
  const my = eyeY + (isChild ? 44 : 46);
  const openAmt = clamp01(mouthOpen);
  ctx.strokeStyle = TOI_OUTLINE_CSS;
  ctx.fillStyle = TOI_OUTLINE_CSS;
  ctx.lineWidth = 7.5;
  if (openAmt > 0.16 || mouth === "open_talk" || mouth === "aa" || mouth === "o_shock") {
    const mw = mouth === "o_shock" ? 13 : 16 + openAmt * 10;
    const mh = mouth === "o_shock" ? 17 : 10 + openAmt * 16;
    ctx.beginPath();
    ctx.ellipse(cx, my + 2, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f07c9e";
    ctx.beginPath();
    ctx.ellipse(cx, my + mh * 0.42, mw * 0.56, mh * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouth === "smile_wide") {
    ctx.beginPath();
    ctx.arc(cx, my - 6, 22, 0.22, Math.PI - 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f07c9e";
    ctx.beginPath();
    ctx.ellipse(cx, my + 7, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouth === "sad" || mouth === "sad_grit") {
    ctx.beginPath();
    ctx.moveTo(cx - 14, my + 8);
    ctx.quadraticCurveTo(cx, my - 4, cx + 14, my + 8);
    ctx.stroke();
  } else {
    // Gentle warm TOI smile with subtle corner dimples
    ctx.beginPath();
    ctx.moveTo(cx - 17, my - 2);
    ctx.quadraticCurveTo(cx, my + 13, cx + 17, my - 2);
    ctx.stroke();
  }
}

export function createToiCharacter3D(name, roleType = "", isPrimaryHero = false) {
  const st = resolveToiOutfit(name, roleType, isPrimaryHero);
  const seed = charHashSeed(name);
  const root = new THREE.Group();
  root.name = `toi_char_${name}`;

  const uniforms = {
    uRimColor: { value: new THREE.Color(0xfff2d6) },
    uRimStrength: { value: 0.36 },
    uFrostMix: { value: 0.0 },
  };

  const outlineMat = new THREE.MeshBasicMaterial({ color: TOI_OUTLINE_HEX, side: THREE.BackSide });
  const skinMat = makeToiCelMat(0xffffff, { shadowTint: 0xc9c3ea, shadowAmt: 0.42 }, uniforms);
  const shirtMat = makeToiCelMat(st.shirt, { shadowTint: 0x5c548c, shadowAmt: 0.36 }, uniforms);
  const trimMat = makeToiCelMat(st.shirtTrim || st.shirt, { shadowTint: 0x504980, shadowAmt: 0.32 }, uniforms);
  const pantsMat = makeToiCelMat(st.pants, { shadowTint: 0x3b3666, shadowAmt: 0.34 }, uniforms);
  const shoeMat = makeToiCelMat(st.shoe, { shadowTint: 0x867fb3, shadowAmt: 0.28 }, uniforms);
  const hairMat = makeToiCelMat(st.hair, { shadowTint: st.hairShade || 0x5a4c78, shadowAmt: 0.34 }, uniforms);
  const goldMat = makeToiCelMat(0xf5c842, { shadowTint: 0xae7220, shadowAmt: 0.28 }, uniforms);

  const outlineMeshes = [];
  const addOutlined = (parent, geo, mat, thick = 0.015) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (thick > 0) {
      const out = new THREE.Mesh(makeToiOutlineGeo(geo, thick), outlineMat);
      mesh.add(out);
      outlineMeshes.push(out);
    }
    parent.add(mesh);
    return mesh;
  };

  // Grounded AO Contact Shadow disc directly on floor y=0.004
  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: getToiContactAO(), transparent: true, depthWrite: false })
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.004;
  contactAO.userData.noDepthFX = true;
  root.add(contactAO);

  const body = new THREE.Group();
  const baseScale = [st.height, st.height, st.height];
  body.scale.set(...baseScale);
  root.add(body);

  // Pelvis pivot
  const pelvis = new THREE.Group();
  pelvis.position.set(0, st.isChild ? 0.42 : 0.62, 0);
  body.add(pelvis);

  // Rounded capsule legs + indigo ball-joint outline rings + chunky sneakers
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * (st.isChild ? 0.13 : 0.125), 0.0, 0);
    const thigh = addOutlined(hip, new THREE.CapsuleGeometry(0.088, st.isChild ? 0.12 : 0.22, 6, 12), pantsMat, 0.014);
    thigh.position.y = st.isChild ? -0.10 : -0.16;

    const knee = new THREE.Group();
    knee.position.y = st.isChild ? -0.20 : -0.31;
    hip.add(knee);

    const shin = addOutlined(knee, new THREE.CapsuleGeometry(0.082, st.isChild ? 0.10 : 0.20, 6, 12), pantsMat, 0.014);
    shin.position.y = st.isChild ? -0.09 : -0.14;

    const shoe = addOutlined(knee, new RoundedBoxGeometry(0.18, 0.11, 0.27, 3, 0.045), shoeMat, 0.013);
    shoe.position.set(0, st.isChild ? -0.17 : -0.27, 0.045);

    pelvis.add(hip);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Upper Torso (capsule/rounded stylized TOI body, dress flare for braided woman, tank abs for hero!)
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  pelvis.add(torso);

  if (st.dress) {
    const skirt = addOutlined(torso, new THREE.CylinderGeometry(0.19, 0.34, 0.62, 18), shirtMat, 0.016);
    skirt.position.y = -0.12;
    const upper = addOutlined(torso, new THREE.CapsuleGeometry(0.20, 0.22, 8, 16), shirtMat, 0.016);
    upper.position.y = 0.22;
    const belt = addOutlined(torso, new THREE.TorusGeometry(0.20, 0.032, 8, 18), trimMat, 0.008);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.12;
  } else if (st.muscular) {
    const upper = addOutlined(torso, new RoundedBoxGeometry(0.42, 0.48, 0.28, 4, 0.11), shirtMat, 0.016);
    upper.position.y = 0.24;
    // Cyan athletic shoulder trim straps + chest pectoral bevels (tucked neatly onto tank shoulders!)
    for (const sx of [-1, 1]) {
      const strap = addOutlined(torso, new THREE.TorusGeometry(0.068, 0.014, 6, 14), trimMat, 0.004);
      strap.position.set(sx * 0.145, 0.43, 0.01);
      strap.rotation.y = Math.PI / 2;
    }
    const trimCollar = addOutlined(torso, new THREE.TorusGeometry(0.135, 0.016, 6, 16), trimMat, 0.004);
    trimCollar.rotation.x = Math.PI / 2;
    trimCollar.position.set(0, 0.455, 0.02);
  } else {
    const bodyW = st.isChild ? 0.36 : 0.39;
    const bodyH = st.isChild ? 0.22 : 0.28;
    const upper = addOutlined(torso, new THREE.CapsuleGeometry(bodyW * 0.52, bodyH, 8, 16), shirtMat, 0.016);
    upper.position.y = st.isChild ? 0.16 : 0.23;

    if (st.shirtInner) {
      const inner = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.09, 0.19, 6, 12),
        makeToiCelMat(st.shirtInner, { shadowTint: 0x454078 }, uniforms)
      );
      inner.position.set(0, 0.24, 0.11);
      torso.add(inner);
    }
    if (st.shirtStripe) {
      for (const sy of [0.16, 0.26, 0.34]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.042, 16), trimMat);
        band.position.y = sy;
        torso.add(band);
      }
    }
  }

  // Ball-jointed Rounded Capsule Arms + Chunky 3D White Hands (with fingers!)
  const makeHandRig = (parent, sx) => {
    const wrist = new THREE.Group();
    wrist.position.y = st.isChild ? -0.17 : -0.25;
    parent.add(wrist);
    const palm = addOutlined(wrist, new THREE.SphereGeometry(0.072, 12, 10), skinMat, 0.012);
    palm.scale.set(0.95, 1.05, 0.72);
    const fingers = [];
    for (let i = 0; i < 3; i++) {
      const base = new THREE.Group();
      base.position.set((i - 1) * 0.038, -0.055, 0.0);
      const seg = addOutlined(base, new THREE.CapsuleGeometry(0.022, 0.052, 4, 8), skinMat, 0.008);
      seg.position.y = -0.035;
      wrist.add(base);
      fingers.push({ base, tip: { rotation: { set: () => {} } } });
    }
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-sx * 0.062, -0.015, 0.02);
    const tSeg = addOutlined(thumbBase, new THREE.CapsuleGeometry(0.022, 0.042, 4, 8), skinMat, 0.008);
    tSeg.position.y = -0.028;
    wrist.add(thumbBase);
    return { wrist, fingers, thumbBase, thumbTip: { rotation: { set: () => {} } } };
  };

  const makeArm = (sx) => {
    const sh = new THREE.Group();
    sh.position.set(sx * (st.muscular ? 0.245 : st.isChild ? 0.205 : 0.215), st.isChild ? 0.25 : 0.36, 0);
    const sleeveOrSkin = st.muscular ? skinMat : shirtMat;
    const armR = st.muscular ? 0.086 : 0.072;

    const upper = addOutlined(sh, new THREE.CapsuleGeometry(armR, st.isChild ? 0.10 : 0.18, 6, 12), sleeveOrSkin, 0.014);
    upper.position.y = st.isChild ? -0.09 : -0.13;

    const elbow = new THREE.Group();
    elbow.position.y = st.isChild ? -0.17 : -0.25;
    sh.add(elbow);

    // Subtle indigo ball-joint outline cuff ring matching TOI animation style
    const jRing = new THREE.Mesh(new THREE.TorusGeometry(armR * 0.78, 0.010, 6, 14), makeToiCelMat(TOI_OUTLINE_HEX, { shadowAmt: 0.0 }, uniforms));
    jRing.rotation.x = Math.PI / 2;
    elbow.add(jRing);

    const fore = addOutlined(elbow, new THREE.CapsuleGeometry(armR * 0.90, st.isChild ? 0.09 : 0.16, 6, 12), st.muscular ? skinMat : shirtMat, 0.013);
    fore.position.y = st.isChild ? -0.08 : -0.12;

    const handRig = makeHandRig(elbow, sx);
    torso.add(sh);
    return { sh, elbow, handRig };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Big Stylized 3D White Head + Front-Hemisphere 2D Sprite Face Texture + 3D Ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, st.isChild ? 0.50 : 0.74, 0);
  torso.add(headGroup);

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 1024;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  drawToiFaceSprite(faceCtx, 1024, 512, { ...FACE_STATE_TABLE.binh_thuong, isChild: st.isChild });
  faceTex.needsUpdate = true;

  const headMat = makeToiCelMat(0xffffff, { map: faceTex, shadowTint: 0xc8c0e6, shadowAmt: 0.36 }, uniforms);
  const headR = 0.285 * st.headScale;
  const headGeo = new THREE.SphereGeometry(headR, 32, 24);
  if (st.isChild) {
    // Pear-shaped chubby toddler cheeks!
    const pos = headGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const puff = py < 0 ? 1.0 + Math.min(0.14, (-py / headR) * 0.16) : 1.0 - Math.min(0.05, (py / headR) * 0.05);
      pos.setX(i, pos.getX(i) * puff * 1.06);
      pos.setZ(i, pos.getZ(i) * puff * 0.98);
    }
    headGeo.computeVertexNormals();
  }
  const headMesh = addOutlined(headGroup, headGeo, headMat, 0.017);
  // Maps equirectangular canvas center (512, 256) strictly onto +Z (character's FRONT face)!
  headMesh.rotation.y = -Math.PI / 2;

  // 3D Rounded Ears (outlined in #241B4B)
  for (const sx of [-1, 1]) {
    const ear = addOutlined(headGroup, new THREE.SphereGeometry(st.isChild ? 0.068 : 0.052, 12, 10), skinMat, 0.012);
    ear.position.set(sx * (headR * 1.01), -0.02, -0.01);
    ear.scale.set(0.55, 0.88, 0.72);
    if (st.earrings) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 14), goldMat);
      ring.position.set(sx * (headR * 1.02), -0.08, 0.0);
      headGroup.add(ring);
    }
  }

  // --- Sculpted 3D Hair Styles (All Outlined in #241B4B!) ---
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  if (st.hairStyle === "spiky_blonde_hero") {
    // Signature Protagonist: Iconic 3D spiky golden-blonde anime hair crown!
    const cap = addOutlined(hairGroup, new THREE.SphereGeometry(headR * 1.03, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat, 0.015);
    cap.position.set(0, 0.03, -0.02);
    const spikes = [
      [0.0, 0.36, 0.06, 0.14, 0.32, 0.25, 0],
      [-0.18, 0.31, 0.04, 0.13, 0.28, 0.15, 0.55],
      [0.18, 0.31, 0.04, 0.13, 0.28, 0.15, -0.55],
      [-0.29, 0.18, 0.0, 0.11, 0.24, 0.0, 1.05],
      [0.29, 0.18, 0.0, 0.11, 0.24, 0.0, -1.05],
      [-0.14, 0.28, -0.18, 0.13, 0.28, -0.65, 0.35],
      [0.14, 0.28, -0.18, 0.13, 0.28, -0.65, -0.35],
      [0.0, 0.32, -0.22, 0.14, 0.30, -0.78, 0],
      [-0.11, 0.21, 0.21, 0.075, 0.16, 2.35, 0.22],
      [0.0, 0.23, 0.24, 0.075, 0.17, 2.38, 0],
      [0.11, 0.21, 0.21, 0.075, 0.16, 2.35, -0.22],
    ];
    for (const [sx, sy, sz, sr, sh, rx, rz] of spikes) {
      const sp = addOutlined(hairGroup, new THREE.ConeGeometry(sr, sh, 7), hairMat, 0.012);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
    }
  } else if (st.hairStyle === "top_bun") {
    const cap = addOutlined(hairGroup, new THREE.SphereGeometry(headR * 1.04, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, 0.015);
    cap.position.set(0, 0.02, -0.02);
    const bun = addOutlined(hairGroup, new THREE.SphereGeometry(0.115, 16, 14), hairMat, 0.014);
    bun.position.set(0, headR * 1.08, -0.08);
    // Soft side bangs framing forehead
    for (const sx of [-1, 1]) {
      const bang = addOutlined(hairGroup, new THREE.SphereGeometry(0.11, 12, 10), hairMat, 0.010);
      bang.scale.set(1.1, 0.55, 0.72);
      bang.position.set(sx * 0.12, 0.17, 0.18);
      bang.rotation.z = sx * -0.45;
    }
  } else if (st.hairStyle === "orange_braid") {
    // Back-view signature segmented 3D braid (Ảnh 2!)
    const cap = addOutlined(hairGroup, new THREE.SphereGeometry(headR * 1.05, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat, 0.015);
    cap.position.set(0, 0.02, -0.02);
    const braid = new THREE.Group();
    braid.position.set(0, -0.06, -headR * 0.94);
    for (let bi = 0; bi < 6; bi++) {
      const r = 0.068 - bi * 0.005;
      const bead = addOutlined(braid, new THREE.SphereGeometry(r, 12, 10), hairMat, 0.010);
      bead.scale.set(0.85, 1.15, 0.75);
      bead.position.set((bi % 2 === 0 ? -0.015 : 0.015), -bi * 0.085, -0.01);
    }
    const tie = addOutlined(braid, new THREE.TorusGeometry(0.04, 0.014, 6, 12), trimMat, 0.005);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, -0.47, -0.01);
    hairGroup.add(braid);
  } else if (st.hairStyle === "twin_pigtails") {
    const cap = addOutlined(hairGroup, new THREE.SphereGeometry(headR * 1.03, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat, 0.015);
    cap.position.set(0, 0.02, -0.02);
    for (const sx of [-1, 1]) {
      const clip = addOutlined(hairGroup, new THREE.SphereGeometry(0.055, 10, 8), goldMat, 0.008);
      clip.position.set(sx * 0.25, 0.22, -0.02);
      const tail = addOutlined(hairGroup, new THREE.CapsuleGeometry(0.078, 0.16, 6, 10), hairMat, 0.013);
      tail.position.set(sx * 0.34, 0.24, -0.04);
      tail.rotation.z = sx * -0.95;
    }
  } else if (st.hairStyle === "baby_tuft") {
    const tuft1 = addOutlined(hairGroup, new THREE.ConeGeometry(0.068, 0.20, 8), hairMat, 0.010);
    tuft1.position.set(0.02, headR + 0.05, 0.04);
    tuft1.rotation.set(0.45, 0, -0.32);
    const tuft2 = addOutlined(hairGroup, new THREE.ConeGeometry(0.055, 0.16, 8), hairMat, 0.010);
    tuft2.position.set(-0.04, headR + 0.03, 0.02);
    tuft2.rotation.set(0.35, 0, 0.45);
  } else {
    // Neat rounded stylized hair dome
    const cap = addOutlined(hairGroup, new THREE.SphereGeometry(headR * 1.045, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat, 0.015);
    cap.position.set(0, 0.03, -0.02);
    if (st.beanie) {
      const hatMat = makeToiCelMat(0x526178, { shadowTint: 0x333c52 }, uniforms);
      const beanie = addOutlined(hairGroup, new THREE.SphereGeometry(headR * 1.07, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hatMat, 0.014);
      beanie.position.set(0, 0.08, -0.01);
      const pom = addOutlined(hairGroup, new THREE.SphereGeometry(0.068, 10, 8), hatMat, 0.010);
      pom.position.set(0, headR * 1.15, -0.02);
    }
  }

  return {
    name,
    isToi3D: true,
    seed,
    st,
    root,
    body,
    pelvis,
    torso,
    headGroup,
    hairGroup,
    armL: armL.sh,
    elbowL: armL.elbow,
    armR: armR.sh,
    elbowR: armR.elbow,
    legL: legL.hip,
    kneeL: legL.knee,
    legR: legR.hip,
    kneeR: legR.knee,
    handRigL: armL.handRig,
    handRigR: armR.handRig,
    faceCtx,
    faceTex,
    contactAO,
    outlineMeshes,
    gfxUniforms: uniforms,
    baseScale,
    lastFaceKey: "",
    setVisualStyle(mode) {
      const showOut = mode !== "roblox_pbr";
      outlineMeshes.forEach((m) => { m.visible = showOut; });
    },
    setStasisAura({ frozen = false }) {
      uniforms.uFrostMix.value = frozen ? 0.65 : 0.0;
    },
  };
}

export function computeToiPoseState(c, opts = {}) {
  const { pose = "idle", u = 0, t = 0, frozen = false, emotion = "binh_thuong", mouthOpen = 0 } = opts;
  const idle = computeIdleLayer(c.seed, t, mouthOpen, pose === "talk" || mouthOpen > 0.08, frozen);
  const pop = anticipationCurve(u, 0.10, 0.40);
  const isChild = Boolean(c.st && c.st.isChild);
  const basePelvisY = isChild ? 0.42 : 0.62;

  const st = {
    pelvisPos: [0, basePelvisY, 0],
    pelvisRot: [0, 0, 0],
    torsoRot: [0, idle.swayYaw, 0],
    headRot: [idle.headBobPitch, idle.headDriftYaw, 0],
    armL: [0.05, 0, -0.18],
    elbowL: [-0.22 + idle.secondaryLagArm, 0, 0],
    armR: [0.05, 0, 0.18],
    elbowR: [-0.22 - idle.secondaryLagArm, 0, 0],
    legL: [0, 0, 0],
    kneeL: [0, 0, 0],
    legR: [0, 0, 0],
    kneeR: [0, 0, 0],
    squash: [idle.breathScaleX, idle.breathScaleY, idle.breathScaleX],
    blink: idle.blink,
  };

  if (pose === "sit" || pose === "sit_floor") {
    st.pelvisPos = [0, isChild ? 0.14 : 0.22, 0];
    st.legL = [-1.45, 0, 0.28]; st.kneeL = [0.18, 0, 0];
    st.legR = [-1.45, 0, -0.28]; st.kneeR = [0.18, 0, 0];
    st.armL = [-0.55, 0, 0.24]; st.elbowL = [-0.85, 0, 0];
    st.armR = [-0.55, 0, -0.24]; st.elbowR = [-0.85, 0, 0];
  } else if (pose === "walk") {
    const s = Math.sin(t * 7.8 + c.seed);
    st.pelvisPos = [0, basePelvisY + Math.abs(s) * 0.045, 0];
    st.torsoRot = [0.08, s * 0.12, 0];
    st.legL = [s * 0.56, 0, 0]; st.kneeL = [Math.max(0, -s * 0.52), 0, 0];
    st.legR = [-s * 0.56, 0, 0]; st.kneeR = [Math.max(0, s * 0.52), 0, 0];
    st.armL = [-s * 0.48, 0, 0.12]; st.elbowL = [-0.36, 0, 0];
    st.armR = [s * 0.48, 0, -0.12]; st.elbowR = [-0.36, 0, 0];
  } else if (pose === "run") {
    const s = Math.sin(t * 13.0 + c.seed);
    st.pelvisPos = [0, basePelvisY + Math.abs(s) * 0.08, 0];
    st.torsoRot = [0.24, s * 0.18, 0];
    st.legL = [s * 0.85, 0, 0]; st.kneeL = [Math.max(0, -s * 0.85) + 0.15, 0, 0];
    st.legR = [-s * 0.85, 0, 0]; st.kneeR = [Math.max(0, s * 0.85) + 0.15, 0, 0];
    st.armL = [-s * 0.82, 0, 0.18]; st.elbowL = [-1.05, 0, 0];
    st.armR = [s * 0.82, 0, -0.18]; st.elbowR = [-1.05, 0, 0];
  } else if (pose === "slip_trash") {
    if (u < 0.20) {
      const k = clamp01(u / 0.20);
      const e = k * k;
      st.pelvisPos = [0, basePelvisY + 0.06 * e, 0];
      st.pelvisRot = [0, 0, 0.82 * e]; // feet kick UP toward right (+X)!
      st.armL = [-1.6, 0, 0.85]; st.armR = [-1.8, 0, -0.75];
      st.legL = [-0.45 * e, 0, -0.25]; st.legR = [-0.75 * e, 0, -0.35];
    } else if (u < 0.46) {
      const k = clamp01((u - 0.20) / 0.26);
      st.pelvisPos = [0, lerp(basePelvisY, 0.36, k), 0];
      st.pelvisRot = [0, 0, lerp(0.82, -1.36, smoothstep(0, 1, k))]; // whip head-first into trash can!
      st.armL = [-1.2, 0, 0.55]; st.armR = [-1.4, 0, -0.45];
      st.legL = [0.25, 0, 0]; st.legR = [0.1, 0, 0];
    } else {
      const post = clamp01((u - 0.46) / 0.54);
      const bounce = Math.exp(-post * 5.0) * Math.sin(post * 24) * 0.14;
      st.pelvisPos = [0, 0.24, 0];
      st.pelvisRot = [0, 0, -1.44 + bounce];
      st.armL = [-0.6, 0, 0.6]; st.armR = [-0.9, 0, -0.6];
      st.legL = [0.3, 0, 0.1]; st.legR = [-0.25, 0, -0.1];
    }
  } else if (pose === "fall") {
    const k = snappyOvershoot(clamp01(u * 2.0));
    st.pelvisPos = [0, lerp(basePelvisY, 0.22, clamp01(k)), 0];
    st.pelvisRot = [-1.42 * clamp01(k), 0, 0];
    st.armL = [-1.9, 0, 0.6]; st.armR = [-1.9, 0, -0.6];
  } else if (pose === "wake_up") {
    if (u < 0.45) {
      const stretch = Math.sin(clamp01(u / 0.45) * Math.PI);
      st.torsoRot = [-0.14 * stretch, 0, 0];
      st.armL = [-2.4 * stretch, 0, 0.45]; st.elbowL = [-0.35, 0, 0];
      st.armR = [-2.4 * stretch, 0, -0.45]; st.elbowR = [-0.35, 0, 0];
    } else {
      const lk = snappyOvershoot(clamp01((u - 0.45) / 0.35));
      st.headRot = [-0.08 * lk, -0.26 * lk, 0];
      st.armR = [-1.15 * lk, 0, -0.25]; st.elbowR = [-0.35, 0, 0];
    }
  } else if (pose === "look_mirror") {
    st.headRot = [-0.04, 0.36, 0];
    st.armR = [-1.25, 0.2, -0.18]; st.elbowR = [-0.45, 0, 0];
  } else if (pose === "talk" || pose === "point") {
    const g = Math.sin(t * 3.8 + c.seed) * 0.14;
    st.armR = [(-1.05 + g) * clamp01(pop), 0, -0.22];
    st.elbowR = [-0.52, 0, 0];
    st.armL = [-0.35 - g * 0.5, 0, 0.26];
    st.elbowL = [-0.65, 0, 0];
  } else if (pose === "wave_hand") {
    st.armR = [-2.28, 0, -0.35 + Math.sin(t * 10) * 0.22];
    st.elbowR = [-0.28, 0, 0];
  } else if (pose === "punch") {
    const ext = snappyOvershoot(clamp01(u * 2.2));
    st.torsoRot = [0.22 * ext, 0.52 * ext, 0];
    st.armR = [-1.58 * ext, 0, -0.1]; st.elbowR = [-0.1, 0, 0];
    st.armL = [-0.55, 0, 0.45]; st.elbowL = [-1.1, 0, 0];
  } else if (pose === "flinch_back" || pose === "dodge" || pose === "surprised_back") {
    const k = snappyOvershoot(clamp01(u * 2.5));
    st.torsoRot = [-0.22 * k, 0, 0];
    st.armL = [-1.15 * k, 0.2, 0.55]; st.elbowL = [-0.72, 0, 0];
    st.armR = [-1.15 * k, -0.2, -0.55]; st.elbowR = [-0.72, 0, 0];
  } else if (pose === "kneel_pant") {
    const pant = Math.sin(t * 8.5) * 0.04;
    st.pelvisPos = [0, 0.34, 0];
    st.torsoRot = [0.42 + pant, 0, 0];
    st.kneeL = [1.45, 0, 0]; st.kneeR = [1.45, 0, 0];
    st.armL = [-0.75, 0, 0.18]; st.armR = [-0.75, 0, -0.18];
  } else if (pose === "hug") {
    st.torsoRot = [0.16, 0, 0];
    st.armL = [-1.25, 0.42, 0.15]; st.elbowL = [-0.45, 0, 0];
    st.armR = [-1.25, -0.42, -0.15]; st.elbowR = [-0.45, 0, 0];
  } else if (pose === "give_item" || pose === "receive_item") {
    const ext = snappyOvershoot(clamp01(u * 2.2));
    st.torsoRot = [0.12 * ext, 0, 0];
    st.armR = [-1.18 * ext, 0, -0.12]; st.elbowR = [-0.28, 0, 0];
    if (pose === "receive_item") { st.armL = [-1.12 * ext, 0, 0.12]; st.elbowL = [-0.28, 0, 0]; }
  } else if (pose === "hold_head" || pose === "cover_mouth") {
    st.torsoRot = [pose === "hold_head" ? 0.22 : 0.06, 0, 0];
    st.armL = [-2.05, 0.35, 0.42]; st.elbowL = [-0.95, 0, 0];
    st.armR = [-2.05, -0.35, -0.42]; st.elbowR = [-0.95, 0, 0];
  } else if (pose === "cross_arms") {
    st.armL = [-0.92, 0.48, 0.12]; st.elbowL = [-1.15, 0, 0];
    st.armR = [-0.92, -0.48, -0.12]; st.elbowR = [-1.15, 0, 0];
  } else if (pose === "think_chin") {
    st.headRot = [0.08, 0.06, 0.05];
    st.armR = [-1.35, -0.2, -0.1]; st.elbowR = [-1.22, 0, 0];
  } else if (pose === "celebrate" || pose === "shout") {
    const hop = Math.abs(Math.sin(t * 7.5)) * 0.14;
    st.pelvisPos = [0, basePelvisY + hop, 0];
    st.armL = [-2.45, 0, 0.38]; st.armR = [-2.45, 0, -0.38];
  } else if (pose === "listen_nod") {
    st.headRot[0] += Math.max(0, Math.sin(t * 2.1 + c.seed)) * 0.08;
  }

  return st;
}

export function applyToiPoseState(c, st, opts = {}) {
  const { emotion = "binh_thuong", mouthOpen = 0, lookX = 0, lookY = 0, pose = "idle" } = opts;
  const sq = st.squash || [1, 1, 1];
  c.body.scale.set(c.baseScale[0] * sq[0], c.baseScale[1] * sq[1], c.baseScale[2] * sq[2]);
  c.pelvis.position.set(...st.pelvisPos);
  c.pelvis.rotation.set(...st.pelvisRot);
  c.torso.rotation.set(...st.torsoRot);
  c.headGroup.rotation.set(...st.headRot);
  c.armL.rotation.set(...st.armL);
  c.elbowL.rotation.set(...st.elbowL);
  c.armR.rotation.set(...st.armR);
  c.elbowR.rotation.set(...st.elbowR);
  c.legL.rotation.set(...st.legL);
  c.kneeL.rotation.set(...st.kneeL);
  c.legR.rotation.set(...st.legR);
  c.kneeR.rotation.set(...st.kneeR);

  const facePreset = FACE_STATE_TABLE[emotion] || FACE_STATE_TABLE.binh_thuong;
  const mQ = Math.round(clamp01(mouthOpen) * 10);
  const lxQ = Math.round(lookX * 4);
  const lyQ = Math.round(lookY * 4);
  const fk = `${emotion}|${pose === "eat" ? 1 : 0}|${st.blink ? 1 : 0}|${mQ}|${lxQ}|${lyQ}`;
  if (c.lastFaceKey !== fk) {
    c.lastFaceKey = fk;
    drawToiFaceSprite(c.faceCtx, 1024, 512, {
      ...facePreset,
      blink: Boolean(st.blink),
      mouthOpen: mQ / 10,
      lookX: lxQ / 4,
      lookY: lyQ / 4,
      isChild: Boolean(c.st && c.st.isChild),
      tears: emotion === "khoc",
    });
    c.faceTex.needsUpdate = true;
  }
}

export function applyToiBlendedPose(c, sA, sB, blend, opts = {}) {
  const k = clamp01(blend);
  const lv = (a, b) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  applyToiPoseState(c, {
    pelvisPos: lv(sA.pelvisPos, sB.pelvisPos),
    pelvisRot: lv(sA.pelvisRot, sB.pelvisRot),
    torsoRot: lv(sA.torsoRot, sB.torsoRot),
    headRot: lv(sA.headRot, sB.headRot),
    armL: lv(sA.armL, sB.armL),
    elbowL: lv(sA.elbowL, sB.elbowL),
    armR: lv(sA.armR, sB.armR),
    elbowR: lv(sA.elbowR, sB.elbowR),
    legL: lv(sA.legL, sB.legL),
    kneeL: lv(sA.kneeL, sB.kneeL),
    legR: lv(sA.legR, sB.legR),
    kneeR: lv(sA.kneeR, sB.kneeR),
    squash: lv(sA.squash, sB.squash),
    blink: sB.blink,
  }, opts);
}
