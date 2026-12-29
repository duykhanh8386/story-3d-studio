// Illustrated Roblox GFX / Painterly Cel-Shaded 3D Characters v2.4:
// - Custom MeshToonMaterial onBeforeCompile painterly ramp, warm/cool shadow tint, anime spec pop, Fresnel rim & stasis frost
// - Gap-free smooth-normal extruded dark-ink BackSide outlines enabled by default in roblox_cinema & roblox_toon
// - Stylized beveled Roblox block head + 3D ears + dynamic 3D puffed rosy cheeks + animated 3D sweat droplets
// - 1024x1024 high-art illustrated Roblox GFX face (bold eyes, tapered brows, clenched-teeth grimace, puff-cheek arcs)
// - Sculpted tapered 3D curved hair locks (zero round sausage spheres!)
// - Articulated 3D hands with 4 sculpted 2-segment fingers + thumb (fist, point, spread, grip, relaxed)
// - 1024x1024 illustrated clothing (open red varsity jacket, plush 3D blue hoodie, cuffs, belts, sneakers)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const OUTFIT_PRESETS = {
  bi: { kind: "hoodie", shirt: "#1982f5", trim: "#0e5ec4", pants: "#1e293b", stripe: "#60a5fa", shoe: "#1d4ed8", skin: "#f7cfa8", hair: "#211b29", height: 0.98, width: 0.99, hairStyle: "messy_anime", backpack: "#0f4c9a" },
  minh: { kind: "hoodie", shirt: "#1982f5", trim: "#0e5ec4", pants: "#1e293b", stripe: "#60a5fa", shoe: "#1d4ed8", skin: "#f7cfa8", hair: "#201c28", height: 0.97, width: 0.98, hairStyle: "messy_anime", backpack: "#0f4c9a" },
  hung: { kind: "varsity", shirt: "#d93829", inner: "#22262f", sleeve: "#f4f6f8", trim: "#b91c1c", pants: "#283747", stripe: "#f4f6f8", shoe: "#1f2937", skin: "#f0be96", hair: "#6b3f23", height: 1.12, width: 1.12, hairStyle: "spiky_bully", belt: "#3b2316" },
  khoi: { kind: "varsity", shirt: "#d93829", inner: "#22262f", sleeve: "#f4f6f8", trim: "#b91c1c", pants: "#283747", stripe: "#f4f6f8", shoe: "#1f2937", skin: "#f0be96", hair: "#5e361d", height: 1.13, width: 1.12, hairStyle: "spiky_bully", belt: "#3b2316" },
  linh: { kind: "cardigan", shirt: "#ec4899", inner: "#f8fafc", pants: "#312e81", skirt: true, shoe: "#db2777", skin: "#fce3cd", hair: "#33201c", height: 0.96, width: 0.94, hairStyle: "long_ponytail", backpack: "#9d174d" },
  an: { kind: "raglan", shirt: "#f8fafc", sleeve: "#16a34a", trim: "#15803d", pants: "#334155", stripe: "#22c55e", shoe: "#16a34a", skin: "#f6ceb0", hair: "#d4a24c", height: 1.0, width: 1.0, hairStyle: "short_wave" },
  tuan: { kind: "zip_jacket", shirt: "#7c3aed", inner: "#f8fafc", pants: "#18181b", stripe: "#a78bfa", shoe: "#6d28d9", skin: "#f2c8a6", hair: "#1f182e", height: 1.03, width: 1.03, hairStyle: "neat_parted" },
  bo: { kind: "apron", shirt: "#64748b", apron: "#166534", pants: "#1f2937", shoe: "#3b2f2a", skin: "#e6b48c", hair: "#334155", height: 1.07, width: 1.06, hairStyle: "short_wave", mustache: true, belt: "#451a03" },
  cuop: { kind: "tactical", shirt: "#1e293b", trim: "#0f172a", pants: "#0f172a", shoe: "#111827", skin: "#dcb08e", hair: "#141414", height: 1.08, width: 1.08, hairStyle: "buzz", mask: true, belt: "#0f172a" },
  elder: { kind: "elder_robe", shirt: "#efe5d1", mantle: "#1d7a4f", sleeve: "#efe5d1", trim: "#c58f38", pants: "#6b4728", shoe: "#4d311a", skin: "#ecc3a2", hair: "#f3f4f6", height: 1.06, width: 1.12, hairStyle: "bald_elder", beard: true, belt: "#d99b26", staff: true },
  adventurer: { kind: "striped_tunic", shirt: "#48a14d", stripe: "#d7f0c2", sleeve: "#48a14d", trim: "#2d6a32", pants: "#7a5230", shorts: true, shoe: "#5a3a1e", skin: "#f3c3a0", hair: "#4f311b", height: 0.94, width: 0.96, hairStyle: "short_wave", hat: true, belt: "#5a3a1e" },
  hero: { kind: "adventurer", shirt: "#d9a05b", mantle: "#2a854d", sleeve: "#d9a05b", trim: "#8c5a2b", pants: "#5e3e24", shoe: "#784920", skin: "#f3c3a0", hair: "#5a351c", height: 1.02, width: 1.04, hairStyle: "short_wave", hat: true, belt: "#784920", cape: "#2a854d" },
};

const AUTO_PALETTES = [
  { kind: "hoodie", shirt: "#1982f5", trim: "#0e5ec4", pants: "#1e293b", stripe: "#60a5fa", shoe: "#1d4ed8", hairStyle: "messy_anime" },
  { kind: "varsity", shirt: "#d93829", inner: "#22262f", sleeve: "#f4f6f8", trim: "#b91c1c", pants: "#283747", stripe: "#f4f6f8", shoe: "#1f2937", hairStyle: "spiky_bully", belt: "#3b2316" },
  { kind: "zip_jacket", shirt: "#7c3aed", inner: "#f8fafc", pants: "#18181b", stripe: "#c4b5fd", shoe: "#6d28d9", hairStyle: "neat_parted" },
  { kind: "hoodie", shirt: "#ea580c", trim: "#c2410c", pants: "#1f2937", stripe: "#fdba74", shoe: "#c2410c", hairStyle: "messy_anime" },
  { kind: "raglan", shirt: "#f8fafc", sleeve: "#0d9488", trim: "#0f766e", pants: "#334155", stripe: "#5eead4", shoe: "#0f766e", hairStyle: "short_wave" },
  { kind: "cardigan", shirt: "#e11d48", inner: "#fff1f2", pants: "#1e293b", stripe: "#fda4af", shoe: "#be123c", hairStyle: "long_ponytail" },
];

function stripKey(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function resolveStyle(name, roleType = "") {
  const k = stripKey(name);
  const r = stripKey(roleType);
  if (OUTFIT_PRESETS[k]) return { ...OUTFIT_PRESETS[k] };
  if (r.includes("ong lao") || r.includes("phu thuy") || r.includes("lao") || r.includes("truong lao") || r.includes("hien triet") || r.includes("elder") || k.includes("lao") || k.includes("su phu")) {
    return { ...OUTFIT_PRESETS.elder };
  }
  if (r.includes("thieu nien") || r.includes("tham hiem") || r.includes("cau be") || r.includes("nha tham hiem") || r.includes("striped") || k.includes("tom") || k.includes("tio") || k.includes("kai")) {
    return { ...OUTFIT_PRESETS.adventurer };
  }
  if (r.includes("hiep si") || r.includes("chien binh") || r.includes("anh hung") || r.includes("hero") || r.includes("dung si") || r.includes("kiem si")) {
    return { ...OUTFIT_PRESETS.hero };
  }
  if (r.includes("dau gau") || r.includes("bully")) return { ...OUTFIT_PRESETS.hung };
  if (r.includes("ban nu") || r.includes("nu") || r.includes("gai") || r.includes("me") || r.includes("cong chua")) {
    return { ...OUTFIT_PRESETS.linh, shirt: r.includes("me") ? "#7e22ce" : "#ec4899", skirt: !r.includes("me") };
  }
  if (r.includes("bo") || r.includes("cha")) return { ...OUTFIT_PRESETS.bo };
  if (r.includes("ong")) return { ...OUTFIT_PRESETS.elder };
  if (r.includes("cuop") || r.includes("trom") || r.includes("ac ma")) return { ...OUTFIT_PRESETS.cuop };
  if (r.includes("canh sat")) return { kind: "zip_jacket", shirt: "#1e3a8a", inner: "#93c5fd", pants: "#0f172a", stripe: "#fbbf24", shoe: "#111827", skin: "#ecc39f", hair: "#1e1b24", height: 1.06, width: 1.06, hairStyle: "buzz", belt: "#0f172a" };
  if (r.includes("bac si")) return { kind: "zip_jacket", shirt: "#f8fafc", inner: "#0ea5e9", pants: "#334155", stripe: "#38bdf8", shoe: "#475569", skin: "#f4c9a8", hair: "#1f2937", height: 1.04, width: 1.0, hairStyle: "neat_parted" };
  if (r.includes("giao vien") || r.includes("thay") || r.includes("co")) return { kind: "zip_jacket", shirt: "#0f766e", inner: "#fef3c7", pants: "#1f2937", stripe: "#5eead4", shoe: "#374151", skin: "#f1c7a5", hair: "#27272a", height: 1.04, width: 1.0, hairStyle: r.includes("co") ? "long_ponytail" : "neat_parted" };

  let hash = 0;
  for (let i = 0; i < k.length; i++) hash = (hash * 31 + k.charCodeAt(i)) | 0;
  const base = AUTO_PALETTES[Math.abs(hash) % AUTO_PALETTES.length];
  return {
    ...base,
    skin: "#f5caa6",
    hair: ["#211b29", "#5e361d", "#27272a", "#6b3f23", "#d4a24c"][Math.abs(hash >> 2) % 5],
    height: 0.99 + (Math.abs(hash) % 9) * 0.012,
    width: 0.99 + (Math.abs(hash >> 1) % 6) * 0.015,
    backpack: base.kind === "hoodie" ? base.trim : "",
  };
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}
function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}
function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// --- Shared 256x1 Painterly 4-Band GFX Toon Gradient Ramp ---
let SHARED_TOON_RAMP = null;
function getToonRampTexture() {
  if (SHARED_TOON_RAMP) return SHARED_TOON_RAMP;
  const data = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let v;
    if (t <= 0.28) v = 0.40;
    else if (t <= 0.36) v = 0.40 + (0.76 - 0.40) * smoothstep(0.28, 0.36, t);
    else if (t <= 0.72) v = 0.76 + (0.93 - 0.76) * ((t - 0.36) / (0.72 - 0.36));
    else if (t <= 0.80) v = 0.93 + (1.0 - 0.93) * smoothstep(0.72, 0.80, t);
    else v = 1.0;
    data[i] = Math.round(clamp01(v) * 255);
  }
  const tex = new THREE.DataTexture(data, 256, 1, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  SHARED_TOON_RAMP = tex;
  return tex;
}

// --- Custom Non-Plastic Painterly GFX Toon Material ---
function makeGfxToonMat(color, opts = {}, gfxUniforms) {
  const mat = new THREE.MeshToonMaterial({
    color,
    map: opts.map || null,
    gradientMap: getToonRampTexture(),
    bumpMap: opts.bumpMap || null,
    bumpScale: opts.bumpScale ?? 0,
  });
  const shadowTint = new THREE.Color(opts.shadowTint ?? 0x4f5680);
  const specPop = opts.specPop ?? 0.0;

  mat.customProgramCacheKey = () => "gfx_toon_v24";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTint };
    shader.uniforms.uSpecPop = { value: specPop };
    shader.uniforms.uRimColor = gfxUniforms.uRimColor;
    shader.uniforms.uRimStrength = gfxUniforms.uRimStrength;
    shader.uniforms.uFrostMix = gfxUniforms.uFrostMix;

    shader.fragmentShader =
      `uniform vec3 uShadowTint;\nuniform vec3 uRimColor;\nuniform float uRimStrength;\nuniform float uSpecPop;\nuniform float uFrostMix;\n` +
      shader.fragmentShader.replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        `vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
{
  vec3 _gfxN = normalize( normal );
  vec3 _gfxV = normalize( vViewPosition );
  float _gfxLum = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float _gfxShadowAmt = clamp( 1.0 - _gfxLum * 2.1, 0.0, 1.0 );
  outgoingLight = mix( outgoingLight, diffuseColor.rgb * uShadowTint * 1.12, _gfxShadowAmt * 0.42 );
  vec3 _gfxH = normalize( _gfxV + normalize( vec3( 0.35, 0.75, 0.55 ) ) );
  float _gfxSpec = smoothstep( 0.86, 0.91, max( dot( _gfxN, _gfxH ), 0.0 ) );
  outgoingLight += vec3( 1.0, 0.98, 0.94 ) * _gfxSpec * uSpecPop;
  float _gfxFres = pow( 1.0 - clamp( dot( _gfxN, _gfxV ), 0.0, 1.0 ), 2.8 );
  float _gfxRimMask = smoothstep( -0.35, 0.55, _gfxN.y );
  outgoingLight += uRimColor * _gfxFres * _gfxRimMask * uRimStrength;
  if ( uFrostMix > 0.001 ) {
    vec3 _iceTint = vec3( 0.72, 0.90, 1.0 );
    float _iceSheen = smoothstep( 0.55, 0.92, abs( _gfxN.x * 0.7 + _gfxN.y * 0.6 ) );
    outgoingLight = mix( outgoingLight, diffuseColor.rgb * _iceTint + vec3( 0.14, 0.30, 0.44 ) * _iceSheen, uFrostMix );
    outgoingLight += vec3( 0.35, 0.84, 1.0 ) * pow( 1.0 - clamp( dot( _gfxN, _gfxV ), 0.0, 1.0 ), 2.1 ) * ( uFrostMix * 1.15 );
  }
}`
      );
  };
  return mat;
}

// --- Gap-Free Smooth-Normal Extruded Ink Outline Geometry (Cached) ---
function makeExtrudedOutlineGeo(baseGeo, thickness = 0.014) {
  const key = `t_${Math.round(thickness * 10000)}`;
  if (!baseGeo.userData._outlines) baseGeo.userData._outlines = {};
  if (baseGeo.userData._outlines[key]) return baseGeo.userData._outlines[key];

  const geo = baseGeo.clone();
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const acc = new Map();
  const vCount = pos.count;

  for (let i = 0; i < vCount; i++) {
    const gk = `${Math.round(pos.getX(i) * 10000)}_${Math.round(pos.getY(i) * 10000)}_${Math.round(pos.getZ(i) * 10000)}`;
    let entry = acc.get(gk);
    if (!entry) {
      entry = [0, 0, 0];
      acc.set(gk, entry);
    }
    entry[0] += norm.getX(i);
    entry[1] += norm.getY(i);
    entry[2] += norm.getZ(i);
  }

  for (const entry of acc.values()) {
    const len = Math.hypot(entry[0], entry[1], entry[2]) || 1;
    entry[0] /= len;
    entry[1] /= len;
    entry[2] /= len;
  }

  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const gk = `${Math.round(x * 10000)}_${Math.round(y * 10000)}_${Math.round(z * 10000)}`;
    const sn = acc.get(gk);
    pos.setXYZ(i, x + sn[0] * thickness, y + sn[1] * thickness, z + sn[2] * thickness);
  }
  pos.needsUpdate = true;
  baseGeo.userData._outlines[key] = geo;
  return geo;
}

// --- Shared Cached Textures ---
let SHARED_FABRIC_BUMP = null;
function getFabricBumpTexture() {
  if (SHARED_FABRIC_BUMP) return SHARED_FABRIC_BUMP;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)";
    ctx.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  SHARED_FABRIC_BUMP = tex;
  return tex;
}

let SHARED_CONTACT_SHADOW = null;
function getContactShadowTexture() {
  if (SHARED_CONTACT_SHADOW) return SHARED_CONTACT_SHADOW;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, "rgba(18, 12, 28, 0.56)");
  g.addColorStop(0.55, "rgba(18, 12, 28, 0.24)");
  g.addColorStop(1, "rgba(18, 12, 28, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  SHARED_CONTACT_SHADOW = tex;
  return tex;
}

function makeHairTexture(baseHex = "#4a2c1a") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical painted strand streaks
  for (let i = 0; i < 42; i++) {
    const x = (i / 42) * 256;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.11)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(x, 0, 3 + (i % 3), 256);
  }
  // Crown sheen band
  const hg = ctx.createLinearGradient(0, 42, 0, 118);
  hg.addColorStop(0, "rgba(255,245,220,0.0)");
  hg.addColorStop(0.45, "rgba(255,245,220,0.22)");
  hg.addColorStop(0.65, "rgba(255,245,220,0.12)");
  hg.addColorStop(1, "rgba(255,245,220,0.0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 42, 256, 76);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Helper: Draw Comic Cloth Folds & Ink Details ---
function drawFoldLines(ctx, strokes, alpha = 0.28) {
  ctx.save();
  ctx.strokeStyle = `rgba(18, 12, 32, ${alpha})`;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [x1, y1, cx, cy, x2, y2, lw] of strokes) {
    ctx.lineWidth = lw || 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

// --- 1024x1024 High-Art Illustrated Clothing Textures ---
function makeTorsoTexture(st) {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext("2d");

  ctx.fillStyle = st.shirt || "#1982f5";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle painted vertical shading gradient
  const vg = ctx.createLinearGradient(0, 0, 0, 1024);
  vg.addColorStop(0.0, "rgba(255,255,255,0.14)");
  vg.addColorStop(0.45, "rgba(255,255,255,0.0)");
  vg.addColorStop(1.0, "rgba(15,10,30,0.22)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1024, 1024);

  if (st.kind === "hoodie") {
    // Vibrant cerulean pullover hoodie with illustrated folds, seam lines & ribbed hem
    ctx.fillStyle = st.trim || "#0e5ec4";
    ctx.fillRect(0, 886, 1024, 138);
    // Ribbed hem vertical lines
    ctx.strokeStyle = "rgba(15,18,40,0.28)";
    ctx.lineWidth = 4;
    for (let x = 24; x < 1024; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 888); ctx.lineTo(x, 1024); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(15,18,40,0.48)";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 886); ctx.lineTo(1024, 886); ctx.stroke();

    // Soft shoulder/chest cel highlight arcs
    ctx.fillStyle = "rgba(147,210,255,0.22)";
    ctx.beginPath(); ctx.ellipse(270, 220, 180, 90, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(754, 220, 180, 90, 0.25, 0, Math.PI * 2); ctx.fill();

    // Drawn kangaroo pocket seam guide behind 3D pocket
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.strokeStyle = "rgba(12,18,42,0.52)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(220, 560);
    ctx.lineTo(804, 560);
    ctx.lineTo(860, 835);
    ctx.lineTo(164, 835);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Painted armpit & chest drape fold lines
    drawFoldLines(ctx, [
      [84, 300, 195, 370, 260, 465, 8],
      [940, 300, 829, 370, 764, 465, 8],
      [140, 480, 210, 520, 280, 515, 6],
      [884, 480, 814, 520, 744, 515, 6],
      [300, 260, 340, 360, 315, 450, 5],
      [724, 260, 684, 360, 709, 450, 5],
    ], 0.34);

    // Subtle double-stitched neckline
    ctx.strokeStyle = "rgba(12,18,42,0.45)";
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(512, 0, 260, 0.12, Math.PI - 0.12); ctx.stroke();
    ctx.strokeStyle = "rgba(186,230,253,0.42)";
    ctx.setLineDash([16, 14]);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(512, 0, 282, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.setLineDash([]);
  } else if (st.kind === "varsity") {
    // Open-front red varsity jacket over dark charcoal crew-neck undershirt (matches reference!)
    const innerCol = st.inner || "#22262f";
    // Center dark charcoal tee panel
    ctx.fillStyle = innerCol;
    ctx.fillRect(344, 0, 336, 1024);
    // Subtle dark tee chest folds
    drawFoldLines(ctx, [
      [385, 290, 495, 340, 610, 280, 6],
      [410, 560, 512, 595, 620, 545, 6],
    ], 0.42);
    // Crew-neck collar shadow
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(512, 0, 175, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.strokeStyle = "#4b5563";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(512, 0, 162, 0.25, Math.PI - 0.25); ctx.stroke();

    // Thick ink edges separating red jacket flaps from inner tee
    ctx.fillStyle = "#161124";
    ctx.fillRect(334, 0, 18, 1024);
    ctx.fillRect(672, 0, 18, 1024);

    // Striped red & white V-collar trim along both lapels
    for (const side of [-1, 1]) {
      const lx = side < 0 ? 316 : 690;
      ctx.fillStyle = "#f4f6f8";
      ctx.fillRect(lx, 0, 18, 860);
      ctx.fillStyle = "#b91c1c";
      ctx.fillRect(side < 0 ? 302 : 708, 0, 14, 860);
    }

    // Crisp red & white striped split ribbed waist hem
    const hemY = 860;
    ctx.fillStyle = "#d93829";
    ctx.fillRect(0, hemY, 344, 164);
    ctx.fillRect(680, hemY, 344, 164);
    ctx.fillStyle = "#f4f6f8";
    ctx.fillRect(0, hemY + 26, 344, 24);
    ctx.fillRect(680, hemY + 26, 344, 24);
    ctx.fillRect(0, hemY + 86, 344, 24);
    ctx.fillRect(680, hemY + 86, 344, 24);
    ctx.strokeStyle = "#161124";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, hemY); ctx.lineTo(344, hemY);
    ctx.moveTo(680, hemY); ctx.lineTo(1024, hemY);
    ctx.stroke();

    // Metallic silver snap buttons with dark ink rings along both plackets
    for (let y = 128; y <= 760; y += 148) {
      for (const bx of [284, 740]) {
        ctx.fillStyle = "#f1f5f9";
        ctx.strokeStyle = "#161124";
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(bx, y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(15,23,42,0.22)";
        ctx.beginPath(); ctx.arc(bx + 4, y + 4, 6, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Angled crisp white welt pockets on both jacket halves
    for (const [px, dir] of [[116, 1], [908, -1]]) {
      ctx.save();
      ctx.fillStyle = "#f4f6f8";
      ctx.strokeStyle = "#161124";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px, 575);
      ctx.lineTo(px + dir * 136, 705);
      ctx.lineTo(px + dir * 112, 732);
      ctx.lineTo(px - dir * 24, 602);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Illustrated chest & shoulder comic fold shadows
    drawFoldLines(ctx, [
      [78, 220, 175, 310, 210, 460, 8],
      [946, 220, 849, 310, 814, 460, 8],
      [150, 480, 210, 520, 240, 570, 6],
      [874, 480, 814, 520, 784, 570, 6],
    ], 0.34);

    // Subtle varsity crest letter highlight on left chest
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#161124";
    ctx.lineWidth = 8;
    ctx.font = "900 120px Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("V", 854, 340);
    ctx.fillText("V", 854, 340);
  } else if (st.kind === "zip_jacket" || st.kind === "cardigan") {
    ctx.fillStyle = st.inner || "#f8fafc";
    ctx.fillRect(356, 0, 312, 1024);
    ctx.fillStyle = "#161124";
    ctx.fillRect(344, 0, 14, 1024);
    ctx.fillRect(666, 0, 14, 1024);
    for (let y = 160; y <= 840; y += 170) {
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#161124";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(294, y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    drawFoldLines(ctx, [
      [90, 320, 185, 390, 260, 480, 7],
      [934, 320, 839, 390, 764, 480, 7],
    ], 0.28);
  } else if (st.kind === "raglan") {
    ctx.fillStyle = st.sleeve || "#16a34a";
    ctx.fillRect(0, 480, 1024, 72);
    ctx.fillRect(0, 608, 1024, 48);
    ctx.beginPath();
    ctx.moveTo(308, 0); ctx.lineTo(512, 288); ctx.lineTo(716, 0); ctx.closePath();
    ctx.fill();
    drawFoldLines(ctx, [
      [120, 330, 220, 400, 280, 450, 6],
      [904, 330, 804, 400, 744, 450, 6],
    ], 0.26);
  } else if (st.kind === "striped_tunic") {
    for (let y = 56; y < 1024; y += 176) {
      ctx.fillStyle = st.stripe || "#d7f0c2";
      ctx.fillRect(0, y, 1024, 72);
      ctx.fillStyle = "rgba(15,23,42,0.12)";
      ctx.fillRect(0, y + 66, 1024, 8);
    }
    ctx.fillStyle = st.trim || "#2d6a32";
    ctx.beginPath(); ctx.arc(512, 0, 220, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.setLineDash([22, 18]); ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(36, 960); ctx.lineTo(988, 960); ctx.stroke();
    ctx.setLineDash([]);
  } else if (st.kind === "elder_robe") {
    ctx.fillStyle = st.mantle || "#1d7a4f";
    ctx.fillRect(0, 0, 1024, 356);
    ctx.beginPath(); ctx.ellipse(512, 356, 560, 144, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.ellipse(512, 356, 544, 136, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = "#7c4a21";
    ctx.strokeStyle = "#161124";
    ctx.lineWidth = 5;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.arc(512 + i * 52, 400 - Math.abs(i) * 10 + (25 - i * i) * 2.2, 20, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = "#d99b26";
    ctx.fillRect(0, 840, 1024, 68);
    drawFoldLines(ctx, [
      [210, 520, 240, 680, 220, 820, 8],
      [814, 520, 784, 680, 804, 820, 8],
    ], 0.28);
  } else if (st.kind === "adventurer") {
    ctx.fillStyle = st.mantle || "#2a854d";
    ctx.fillRect(332, 0, 360, 1024);
    ctx.strokeStyle = "#161124"; ctx.lineWidth = 10;
    ctx.strokeRect(332, 0, 360, 1024);
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.arc(512, 330, 84, 0.2, Math.PI * 1.8); ctx.stroke();
    ctx.fillStyle = "#8c5a2b"; ctx.fillRect(0, 860, 1024, 84);
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath(); ctx.roundRect(444, 848, 136, 108, 18); ctx.fill();
  } else if (st.kind === "apron") {
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath(); ctx.moveTo(328, 0); ctx.lineTo(512, 208); ctx.lineTo(696, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = st.apron || "#166534";
    ctx.fillRect(112, 224, 800, 800);
    ctx.fillRect(208, 0, 88, 248);
    ctx.fillRect(728, 0, 88, 248);
    ctx.strokeStyle = "#dcfce7"; ctx.lineWidth = 14;
    ctx.strokeRect(288, 536, 448, 296);
  } else if (st.kind === "tactical") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(168, 0, 112, 1024);
    ctx.fillRect(744, 0, 112, 1024);
    ctx.fillRect(0, 440, 1024, 96);
    ctx.fillRect(0, 672, 1024, 112);
    ctx.fillStyle = "#475569";
    ctx.fillRect(432, 448, 160, 80);
  }

  ctx.strokeStyle = "rgba(15,18,40,0.16)";
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 1012, 1012);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSleeveTexture(st) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = st.sleeve || st.shirt || "#1982f5";
  ctx.fillRect(0, 0, 512, 512);

  if (st.kind === "striped_tunic") {
    for (let y = 36; y < 512; y += 128) {
      ctx.fillStyle = st.stripe || "#d7f0c2";
      ctx.fillRect(0, y, 512, 52);
    }
  } else if (st.kind === "varsity") {
    // Crisp white sleeve + red/white striped wrist cuff detail + comic elbow creases
    drawFoldLines(ctx, [
      [50, 210, 240, 250, 440, 195, 10],
      [80, 290, 256, 330, 420, 275, 8],
    ], 0.24);
    ctx.fillStyle = "#d93829";
    ctx.fillRect(0, 422, 512, 90);
    ctx.fillStyle = "#f4f6f8";
    ctx.fillRect(0, 452, 512, 22);
    ctx.strokeStyle = "#161124";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 422); ctx.lineTo(512, 422); ctx.stroke();
  } else if (st.kind === "hoodie") {
    drawFoldLines(ctx, [
      [60, 195, 256, 255, 450, 200, 9],
      [90, 315, 256, 365, 420, 310, 7],
    ], 0.30);
    ctx.fillStyle = st.trim || "#0e5ec4";
    ctx.fillRect(0, 434, 512, 78);
    ctx.strokeStyle = "rgba(12,18,42,0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 434); ctx.lineTo(512, 434); ctx.stroke();
  }

  const vg = ctx.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0, "rgba(255,255,255,0.12)");
  vg.addColorStop(1, "rgba(15,18,40,0.16)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePantsTexture(st) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = st.pants || "#283747";
  ctx.fillRect(0, 0, 512, 512);

  // Denim / trouser vertical seams + comic knee creases
  ctx.fillStyle = "rgba(12,16,32,0.28)";
  ctx.fillRect(0, 0, 512, 34);
  if (st.shorts) {
    ctx.strokeStyle = "#d9c2a3";
    ctx.lineWidth = 10;
    ctx.strokeRect(296, 92, 136, 144);
    ctx.fillStyle = "#c4d3e3";
    ctx.fillRect(320, 124, 88, 80);
  } else {
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(28, 512); ctx.moveTo(484, 0); ctx.lineTo(484, 512); ctx.stroke();
    ctx.setLineDash([]);
    // Slight knee highlight fade for denim look
    const hg = ctx.createRadialGradient(256, 256, 10, 256, 256, 180);
    hg.addColorStop(0, "rgba(255,255,255,0.12)");
    hg.addColorStop(1, "rgba(255,255,255,0.0)");
    ctx.fillStyle = hg;
    ctx.fillRect(0, 80, 512, 352);
    drawFoldLines(ctx, [
      [84, 210, 256, 240, 428, 198, 7],
      [96, 420, 256, 456, 416, 418, 7],
    ], 0.34);
  }
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(0, 476, 512, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// --- 1024x1024 High-Art Illustrated Roblox GFX Face ---
function drawRobloxFace(ctx, w, h, opts) {
  const {
    emotion = "binh_thuong",
    viseme = "closed",
    mouthOpen = 0,
    blink = false,
    lookX = 0,
    lookY = 0,
    tears = false,
    irisColor = "#243b55",
  } = opts;

  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const eyeY = h * 0.43;
  const eyeSep = 180;
  const gx = Math.max(-1, Math.min(1, lookX)) * 24;
  const gy = Math.max(-1, Math.min(1, lookY)) * 18;

  // Airbrushed rosy cheek & nose-bridge blush
  const isPuff = viseme === "puff";
  if (isPuff || emotion === "cuoi" || emotion === "lo" || emotion === "binh_thuong") {
    const rad = isPuff ? 168 : emotion === "lo" ? 132 : 108;
    const alpha = isPuff ? 0.58 : emotion === "lo" ? 0.38 : 0.28;
    for (const bx of [cx - 285, cx + 285]) {
      const bg = ctx.createRadialGradient(bx, h * 0.66, 12, bx, h * 0.66, rad);
      bg.addColorStop(0, `rgba(255, 82, 102, ${alpha})`);
      bg.addColorStop(0.55, `rgba(255, 118, 130, ${alpha * 0.52})`);
      bg.addColorStop(1, "rgba(255, 118, 130, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(bx, h * 0.66, rad, rad * 0.66, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (isPuff) {
      const nb = ctx.createRadialGradient(cx, h * 0.61, 6, cx, h * 0.61, 115);
      nb.addColorStop(0, "rgba(255, 76, 98, 0.42)");
      nb.addColorStop(1, "rgba(255, 76, 98, 0)");
      ctx.fillStyle = nb;
      ctx.beginPath(); ctx.ellipse(cx, h * 0.61, 115, 62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Draw bold expressive Roblox GFX eyes
  const drawEye = (ex, side) => {
    ctx.save();
    ctx.translate(ex, eyeY);
    if (blink) {
      ctx.strokeStyle = "#151022";
      ctx.lineWidth = 26;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-98, 20);
      ctx.quadraticCurveTo(0, 50, 98, 20);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const shocked = emotion === "ngac_nhien" || emotion === "lo" || isPuff;
    const angry = emotion === "gian";
    const rx = shocked ? 142 : 134;
    const ry = shocked ? 180 : angry ? 142 : 168;

    // White sclera oval
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#151022";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, side * -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clip inside sclera
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 6, ry - 6, side * -0.04, 0, Math.PI * 2);
    ctx.clip();

    // Soft upper inner-eye shadow gradient
    const eg = ctx.createLinearGradient(0, -ry, 0, ry);
    eg.addColorStop(0.0, "rgba(100,116,139,0.34)");
    eg.addColorStop(0.32, "rgba(255,255,255,0)");
    ctx.fillStyle = eg;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Expressive pupil + colored iris ring
    const irx = shocked ? 36 : angry ? 42 : 56;
    const iry = shocked ? 48 : angry ? 56 : 74;
    const px = gx + (side < 0 ? 12 : -12);
    const py = gy + (shocked ? -4 : 8);

    ctx.fillStyle = irisColor;
    ctx.beginPath(); ctx.ellipse(px, py, irx, iry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#151022";
    ctx.beginPath(); ctx.ellipse(px, py, irx * 0.72, iry * 0.74, 0, 0, Math.PI * 2); ctx.fill();

    // Dual crisp white catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px - irx * 0.34, py - iry * 0.36, shocked ? 10 : 17, 0, Math.PI * 2);
    ctx.arc(px + irx * 0.34, py + iry * 0.28, shocked ? 6 : 9, 0, Math.PI * 2);
    ctx.fill();

    // Angry sharp angled upper eyelid mask
    if (angry) {
      ctx.fillStyle = "#f0be96";
      ctx.beginPath();
      ctx.moveTo(-rx - 18, -ry - 18);
      ctx.lineTo(rx + 18, -ry - 18);
      ctx.lineTo(rx + 18, side < 0 ? 10 : -46);
      ctx.lineTo(-rx - 18, side < 0 ? -46 : 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#151022";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(-rx - 6, side < 0 ? -44 : 8);
      ctx.lineTo(rx + 6, side < 0 ? 8 : -44);
      ctx.stroke();
    } else if (emotion === "cuoi") {
      ctx.fillStyle = "#f7cfa8";
      ctx.beginPath();
      ctx.ellipse(0, ry + 42, rx * 1.15, 72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle lower-eyelid expression arc
    ctx.strokeStyle = "rgba(21,16,34,0.34)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 14, rx * 0.62, 0.35, Math.PI - 0.35);
    ctx.stroke();

    ctx.restore();

    if (tears || emotion === "khoc") {
      ctx.fillStyle = "rgba(56,189,248,0.92)";
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(ex + side * 56, eyeY + 120, 22, 42, side * 0.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  };

  drawEye(cx - eyeSep, -1);
  drawEye(cx + eyeSep, 1);

  // Cute comic nose bridge/tip contour mark
  ctx.strokeStyle = "rgba(155, 84, 58, 0.60)";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 12 + gx * 0.3, h * 0.59);
  ctx.quadraticCurveTo(cx + 22 + gx * 0.3, h * 0.62, cx - 2 + gx * 0.3, h * 0.645);
  ctx.stroke();

  // Fierce / Expressive Tapered Polygon Brush Eyebrows
  const drawBrow = (bx, side) => {
    ctx.save();
    ctx.translate(bx + gx * 0.35, eyeY - 196 + gy * 0.25);
    if (emotion === "gian") {
      ctx.translate(0, 48);
      ctx.rotate(side < 0 ? 0.38 : -0.38);
      ctx.fillStyle = "#151022";
      ctx.beginPath();
      ctx.moveTo(side < 0 ? 108 : -108, 24);
      ctx.lineTo(side < 0 ? 116 : -116, -24);
      ctx.quadraticCurveTo(0, -18, side < 0 ? -112 : 112, 6);
      ctx.quadraticCurveTo(0, 16, side < 0 ? 108 : -108, 24);
      ctx.closePath();
      ctx.fill();
    } else if (emotion === "lo" || emotion === "khoc" || isPuff) {
      ctx.translate(0, -10);
      ctx.rotate(side < 0 ? -0.34 : 0.34);
      ctx.fillStyle = "#151022";
      ctx.beginPath();
      ctx.moveTo(side < 0 ? 96 : -96, 18);
      ctx.quadraticCurveTo(0, -32, side < 0 ? -102 : 102, 12);
      ctx.quadraticCurveTo(0, -2, side < 0 ? 96 : -96, 18);
      ctx.closePath();
      ctx.fill();
    } else {
      const dy = emotion === "ngac_nhien" ? -34 : emotion === "cuoi" ? -16 : 0;
      ctx.translate(0, dy);
      ctx.rotate(side < 0 ? -0.06 : 0.06);
      ctx.fillStyle = "#151022";
      ctx.beginPath();
      ctx.moveTo(-98, 16);
      ctx.quadraticCurveTo(0, -34, 98, 16);
      ctx.quadraticCurveTo(0, -2, -98, 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  drawBrow(cx - eyeSep, -1);
  drawBrow(cx + eyeSep, 1);

  // Two crisp vertical brow-furrow lines when angry
  if (emotion === "gian") {
    ctx.strokeStyle = "#151022";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 24, eyeY - 154); ctx.lineTo(cx - 16, eyeY - 102);
    ctx.moveTo(cx + 24, eyeY - 154); ctx.lineTo(cx + 16, eyeY - 102);
    ctx.stroke();
  }

  // --- Mouths (Bold Clenched-Teeth Grimace, Puff Cheeks, Dynamic 7-Viseme Lip-Sync) ---
  const my = h * 0.79;
  ctx.save();
  ctx.translate(cx + gx * 0.2, my);
  ctx.strokeStyle = "#151022";
  ctx.lineWidth = 20;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const open = clamp01(mouthOpen);
  let v = viseme;
  if (v !== "puff" && open < 0.08) v = "closed";

  if (v === "puff") {
    // Tight hold-breath mouth + chubby parenthesis cheek arcs (   ) + chin dimple
    ctx.beginPath();
    ctx.moveTo(-96, 10);
    ctx.quadraticCurveTo(0, -28, 96, 10);
    ctx.stroke();
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(-126, 8, 44, 0.85, 2.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(126, 8, 44, 0.79, 2.29); ctx.stroke();
    ctx.lineWidth = 11;
    ctx.strokeStyle = "rgba(155,84,58,0.58)";
    ctx.beginPath(); ctx.moveTo(-28, 56); ctx.quadraticCurveTo(0, 70, 28, 56); ctx.stroke();
  } else if (emotion === "gian" && (v === "closed" || open < 0.42)) {
    // Iconic Roblox GFX Clenched-Teeth Grimace (matches Hùng in reference!)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-176, -34);
    ctx.quadraticCurveTo(0, -68, 176, -34);
    ctx.lineTo(148, 58);
    ctx.quadraticCurveTo(0, 82, -148, 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Horizontal mid-tooth divider + vertical dividers
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-156, 16);
    ctx.quadraticCurveTo(0, 0, 156, 16);
    ctx.stroke();
    ctx.lineWidth = 8;
    for (const tx of [-80, 0, 80]) {
      ctx.beginPath(); ctx.moveTo(tx, -40); ctx.lineTo(tx * 0.94, 66); ctx.stroke();
    }
    // Chin crease arc
    ctx.lineWidth = 11;
    ctx.strokeStyle = "rgba(155,84,58,0.55)";
    ctx.beginPath(); ctx.moveTo(-54, 102); ctx.quadraticCurveTo(0, 88, 54, 102); ctx.stroke();
  } else if (v === "closed") {
    if (emotion === "cuoi") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-118, -22);
      ctx.quadraticCurveTo(0, 84, 118, -22);
      ctx.quadraticCurveTo(0, 16, -118, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (emotion === "lo" || emotion === "khoc") {
      ctx.beginPath();
      ctx.moveTo(-84, 28);
      ctx.quadraticCurveTo(0, -32, 84, 28);
      ctx.stroke();
    } else if (emotion === "ngac_nhien") {
      ctx.fillStyle = "#5c1420";
      ctx.beginPath(); ctx.ellipse(0, 10, 56, 72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fb7185";
      ctx.beginPath(); ctx.ellipse(0, 48, 32, 20, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-76, 4);
      ctx.quadraticCurveTo(0, 42, 76, 4);
      ctx.stroke();
    }
  } else if (v === "oh") {
    const ry = 46 + open * 46;
    const rx = 44 + open * 26;
    ctx.fillStyle = "#4c1122";
    ctx.beginPath(); ctx.ellipse(0, 8, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath(); ctx.ellipse(0, ry * 0.45, rx * 0.65, ry * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 8, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (v === "ee" || v === "fv") {
    const mh = v === "ee" ? 54 + open * 36 : 38 + open * 28;
    const mw = v === "ee" ? 146 : 106;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.roundRect(-mw, -mh / 2 + 4, mw * 2, mh, 28); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-mw + 18, 4); ctx.lineTo(mw - 18, 4); ctx.stroke();
  } else if (v === "shout") {
    const mw = 150;
    const mh = 116 + open * 42;
    ctx.fillStyle = "#5c1420";
    ctx.beginPath(); ctx.roundRect(-mw, -44, mw * 2, mh, 44); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw + 22, -40, mw * 2 - 44, 34);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath(); ctx.ellipse(0, mh - 70, 84, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-mw, -44, mw * 2, mh, 44); ctx.stroke();
  } else {
    const mh = 54 + open * 72;
    const mw = 98 + open * 42;
    ctx.fillStyle = "#5c1420";
    ctx.beginPath();
    ctx.moveTo(-mw, -24);
    ctx.lineTo(mw, -24);
    ctx.quadraticCurveTo(mw, mh, 0, mh);
    ctx.quadraticCurveTo(-mw, mh, -mw, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw + 18, -20, mw * 2 - 36, 28);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath(); ctx.ellipse(0, mh - 24, mw * 0.56, Math.max(16, mh * 0.26), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-mw, -24);
    ctx.lineTo(mw, -24);
    ctx.quadraticCurveTo(mw, mh, 0, mh);
    ctx.quadraticCurveTo(-mw, mh, -mw, -24);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

// --- Stylized Beveled Roblox GFX Block Head & Matching Curved Front Face ---
function makeRobloxGfxHeadGeometry() {
  const geo = new RoundedBoxGeometry(0.54, 0.49, 0.50, 6, 0.125);
  geo.translate(0, 0.245, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Gentle front cheek fullness & slight convex face bulge (eliminates harsh flat plane!)
    const cheekFactor = Math.max(0, 1 - Math.abs(y - 0.15) * 5);
    x *= 1 + 0.035 * cheekFactor;
    if (z > 0.06) {
      z += 0.016 * Math.cos(Math.min(Math.PI / 2, Math.abs(x) * 3.2));
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeCurvedFaceGeometry() {
  const geo = new THREE.PlaneGeometry(0.47, 0.42, 14, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = 0.254 + 0.016 * Math.cos(Math.min(Math.PI / 2, Math.abs(x) * 3.2));
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// --- Sculpted Tapered Curved 3D Hair Lock Geometry (OUTWARD winding!) ---
function makeHairLockGeo(length, rx, rz, bendX = 0, bendY = 0, bendZ = 0, segs = 9, radSegs = 10) {
  const positions = [];
  const uvs = [];
  const indices = [];

  const spine = (t) => new THREE.Vector3(bendX * t * t, length * t + bendY * t * t, bendZ * t * t);
  const tangent = (t) => {
    const d = new THREE.Vector3(2 * bendX * t, length + 2 * bendY * t, 2 * bendZ * t);
    return d.lengthSq() < 1e-6 ? new THREE.Vector3(0, 1, 0) : d.normalize();
  };

  const rings = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = spine(t);
    const T = tangent(t);
    const ref = Math.abs(T.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const N = new THREE.Vector3().crossVectors(ref, T).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    // Swells slightly around t=0.2, tapers smoothly to a crisp anime point at t=1.0
    const taper = Math.max(0.015, Math.sin(Math.pow(1 - t, 0.72) * Math.PI * 0.5) * (1.0 + 0.14 * Math.sin(t * Math.PI)));
    const ring = [];
    for (let j = 0; j < radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const vx = Math.cos(a) * rx * taper;
      const vz = Math.sin(a) * rz * taper;
      const pt = p.clone().addScaledVector(N, vx).addScaledVector(B, vz);
      ring.push(positions.length / 3);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(j / radSegs, t);
    }
    rings.push(ring);
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const nj = (j + 1) % radSegs;
      const a = rings[i][j];
      const b = rings[i][nj];
      const c = rings[i + 1][nj];
      const d = rings[i + 1][j];
      // Always outward winding for right-handed frame (T, N, B) regardless of sweep direction!
      indices.push(a, b, d, b, c, d);
    }
  }

  // Cap base at t=0
  const baseIdx = positions.length / 3;
  positions.push(0, 0, 0);
  uvs.push(0.5, 0);
  for (let j = 0; j < radSegs; j++) {
    const nj = (j + 1) % radSegs;
    indices.push(baseIdx, rings[0][nj], rings[0][j]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// --- Tapered 3D Sweat Teardrop Geometry ---
function makeTeardropGeo() {
  const pts = [
    new THREE.Vector2(0.0, -0.048),
    new THREE.Vector2(0.026, -0.036),
    new THREE.Vector2(0.032, -0.015),
    new THREE.Vector2(0.020, 0.015),
    new THREE.Vector2(0.008, 0.040),
    new THREE.Vector2(0.0, 0.056),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

const SHARED_HEAD_GEO = makeRobloxGfxHeadGeometry();
const SHARED_FACE_GEO = makeCurvedFaceGeometry();
const SHARED_EAR_GEO = new THREE.SphereGeometry(0.068, 12, 10);
const SHARED_CHEEK_GEO = new THREE.SphereGeometry(0.095, 14, 12);
const SHARED_TEARDROP_GEO = makeTeardropGeo();
const RBOX = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w * 0.45, h * 0.45, d * 0.45));

// --- Articulated 3D Hand with 4 Two-Segment Fingers + Thumb ---
function makeArticulatedHand(skinMat, outlineMat, outlineList, addMeshFn, side) {
  const root = new THREE.Group();
  const palm = addMeshFn(root, RBOX(0.17, 0.11, 0.15, 0.04), skinMat, 0.009);
  palm.position.y = -0.04;

  const fingers = [];
  const xs = [-0.054, -0.018, 0.018, 0.054];
  const lens = [0.078, 0.088, 0.082, 0.068];

  for (let i = 0; i < 4; i++) {
    const base = new THREE.Group();
    base.position.set(xs[i] * side, -0.082, 0.018);
    const prox = addMeshFn(base, RBOX(0.039, lens[i], 0.048, 0.017), skinMat, 0.007);
    prox.position.y = -lens[i] * 0.48;
    const tip = new THREE.Group();
    tip.position.y = -lens[i] * 0.88;
    const dist = addMeshFn(tip, RBOX(0.037, 0.062, 0.044, 0.016), skinMat, 0.007);
    dist.position.y = -0.028;
    base.add(tip);
    root.add(base);
    fingers.push({ base, tip });
  }

  // Opposable Thumb on inner side (-side faces torso center)
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-side * 0.088, -0.045, 0.042);
  thumbBase.rotation.set(-0.25, 0, -side * 0.52);
  const tProx = addMeshFn(thumbBase, RBOX(0.044, 0.068, 0.048, 0.018), skinMat, 0.007);
  tProx.position.y = -0.032;
  const thumbTip = new THREE.Group();
  thumbTip.position.y = -0.06;
  const tDist = addMeshFn(thumbTip, RBOX(0.04, 0.052, 0.044, 0.016), skinMat, 0.007);
  tDist.position.y = -0.024;
  thumbBase.add(thumbTip);
  root.add(thumbBase);

  return { root, fingers, thumbBase, thumbTip, side, lastMode: "" };
}

function applyHandPose(rig, mode = "relaxed") {
  if (!rig || rig.lastMode === mode) return;
  rig.lastMode = mode;
  const s = rig.side;
  rig.fingers.forEach((f, idx) => {
    const spreadZ = (idx - 1.5) * 0.14 * s;
    if (mode === "fist") {
      f.base.rotation.set(-1.38, 0, 0);
      f.tip.rotation.set(-1.35, 0, 0);
    } else if (mode === "point") {
      if (idx === 0) {
        f.base.rotation.set(-0.08, 0, -s * 0.05);
        f.tip.rotation.set(-0.05, 0, 0);
      } else {
        f.base.rotation.set(-1.42, 0, 0);
        f.tip.rotation.set(-1.32, 0, 0);
      }
    } else if (mode === "spread") {
      f.base.rotation.set(-0.12, 0, spreadZ * 1.45);
      f.tip.rotation.set(-0.10, 0, 0);
    } else if (mode === "grip") {
      f.base.rotation.set(-0.88, 0, 0);
      f.tip.rotation.set(-0.92, 0, 0);
    } else {
      f.base.rotation.set(-0.28 - idx * 0.05, 0, spreadZ * 0.35);
      f.tip.rotation.set(-0.32 - idx * 0.04, 0, 0);
    }
  });

  if (mode === "fist") {
    rig.thumbBase.rotation.set(-0.95, 0, s * 0.42);
    rig.thumbTip.rotation.set(-0.82, 0, 0);
  } else if (mode === "point") {
    rig.thumbBase.rotation.set(-0.72, 0, s * 0.25);
    rig.thumbTip.rotation.set(-0.48, 0, 0);
  } else if (mode === "spread") {
    rig.thumbBase.rotation.set(-0.12, 0, -s * 0.72);
    rig.thumbTip.rotation.set(-0.10, 0, 0);
  } else if (mode === "grip") {
    rig.thumbBase.rotation.set(-0.68, 0, s * 0.15);
    rig.thumbTip.rotation.set(-0.62, 0, 0);
  } else {
    rig.thumbBase.rotation.set(-0.28, 0, -s * 0.45);
    rig.thumbTip.rotation.set(-0.22, 0, 0);
  }
}

export function createCharacter3D(name, roleType = "") {
  const st = resolveStyle(name, roleType);
  const root = new THREE.Group();
  root.name = `char_${name}`;

  const outlineMeshes = [];
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x161124, side: THREE.BackSide });
  const gfxUniforms = {
    uRimColor: { value: new THREE.Color(0xfff1c9) },
    uRimStrength: { value: 0.36 },
    uFrostMix: { value: 0.0 },
  };
  const fabricBump = getFabricBumpTexture();

  const skinMat = makeGfxToonMat(st.skin, { shadowTint: 0xd87458, specPop: 0.0 }, gfxUniforms);
  const cheekMat = makeGfxToonMat(0xf59e8b, { shadowTint: 0xe06b60, specPop: 0.0 }, gfxUniforms);
  const torsoMat = makeGfxToonMat(0xffffff, { map: makeTorsoTexture(st), bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x4f5680, specPop: 0.0 }, gfxUniforms);
  const sleeveMat = makeGfxToonMat(0xffffff, { map: makeSleeveTexture(st), bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x4f5680, specPop: 0.0 }, gfxUniforms);
  const cuffMat = makeGfxToonMat(st.trim || st.shirt, { shadowTint: 0x454a73, specPop: 0.0 }, gfxUniforms);
  const pantsMat = makeGfxToonMat(0xffffff, { map: makePantsTexture(st), bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x3b4266, specPop: 0.0 }, gfxUniforms);
  const hairMat = makeGfxToonMat(0xffffff, { map: makeHairTexture(st.hair), shadowTint: 0x3f3c5c, specPop: 0.08 }, gfxUniforms);
  const shoeSoleMat = makeGfxToonMat(0xf8fafc, { shadowTint: 0x6f7a9c, specPop: 0.08 }, gfxUniforms);
  const shoeTopMat = makeGfxToonMat(st.shoe || 0x1d4ed8, { shadowTint: 0x3b4166, specPop: 0.24 }, gfxUniforms);
  const shoeStripeMat = makeGfxToonMat(0x161124, { shadowTint: 0x161124, specPop: 0.0 }, gfxUniforms);
  const beltMat = makeGfxToonMat(st.belt || 0x3b2316, { shadowTint: 0x261710, specPop: 0.14 }, gfxUniforms);
  const goldMat = makeGfxToonMat(0xf2c14e, { shadowTint: 0xa66e1a, specPop: 0.35 }, gfxUniforms);
  const whiteCordMat = makeGfxToonMat(0xf4f6f8, { shadowTint: 0x7b88a8, specPop: 0.0 }, gfxUniforms);
  const sweatMat = makeGfxToonMat(0x38bdf8, { shadowTint: 0x0284c7, specPop: 0.45 }, gfxUniforms);

  const addOutlinedMesh = (parent, geo, mat, thickness = 0.014) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (thickness > 0) {
      const out = new THREE.Mesh(makeExtrudedOutlineGeo(geo, thickness), outlineMat);
      out.visible = true; // ENABLED BY DEFAULT in roblox_cinema!
      mesh.add(out);
      outlineMeshes.push(out);
    }
    parent.add(mesh);
    return mesh;
  };

  const body = new THREE.Group();
  const baseScale = [st.width, st.height, st.width];
  body.scale.set(...baseScale);
  root.add(body);

  // Pelvis pivot
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.78;
  body.add(pelvis);

  const lowerTorso = addOutlinedMesh(pelvis, RBOX(0.54, 0.24, 0.30, 0.055), pantsMat, 0.014);
  lowerTorso.position.y = 0.02;

  if (st.belt) {
    const belt = addOutlinedMesh(pelvis, RBOX(0.57, 0.075, 0.33, 0.025), beltMat, 0.01);
    belt.position.y = 0.11;
    const buckle = new THREE.Mesh(RBOX(0.11, 0.085, 0.05, 0.015), goldMat);
    buckle.position.set(0, 0.11, 0.16);
    pelvis.add(buckle);
  }

  if (st.skirt) {
    const skirtMat = makeGfxToonMat(st.pants || 0x312e81, { bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x353159 }, gfxUniforms);
    const skirt = addOutlinedMesh(pelvis, RBOX(0.60, 0.28, 0.38, 0.06), skirtMat, 0.014);
    skirt.position.y = -0.10;
  }

  // Seamless 2-Segment Legs + Spherical Knee Cap + Multi-Part Sneakers
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.145, -0.05, 0);
    const thigh = addOutlinedMesh(hip, RBOX(0.25, 0.36, 0.26, 0.055), pantsMat, 0.014);
    thigh.position.y = -0.18;

    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);

    const shinMat = st.shorts ? skinMat : pantsMat;
    const kneeCap = addOutlinedMesh(knee, new THREE.SphereGeometry(0.105, 12, 10), shinMat, 0);
    kneeCap.position.y = 0.0;

    const shin = addOutlinedMesh(knee, RBOX(0.24, 0.29, 0.25, 0.05), shinMat, 0.014);
    shin.position.y = -0.145;

    const bootCuff = addOutlinedMesh(knee, RBOX(0.262, 0.062, 0.272, 0.025), st.shorts ? shoeTopMat : cuffMat, 0.01);
    bootCuff.position.y = -0.255;

    // Multi-Part Sneaker (white midsole, dark accent stripe, colored upper, white toe-cap, lace bars)
    const shoeUpper = addOutlinedMesh(knee, RBOX(0.262, 0.108, 0.33, 0.038), shoeTopMat, 0.012);
    shoeUpper.position.set(0, -0.312, 0.04);

    const toeCap = addOutlinedMesh(knee, RBOX(0.248, 0.072, 0.12, 0.032), shoeSoleMat, 0.008);
    toeCap.position.set(0, -0.326, 0.165);

    const shoeSole = addOutlinedMesh(knee, RBOX(0.274, 0.05, 0.365, 0.02), shoeSoleMat, 0.011);
    shoeSole.position.set(0, -0.37, 0.05);

    const soleStripe = new THREE.Mesh(RBOX(0.28, 0.014, 0.37, 0.005), shoeStripeMat);
    soleStripe.position.set(0, -0.354, 0.05);
    knee.add(soleStripe);

    for (let li = 0; li < 2; li++) {
      const lace = new THREE.Mesh(RBOX(0.14, 0.016, 0.022, 0.007), shoeSoleMat);
      lace.position.set(0, -0.272 - li * 0.022, 0.11 + li * 0.038);
      lace.rotation.x = 0.25;
      knee.add(lace);
    }

    pelvis.add(hip);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 0.14;
  pelvis.add(torso);

  const upperTorso = addOutlinedMesh(torso, RBOX(0.58, 0.48, 0.32, 0.065), torsoMat, 0.014);
  upperTorso.position.y = 0.23;

  // Plush 3D Hood Collar / Mantle + Hanging Drawstrings + Raised Kangaroo Pocket
  if (st.kind === "hoodie") {
    const hoodRing = addOutlinedMesh(torso, new THREE.TorusGeometry(0.195, 0.062, 12, 24), cuffMat, 0.012);
    hoodRing.rotation.x = Math.PI / 2 - 0.18;
    hoodRing.position.set(0, 0.465, -0.02);
    const hoodBack = addOutlinedMesh(torso, RBOX(0.45, 0.19, 0.25, 0.075), cuffMat, 0.012);
    hoodBack.position.set(0, 0.44, -0.155);

    // 3D Hanging White Drawstrings with dark tips
    for (const [sx, len] of [[-0.085, 0.19], [0.085, 0.165]]) {
      const cord = addOutlinedMesh(torso, new THREE.CylinderGeometry(0.013, 0.013, len, 8), whiteCordMat, 0.005);
      cord.position.set(sx, 0.37 - len * 0.3, 0.172);
      cord.rotation.z = sx * 0.4;
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.028, 8), shoeStripeMat);
      tip.position.set(sx + sx * 0.03, 0.37 - len * 0.8, 0.173);
      torso.add(tip);
    }

    // Raised 3D Beveled Kangaroo Pocket
    const pocket = addOutlinedMesh(torso, RBOX(0.35, 0.145, 0.055, 0.022), cuffMat, 0.009);
    pocket.position.set(0, 0.125, 0.155);
  } else {
    const collarMat = st.mantle
      ? makeGfxToonMat(st.mantle, { bumpMap: fabricBump, bumpScale: 0.006, shadowTint: 0x304a52 }, gfxUniforms)
      : cuffMat;
    const collarRing = addOutlinedMesh(torso, new THREE.TorusGeometry(0.185, 0.046, 10, 22), collarMat, 0.009);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 0.47, 0);
  }

  if (st.cape) {
    const capeMat = makeGfxToonMat(st.cape, { bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x2e4a52 }, gfxUniforms);
    const cape = addOutlinedMesh(torso, RBOX(0.50, 0.58, 0.06, 0.028), capeMat, 0.012);
    cape.position.set(0, 0.18, -0.20);
    cape.rotation.x = 0.14;
  }
  if (st.backpack) {
    const packMat = makeGfxToonMat(st.backpack, { bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x333c66 }, gfxUniforms);
    const pack = addOutlinedMesh(torso, RBOX(0.40, 0.40, 0.20, 0.065), packMat, 0.012);
    pack.position.set(0, 0.21, -0.24);
    const pocket = addOutlinedMesh(torso, RBOX(0.30, 0.16, 0.06, 0.025), cuffMat, 0.008);
    pocket.position.set(0, 0.12, -0.35);
    for (const sx of [-0.18, 0.18]) {
      const strap = new THREE.Mesh(RBOX(0.065, 0.42, 0.34, 0.02), packMat);
      strap.position.set(sx, 0.29, -0.02);
      torso.add(strap);
    }
  }

  // Seamless 2-Segment Arms + Tucked Internal Joint Caps + Articulated Hands!
  const makeArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.37, 0.39, 0);

    // Tucked internal shoulder joint ball (no outline so zero football-pad bulge!)
    const shCap = addOutlinedMesh(shoulder, new THREE.SphereGeometry(0.098, 12, 10), sleeveMat, 0);
    shCap.position.set(-sx * 0.025, 0.01, 0);

    const upper = addOutlinedMesh(shoulder, RBOX(0.224, 0.29, 0.224, 0.055), sleeveMat, 0.013);
    upper.position.y = -0.105;

    const elbow = new THREE.Group();
    elbow.position.y = -0.24;
    shoulder.add(elbow);

    const elCap = addOutlinedMesh(elbow, new THREE.SphereGeometry(0.095, 12, 10), sleeveMat, 0);
    elCap.position.y = 0;

    const fore = addOutlinedMesh(elbow, RBOX(0.218, 0.22, 0.218, 0.05), sleeveMat, 0.013);
    fore.position.y = -0.105;

    const cuff = addOutlinedMesh(elbow, RBOX(0.236, 0.068, 0.236, 0.025), cuffMat, 0.01);
    cuff.position.y = -0.195;

    const handRig = makeArticulatedHand(skinMat, outlineMat, outlineMeshes, addOutlinedMesh, sx);
    handRig.root.position.y = -0.22;
    elbow.add(handRig.root);
    applyHandPose(handRig, "relaxed");

    const socket = new THREE.Group();
    socket.position.set(0, -0.31, 0.08);
    elbow.add(socket);

    torso.add(shoulder);
    return { shoulder, elbow, handRig, socket };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  if (st.staff) {
    const woodMat = makeGfxToonMat(0x7c4a21, { shadowTint: 0x3b2210 }, gfxUniforms);
    const staffShaft = addOutlinedMesh(armR.socket, new THREE.CylinderGeometry(0.032, 0.026, 1.38, 12), woodMat, 0.008);
    staffShaft.position.set(0.02, 0.16, 0.08);
    staffShaft.rotation.x = Math.PI / 2 - 0.18;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), goldMat);
    knob.position.set(0, 0.72, 0);
    staffShaft.add(knob);
  }

  // --- Stylized Beveled Roblox Block Head + 3D Ears + Curved Face + Puffed Cheeks + Sweat ---
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.455;
  torso.add(headGroup);

  addOutlinedMesh(headGroup, SHARED_HEAD_GEO, skinMat, 0.015);

  // 3D Rounded Ears
  for (const sx of [-1, 1]) {
    const ear = addOutlinedMesh(headGroup, SHARED_EAR_GEO, skinMat, 0.0075);
    ear.position.set(sx * 0.278, 0.23, -0.01);
    ear.scale.set(0.65, 1.15, 0.92);
  }

  // Dynamic 3D Puffing Rosy Cheeks (visible when viseme === "puff")
  const cheekL = addOutlinedMesh(headGroup, SHARED_CHEEK_GEO, cheekMat, 0.0075);
  cheekL.position.set(-0.188, 0.145, 0.195);
  cheekL.visible = false;
  const cheekR = addOutlinedMesh(headGroup, SHARED_CHEEK_GEO, cheekMat, 0.0075);
  cheekR.position.set(0.188, 0.145, 0.195);
  cheekR.visible = false;

  // Animated 3D Glossy Sweat Droplets
  const sweatGroup = new THREE.Group();
  sweatGroup.visible = false;
  const sweatDrops = [];
  for (const [sx, sy, sz, rz, sc] of [
    [-0.29, 0.36, 0.18, 0.22, 1.0],
    [-0.32, 0.23, 0.19, 0.15, 0.78],
    [0.29, 0.33, 0.18, -0.22, 0.88],
  ]) {
    const drop = addOutlinedMesh(sweatGroup, SHARED_TEARDROP_GEO, sweatMat, 0.005);
    drop.position.set(sx, sy, sz);
    drop.rotation.z = rz;
    drop.scale.setScalar(sc);
    drop.userData = { baseY: sy, ph: sx * 10 + sy * 5 };
    sweatDrops.push(drop);
  }
  headGroup.add(sweatGroup);

  // High-Res 1024x1024 Curved Planar Face
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 1024; faceCanvas.height = 1024;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const faceMesh = new THREE.Mesh(SHARED_FACE_GEO, faceMat);
  faceMesh.position.set(0, 0.235, 0);
  headGroup.add(faceMesh);

  drawRobloxFace(faceCtx, 1024, 1024, { emotion: "binh_thuong", viseme: "closed", mouthOpen: 0 });
  faceTex.needsUpdate = true;

  // --- Sculpted Tapered 3D Anime / Roblox Hair Locks (ZERO Sausage Spheres!) ---
  const addLock = (x, y, z, rxRot, ryRot, rzRot, len, radX, radZ, bx = 0, by = 0, bz = 0, mat = hairMat, outlineT = 0.011) => {
    const geo = makeHairLockGeo(len, radX, radZ, bx, by, bz);
    const m = addOutlinedMesh(headGroup, geo, mat, outlineT);
    m.position.set(x, y, z);
    m.rotation.set(rxRot, ryRot, rzRot);
    return m;
  };

  if (st.hairStyle === "bald_elder") {
    addLock(-0.23, 0.22, -0.02, -0.25, 0, 0.45, 0.20, 0.072, 0.068, -0.05, 0, -0.04);
    addLock(-0.24, 0.16, -0.09, -0.4, 0, 0.52, 0.18, 0.062, 0.058, -0.04, 0, -0.06);
    addLock(0.23, 0.22, -0.02, -0.25, 0, -0.45, 0.20, 0.072, 0.068, 0.05, 0, -0.04);
    addLock(0.24, 0.16, -0.09, -0.4, 0, -0.52, 0.18, 0.062, 0.058, 0.04, 0, -0.06);
    const backHair = addOutlinedMesh(headGroup, RBOX(0.50, 0.20, 0.22, 0.085), hairMat, 0.012);
    backHair.position.set(0, 0.23, -0.19);
  } else {
    // Solid crown & back skull cap nestled neatly behind forehead hairline
    const cap = addOutlinedMesh(headGroup, RBOX(0.555, 0.135, 0.50, 0.075), hairMat, 0.012);
    cap.position.set(0, 0.468, -0.04);
    const back = addOutlinedMesh(headGroup, RBOX(0.555, 0.36, 0.22, 0.09), hairMat, 0.013);
    back.position.set(0, 0.285, -0.185);

    if (st.hairStyle !== "buzz") {
      // Tapered temple sideburns framing both sides cleanly
      addLock(-0.268, 0.40, 0.06, 0.12, 0, 0.08, -0.20, 0.052, 0.075, -0.015, 0, 0.02, hairMat, 0.009);
      addLock(0.268, 0.40, 0.06, 0.12, 0, -0.08, -0.20, 0.052, 0.075, 0.015, 0, 0.02, hairMat, 0.009);
    }

    if (st.hat) {
      // Keep bangs soft & tucked cleanly under hat brim so nothing pokes through!
      addLock(-0.15, 0.45, 0.20, 0.18, 0, 0.45, 0.11, 0.062, 0.042, -0.02, -0.02, 0.02);
      addLock(0.15, 0.45, 0.20, 0.18, 0, -0.45, 0.11, 0.062, 0.042, 0.02, -0.02, 0.02);
    } else if (st.hairStyle === "spiky_bully") {
      // 7 swept-up feathered pointed brown hair spikes fanning upward/backward (matches Hùng!)
      addLock(0.0, 0.48, 0.16, -0.28, 0, 0.0, 0.28, 0.105, 0.088, 0.0, 0.0, -0.11);
      addLock(-0.11, 0.48, 0.14, -0.22, 0, 0.18, 0.26, 0.092, 0.082, -0.04, 0.0, -0.10);
      addLock(0.11, 0.48, 0.14, -0.22, 0, -0.18, 0.26, 0.092, 0.082, 0.04, 0.0, -0.10);
      addLock(-0.20, 0.47, 0.08, -0.18, 0, 0.34, 0.22, 0.078, 0.076, -0.06, 0.0, -0.08);
      addLock(0.20, 0.47, 0.08, -0.18, 0, -0.34, 0.22, 0.078, 0.076, 0.06, 0.0, -0.08);
      addLock(-0.08, 0.50, -0.02, -0.45, 0, 0.12, 0.23, 0.09, 0.082, -0.02, 0, -0.12);
      addLock(0.08, 0.50, -0.02, -0.45, 0, -0.12, 0.23, 0.09, 0.082, 0.02, 0, -0.12);
      // Bold brow tuft cleanly above eyebrows
      addLock(-0.06, 0.47, 0.21, 0.30, 0, -0.45, 0.13, 0.068, 0.048, 0.04, -0.02, 0.03);
    } else if (st.hairStyle === "messy_anime") {
      // 3 curved forehead bangs (ending cleanly above eyebrows!) + 4 flaring side/crown locks (matches Bi!)
      addLock(-0.15, 0.48, 0.20, 0.22, 0, 0.54, 0.17, 0.078, 0.056, -0.04, -0.04, 0.05);
      addLock(-0.01, 0.49, 0.21, 0.24, 0, -0.46, 0.18, 0.082, 0.058, 0.04, -0.05, 0.05);
      addLock(0.14, 0.48, 0.19, 0.22, 0, -0.62, 0.16, 0.074, 0.054, 0.05, -0.03, 0.04);
      // Dynamic flaring side & crown locks
      addLock(-0.24, 0.47, 0.06, 0.0, 0, 0.88, 0.22, 0.082, 0.072, -0.06, 0.05, -0.04);
      addLock(0.24, 0.47, 0.06, 0.0, 0, -0.88, 0.22, 0.082, 0.072, 0.06, 0.05, -0.04);
      addLock(-0.07, 0.50, 0.02, -0.18, 0, 0.36, 0.22, 0.09, 0.078, -0.05, 0, -0.07);
      addLock(0.09, 0.50, 0.0, -0.24, 0, -0.42, 0.21, 0.086, 0.076, 0.06, 0, -0.08);
    } else if (st.hairStyle === "long_ponytail") {
      addLock(-0.14, 0.48, 0.20, 0.22, 0, 0.38, 0.15, 0.076, 0.052, -0.02, -0.02, 0.04);
      addLock(0.12, 0.48, 0.20, 0.22, 0, -0.44, 0.15, 0.076, 0.052, 0.03, -0.02, 0.04);
      addLock(-0.26, 0.38, 0.08, 0.08, 0, 0.12, -0.34, 0.076, 0.072, -0.04, 0, 0.04);
      addLock(0.26, 0.38, 0.08, 0.08, 0, -0.12, -0.34, 0.076, 0.072, 0.04, 0, 0.04);
      addLock(0.0, 0.32, -0.28, -0.25, 0, 0, -0.46, 0.105, 0.095, 0.0, 0, -0.16);
    } else if (st.hairStyle === "neat_parted") {
      addLock(-0.08, 0.48, 0.18, 0.15, 0, -0.78, 0.24, 0.088, 0.068, 0.06, -0.02, 0.04);
      addLock(0.08, 0.48, 0.16, 0.1, 0, 0.52, 0.16, 0.074, 0.058, -0.03, -0.02, 0.03);
      addLock(0.0, 0.50, -0.02, -0.32, 0, -0.12, 0.19, 0.095, 0.082, 0.02, 0, -0.08);
    } else if (st.hairStyle === "short_wave") {
      addLock(-0.12, 0.48, 0.20, 0.20, 0, 0.42, 0.16, 0.076, 0.056, -0.02, -0.02, 0.04);
      addLock(0.12, 0.48, 0.20, 0.20, 0, -0.48, 0.16, 0.076, 0.056, 0.03, -0.02, 0.04);
      addLock(0.0, 0.50, 0.04, -0.12, 0, 0.16, 0.19, 0.092, 0.08, 0.02, 0, -0.06);
      addLock(-0.22, 0.47, 0.04, 0, 0, 0.62, 0.16, 0.068, 0.062, -0.03, 0, -0.04);
      addLock(0.22, 0.47, 0.04, 0, 0, -0.62, 0.16, 0.068, 0.062, 0.03, 0, -0.04);
    }
  }

  // Sculpted Multi-Lock Pointed Elder Beard & Mustache
  if (st.beard) {
    const bMat = makeGfxToonMat(0xf3f4f6, { shadowTint: 0x8a95b5, specPop: 0.08 }, gfxUniforms);
    addLock(0.0, 0.06, 0.24, 0.18, 0, 0, -0.29, 0.115, 0.075, 0, 0, 0.04, bMat, 0.01);
    addLock(-0.09, 0.07, 0.22, 0.12, 0, 0.18, -0.22, 0.08, 0.06, -0.02, 0, 0.02, bMat, 0.009);
    addLock(0.09, 0.07, 0.22, 0.12, 0, -0.18, -0.22, 0.08, 0.06, 0.02, 0, 0.02, bMat, 0.009);
    addLock(-0.03, 0.10, 0.27, 0.05, 0, -1.25, 0.15, 0.046, 0.042, 0.02, -0.03, 0, bMat, 0.007);
    addLock(0.03, 0.10, 0.27, 0.05, 0, 1.25, 0.15, 0.046, 0.042, -0.02, -0.03, 0, bMat, 0.007);
  } else if (st.mustache) {
    const mu = addOutlinedMesh(headGroup, RBOX(0.19, 0.046, 0.052, 0.02), hairMat, 0.007);
    mu.position.set(0, 0.145, 0.275);
  }

  // Sculpted Adventurer Hat with White Feather
  if (st.hat) {
    const hatMat = makeGfxToonMat(0xc98a42, { bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x6b4528 }, gfxUniforms);
    const bandMat = makeGfxToonMat(0x5a3518, { shadowTint: 0x301b0d }, gfxUniforms);
    const brim = addOutlinedMesh(headGroup, new THREE.CylinderGeometry(0.42, 0.44, 0.055, 28), hatMat, 0.012);
    brim.position.set(0, 0.445, 0); brim.rotation.x = -0.06;
    const crown = addOutlinedMesh(headGroup, new THREE.CylinderGeometry(0.25, 0.29, 0.23, 24), hatMat, 0.012);
    crown.position.set(0, 0.56, -0.01); crown.rotation.x = -0.06;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.292, 0.296, 0.055, 24), bandMat);
    band.position.set(0, 0.48, -0.01); band.rotation.x = -0.06;
    headGroup.add(band);
    addLock(-0.27, 0.54, -0.03, 0.15, 0, 0.55, 0.26, 0.036, 0.058, -0.04, 0, -0.04, whiteCordMat, 0.008);
  }

  // Robber removable ski mask
  let maskMesh = null;
  if (st.mask) {
    maskMesh = new THREE.Group();
    const maskMat = makeGfxToonMat(0x161b26, { bumpMap: fabricBump, bumpScale: 0.008, shadowTint: 0x0b0d14 }, gfxUniforms);
    const shell = addOutlinedMesh(maskMesh, RBOX(0.558, 0.505, 0.52, 0.125), maskMat, 0.013);
    shell.position.y = 0.245;
    const slitMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const sL = new THREE.Mesh(RBOX(0.12, 0.052, 0.035, 0.012), slitMat);
    sL.position.set(-0.10, 0.27, 0.265);
    const sR = new THREE.Mesh(RBOX(0.12, 0.052, 0.035, 0.012), slitMat);
    sR.position.set(0.10, 0.27, 0.265);
    maskMesh.add(sL, sR);
    headGroup.add(maskMesh);
  }

  // Rope coil when tied
  const ropeGroup = new THREE.Group();
  ropeGroup.visible = false;
  const ropeMat = makeGfxToonMat(0xd4a359, { shadowTint: 0x6b4c20 }, gfxUniforms);
  for (let i = 0; i < 3; i++) {
    const ring = addOutlinedMesh(ropeGroup, new THREE.TorusGeometry(0.39, 0.038, 10, 24), ropeMat, 0.008);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08 + i * 0.15;
  }
  torso.add(ropeGroup);

  // Soft Ambient-Occlusion contact shadow plane (tagged noDepthFX for BokehPass!)
  const aoShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.18),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  aoShadow.rotation.x = -Math.PI / 2;
  aoShadow.position.y = 0.012;
  aoShadow.userData.noDepthFX = true;
  root.add(aoShadow);

  let curVisualStyle = "roblox_cinema";

  const setVisualStyle = (mode) => {
    curVisualStyle = mode === "roblox_toon" || mode === "roblox_pbr" ? mode : "roblox_cinema";
    const showOut = curVisualStyle !== "roblox_pbr";
    const sc = curVisualStyle === "roblox_toon" ? 1.008 : 1.0;
    for (const om of outlineMeshes) {
      om.visible = showOut;
      om.scale.setScalar(sc);
    }
  };

  const setStasisAura = ({ frozen = false, heroActive = false } = {}) => {
    if (frozen) {
      gfxUniforms.uFrostMix.value = 0.34;
      gfxUniforms.uRimColor.value.setHex(0x67e8f9);
      gfxUniforms.uRimStrength.value = 0.92;
      outlineMat.color.setHex(0x38bdf8);
      faceMat.color.setHex(0xd8f3ff);
    } else if (heroActive) {
      gfxUniforms.uFrostMix.value = 0.0;
      gfxUniforms.uRimColor.value.setHex(0xfde047);
      gfxUniforms.uRimStrength.value = 0.78;
      outlineMat.color.setHex(0x161124);
      faceMat.color.setHex(0xffffff);
    } else {
      gfxUniforms.uFrostMix.value = 0.0;
      gfxUniforms.uRimColor.value.setHex(0xfff1c9);
      gfxUniforms.uRimStrength.value = 0.36;
      outlineMat.color.setHex(0x161124);
      faceMat.color.setHex(0xffffff);
    }
  };

  setVisualStyle("roblox_cinema");

  return {
    name,
    root,
    body,
    baseScale,
    pelvis,
    torso,
    headGroup,
    armL: armL.shoulder,
    elbowL: armL.elbow,
    handL: armL.handRig.root,
    handRigL: armL.handRig,
    armR: armR.shoulder,
    elbowR: armR.elbow,
    handR: armR.handRig.root,
    handRigR: armR.handRig,
    handSocketR: armR.socket,
    legL: legL.hip,
    kneeL: legL.knee,
    legR: legR.hip,
    kneeR: legR.knee,
    cheekL,
    cheekR,
    sweatGroup,
    sweatDrops,
    faceCanvas,
    faceCtx,
    faceTex,
    faceMat,
    lastFaceKey: "",
    maskMesh,
    ropeGroup,
    outlineMeshes,
    outlineMat,
    gfxUniforms,
    style: st,
    setVisualStyle,
    setStasisAura,
    setToonMode(enabled) {
      setVisualStyle(enabled ? "roblox_toon" : "roblox_cinema");
    },
  };
}

export function computePoseState(c, opts = {}) {
  const {
    pose = "idle",
    emotion = "binh_thuong",
    t = 0,
    u = 0.5,
    mouthOpen = 0,
    frozen = false,
  } = opts;

  const ph = (c.name || "").split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 0.7;
  const animT = frozen ? 0 : t + ph;
  const breath = frozen ? 0 : Math.sin(animT * 2.5) * 0.022;
  const sway = frozen ? 0 : Math.sin(animT * 1.45) * 0.036;
  const weightX = frozen ? 0 : Math.sin(animT * 1.2) * 0.038;
  const nod = frozen ? 0 : Math.sin(animT * 2.2) * 0.052;
  const armSway = frozen ? 0 : Math.sin(animT * 1.9) * 0.068;

  const hasStaff = Boolean(c.style && c.style.staff);
  const st = {
    pelvisPos: [weightX, 0.78 + breath, 0],
    pelvisRot: [0, 0, sway * 0.5],
    torsoRot: [breath * 0.9, sway * 1.15, -sway * 0.45],
    headRot: [nod * 0.7, frozen ? 0 : Math.sin(animT * 0.95) * 0.11, frozen ? 0 : Math.sin(animT * 1.5) * 0.038],
    armL: [armSway, 0, -0.10 - Math.abs(breath) * 1.2],
    elbowL: [-0.14 - Math.abs(armSway), 0, 0],
    armR: [-armSway, 0, 0.10 + Math.abs(breath) * 1.2],
    elbowR: [-0.14 - Math.abs(armSway), 0, 0],
    legL: [0, 0, 0],
    kneeL: [0, 0, 0],
    legR: [0, 0, 0],
    kneeR: [0, 0, 0],
    squash: [1 - breath * 0.35, 1 + breath * 0.7, 1 - breath * 0.35],
    handL: emotion === "gian" ? "fist" : "relaxed",
    handR: hasStaff ? "grip" : emotion === "gian" ? "fist" : "relaxed",
  };

  if (pose === "sit") {
    st.pelvisPos = [0, 0.50 + breath * 0.45, 0];
    st.legL = [-1.48, 0, 0]; st.kneeL = [1.48, 0, 0];
    st.legR = [-1.48, 0, 0]; st.kneeR = [1.48, 0, 0];
    st.armL = [-0.46 + armSway * 0.5, 0, 0.18]; st.elbowL = [-0.68, 0, 0];
    st.armR = [-0.46 - armSway * 0.5, 0, -0.18]; st.elbowR = [-0.68, 0, 0];
  } else if (pose === "talk") {
    const energy = frozen ? 0 : (0.60 + clamp01(mouthOpen) * 1.15);
    const g = frozen ? 0 : Math.sin(animT * 6.8) * energy;
    const g2 = frozen ? 0 : Math.cos(animT * 4.8) * energy;
    const sq = frozen ? 0 : Math.sin(animT * 7.2) * 0.032 * energy;
    st.squash = [1 - sq * 0.5, 1 + sq, 1 - sq * 0.5];
    st.torsoRot = [breath * 1.3 + sq * 0.8, g2 * 0.12, -sway * 0.6];
    st.headRot = [Math.sin(animT * 5.6) * 0.095 * energy, Math.sin(animT * 2.7) * 0.15, Math.sin(animT * 3.3) * 0.06 * energy];
    st.armR = [-0.82 + g * 0.36, 0, -0.28]; st.elbowR = [-0.95 + g2 * 0.38, 0, 0];
    st.armL = [-0.52 - g * 0.25, 0, 0.28]; st.elbowL = [-0.68 - g2 * 0.28, 0, 0];
  } else if (pose === "walk") {
    const s = Math.sin(animT * 8.2);
    const bob = Math.abs(s);
    st.pelvisPos = [0, 0.78 + bob * 0.058, 0];
    st.pelvisRot = [0, s * 0.08, -s * 0.04];
    st.torsoRot = [0.08, -s * 0.12, 0];
    st.squash = [1 + (0.5 - bob) * 0.04, 1 - (0.5 - bob) * 0.06, 1 + (0.5 - bob) * 0.04];
    st.legL = [s * 0.64, 0, 0]; st.kneeL = [Math.max(0, -s) * 0.58, 0, 0];
    st.legR = [-s * 0.64, 0, 0]; st.kneeR = [Math.max(0, s) * 0.58, 0, 0];
    st.armL = [-s * 0.58, 0, 0.12]; st.elbowL = [-0.34, 0, 0];
    st.armR = [s * 0.58, 0, -0.12]; st.elbowR = [-0.34, 0, 0];
  } else if (pose === "run") {
    const s = Math.sin(animT * 13.5);
    const bob = Math.abs(s);
    st.pelvisPos = [0, 0.79 + bob * 0.11, 0];
    st.torsoRot = [0.30, -s * 0.18, 0];
    st.squash = [0.95 + (1 - bob) * 0.08, 1.07 - (1 - bob) * 0.12, 0.95 + (1 - bob) * 0.08];
    st.legL = [s * 0.96, 0, 0]; st.kneeL = [Math.max(0, -s) * 1.0, 0, 0];
    st.legR = [-s * 0.96, 0, 0]; st.kneeR = [Math.max(0, s) * 1.0, 0, 0];
    st.armL = [-s * 1.02, 0, 0.16]; st.elbowL = [-0.98, 0, 0];
    st.armR = [s * 1.02, 0, -0.16]; st.elbowR = [-0.98, 0, 0];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "jump_lunge") {
    const arc = Math.sin(clamp01(u) * Math.PI);
    const pop = easeOutBack(clamp01(u * 2.2));
    st.pelvisPos = [0, 0.86 + arc * 0.28, 0];
    st.torsoRot = [-0.20 * pop, -0.10, -0.04];
    st.headRot = [-0.20 * pop, 0, -0.04];
    // Outward heroic arms (armR +Z opens right, armL -Z opens left) so face stays 100% clear!
    st.armR = [-2.22 * pop, 0, 0.62]; st.elbowR = [-0.22, 0, 0];
    st.armL = [-1.42 * pop, 0, -0.62]; st.elbowL = [-0.45, 0, 0];
    st.legL = [-0.55, 0, -0.12]; st.kneeL = [0.75, 0, 0];
    st.legR = [0.35, 0, 0.12]; st.kneeR = [0.45, 0, 0];
    st.squash = [0.92, 1.12, 0.92];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "hands_on_hips") {
    st.torsoRot = [-0.06 + breath * 0.9, sway * 1.4, -sway * 0.6];
    // Outward elbow flare with hands resting cleanly at waist!
    st.armL = [0.12, 0, -0.58]; st.elbowL = [-0.25, 0, 1.05];
    st.armR = [0.12, 0, 0.58]; st.elbowR = [-0.25, 0, -1.05];
    st.legL = [0, 0, -0.09]; st.legR = [0, 0, 0.09];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "grab_collar") {
    const shake = frozen ? 0 : Math.sin(animT * 7.8) * 0.045;
    st.torsoRot = [0.16 + shake, -0.22 + sway, 0];
    st.armR = [-1.58 + shake * 2, 0.1, -0.08]; st.elbowR = [-0.15, 0, 0];
    st.armL = [-0.22, 0, 0.48]; st.elbowL = [-0.62, 0, 0];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "pinned") {
    const tremble = frozen ? 0 : Math.sin(animT * 9.5) * 0.028;
    st.torsoRot = [-0.09, tremble, 0];
    st.armL = [-0.36 + tremble, 0, 0.34]; st.elbowL = [-0.96, 0, 0];
    st.armR = [-0.36 - tremble, 0, -0.34]; st.elbowR = [-0.96, 0, 0];
    st.headRot = [0.06, tremble * 2, 0];
    st.squash = [1.03, 0.96, 1.03];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "point") {
    const pop = easeOutBack(clamp01(u * 3));
    st.armR = [-1.58 * pop + armSway * 0.7, 0, -0.08]; st.elbowR = [-0.08, 0, 0];
    st.armL = [0.1, 0, 0.58]; st.elbowL = [0, 0, -0.92];
    st.handR = "point"; st.handL = "fist";
  } else if (pose === "throw") {
    if (u < 0.34) {
      const p = u / 0.34;
      st.torsoRot = [-0.06 * p, -0.82 * p, 0];
      st.armR = [-2.55 * p, 0, -0.45]; st.elbowR = [-0.78 * p, 0, 0];
      st.legL = [-0.32 * p, 0, 0]; st.legR = [0.28 * p, 0, 0];
      st.squash = [1 + 0.08 * p, 1 - 0.09 * p, 1 + 0.08 * p];
      st.handR = "fist"; st.handL = "fist";
    } else if (u < 0.58) {
      const p = easeOutBack((u - 0.34) / 0.24);
      st.torsoRot = [0.24 * p, -0.82 + 1.48 * p, 0];
      st.armR = [-2.55 + 1.65 * p, 0, -0.18]; st.elbowR = [-0.78 * (1 - clamp01(p)), 0, 0];
      st.legL = [-0.44 * p, 0, 0]; st.legR = [0.42 * p, 0, 0];
      st.squash = [0.94, 1.08, 0.94];
      st.handR = "spread"; st.handL = "fist";
    } else {
      st.torsoRot = [0.20, 0.56, 0];
      st.armR = [-1.18, 0.22, -0.14];
      st.legL = [-0.35, 0, 0]; st.legR = [0.32, 0, 0];
      st.handR = "spread"; st.handL = "fist";
    }
  } else if (pose === "gasp") {
    // Spread arms OUT to torso/cheeks sides — NEVER cross in front of face!
    const pop = frozen ? 1 : easeOutBack(clamp01(u * 4));
    st.torsoRot = [-0.14 * pop, sway * 0.4, 0];
    st.armL = [-0.48 * pop, 0, 0.88 * pop]; st.elbowL = [-0.62, 0, 0];
    st.armR = [-0.48 * pop, 0, -0.88 * pop]; st.elbowR = [-0.62, 0, 0];
    st.squash = [0.95, 1.06, 0.95];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "hold_breath" || pose === "blow_balloon") {
    // One hand points playfully forward while other stays at chest side — face 100% unobstructed!
    const puff = frozen ? 0 : Math.sin(animT * 5.2) * 0.032;
    if (pose === "hold_breath") {
      // Right hand points outward toward frozen eraser, left fist rests cleanly at chest side!
      st.armL = [-0.26 + puff, 0, -0.28]; st.elbowL = [-0.72, 0, 0.15];
      st.armR = [-1.18 + puff, 0, 0.36]; st.elbowR = [-0.28, 0, 0];
      st.handL = "fist"; st.handR = "point";
    } else {
      st.armL = [-1.05 + puff, 0.36, 0.42]; st.elbowL = [-0.72, 0, 0];
      st.armR = [-1.05 + puff, -0.36, -0.42]; st.elbowR = [-0.72, 0, 0];
      st.handL = "grip"; st.handR = "grip";
    }
    st.headRot = [-0.04 + puff * 1.4, 0, 0];
    st.squash = [1.05 + puff, 0.97 - puff, 1.05 + puff];
  } else if (pose === "swim_practice") {
    const s = Math.sin(animT * 10);
    st.torsoRot = [0.46, Math.cos(animT * 10) * 0.20, 0];
    st.armL = [-1.6 + s * 1.4, 0, 0.2];
    st.armR = [-1.6 - s * 1.4, 0, -0.2];
    st.legL = [s * 0.32, 0, 0]; st.legR = [-s * 0.32, 0, 0];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "dunk_face") {
    const dip = frozen ? 0 : Math.sin(animT * 3.8) * 0.065;
    st.pelvisPos = [0, 0.62, 0];
    st.torsoRot = [1.06 + dip, 0, 0];
    st.headRot = [0.35, 0, 0];
    st.armL = [-0.55, 0, 0.28]; st.armR = [-0.55, 0, -0.28];
    st.kneeL = [0.46, 0, 0]; st.kneeR = [0.46, 0, 0];
  } else if (pose === "slip_trash") {
    if (u < 0.20) {
      const k = clamp01(u / 0.20);
      st.pelvisPos = [0, 0.85 - 0.12 * k, 0];
      st.pelvisRot = [0.68 * k, 0, 0];
      st.armL = [-2.25, 0, 0.65]; st.armR = [-2.25, 0, -0.65];
      st.legL = [-0.65 * k, 0, 0]; st.legR = [-0.95 * k, 0, 0];
      st.handL = "spread"; st.handR = "spread";
    } else if (u < 0.46) {
      const k = clamp01((u - 0.20) / 0.26);
      st.pelvisPos = [0, 0.72 - 0.34 * k, 0];
      st.pelvisRot = [0.68 - 2.08 * k, 0, 0];
      st.armL = [-2.35, 0, 0.42]; st.armR = [-2.35, 0, -0.42];
      st.legL = [0.35, 0, 0]; st.legR = [0.15, 0, 0];
      st.handL = "spread"; st.handR = "spread";
    } else {
      st.pelvisPos = [0, 0.24, 0];
      st.pelvisRot = [-1.45, 0, 0];
      st.armL = [-1.85, 0, 0.62]; st.armR = [-1.65, 0, -0.58];
      st.legL = [0.38, 0, 0]; st.legR = [-0.26, 0, 0];
      st.squash = [1.08, 0.92, 1.08];
      st.handL = "spread"; st.handR = "spread";
    }
  } else if (pose === "kneel_pant") {
    const pant = frozen ? 0 : Math.sin(animT * 8.5) * 0.04;
    st.pelvisPos = [0, 0.48, 0];
    st.torsoRot = [0.42 + pant, 0, 0];
    st.headRot = [0.22 + pant, 0, 0];
    st.kneeL = [1.55, 0, 0]; st.kneeR = [1.55, 0, 0];
    st.armL = [-0.62, 0, 0.22]; st.armR = [-0.62, 0, -0.22];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "clutch_throat") {
    const sh = frozen ? 0 : Math.sin(animT * 16) * 0.03;
    st.armL = [-1.38 + sh, 0.35, 0.45]; st.elbowL = [-1.25, 0, 0];
    st.armR = [-1.38 - sh, -0.35, -0.45]; st.elbowR = [-1.25, 0, 0];
    st.headRot = [-0.08, sh * 2, 0];
    st.handL = "grip"; st.handR = "grip";
  } else if (pose === "give_item" || pose === "receive_item") {
    const ext = easeOutBack(clamp01(u * 2.2));
    st.torsoRot = [0.14 * ext, 0, 0];
    st.armR = [-1.18 * ext, 0, -0.10]; st.elbowR = [-0.25, 0, 0];
    if (pose === "receive_item") { st.armL = [-1.12 * ext, 0, 0.14]; st.elbowL = [-0.28, 0, 0]; }
    st.handR = pose === "give_item" ? "grip" : "spread"; st.handL = "spread";
  } else if (pose === "flinch_back" || pose === "dodge" || pose === "surprised_back") {
    st.torsoRot = [-0.22, 0, 0];
    st.armL = [-0.88, 0.25, 0.58]; st.elbowL = [-0.62, 0, 0];
    st.armR = [-0.88, -0.25, -0.58]; st.elbowR = [-0.62, 0, 0];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "hold_head" || pose === "cover_mouth") {
    st.torsoRot = [pose === "hold_head" ? 0.22 : 0.06, 0, 0];
    st.armL = [-2.05, 0.35, 0.42]; st.elbowL = [-0.95, 0, 0];
    st.armR = [-2.05, -0.35, -0.42]; st.elbowR = [-0.95, 0, 0];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "cross_arms") {
    st.armL = [-0.88, 0.48, 0.12]; st.elbowL = [-1.15, 0, 0];
    st.armR = [-0.92, -0.48, -0.12]; st.elbowR = [-1.15, 0, 0];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "think_chin") {
    st.headRot = [0.08, 0.05, 0.06];
    st.armR = [-1.35, -0.2, -0.1]; st.elbowR = [-1.25, 0, 0];
    st.handR = "grip";
  } else if (pose === "wave_hand" || pose === "snap_fingers") {
    const sw = frozen ? 0 : Math.sin(animT * 10) * 0.25;
    st.armR = [-2.15, 0, -0.35 + sw]; st.elbowR = [-0.35, 0, 0];
    st.handR = "spread";
  } else if (pose === "hug") {
    st.torsoRot = [0.16, 0, 0];
    st.armL = [-1.25, 0.42, 0.15]; st.elbowL = [-0.45, 0, 0];
    st.armR = [-1.25, -0.42, -0.15]; st.elbowR = [-0.45, 0, 0];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "fall") {
    const p = easeOutBack(clamp01(u * 2.5));
    st.pelvisPos = [0, 0.24, 0];
    st.pelvisRot = [-1.48 * p, 0, 0];
    st.armL = [-2.25, 0, 0.58]; st.armR = [-2.15, 0, -0.52];
    st.legL = [0.38, 0, 0]; st.legR = [-0.28, 0, 0];
    st.squash = [1.08, 0.92, 1.08];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "aim") {
    st.armR = [-1.55, 0.05, 0]; st.elbowR = [-0.05, 0, 0];
    st.armL = [-1.35, -0.35, 0.2]; st.elbowL = [-0.35, 0, 0];
    st.handL = "grip"; st.handR = "grip";
  } else if (pose === "punch") {
    // Dynamic forward punch with torso lean, bold twist & athletic split-leg stride!
    const ext = frozen ? 0.92 : Math.sin(clamp01(u * 1.9) * Math.PI);
    st.torsoRot = [0.24, 0.68 * ext, 0];
    st.armR = [-1.62 * (0.65 + 0.35 * ext), 0, -0.10]; st.elbowR = [-0.08, 0, 0];
    st.armL = [-0.52, 0, 0.62]; st.elbowL = [-1.18, 0, 0];
    st.legL = [-0.48 * ext, 0, 0]; st.kneeL = [0.36 * ext, 0, 0];
    st.legR = [0.46 * ext, 0, 0]; st.kneeR = [0.22 * ext, 0, 0];
    st.squash = [0.95, 1.06 * ext + (1 - ext), 0.95];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "swat") {
    const sw = Math.sin(clamp01(u) * Math.PI);
    st.torsoRot = [0, -0.52 * sw, 0];
    st.armR = [-1.48, -0.6 * sw, -0.52]; st.elbowR = [-0.2, 0, 0];
    st.handR = "spread";
  } else if (pose === "fight") {
    const s = Math.sin(animT * 11.5);
    st.pelvisPos = [0, 0.78 + Math.abs(s) * 0.05, 0];
    st.torsoRot = [0.16, s * 0.48, 0];
    st.armR = [-1.38 + s * 0.66, 0, -0.18]; st.elbowR = [-0.65, 0, 0];
    st.armL = [-1.38 - s * 0.66, 0, 0.18]; st.elbowL = [-0.65, 0, 0];
    st.legL = [-0.28, 0, 0]; st.legR = [0.28, 0, 0];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "carry") {
    const bob = frozen ? 0 : Math.sin(animT * 9.5) * 0.055;
    st.pelvisPos = [0, 0.78 + Math.abs(bob), 0];
    st.armL = [-1.12, 0.25, 0.24]; st.elbowL = [-0.55, 0, 0];
    st.armR = [-1.12, -0.25, -0.24]; st.elbowR = [-0.55, 0, 0];
    st.handL = "grip"; st.handR = "grip";
  } else if (pose === "clap") {
    const s = Math.abs(Math.sin(animT * 11));
    st.armL = [-1.12, 0.46 - s * 0.36, 0.14]; st.elbowL = [-0.46, 0, 0];
    st.armR = [-1.12, -0.46 + s * 0.36, -0.14]; st.elbowR = [-0.46, 0, 0];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "shout") {
    const sh = frozen ? 0 : Math.sin(animT * 13) * 0.075;
    const pop = easeOutBack(clamp01(u * 3));
    st.armL = [-2.28 * pop + sh, 0, 0.58]; st.armR = [-2.28 * pop - sh, 0, -0.58];
    st.headRot = [-0.22 + sh, 0, 0];
    st.squash = [0.94, 1.09, 0.94];
    st.handL = "spread"; st.handR = "spread";
  } else if (pose === "tied") {
    st.pelvisPos = [0, 0.28, 0];
    st.pelvisRot = [-1.25, 0, 0.42];
    st.armL = [0.3, 0, 0.05]; st.armR = [0.3, 0, -0.05];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "cry") {
    const sob = frozen ? 0 : Math.sin(animT * 8.5) * 0.045;
    st.headRot = [0.24 + sob, 0, 0];
    st.armL = [-1.18 + sob, 0.2, 0.72]; st.elbowL = [-1.15, 0, 0];
    st.armR = [-1.18 + sob, -0.2, -0.72]; st.elbowR = [-1.15, 0, 0];
    st.squash = [1.03, 0.96, 1.03];
    st.handL = "fist"; st.handR = "fist";
  } else if (pose === "phone") {
    st.armR = [-1.18, -0.15, -0.12]; st.elbowR = [-1.12, 0, 0];
    st.headRot = [0.18 + nod * 0.5, 0, 0];
    st.handR = "grip";
  } else if (pose === "read") {
    st.armL = [-0.96, 0.2, 0.15]; st.elbowL = [-0.82, 0, 0];
    st.armR = [-0.96, -0.2, -0.15]; st.elbowR = [-0.82, 0, 0];
    st.headRot = [0.22 + nod * 0.5, 0, 0];
    st.handL = "grip"; st.handR = "grip";
  } else if (pose === "sweep") {
    const s = Math.sin(animT * 5.2);
    st.torsoRot = [0.08, s * 0.26, 0];
    st.armR = [-0.85, 0, -0.15]; st.elbowR = [-0.5, 0, 0];
    st.armL = [-1.05, 0.25, 0.15]; st.elbowL = [-0.6, 0, 0];
    st.handL = "grip"; st.handR = "grip";
  } else if (pose === "laugh") {
    const lb = frozen ? 0 : Math.sin(animT * 11.5) * 0.095;
    st.torsoRot = [-0.10 + lb, sway, 0];
    st.headRot = [-0.14 + lb, 0, 0];
    st.armL = [-0.42, 0, 0.42]; st.elbowL = [-0.86, 0, 0];
    st.armR = [-0.42, 0, -0.42]; st.elbowR = [-0.86, 0, 0];
    st.squash = [1 - lb * 0.3, 1 + lb * 0.6, 1 - lb * 0.3];
    st.handL = "spread"; st.handR = "spread";
  }
  return st;
}

function lerpVec(a, b, k) {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

export function applyPoseState(c, st, opts = {}) {
  const {
    pose = "idle",
    emotion = "binh_thuong",
    t = 0,
    mouthOpen = 0,
    viseme = "closed",
    frozen = false,
    maskOn = true,
    tied = false,
    lookX = 0,
    lookY = 0,
  } = opts;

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

  applyHandPose(c.handRigL, st.handL || "relaxed");
  applyHandPose(c.handRigR, st.handR || "relaxed");

  if (c.maskMesh) c.maskMesh.visible = maskOn;
  c.ropeGroup.visible = tied;

  const animT = frozen ? 0 : t;
  const blink = !frozen && Math.sin(animT * 0.92 + c.name.length) > 0.972;
  const effViseme = pose === "hold_breath" || pose === "blow_balloon" ? "puff" : pose === "shout" ? "shout" : viseme;

  // Dynamic 3D puffed rosy cheeks
  const showPuff = effViseme === "puff";
  if (c.cheekL && c.cheekR) {
    c.cheekL.visible = showPuff;
    c.cheekR.visible = showPuff;
    if (showPuff) {
      const pulse = 1.0 + Math.sin(animT * 6.5) * 0.045;
      c.cheekL.scale.set(1.18 * pulse, 0.94 * pulse, 1.05 * pulse);
      c.cheekR.scale.set(1.18 * pulse, 0.94 * pulse, 1.05 * pulse);
    }
  }

  // Animated 3D sweat droplets
  const showSweat = showPuff || emotion === "lo" || pose === "pinned";
  if (c.sweatGroup) {
    c.sweatGroup.visible = showSweat;
    if (showSweat) {
      for (const drop of c.sweatDrops) {
        const d = drop.userData;
        drop.position.y = d.baseY + Math.sin(animT * 4.8 + d.ph) * 0.018;
      }
    }
  }

  const mRound = Math.round(mouthOpen * 12);
  const lxRound = Math.round(lookX * 5);
  const lyRound = Math.round(lookY * 5);
  const key = `${emotion}|${effViseme}|${mRound}|${blink ? 1 : 0}|${lxRound}|${lyRound}`;
  if (c.lastFaceKey !== key) {
    c.lastFaceKey = key;
    drawRobloxFace(c.faceCtx, 1024, 1024, {
      emotion,
      viseme: effViseme,
      mouthOpen: mRound / 12,
      blink,
      lookX: lxRound / 5,
      lookY: lyRound / 5,
      tears: emotion === "khoc" || pose === "cry",
    });
    c.faceTex.needsUpdate = true;
  }
}

export function applyBlendedPose(c, stateA, stateB, blend, opts = {}) {
  const b = clamp01(blend);
  const kHead = easeOutBack(clamp01(b * 1.55));
  const kBody = b * b * (3 - 2 * b);
  const kLimb = easeOutBack(clamp01((b - 0.08) / 0.92));

  const out = {
    pelvisPos: lerpVec(stateA.pelvisPos, stateB.pelvisPos, kBody),
    pelvisRot: lerpVec(stateA.pelvisRot, stateB.pelvisRot, kBody),
    torsoRot: lerpVec(stateA.torsoRot, stateB.torsoRot, kBody),
    headRot: lerpVec(stateA.headRot, stateB.headRot, kHead),
    armL: lerpVec(stateA.armL, stateB.armL, kLimb),
    elbowL: lerpVec(stateA.elbowL, stateB.elbowL, kLimb),
    armR: lerpVec(stateA.armR, stateB.armR, kLimb),
    elbowR: lerpVec(stateA.elbowR, stateB.elbowR, kLimb),
    legL: lerpVec(stateA.legL, stateB.legL, kBody),
    kneeL: lerpVec(stateA.kneeL, stateB.kneeL, kBody),
    legR: lerpVec(stateA.legR, stateB.legR, kBody),
    kneeR: lerpVec(stateA.kneeR, stateB.kneeR, kBody),
    squash: lerpVec(stateA.squash || [1, 1, 1], stateB.squash || [1, 1, 1], kBody),
    handL: b >= 0.4 ? stateB.handL : stateA.handL,
    handR: b >= 0.4 ? stateB.handR : stateA.handR,
  };

  const moveSpeed = Number(opts.moveSpeed || 0);
  if (!opts.frozen && moveSpeed > 0.15 && b < 0.96) {
    const env = Math.sin(b * Math.PI) * Math.min(1, moveSpeed * 0.9);
    const step = Math.sin((opts.t || 0) * 14.0);
    out.pelvisPos[1] += Math.abs(step) * 0.065 * env;
    out.legL[0] += step * 0.62 * env;
    out.kneeL[0] += Math.max(0, -step) * 0.55 * env;
    out.legR[0] += -step * 0.62 * env;
    out.kneeR[0] += Math.max(0, step) * 0.55 * env;
    out.armL[0] += -step * 0.35 * env;
    out.armR[0] += step * 0.35 * env;
  }

  applyPoseState(c, out, opts);
}

export function poseCharacter(c, opts = {}) {
  const st = computePoseState(c, opts);
  applyPoseState(c, st, opts);
}
