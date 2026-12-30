// Authentic @engine/kit 2.5D Primitives Port for 3D Story Video Studio (v6.0.0)
// Directly ported from stickman-shorts-engine/engine/src/{sets/common.js, sets/props.js, kit/props_lib.js, kit/maps.js, util/math.js}
// Enforces deterministic seeded rng, Three.js r152+ SRGBColorSpace, matte MeshStandardMaterial,
// crisp anisotropic CanvasTextures, and proper solid/flatProp metadata.
import * as THREE from "three";

export { THREE };
export const OUTLINE = "#291B24";

const TEX_CACHE = new Map();

// ----------------------------------------------------------------------------- math & easing

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dsx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let t = u;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - u, d = dsx(t);
      if (Math.abs(e) < 1e-7 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    if (Math.abs(sx(t) - u) > 1e-5) {
      let lo = 0, hi = 1; t = u;
      for (let i = 0; i < 32; i++) { if (sx(t) < u) lo = t; else hi = t; t = (lo + hi) / 2; }
    }
    return sy(t);
  };
}

export const EASE = {
  glide: cubicBezier(0.365, 0.05, 0.61, 0.953),
  pan: cubicBezier(0.405, 0.07, 0.61, 0.956),
  zoom: cubicBezier(0.30, 0.01, 0.60, 0.93),
  outExpo: cubicBezier(0.16, 1, 0.3, 1),
  linear: (u) => clamp(u, 0, 1),
  smooth,
};

export function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s ?? "");
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

export function rng(seed) {
  let a = (typeof seed === "string" ? hashStr(seed) : Number(seed) || 1) >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shadeHex(hex, k) {
  const clean = String(hex || "#808080").replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + h(r) + h(g) + h(b);
}

// ----------------------------------------------------------------------------- core materials & textures

export function canvasTexture(key, w, h, draw, { repeat = null, srgb = true, aniso = 8 } = {}) {
  const cacheKey = key ? `${key}|${w}x${h}` : null;
  if (cacheKey && TEX_CACHE.has(cacheKey)) {
    const base = TEX_CACHE.get(cacheKey);
    if (!repeat) return base;
    const t = base.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, aniso);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  if (cacheKey) TEX_CACHE.set(cacheKey, t);
  return t;
}

export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.92, metalness: 0, ...opts });
}

export function mesh(geo, material, { pos = [0, 0, 0], rot = [0, 0, 0], cast = true, receive = true, solid = false, flat = false, name = "" } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
  m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  m.castShadow = cast;
  m.receiveShadow = receive;
  if (solid) m.userData.solid = true;
  if (flat) m.userData.flatProp = true;
  if (name) m.name = name;
  return m;
}

export function box(w, h, d, material, opts = {}) {
  return mesh(new THREE.BoxGeometry(w, h, d), material, opts);
}

export function cyl(rTop, rBot, h, material, opts = {}, seg = 24) {
  return mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material, opts);
}

export function parallaxPlane(tex, w, h, pos, rotY = 0, { emissive = 0.85, fog = false } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(emissive, emissive, emissive),
    color: new THREE.Color(1 - emissive, 1 - emissive, 1 - emissive),
    roughness: 1,
    transparent: true,
    alphaTest: 0.02,
    depthWrite: true,
    fog,
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  p.position.set(pos[0], pos[1], pos[2]);
  p.rotation.y = rotY;
  p.castShadow = false; p.receiveShadow = false;
  p.userData.background = true;
  p.userData.noDepthFX = true;
  return p;
}

function place(g, pos = [0, 0, 0], rotY = 0) {
  g.position.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
  g.rotation.y = rotY;
  return g;
}

function group(name = "") {
  const g = new THREE.Group();
  if (name) g.name = name;
  return g;
}

export function woodPlanksTex(key = "wood", base = "#7A4A35", { plank = 64, w = 512, h = 512, seed = "wood" } = {}) {
  return canvasTexture(key, w, h, (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += plank) {
      ctx.fillStyle = shadeHex(base, (r() - 0.5) * 0.16);
      ctx.fillRect(0, y, w, plank);
      for (let i = 0; i < 9; i++) {
        ctx.strokeStyle = `rgba(40,20,15,${0.06 + r() * 0.08})`;
        ctx.lineWidth = 1 + r() * 2;
        const yy = y + r() * plank;
        ctx.beginPath(); ctx.moveTo(0, yy);
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, yy + Math.sin(x / 50 + i) * 2 * r());
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(30,15,15,0.55)";
      ctx.fillRect(0, y, w, 3);
      const off = r() * w;
      ctx.fillRect(off % w, y, 3, plank);
      ctx.fillRect((off + w / 2) % w, y, 3, plank);
    }
  });
}

export function wallTex(key, base, stripe, { w = 512, h = 512, stripes = 16 } = {}) {
  return canvasTexture(key, w, h, (ctx) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe;
    for (let i = 0; i < stripes; i++) ctx.fillRect(i * (w / stripes), 0, w / stripes / 2.5, h);
    ctx.fillStyle = "rgba(255,240,220,0.09)";
    for (let y = 16; y < h; y += 48) {
      for (let x = 12; x < w; x += w / stripes) {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Warm TOI vertical bounce gradient + soft plum-indigo baseboard Contact AO!
    const vGrad = ctx.createLinearGradient(0, 0, 0, h);
    vGrad.addColorStop(0, "rgba(255,242,226,0.10)");
    vGrad.addColorStop(0.55, "rgba(0,0,0,0)");
    vGrad.addColorStop(1, "rgba(36,27,75,0.16)");
    ctx.fillStyle = vGrad; ctx.fillRect(0, 0, w, h);
  });
}

export function brickTex(key, base = "#AD5037", mortar = "#DBAC83", { w = 512, h = 512 } = {}) {
  return canvasTexture(key, w, h, (ctx) => {
    const r = rng(key);
    ctx.fillStyle = mortar; ctx.fillRect(0, 0, w, h);
    const bh = 32, bw = 96;
    for (let y = 0, row = 0; y < h; y += bh, row++) {
      for (let x = -(row % 2) * bw / 2; x < w; x += bw) {
        ctx.fillStyle = shadeHex(base, (r() - 0.5) * 0.18);
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }
  });
}

export function noiseTex(key, base, specks, { w = 512, h = 512, n = 3000, size = 3 } = {}) {
  return canvasTexture(key, w, h, (ctx) => {
    const r = rng(key);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = specks[Math.floor(r() * specks.length)];
      const s = size * (0.5 + r());
      ctx.globalAlpha = 0.25 + r() * 0.5;
      ctx.fillRect(r() * w, r() * h, s, s * (0.6 + r()));
    }
    ctx.globalAlpha = 1;
  });
}

export function gradientTex(key, stops, { w = 16, h = 512 } = {}) {
  return canvasTexture(key, w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [t, c] of stops) g.addColorStop(t, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

export function textTex(key, text, { w = 512, h = 128, bg = null, color = "#222", font = "bold 80px Georgia", stroke = null, strokeW = 0, align = "center" } = {}) {
  return canvasTexture(key, w, h, (ctx) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.font = font;
    ctx.textAlign = align; ctx.textBaseline = "middle";
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.lineJoin = "round"; ctx.strokeText(text, w / 2, h / 2 + 4); }
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

export function labelTexture(text, { w = 1024, h = 256, font = "bold 96px Georgia", color = "#222", bg = null, stroke = null, strokeW = 0, align = "center", pad = 0.06, lineGap = 1.15, key = null } = {}) {
  const k = key || `label:${text}:${w}x${h}:${font}:${color}:${bg}:${stroke}:${strokeW}:${align}`;
  return canvasTexture(k, w, h, (ctx) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    const lines = String(text).split("\n");
    const m = /(\d+(?:\.\d+)?)px/.exec(font);
    let size = m ? +m[1] : 80;
    const fontAt = (s) => font.replace(/(\d+(?:\.\d+)?)px/, `${s}px`);
    const maxW = w * (1 - 2 * pad), maxH = h * (1 - 2 * pad);
    for (let i = 0; i < 40; i++) {
      ctx.font = fontAt(size);
      const wid = Math.max(...lines.map((l) => ctx.measureText(l).width));
      if (wid <= maxW && size * lineGap * lines.length <= maxH) break;
      size *= 0.92;
    }
    ctx.font = fontAt(size);
    ctx.textAlign = align; ctx.textBaseline = "middle";
    const x = align === "left" ? w * pad : align === "right" ? w * (1 - pad) : w / 2;
    const y0 = h / 2 - ((lines.length - 1) * size * lineGap) / 2;
    lines.forEach((l, i) => {
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.lineJoin = "round"; ctx.strokeText(l, x, y0 + i * size * lineGap); }
      ctx.fillStyle = color; ctx.fillText(l, x, y0 + i * size * lineGap);
    });
  }, { aniso: 8 });
}

export function softDotTex(key = "softdot", color = "255,255,255") {
  return canvasTexture(key, 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${color},1)`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
}

// ----------------------------------------------------------------------------- seats & marks helpers

export function seatSurface(g) {
  g.updateMatrixWorld(true);
  const s = g.userData.seat;
  const c = new THREE.Vector3(s.center[0], s.y, s.center[1]).applyMatrix4(g.matrixWorld);
  return { y: +c.y.toFixed(4), center: [c.x, c.z], r: s.r };
}

export function seatMark(g, surface) {
  const s = seatSurface(g);
  return { pos: [s.center[0], s.y, s.center[1]], surface, seated: true };
}

// ----------------------------------------------------------------------------- furniture

export function table({ pos = [0, 0, 0], rotY = 0, w = 1.4, d = 0.8, h = 0.76, color = "#8C5A3C", legColor = null, thick = 0.05, name = "table" } = {}) {
  const g = group(name);
  const wood = mat(color, { roughness: 0.6 });
  const legM = mat(legColor || shadeHex(color, -0.25), { roughness: 0.7 });
  g.add(box(w, thick, d, wood, { pos: [0, h - thick / 2, 0], solid: true, name: name + "_top" }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(box(0.06, h - thick, 0.06, legM, { pos: [sx * (w / 2 - 0.07), (h - thick) / 2, sz * (d / 2 - 0.07)], solid: true, name: name + "_leg" }));
  }
  g.userData.top = h;
  return place(g, pos, rotY);
}

export function desk({ pos = [0, 0, 0], rotY = 0, w = 1.8, d = 0.9, h = 0.78, color = "#4A2A22", name = "desk" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.55 });
  const dark = mat(shadeHex(color, -0.3));
  g.add(box(w, 0.06, d, m, { pos: [0, h - 0.03, 0], solid: true, name: name + "_top" }));
  for (const s of [-1, 1]) {
    g.add(box(w * 0.28, h - 0.06, d * 0.92, m, { pos: [s * w * 0.34, (h - 0.06) / 2, 0], solid: true, name: name + "_pedestal" }));
    for (let i = 0; i < 3; i++) {
      g.add(box(w * 0.24, 0.012, 0.01, dark, { pos: [s * w * 0.34, 0.2 + i * (h - 0.3) / 3, d * 0.465], cast: false }));
      g.add(box(0.08, 0.02, 0.02, mat("#B8A070", { metalness: 0.5, roughness: 0.35 }), { pos: [s * w * 0.34, 0.22 + i * (h - 0.3) / 3, d * 0.47], cast: false }));
    }
  }
  g.add(box(w * 0.42, h * 0.55, 0.03, dark, { pos: [0, h * 0.6, -d * 0.42] }));
  g.userData.top = h;
  return place(g, pos, rotY);
}

export function chair({ pos = [0, 0, 0], rotY = 0, seatH = 0.46, w = 0.46, d = 0.44, color = "#6A3F2C", back = true, name = "chair" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.7 });
  g.add(box(w, 0.05, d, m, { pos: [0, seatH - 0.025, 0], solid: true, name: name + "_seat" }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.045, seatH - 0.05, 0.045, m, { pos: [sx * (w / 2 - 0.04), (seatH - 0.05) / 2, sz * (d / 2 - 0.04)] }));
  if (back) {
    for (const sx of [-1, 1]) g.add(box(0.045, 0.5, 0.045, m, { pos: [sx * (w / 2 - 0.04), seatH + 0.25, -d / 2 + 0.03] }));
    g.add(box(w, 0.16, 0.03, m, { pos: [0, seatH + 0.4, -d / 2 + 0.03], solid: true, name: name + "_back" }));
  }
  g.userData.seat = { y: seatH, center: [0, 0], r: Math.min(w, d) * 0.45 };
  return place(g, pos, rotY);
}

export function roundStool({ pos = [0, 0, 0], h = 0.46, r = 0.21, color = "#6A3F2C", name = "stool" } = {}) {
  const g = group(name);
  const m = mat(color);
  g.add(cyl(r, r, 0.05, m, { pos: [0, h - 0.025, 0], solid: true, name: name + "_seat" }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = cyl(0.018, 0.022, h - 0.05, mat(shadeHex(color, -0.2)), { pos: [Math.cos(a) * r * 0.65, (h - 0.05) / 2, Math.sin(a) * r * 0.65] }, 8);
    leg.rotation.z = Math.cos(a) * 0.08; leg.rotation.x = -Math.sin(a) * 0.08;
    g.add(leg);
  }
  g.add(cyl(r * 0.7, r * 0.7, 0.02, mat(shadeHex(color, -0.3)), { pos: [0, h * 0.35, 0] }, 16));
  g.userData.seat = { y: h, center: [0, 0], r };
  return place(g, pos, 0);
}

export function bench({ pos = [0, 0, 0], rotY = 0, w = 1.6, seatH = 0.45, color = "#7A5A3E", name = "bench" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.85 });
  for (let i = 0; i < 3; i++) g.add(box(w, 0.035, 0.11, m, { pos: [0, seatH - 0.018, -0.13 + i * 0.13], solid: i === 1, name: name + "_seat" }));
  for (let i = 0; i < 2; i++) g.add(box(w, 0.1, 0.03, m, { pos: [0, seatH + 0.22 + i * 0.16, -0.22] }));
  const iron = mat("#2E2A2C", { roughness: 0.5, metalness: 0.4 });
  for (const s of [-1, 1]) {
    g.add(box(0.05, seatH, 0.38, iron, { pos: [s * (w / 2 - 0.1), seatH / 2, -0.02] }));
    g.add(box(0.05, 0.5, 0.05, iron, { pos: [s * (w / 2 - 0.1), seatH + 0.25, -0.22] }));
  }
  g.userData.seat = { y: seatH, center: [0, 0], r: 0.2 };
  return place(g, pos, rotY);
}

export function shelf({ pos = [0, 0, 0], rotY = 0, w = 1.2, h = 1.8, d = 0.35, shelves = 4, color = "#5A3826", books = true, seed = "shelf", name = "shelf" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.7 });
  g.add(box(w, h, 0.03, mat(shadeHex(color, -0.25)), { pos: [0, h / 2, -d / 2 + 0.015], solid: true }));
  for (const s of [-1, 1]) g.add(box(0.04, h, d, m, { pos: [s * (w / 2 - 0.02), h / 2, 0], solid: true }));
  const r = rng(seed);
  const cols = ["#7A2F38", "#2E4A6A", "#3E5A3A", "#C99A3B", "#5A3A5A", "#8A6A40", "#E8DDC0"];
  for (let i = 0; i <= shelves; i++) {
    const y = 0.04 + i * (h - 0.08) / shelves;
    g.add(box(w - 0.06, 0.03, d - 0.02, m, { pos: [0, y, 0.01], solid: true }));
    if (books && i < shelves) {
      let x = -w / 2 + 0.06;
      const sh = (h - 0.08) / shelves;
      while (x < w / 2 - 0.12) {
        const bw = 0.03 + r() * 0.04, bh = sh * (0.55 + r() * 0.3);
        if (r() < 0.12) { x += 0.06; continue; }
        const b = box(bw, bh, d * 0.7, mat(cols[Math.floor(r() * cols.length)], { roughness: 0.8 }), { pos: [x + bw / 2, y + 0.015 + bh / 2, 0.0], cast: false });
        if (r() < 0.1) b.rotation.z = 0.15;
        g.add(b); x += bw + 0.004;
      }
    }
  }
  g.userData.top = h;
  return place(g, pos, rotY);
}

export function crate({ pos = [0, 0, 0], rotY = 0, w = 0.6, h = 0.5, d = 0.5, color = "#9A7448", label = null, name = "crate" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.9 });
  g.add(box(w, h, d, m, { pos: [0, h / 2, 0], solid: true, name }));
  const slat = mat(shadeHex(color, -0.22));
  for (const s of [-1, 1]) {
    g.add(box(w + 0.01, 0.05, 0.012, slat, { pos: [0, h / 2 + s * h * 0.3, d / 2 + 0.006], cast: false }));
    g.add(box(0.05, h, 0.012, slat, { pos: [s * (w / 2 - 0.03), h / 2, d / 2 + 0.006], cast: false }));
  }
  if (label) {
    const t = labelTexture(label, { w: 256, h: 128, color: "#2E2420", font: "bold 64px Georgia" });
    g.add(mesh(new THREE.PlaneGeometry(w * 0.6, w * 0.3), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.1, roughness: 0.9 }), { pos: [0, h / 2, d / 2 + 0.014], cast: false }));
  }
  g.userData.top = h;
  return place(g, pos, rotY);
}

export function barrel({ pos = [0, 0, 0], r = 0.3, h = 0.85, color = "#6A4A30", name = "barrel" } = {}) {
  const g = group(name);
  g.add(cyl(r * 0.92, r * 0.92, h, mat(color), { pos: [0, h / 2, 0], solid: true, name }, 18));
  g.add(cyl(r, r, h * 0.5, mat(shadeHex(color, 0.06)), { pos: [0, h / 2, 0] }, 18));
  for (const y of [0.12, 0.88]) g.add(cyl(r * 0.95, r * 0.95, 0.04, mat("#3A3434", { metalness: 0.4, roughness: 0.5 }), { pos: [0, h * y, 0] }, 18));
  g.userData.top = h;
  return place(g, pos, 0);
}

// ----------------------------------------------------------------------------- lamps, poles, fences, foliage

export function tableLamp({ pos = [0, 0, 0], h = 0.45, shade = "#E8D6A8", color = "#FFD2A0", intensity = 2.0, name = "table_lamp" } = {}) {
  const g = group(name);
  g.add(cyl(0.07, 0.09, 0.03, mat("#3A3130", { metalness: 0.4, roughness: 0.5 }), { pos: [0, 0.015, 0] }));
  g.add(cyl(0.012, 0.012, h - 0.12, mat("#3A3130", { metalness: 0.4 }), { pos: [0, (h - 0.12) / 2 + 0.03, 0] }, 8));
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.16, 24, 1, true), new THREE.MeshStandardMaterial({ color: shade, emissive: color, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.8 }));
  sh.position.y = h - 0.06; sh.castShadow = true;
  g.add(sh);
  const light = new THREE.PointLight(color, intensity, 4, 1.8);
  light.position.y = h - 0.08;
  g.add(light);
  place(g, pos, 0);
  g.userData.light = light;
  return g;
}

export function deskLamp({ base = [0, 0, 0], head = [0, 1, 0], aim = [0, 0, 0], color = "#FFC27A", intensity = 5, shadeColor = "#2F5A3A" } = {}) {
  const g = group("desk_lamp");
  const metal = mat("#3A3130", { roughness: 0.5, metalness: 0.4 });
  const bv = new THREE.Vector3(...base), hv = new THREE.Vector3(...head);
  g.add(cyl(0.08, 0.1, 0.04, metal, { pos: [bv.x, bv.y + 0.02, bv.z], solid: true }));
  const elbow = new THREE.Vector3(bv.x, hv.y + 0.12, bv.z);
  const seg = (a, b) => {
    const d = b.clone().sub(a);
    const m = cyl(0.012, 0.012, d.length(), metal, { pos: a.clone().add(b).multiplyScalar(0.5).toArray() }, 8);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return m;
  };
  g.add(seg(bv.clone().setY(bv.y + 0.04), elbow), seg(elbow, hv));
  const shadeMat = new THREE.MeshStandardMaterial({ color: shadeColor, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.16, 24, 1, true), shadeMat);
  shade.castShadow = true;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.155, 0.155, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#FFE7B5", emissive: "#FFD58A", emissiveIntensity: 0.8, side: THREE.BackSide }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: "#FFF4D0", emissive: "#FFF0C0", emissiveIntensity: 1.8 }));
  bulb.position.y = -0.04;
  const sh = new THREE.Group();
  sh.add(shade, inner, bulb);
  sh.position.copy(hv);
  const dir = new THREE.Vector3(...aim).sub(hv).normalize();
  sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  g.add(sh);
  const light = new THREE.SpotLight(color, intensity, 7, 0.85, 0.65, 1.6);
  light.position.copy(hv).addScaledVector(dir, 0.02);
  light.target.position.set(...aim);
  g.add(light, light.target);
  return { group: g, light, shade: sh };
}

export function lampPost({ pos = [0, 0, 0], h = 3.2, color = "#FFC27A", intensity = 5, name = "lamp_post" } = {}) {
  const g = group(name);
  const iron = mat("#2A2830", { roughness: 0.5, metalness: 0.5 });
  g.add(cyl(0.06, 0.09, h, iron, { pos: [0, h / 2, 0], solid: true, name }, 10));
  g.add(cyl(0.16, 0.2, 0.2, iron, { pos: [0, 0.1, 0] }, 10));
  g.add(cyl(0.18, 0.1, 0.38, new THREE.MeshStandardMaterial({ color: "#FFE7B5", emissive: "#FFD58A", emissiveIntensity: 1.0 }), { pos: [0, h + 0.15, 0], cast: false }, 6));
  g.add(cyl(0.02, 0.22, 0.12, iron, { pos: [0, h + 0.4, 0] }, 6));
  const light = new THREE.PointLight(color, intensity, 9, 1.6);
  light.position.y = h + 0.1;
  g.add(light);
  place(g, pos, 0);
  g.userData.light = light;
  return g;
}

export function pole({ pos = [0, 0, 0], h = 5.2, color = "#4A3A30", crossbar = true, name = "pole" } = {}) {
  const g = group(name);
  g.add(cyl(0.08, 0.1, h, mat(color), { pos: [0, h / 2, 0], solid: true, name }, 8));
  if (crossbar) g.add(box(1.2, 0.08, 0.08, mat(color), { pos: [0, h - 0.3, 0] }));
  return place(g, pos, 0);
}

export function fence({ from = [0, 0], to = [5, 0], h = 0.95, spacing = 2.4, color = "#7A5A44", rails = [0.45, 0.8], name = "fence" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.95 });
  const [x0, z0] = from, [x1, z1] = to;
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.floor(len / spacing));
  const ang = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    g.add(box(0.1, h, 0.1, m, { pos: [lerp(x0, x1, u), h / 2, lerp(z0, z1, u)], solid: true }));
  }
  for (const y of rails) {
    const rail = box(0.05, 0.07, len, m, { pos: [(x0 + x1) / 2, y, (z0 + z1) / 2] });
    rail.rotation.y = ang;
    g.add(rail);
  }
  return g;
}

export function picketFence({ from = [0, 0], to = [4, 0], h = 0.9, color = "#EDE6D6", name = "picket_fence" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.8 });
  const [x0, z0] = from, [x1, z1] = to;
  const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.floor(len / 0.16));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    g.add(box(0.08, h, 0.025, m, { pos: [lerp(x0, x1, u), h / 2, lerp(z0, z1, u)], rot: [0, ang + Math.PI / 2, 0] }));
  }
  for (const y of [0.25, 0.65]) {
    const r = box(0.04, 0.06, len, m, { pos: [(x0 + x1) / 2, y, (z0 + z1) / 2] });
    r.rotation.y = ang;
    g.add(r);
  }
  return g;
}

export function tree({ pos = [0, 0, 0], s = 1, seed = "tree", colors = ["#4E6E3E", "#5E7E44", "#3E5E3A"], trunk = "#5A3E30", name = "tree" } = {}) {
  const g = group(name);
  const r = rng(seed);
  g.add(cyl(0.12 * s, 0.18 * s, 1.6 * s, mat(trunk), { pos: [0, 0.8 * s, 0], solid: true }, 8));
  for (let k = 0; k < 3; k++) {
    g.add(mesh(new THREE.IcosahedronGeometry((0.9 + r() * 0.4) * s, 0), mat(colors[k % colors.length], { roughness: 1 }), { pos: [(r() - 0.5) * s, (2.0 + k * 0.45) * s, (r() - 0.5) * s], solid: true }));
  }
  return place(g, pos, 0);
}

export function bush({ pos = [0, 0, 0], s = 0.6, color = "#4E6E3E", name = "bush" } = {}) {
  const g = group(name);
  g.add(mesh(new THREE.IcosahedronGeometry(s, 1), mat(color, { roughness: 1 }), { pos: [0, s * 0.7, 0], solid: true }));
  return place(g, pos, 0);
}

// ----------------------------------------------------------------------------- papers, signs & tabletop props

export function paperSheet({ pos = [0, 0, 0], rotY = 0, w = 0.21, d = 0.297, title = null, lines = null, nLines = 9, stamp = null, paper = "#F4EEDC", ink = "#2E2420", seed = "paper", name = "paper" } = {}) {
  const px = 768, py = Math.round(768 * d / w);
  const key = `paper:${title}:${(lines || []).join("|")}:${nLines}:${stamp}:${paper}:${seed}:${px}x${py}`;
  const tex = canvasTexture(key, px, py, (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = paper; ctx.fillRect(0, 0, px, py);
    ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 6; ctx.strokeRect(3, 3, px - 6, py - 6);
    let y = py * 0.1;
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (title) { ctx.font = `bold ${Math.round(px * 0.075)}px Georgia`; ctx.fillText(title, px / 2, y, px * 0.86); y += px * 0.1; ctx.fillRect(px * 0.1, y - px * 0.04, px * 0.8, 3); }
    ctx.textAlign = "left";
    if (lines) {
      ctx.font = `${Math.round(px * 0.048)}px Georgia`;
      for (const l of lines) { ctx.fillText(l, px * 0.09, y, px * 0.82); y += px * 0.068; }
    } else {
      ctx.strokeStyle = "rgba(46,36,32,0.55)"; ctx.lineWidth = 5; ctx.lineCap = "round";
      for (let i = 0; i < nLines && y < py * 0.9; i++) { ctx.beginPath(); ctx.moveTo(px * 0.09, y); ctx.lineTo(px * (0.5 + r() * 0.4), y); ctx.stroke(); y += px * 0.07; }
    }
    if (stamp) {
      ctx.save(); ctx.translate(px * 0.68, py * 0.8); ctx.rotate(-0.25);
      ctx.strokeStyle = "#B8302A"; ctx.fillStyle = "#B8302A"; ctx.lineWidth = 8;
      ctx.font = `bold ${Math.round(px * 0.07)}px Arial`; ctx.textAlign = "center";
      const tw = ctx.measureText(stamp).width + 30;
      ctx.strokeRect(-tw / 2, -px * 0.06, tw, px * 0.12); ctx.fillText(stamp, 0, 4);
      ctx.restore();
    }
  });
  const g = group(name);
  g.add(mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.002, 0], cast: false, flat: true, name }));
  return place(g, pos, rotY);
}

export function paperStack({ pos = [0, 0, 0], rotY = 0, w = 0.22, d = 0.3, h = 0.06, color = "#EFE9DA", name = "paper_stack" } = {}) {
  const g = group(name);
  g.add(box(w, h, d, mat(color, { roughness: 0.95 }), { pos: [0, h / 2, 0], flat: true, name }));
  return place(g, pos, rotY);
}

export function book({ pos = [0, 0, 0], rotY = 0, w = 0.17, d = 0.24, h = 0.035, color = "#7A2F38", title = null, name = "book" } = {}) {
  const g = group(name);
  const top = title ? new THREE.MeshStandardMaterial({ map: labelTexture(title, { w: 256, h: 360, bg: color, color: "#E8D6A8", font: "bold 44px Georgia", key: `book:${title}:${color}` }), roughness: 0.7 }) : mat(color, { roughness: 0.7 });
  const side = mat(color, { roughness: 0.7 });
  const pages = mat("#EFE6CF");
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [pages, side, top, side, pages, side]);
  m.position.y = h / 2; m.castShadow = true; m.receiveShadow = true; m.userData.flatProp = true; m.name = name;
  g.add(m);
  return place(g, pos, rotY);
}

export function signBoard({ pos = [0, 0, 0], rotY = 0, w = 2.0, h = 0.5, text = "SIGN", bg = "#2E3E2E", color = "#F2E2B0", font = "bold 120px Georgia", border = "#C9A86A", posts = false, postH = 1.6, emissive = 0.35, name = "sign" } = {}) {
  const g = group(name);
  const px = 1024, py = Math.max(64, Math.round(1024 * h / w));
  const tex = labelTexture(text, { w: px, h: py, bg, color, font, key: `sign:${text}:${bg}:${color}:${font}:${px}x${py}` });
  const y = posts ? postH + h / 2 : 0;
  g.add(box(w + 0.08, h + 0.08, 0.05, mat(border, { roughness: 0.6 }), { pos: [0, y, -0.03], solid: true }));
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: "#FFFFFF", emissiveIntensity: emissive, roughness: 0.7 }), { pos: [0, y, 0.0], cast: false }));
  if (posts) for (const s of [-1, 1]) g.add(box(0.08, postH + h, 0.08, mat("#5A3E30"), { pos: [s * w * 0.4, (postH + h) / 2, -0.07], solid: true }));
  g.userData.textCenter = [0, y, 0];
  return place(g, pos, rotY);
}

export function poster({ pos = [0, 0, 0], rotY = 0, w = 0.5, h = 0.7, title = "WANTED", lines = [], bg = "#EFE3C6", color = "#2E2420", name = "poster" } = {}) {
  const px = 512, py = Math.round(512 * h / w);
  const tex = canvasTexture(`poster:${title}:${lines.join("|")}:${bg}:${px}x${py}`, px, py, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, px, py);
    ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.strokeRect(14, 14, px - 28, py - 28);
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `bold ${Math.round(px * 0.14)}px Georgia`; ctx.fillText(title, px / 2, py * 0.16, px * 0.84);
    ctx.font = `${Math.round(px * 0.065)}px Georgia`;
    lines.forEach((l, i) => ctx.fillText(l, px / 2, py * 0.34 + i * px * 0.09, px * 0.84));
  });
  const g = group(name);
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), { pos: [0, 0, 0.004], cast: false }));
  return place(g, pos, rotY);
}

export function pencil() {
  const g = group("pencil");
  const L = 0.17, r = 0.0075;
  g.add(cyl(r, r, L, mat("#E8B530", { roughness: 0.6 }), { rot: [0, 0, Math.PI / 2], pos: [L / 2 + 0.03, 0, 0] }, 6));
  g.add(cyl(r, 0.0015, 0.03, mat("#EBCB9A"), { rot: [0, 0, -Math.PI / 2], pos: [0.015, 0, 0] }, 6));
  g.add(cyl(0.004, 0.0008, 0.01, mat("#2A2226"), { rot: [0, 0, -Math.PI / 2], pos: [0.003, 0, 0] }, 6));
  g.add(cyl(r * 1.05, r * 1.05, 0.018, mat("#B8B8B0", { roughness: 0.4, metalness: 0.3 }), { rot: [0, 0, Math.PI / 2], pos: [L + 0.039, 0, 0] }, 8));
  g.add(cyl(r, r, 0.02, mat("#E59AA0"), { rot: [0, 0, Math.PI / 2], pos: [L + 0.058, 0, 0] }, 8));
  return g;
}

export function handSprite(cuffColor = "#EDE6D6", key = "hand") {
  const tex = canvasTexture("hand:" + key + cuffColor, 256, 1024, (ctx) => {
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const ow = 7;
    ctx.fillStyle = cuffColor; ctx.strokeStyle = OUTLINE; ctx.lineWidth = ow * 2;
    ctx.beginPath(); ctx.moveTo(93, 1024); ctx.lineTo(122, 139); ctx.lineTo(195, 139); ctx.lineTo(224, 1024); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(123, 216); ctx.lineTo(195, 216); ctx.stroke();
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(180, 192, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FCF2EF";
    ctx.beginPath(); ctx.ellipse(150, 125, 58, 46, -0.6, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(100, 150, 28, 16, -1.1, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(150, 125, 58, 46, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(41,27,36,0.5)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(120, 100); ctx.quadraticCurveTo(140, 90, 165, 92); ctx.stroke();
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0.7, 0.7, 0.7), color: new THREE.Color(0.3, 0.3, 0.3), transparent: true, alphaTest: 0.1, roughness: 1, side: THREE.DoubleSide });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.48).translate(-0.01, -0.181, 0), m);
  p.castShadow = true;
  p.name = "hand";
  return p;
}

export function grip(hand, pen) {
  hand.visible = true;
  hand.position.set(0.086, 0, 0).applyQuaternion(pen.quaternion).add(pen.position);
  hand.position.y += 0.008;
  hand.rotation.set(-Math.PI / 2, 0, 0.97);
}

export function wallClock({ pos = [0, 2, 0], r = 0.28 } = {}) {
  const g = group("wall_clock");
  const faceTex = canvasTexture("clockface25d", 512, 512, (ctx) => {
    ctx.fillStyle = "#F3EAD6"; ctx.beginPath(); ctx.arc(256, 256, 250, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = OUTLINE; ctx.font = "bold 64px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(i), 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      ctx.fillRect(256 + Math.cos(a) * 232 - 3, 256 + Math.sin(a) * 232 - 3, i % 5 ? 4 : 9, i % 5 ? 4 : 9);
    }
  });
  g.add(cyl(r * 1.1, r * 1.1, 0.07, mat("#5A3626", { roughness: 0.6 }), { rot: [Math.PI / 2, 0, 0], solid: true }, 40));
  g.add(mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.8 }), { pos: [0, 0, 0.037], cast: false }));
  const handMat = mat(OUTLINE, { roughness: 0.6 });
  const hourHand = new THREE.Group(), minHand = new THREE.Group();
  hourHand.position.z = 0.045; minHand.position.z = 0.05;
  hourHand.add(box(0.025, r * 0.55, 0.01, handMat, { pos: [0, r * 0.25, 0], cast: false }));
  minHand.add(box(0.016, r * 0.82, 0.01, handMat, { pos: [0, r * 0.38, 0], cast: false }));
  g.add(hourHand, minHand, cyl(0.025, 0.025, 0.02, handMat, { rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.055] }, 12));
  g.position.set(pos[0], pos[1], pos[2]);
  g.userData.hourHand = hourHand;
  g.userData.minHand = minHand;
  g.userData.setTime = (hours) => {
    const h = ((hours % 12) + 12) % 12;
    hourHand.rotation.z = -(h / 12) * Math.PI * 2;
    minHand.rotation.z = -(h % 1) * Math.PI * 2;
  };
  return g;
}

export function framedPicture(tex, w, h, { pos = [0, 0, 0], rotY = 0, frame = "#3E2418", border = 0.05 } = {}) {
  const g = group("frame");
  const fm = mat(frame, { roughness: 0.55 });
  g.add(box(w + 2 * border, border, 0.05, fm, { pos: [0, h / 2 + border / 2, 0] }));
  g.add(box(w + 2 * border, border, 0.05, fm, { pos: [0, -h / 2 - border / 2, 0] }));
  g.add(box(border, h, 0.05, fm, { pos: [-w / 2 - border / 2, 0, 0] }));
  g.add(box(border, h, 0.05, fm, { pos: [w / 2 + border / 2, 0, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), { pos: [0, 0, 0.005], cast: false }));
  return place(g, pos, rotY);
}

export function letterTile(ch, size = 0.085) {
  const tex = textTex("tile:" + ch, ch, { w: 128, h: 128, bg: "#F6EEDC", color: "#2E2420", font: "bold 92px Georgia" });
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  const side = mat("#D9CBB0");
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, 0.006, size), [side, side, top, side, side, side]);
  m.castShadow = true; m.receiveShadow = true;
  m.userData.flatProp = true;
  m.name = "tile_" + ch;
  return m;
}

export function magnifier({ r = 0.11, handle = 0.18 } = {}) {
  const g = group("magnifier");
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 10, 40), mat("#2E2A28", { roughness: 0.35, metalness: 0.5 }));
  rim.rotation.x = Math.PI / 2; rim.castShadow = true;
  const h = cyl(0.016, 0.02, handle, mat("#5A2E1E", { roughness: 0.5 }), { rot: [0, 0, Math.PI / 2], pos: [r + handle / 2, 0, 0] }, 10);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: "#DDEEFF", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 }));
  glass.rotation.x = -Math.PI / 2; glass.position.y = 0.004;
  g.add(rim, h, glass);
  return g;
}

export function mug({ pos = [0, 0, 0], color = "#E8DDC0", name = "mug" } = {}) {
  const g = group(name);
  g.add(cyl(0.04, 0.035, 0.09, mat(color, { roughness: 0.5 }), { pos: [0, 0.045, 0] }, 16));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12), mat(color));
  h.position.set(0.045, 0.05, 0); g.add(h);
  return place(g, pos, 0);
}

export function telephone({ pos = [0, 0, 0], rotY = 0, color = "#111111", name = "telephone" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.35 });
  g.add(box(0.2, 0.08, 0.16, m, { pos: [0, 0.04, 0] }));
  g.add(cyl(0.035, 0.035, 0.03, mat("#E8E0D0"), { pos: [0, 0.095, 0.02] }, 16));
  g.add(box(0.22, 0.04, 0.05, m, { pos: [0, 0.12, -0.04] }));
  return place(g, pos, rotY);
}

export function coinStack({ pos = [0, 0, 0], n = 6, r = 0.024, color = "#E8B53C", name = "coins" } = {}) {
  const g = group(name);
  for (let i = 0; i < n; i++) g.add(cyl(r, r, 0.008, mat(color, { metalness: 0.55, roughness: 0.35 }), { pos: [(i % 2) * 0.002, 0.004 + i * 0.009, 0] }, 16));
  return place(g, pos, 0);
}

export function envelope({ pos = [0, 0, 0], rotY = 0, w = 0.22, d = 0.11, color = "#EFE3C6", name = "envelope" } = {}) {
  const tex = canvasTexture("envelope:" + color, 256, 128, (ctx) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "rgba(60,40,30,0.4)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(128, 70); ctx.lineTo(256, 0); ctx.stroke();
    ctx.fillStyle = "#B8302A"; ctx.fillRect(200, 12, 36, 42);
  });
  const g = group(name);
  g.add(mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.002, 0], cast: false, flat: true }));
  return place(g, pos, rotY);
}

// ----------------------------------------------------------------------------- ground, road, water, sky, hills

export function groundTexture(kind = "grass") {
  const P = {
    grass: ["#6E8A4E", ["#5A7A40", "#82A05A", "#4E6A3A", "#9AB06A"]],
    dirt: ["#A27A56", ["#8A6444", "#B88E66", "#7A5A3E", "#C9A27A"]],
    asphalt: ["#45434A", ["#3A383E", "#55535A", "#2E2C32"]],
    sand: ["#D8C08A", ["#C8AE78", "#E6D09A", "#BFA06A"]],
    snow: ["#EEF2F6", ["#DDE4EC", "#FFFFFF", "#CCD6E0"]],
    concrete: ["#8A8A90", ["#7A7A80", "#9A9AA0", "#6E6E74"]],
  }[kind] || ["#808080", ["#707070", "#909090"]];
  return noiseTex("ground25d_" + kind, P[0], P[1], { n: 6000, size: 4 });
}

export function groundPlane({ size = 180, color = "#6E8A4E", tex = null, repeat = 30, y = 0, name = "ground" } = {}) {
  let m;
  if (tex) {
    const t = tex.clone(); t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
    m = mat("#FFFFFF", { map: t, roughness: 1 });
  } else m = mat(color, { roughness: 1 });
  return mesh(new THREE.PlaneGeometry(size, size), m, { rot: [-Math.PI / 2, 0, 0], pos: [0, y, 0], cast: false, name });
}

export function road({ from = [0, -50], to = [0, 50], width = 3.0, kind = "dirt", y = 0.01, centerLine = true, name = "road" } = {}) {
  const g = group(name);
  const [x0, z0] = from, [x1, z1] = to;
  const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
  const t = groundTexture(kind === "cobble" ? "concrete" : kind).clone();
  t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, width / 3), Math.max(1, len / 3));
  const holder = new THREE.Group();
  holder.add(mesh(new THREE.PlaneGeometry(width, len), mat("#FFFFFF", { map: t, roughness: 1 }), { rot: [-Math.PI / 2, 0, 0], cast: false }));
  if (kind === "asphalt" && centerLine) {
    const dash = mat("#E8D9A0", { roughness: 0.8 });
    for (let s = -len / 2 + 1; s < len / 2; s += 3) holder.add(mesh(new THREE.PlaneGeometry(0.12, 1.4), dash, { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.003, s], cast: false }));
  }
  holder.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  holder.rotation.y = ang;
  g.add(holder);
  return g;
}

export function sidewalk({ from = [0, -20], to = [0, 20], width = 2.0, h = 0.12, color = "#9A9AA0", name = "sidewalk" } = {}) {
  const g = group(name);
  const [x0, z0] = from, [x1, z1] = to;
  const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
  const b = box(width, h, len, mat(color, { roughness: 0.95 }), { pos: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2], name });
  b.rotation.y = ang; g.add(b); g.userData.top = h;
  return g;
}

export function waterPlane({ w = 90, d = 60, pos = [0, -0.02, 0], color = "#246178", name = "water" } = {}) {
  const tex = canvasTexture("water_ripples25d:" + color, 512, 512, (ctx) => {
    const r = rng("water");
    ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.06 + r() * 0.14})`;
      ctx.lineWidth = 2 + r() * 2;
      const x = r() * 512, y = r() * 512, l = 20 + r() * 50;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 4, x + l, y); ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 6, d / 6);
  const p = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: "#FFFFFF", map: tex, roughness: 0.28, metalness: 0.1 }), { rot: [-Math.PI / 2, 0, 0], pos, cast: false, name });
  p.userData.update = (f) => { tex.offset.set((f * 0.0014) % 1, (f * 0.0008) % 1); };
  return p;
}

export function skyDome({ stops = [[0, "#3E4F96"], [0.38, "#7C96CE"], [0.5, "#C9A7C0"], [0.56, "#E8B88A"], [1, "#E8B88A"]], r = 120, key = null } = {}) {
  const tex = gradientTex(key || "sky:" + JSON.stringify(stops), stops, { h: 512 });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  sky.userData.background = true;
  sky.userData.noDepthFX = true;
  sky.name = "sky";
  return sky;
}

export function hillTexture(key, { seed = key, color = "#6E7A8E", top = 250, amp = 45, trees = true } = {}) {
  return canvasTexture(key, 2048, 512, (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 512);
    const ph = r() * 10;
    const yAt = (x) => top + Math.sin(x / 300 + ph) * amp + Math.sin(x / 113 + ph * 2) * amp * 0.35;
    for (let x = 0; x <= 2048; x += 16) ctx.lineTo(x, yAt(x));
    ctx.lineTo(2048, 512); ctx.closePath(); ctx.fill();
    if (trees) {
      ctx.fillStyle = shadeHex(color, -0.15);
      for (let i = 0; i < 160; i++) {
        const x = r() * 2048;
        ctx.beginPath(); ctx.ellipse(x, yAt(x) + 10, 12 + r() * 14, 16 + r() * 16, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
}

export function parallaxRing({ tex, R = 48, h = 18, y = 4, emissive = 0.78, fog = true, n = 8, name = "parallax_ring" } = {}) {
  const g = group(name);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const w = 2 * R * Math.tan(Math.PI / n) * 1.05;
    const p = parallaxPlane(tex, w, h, [Math.sin(a) * R, y, Math.cos(a) * R], a + Math.PI, { emissive, fog });
    p.material.map = tex.clone(); p.material.map.needsUpdate = true;
    p.material.map.wrapS = THREE.RepeatWrapping; p.material.map.offset.x = (k * 0.37) % 1;
    p.material.emissiveMap = p.material.map;
    g.add(p);
  }
  return g;
}

export function skylineTexture(key, { seed = key, color = "#3A3560", lit = 0.14, hMin = 120, hMax = 380, windowColors = ["#F2C46A", "#E8A050"] } = {}) {
  return canvasTexture(key, 1024, 512, (ctx) => {
    const r = rng(seed);
    let x = 0;
    while (x < 1024) {
      const w = 40 + r() * 90, h = hMin + r() * (hMax - hMin);
      ctx.fillStyle = color; ctx.fillRect(x, 512 - h, w, h);
      if (r() < 0.3) ctx.fillRect(x + w * 0.4, 512 - h - 30, 8, 30);
      for (let yy = 512 - h + 14; yy < 500; yy += 22) {
        for (let xx = x + 8; xx < x + w - 10; xx += 16) {
          if (r() < lit) {
            ctx.fillStyle = windowColors[Math.floor(r() * windowColors.length)];
            ctx.fillRect(xx, yy, 7, 10);
            ctx.fillStyle = color;
          }
        }
      }
      x += w + 2;
    }
  });
}

// ----------------------------------------------------------------------------- buildings & rooms

export function building({ pos = [0, 0, 0], rotY = 0, w = 6, h = 6, d = 5, color = "#B8A07A", trim = "#E8DCC4", windowColor = "#2E3448", lit = 0.15, roof = "flat", door: hasDoor = true, seed = "bldg", name = "building" } = {}) {
  const g = group(name);
  g.add(box(w, h, d, mat(color, { roughness: 0.9 }), { pos: [0, h / 2, 0], solid: true }));
  const r = rng(seed);
  const winLit = new THREE.MeshStandardMaterial({ color: "#F2C46A", emissive: "#E8A050", emissiveIntensity: 0.6, roughness: 0.4 });
  const winDark = mat(windowColor, { roughness: 0.3, metalness: 0.2 });
  const trimM = mat(trim, { roughness: 0.8 });
  const floors = Math.max(1, Math.floor(h / 2.6));
  const cols = Math.max(1, Math.floor(w / 1.6));
  for (let fl = 0; fl < floors; fl++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + 0.5) * (w / cols), y = 1.4 + fl * (h - 0.6) / floors;
    if (hasDoor && fl === 0 && c === Math.floor(cols / 2)) continue;
    g.add(box(0.8, 1.1, 0.04, r() < lit ? winLit : winDark, { pos: [x, y, d / 2 + 0.01], cast: false }));
    g.add(box(0.92, 0.07, 0.08, trimM, { pos: [x, y - 0.6, d / 2 + 0.03], cast: false }));
  }
  if (hasDoor) g.add(box(1.0, 2.1, 0.05, mat("#5A3A2A"), { pos: [-w / 2 + (Math.floor(cols / 2) + 0.5) * (w / cols), 1.05, d / 2 + 0.02], cast: false }));
  if (roof === "gable") {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.2, 0); sh.lineTo(w / 2 + 0.2, 0); sh.lineTo(0, h * 0.3); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: d + 0.3, bevelEnabled: false }); geo.translate(0, 0, -(d + 0.3) / 2);
    g.add(mesh(geo, mat("#4A3E44", { roughness: 0.8 }), { pos: [0, h, 0], solid: true }));
  } else g.add(box(w + 0.2, 0.2, d + 0.2, trimM, { pos: [0, h + 0.1, 0], solid: true }));
  return place(g, pos, rotY);
}

export function storefront({ pos = [0, 0, 0], rotY = 0, w = 5.4, h = 4.0, d = 4.2, color = "#B8A07A", sign = "GENERAL STORE", signBg = "#2E3E2E", signColor = "#F2E2B0", awning = "#B8302A", lit = 0.55, name = "storefront" } = {}) {
  const g = group(name);
  g.add(box(w, h, d, mat(color, { roughness: 0.9 }), { pos: [0, h / 2, 0], solid: true }));
  const fz = d / 2 + 0.03;
  const winM = new THREE.MeshStandardMaterial({ color: "#F2C46A", emissive: "#E8A050", emissiveIntensity: lit, roughness: 0.4 });
  const trim = mat("#E8DCC4", { roughness: 0.8 });
  for (const s of [-1, 1]) {
    g.add(box(w * 0.3, 1.45, 0.05, winM, { pos: [s * w * 0.28, 1.32, fz], cast: false }));
    g.add(box(w * 0.32, 0.08, 0.1, trim, { pos: [s * w * 0.28, 2.08, fz + 0.03] }));
    g.add(box(w * 0.32, 0.08, 0.1, trim, { pos: [s * w * 0.28, 0.56, fz + 0.03] }));
  }
  g.add(box(1.0, 2.05, 0.05, mat("#5A3A2A"), { pos: [0, 1.025, fz], cast: false }));
  const stripes = canvasTexture("awning:" + awning, 256, 64, (ctx) => {
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#F4EEDC" : awning; ctx.fillRect(i * 32, 0, 32, 64); }
  });
  g.add(mesh(new THREE.PlaneGeometry(w + 0.2, 0.95), new THREE.MeshStandardMaterial({ map: stripes, side: THREE.DoubleSide, roughness: 0.9 }), { pos: [0, 2.48, fz + 0.42], rot: [-1.05, 0, 0] }));
  const signTex = labelTexture(sign, { w: 1024, h: 160, bg: signBg, color: signColor, font: "bold 100px Georgia", key: `storesign:${sign}:${signBg}:${signColor}` });
  g.add(mesh(new THREE.PlaneGeometry(w * 0.82, w * 0.82 * 160 / 1024), new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: "#FFFFFF", emissiveIntensity: 0.45, roughness: 0.7 }), { pos: [0, h - 0.58, fz + 0.02], cast: false }));
  g.add(box(w + 0.2, 0.2, d + 0.2, trim, { pos: [0, h + 0.1, 0], solid: true }));
  g.userData.signCenter = [0, h - 0.58, fz + 0.02];
  g.userData.doorFront = [0, 0, fz + 1.2];
  return place(g, pos, rotY);
}

export function house({ pos = [0, 0, 0], rotY = 0, w = 5, h = 3, d = 5, color = "#C9B48A", roofColor = "#6A3A30", name = "house" } = {}) {
  const g = building({ pos: [0, 0, 0], w, h, d, color, roof: "gable", name, seed: name });
  g.traverse((o) => { if (o.geometry && o.geometry.type === "ExtrudeGeometry") o.material = mat(roofColor, { roughness: 0.8 }); });
  return place(g, pos, rotY);
}

export function roomShell({ w = 9.5, d = 8.4, h = 3.6, floorTex = null, floorColor = "#7A4A35", wallColor = "#6E5766", wallTex: wTex = null, ceiling = true, center = [0, 0, 0], name = "room" } = {}) {
  const g = group(name);
  const [cx, , cz] = center;
  const ft = (floorTex || woodPlanksTex("room_floor:" + floorColor, floorColor, { plank: 64 })).clone();
  ft.needsUpdate = true; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(w / 2, d / 2);
  g.add(mesh(new THREE.PlaneGeometry(w, d), mat("#FFFFFF", { map: ft, roughness: 0.85 }), { rot: [-Math.PI / 2, 0, 0], pos: [cx, 0, cz], cast: false, name: "floor" }));
  const wm = wTex ? mat("#FFFFFF", { map: wTex }) : mat(wallColor);
  g.add(box(w + 0.4, h, 0.2, wm, { pos: [cx, h / 2, cz - d / 2 - 0.1], solid: true, name: "back_wall" }));
  g.add(box(0.2, h, d, wm, { pos: [cx - w / 2 - 0.1, h / 2, cz], solid: true, name: "left_wall" }));
  g.add(box(0.2, h, d, wm, { pos: [cx + w / 2 + 0.1, h / 2, cz], solid: true, name: "right_wall" }));
  if (ceiling) g.add(box(w + 0.4, 0.2, d, mat(shadeHex(wallColor, -0.4)), { pos: [cx, h + 0.1, cz], solid: true, cast: false, name: "ceiling" }));
  g.userData.backZ = cz - d / 2;
  return g;
}

export function wallWindow({ pos = [0, 0, 0], rotY = 0, w = 1.4, h = 1.4, view = null, frame = "#3A2620", name = "window" } = {}) {
  const g = group(name);
  const fm = mat(frame, { roughness: 0.6 });
  const v = view || gradientTex("window_view", [[0, "#5A6A9A"], [1, "#C9A7C0"]]);
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: v, emissiveMap: v, emissive: "#FFFFFF", emissiveIntensity: 0.85, roughness: 1 }), { pos: [0, 0, 0.01], cast: false }));
  g.add(box(w + 0.1, 0.06, 0.08, fm, { pos: [0, h / 2, 0.04] }), box(w + 0.1, 0.06, 0.08, fm, { pos: [0, -h / 2, 0.04] }));
  g.add(box(0.06, h, 0.08, fm, { pos: [-w / 2, 0, 0.04] }), box(0.06, h, 0.08, fm, { pos: [w / 2, 0, 0.04] }));
  g.add(box(0.04, h, 0.05, fm, { pos: [0, 0, 0.04] }), box(w, 0.04, 0.05, fm, { pos: [0, 0, 0.04] }));
  return place(g, pos, rotY);
}

export function door({ pos = [0, 0, 0], rotY = 0, w = 0.95, h = 2.05, color = "#5A3A2A", name = "door" } = {}) {
  const g = group(name);
  const hinge = new THREE.Group();
  hinge.position.set(-w / 2, 0, 0.03);
  hinge.add(box(w, h, 0.05, mat(color), { pos: [w / 2, h / 2, 0] }));
  hinge.add(cyl(0.03, 0.03, 0.05, mat("#C9B070", { metalness: 0.6, roughness: 0.3 }), { rot: [Math.PI / 2, 0, 0], pos: [w * 0.85, h * 0.48, 0.04] }, 10));
  g.add(hinge);
  g.add(box(w + 0.12, 0.08, 0.1, mat(shadeHex(color, -0.3)), { pos: [0, h + 0.04, 0.02] }));
  g.userData.hinge = hinge;
  return place(g, pos, rotY);
}

// ----------------------------------------------------------------------------- vehicles

export function car({ pos = [0, 0, 0], rotY = 0, color = "#8A3236", style = "vintage", name = "car" } = {}) {
  const g = group(name);
  const body = mat(color, { roughness: 0.45, metalness: 0.1 });
  const black = mat("#1E1A1C", { roughness: 0.6 });
  const chrome = mat("#C9C9C0", { roughness: 0.25, metalness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: "#C9DCEB", transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  g.add(box(1.75, 0.2, 4.2, body, { pos: [0, 0.55, 0], solid: true }));
  for (const sx of [-1, 1]) g.add(box(0.08, 0.5, 4.2, body, { pos: [sx * 0.835, 0.7, 0], solid: true }));
  g.add(box(1.75, 0.5, 1.2, body, { pos: [0, 0.7, 1.5], solid: true }));
  g.add(box(1.75, 0.5, 1.3, body, { pos: [0, 0.7, -1.35], solid: true }));
  if (style === "vintage") {
    g.add(box(1.25, 0.42, 1.3, body, { pos: [0, 1.0, -1.35], solid: true }));
    g.add(box(1.3, 0.55, 0.08, chrome, { pos: [0, 0.95, -2.02] }));
    g.add(box(1.72, 0.12, 1.9, black, { pos: [0, 1.95, 0.45], solid: true }));
    for (const sx of [-0.82, 0.82]) for (const sz of [-0.45, 1.35]) g.add(box(0.07, 1.0, 0.07, black, { pos: [sx, 1.43, sz] }));
    g.add(mesh(new THREE.PlaneGeometry(1.6, 0.86), glass, { pos: [0, 1.45, -0.47], rot: [0.08, Math.PI, 0], cast: false }));
  } else {
    g.add(box(1.7, 0.08, 1.6, body, { pos: [0, 1.55, 0.35], solid: true }));
    for (const sx of [-0.8, 0.8]) for (const sz of [-0.42, 1.1]) g.add(box(0.06, 0.7, 0.06, body, { pos: [sx, 1.2, sz] }));
    g.add(mesh(new THREE.PlaneGeometry(1.6, 0.7), glass, { pos: [0, 1.2, -0.45], rot: [0.35, Math.PI, 0], cast: false }));
  }
  for (const sx of [-0.62, 0.62]) g.add(mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshStandardMaterial({ color: "#FFF2C0", emissive: "#FFE6A0", emissiveIntensity: 0.6 }), { pos: [sx, style === "vintage" ? 1.15 : 0.78, -2.11], rot: [0, Math.PI, 0], cast: false }));
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1.35, 1.35]) {
    const w = new THREE.Group();
    w.add(cyl(0.4, 0.4, 0.26, black, { rot: [0, 0, Math.PI / 2] }, 20));
    w.add(cyl(0.22, 0.22, 0.28, mat("#D8D0C0", { roughness: 0.6 }), { rot: [0, 0, Math.PI / 2] }, 14));
    w.position.set(sx * 0.9, 0.4, sz); g.add(w); wheels.push(w);
  }
  g.userData.wheels = wheels;
  g.userData.seat = { y: 0.70, driver: [-0.38, 0.70, 0.38], passenger: [0.38, 0.70, 0.38] };
  return place(g, pos, rotY);
}

export function bicycle({ pos = [0, 0, 0], rotY = 0, color = "#2E4A6A", name = "bicycle" } = {}) {
  const g = group(name);
  const m = mat(color, { roughness: 0.4, metalness: 0.4 });
  const tire = mat("#1E1A1C");
  for (const z of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 28), tire); w.rotation.y = Math.PI / 2; w.position.set(0, 0.35, z); w.castShadow = true; g.add(w); }
  const bar = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const d = B.clone().sub(A); const c = cyl(0.018, 0.018, d.length(), m, { pos: A.clone().add(B).multiplyScalar(0.5).toArray() }, 6); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); };
  bar([0, 0.35, -0.5], [0, 0.75, -0.05]); bar([0, 0.35, 0.5], [0, 0.85, 0.42]); bar([0, 0.75, -0.05], [0, 0.85, 0.42]); bar([0, 0.35, -0.5], [0, 0.4, 0.05]); bar([0, 0.4, 0.05], [0, 0.75, -0.05]);
  g.add(box(0.1, 0.04, 0.22, mat("#2A2226"), { pos: [0, 0.8, -0.08] }));
  g.add(box(0.5, 0.03, 0.03, m, { pos: [0, 0.95, 0.42] }));
  return place(g, pos, rotY);
}

export function boat({ pos = [0, 0, 0], rotY = 0, color = "#8A5A3C", name = "boat" } = {}) {
  const g = group(name);
  const sh = new THREE.Shape(); sh.moveTo(-0.7, 0); sh.quadraticCurveTo(-0.75, -1.6, 0, -2.1); sh.quadraticCurveTo(0.75, -1.6, 0.7, 0); sh.lineTo(0.6, 1.4); sh.lineTo(-0.6, 1.4); sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false }); hull.rotateX(Math.PI / 2); hull.translate(0, 0.45, 0);
  g.add(mesh(hull, mat(color, { roughness: 0.8 }), { solid: true, name }));
  g.add(box(1.2, 0.05, 0.3, mat(shadeHex(color, 0.15)), { pos: [0, 0.35, 0.2] }));
  g.userData.seat = { y: 0.375, center: [0, 0.2], r: 0.25 };
  return place(g, pos, rotY);
}

// ----------------------------------------------------------------------------- procedural road maps

export const MAP_STYLES = {
  paper: { paper: "#EFE3C6", edge: "#C9B48A", forest: "#BFCB9B", water: "#9FBACB", hwy: "#C3262E", sec: "#D08A3A", dirt: "#6E6152", ink: "#2E2420" },
  blue: { paper: "#E6E7DA", edge: "#AEB3A0", forest: "#C9D3B0", water: "#8FB0D0", hwy: "#2F4A8A", sec: "#4D6FA8", dirt: "#5A5A60", ink: "#1E2433" },
  modern: { paper: "#F4F2EC", edge: "#D8D4C8", forest: "#CFE0B8", water: "#A8CBE6", hwy: "#E8A030", sec: "#FFFFFF", dirt: "#B8B0A0", ink: "#3A3A44" },
  treasure: { paper: "#E8D2A0", edge: "#A87E48", forest: "#A8B07A", water: "#7FA8B0", hwy: "#7A3A20", sec: "#8A5A30", dirt: "#6A4A2A", ink: "#3A2414" },
};

export function roadMapTexture(key, opts = {}, w = 2048, h = 1448) {
  return canvasTexture("roadmap25d:" + key, w, h, (ctx) => {
    const st = typeof opts.style === "object" ? opts.style : (MAP_STYLES[opts.style || "paper"] || MAP_STYLES.paper);
    const r = rng(opts.seed || key);
    const [cu, cv] = opts.cross || [0.6, 0.56];
    const cx = cu * w, cy = cv * h, s = w / 2048;
    ctx.fillStyle = st.paper; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, st.edge + "AA");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(90,70,50,0.18)"; ctx.lineWidth = 3 * s;
    for (const f of [1 / 3, 2 / 3]) { ctx.beginPath(); ctx.moveTo(f * w, 0); ctx.lineTo(f * w, h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    if (opts.grid !== false) {
      ctx.strokeStyle = "rgba(80,90,110,0.12)"; ctx.lineWidth = 1.5 * s;
      for (let x = 0; x < w; x += 160 * s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 160 * s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    }
    ctx.fillStyle = st.forest;
    for (let i = 0; i < 14; i++) {
      const bx = r() * w, by = r() * h;
      if (Math.hypot(bx - cx, by - cy) < 260 * s) continue;
      ctx.beginPath();
      const rr = (80 + r() * 160) * s;
      for (let a = 0; a <= 12; a++) {
        const ang = (a / 12) * Math.PI * 2, k = rr * (0.7 + 0.3 * r());
        const px = bx + Math.cos(ang) * k, py = by + Math.sin(ang) * k * 0.8;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = st.water; ctx.lineWidth = 16 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-20, h * 0.18);
    ctx.bezierCurveTo(w * 0.25, h * 0.32, w * 0.2, h * 0.7, w * 0.42, h * 0.88);
    ctx.bezierCurveTo(w * 0.52, h * 0.95, w * 0.7, h * 0.92, w + 20, h * 0.98);
    ctx.stroke();
    ctx.fillStyle = st.water;
    ctx.beginPath(); ctx.ellipse(w * 0.84, h * 0.22, 150 * s, 60 * s, -0.3, 0, Math.PI * 2); ctx.fill();
    const drawRoad = (pts, color, width, dash = null, outline = true) => {
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      if (outline) {
        ctx.setLineDash([]); ctx.strokeStyle = st.ink; ctx.lineWidth = width + 5 * s;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h))); ctx.stroke();
      }
      ctx.setLineDash(dash ? dash.map((d) => d * s) : []);
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h))); ctx.stroke();
      ctx.setLineDash([]);
    };
    drawRoad([[0, 0.38], [0.22, 0.42], [0.4, 0.33], [0.62, 0.30], [0.82, 0.38], [1, 0.36]], st.hwy, 14 * s);
    drawRoad([[0.18, 0], [0.2, 0.25], [0.15, 0.55], [0.22, 0.8], [0.18, 1]], st.hwy, 12 * s);
    drawRoad([[0.4, 0.33], [0.45, 0.55], [0.38, 0.78], [0.42, 1]], st.sec, 9 * s);
    drawRoad([[0.62, 0.30], [0.78, 0.15], [0.9, 0]], st.sec, 9 * s);
    drawRoad([[0.15, 0.55], [0.3, 0.62], [0.45, 0.55]], st.sec, 8 * s);
    drawRoad([[0.82, 0.38], [0.86, 0.6], [0.95, 0.8], [1, 0.84]], st.sec, 8 * s);
    drawRoad([[cu - 0.17, cv - 0.1], [cu - 0.08, cv - 0.04], [cu, cv], [cu + 0.1, cv + 0.05], [0.86, 0.6]], st.dirt, 5 * s, [14, 9], false);
    drawRoad([[cu - 0.02, 0.30], [cu - 0.01, cv - 0.12], [cu, cv], [cu + 0.015, cv + 0.15], [cu - 0.02, 0.92]], st.dirt, 5 * s, [14, 9], false);
    const towns = opts.towns || [["Roscoe", 0.2, 0.42], ["Livingston", 0.40, 0.33], ["Margaretville", 0.62, 0.30], ["Shinhopple", 0.15, 0.55],
      ["Lew Beach", 0.45, 0.55], ["Arkville", 0.86, 0.6], ["Claryville", 0.38, 0.78], ["Andes", 0.82, 0.38]];
    ctx.font = `${Math.round(30 * s)}px Georgia`; ctx.textBaseline = "middle";
    for (const [name, x, y] of towns) {
      ctx.fillStyle = st.ink; ctx.beginPath(); ctx.arc(x * w, y * h, 9 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.paper; ctx.beginPath(); ctx.arc(x * w, y * h, 4 * s, 0, Math.PI * 2); ctx.fill();
      if (opts.labels !== false) { ctx.fillStyle = st.ink; ctx.fillText(name, x * w + 16 * s, y * h - 20 * s); }
    }
    if (opts.title || opts.subtitle) {
      ctx.fillStyle = "rgba(255,250,235,0.9)"; ctx.strokeStyle = st.ink; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.rect(w * 0.03, h * 0.83, w * 0.32, h * 0.14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.ink; ctx.textAlign = "center";
      ctx.font = `bold ${Math.round(40 * s)}px Georgia`; ctx.fillText(opts.title || "", w * 0.19, h * 0.875, w * 0.29);
      ctx.font = `${Math.round(30 * s)}px Georgia`; ctx.fillText(opts.subtitle || "", w * 0.19, h * 0.93, w * 0.29);
      ctx.textAlign = "left";
    }
    if (opts.compass !== false) {
      const kx = w * 0.92, ky = h * 0.86, kr = 60 * s;
      ctx.beginPath(); ctx.moveTo(kx, ky - kr); ctx.lineTo(kx + kr * 0.25, ky); ctx.lineTo(kx, ky + kr); ctx.lineTo(kx - kr * 0.25, ky); ctx.closePath();
      ctx.fillStyle = st.ink; ctx.fill();
      ctx.font = `bold ${Math.round(30 * s)}px Georgia`; ctx.textAlign = "center"; ctx.fillText("N", kx, ky - kr - 24 * s); ctx.textAlign = "left";
    }
    const mk = opts.mark;
    if (mk) {
      const [mu, mv] = mk.uv || [cu, cv];
      const mx = mu * w, my = mv * h;
      ctx.fillStyle = mk.color || st.ink;
      ctx.beginPath(); ctx.arc(mx, my, 8 * s, 0, Math.PI * 2); ctx.fill();
      if (mk.label) { ctx.font = `bold ${Math.round((mk.size || 46) * s)}px Georgia`; ctx.fillText(mk.label, mx + 14 * s, my - 18 * s); }
      if (mk.ring) { ctx.strokeStyle = "#B8302A"; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.ellipse(mx + 44 * s, my - 12 * s, 128 * s, 64 * s, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
  });
}

export function uvToLocal([u, v], w, h) {
  return [(u - 0.5) * w, (v - 0.5) * h];
}

export const KIT25D = {
  THREE, OUTLINE, clamp, lerp, smooth, cubicBezier, EASE, hashStr, rng, shadeHex,
  canvasTexture, mat, mesh, box, cyl, parallaxPlane,
  woodPlanksTex, wallTex, brickTex, noiseTex, gradientTex, textTex, labelTexture, softDotTex,
  seatSurface, seatMark,
  table, desk, chair, roundStool, bench, shelf, crate, barrel,
  tableLamp, deskLamp, lampPost, pole, fence, picketFence, tree, bush,
  paperSheet, paperStack, book, signBoard, poster, pencil, handSprite, grip,
  wallClock, framedPicture, letterTile, magnifier, mug, telephone, coinStack, envelope,
  groundTexture, groundPlane, road, sidewalk, waterPlane, skyDome, hillTexture, parallaxRing, skylineTexture,
  building, storefront, house, roomShell, wallWindow, door, car, bicycle, boat,
  MAP_STYLES, roadMapTexture, uvToLocal,
};
