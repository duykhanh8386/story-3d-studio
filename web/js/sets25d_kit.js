// Module 2B — Stickman Shorts 2.5D Hybrid Set & Prop Kit (v5.0.0)
// Distilled from stickman-shorts-engine (sets/common.js, sets/props.js, kit/props_lib.js, kit/maps.js,
// ep_001 drafting_room, ep_002 stage/post/vernal, ep_003 harbour, ep_004 backstage):
//  - Cached procedural CanvasTexture sets with wood grain, wallpaper stripes, mortar brick & dust specks
//  - 2048x1448 vintage road map texture (AGLOE General Store!) + newspaper + contract textures
//  - Atmospheric depth: skyDome25D, parallaxHillRing, duskSkylineParallax, animatedWaterPlane
//  - Practical warm lights: bankerDeskLamp, warmWallSconce, vanityMirrorBulbs
//  - Signature animated hero props (strictly stateless update(t/u) per A4!):
//      * glassCandyBowl3D (70 colorful M&Ms + brown candies + stateless updateSpill(u))
//      * facetedSteamship3D (Plimsoll ⊖ mark, funnels, smoke puffs, updateWave(t, storm))
//      * vintageParcelScale (brass dial + tray)
//      * spokedWagon3D (western/postal wooden wagon)
//  - 7 richly framed angled (14°–20°) hybrid 2.5D sets with distinct palettes & set.context (A2):
//      phong_ban_do | hau_truong | buu_dien | ngan_hang_co | cang_bien | nghi_vien | nha_tu
//  - buildTabletopPropInsert3D(propKey, labelText) for dramatic macro prop cut-in shots!

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const RBOX = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.4, h * 0.4, d * 0.4));
const TEX_CACHE = new Map();

function seededRng(seed) {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTex(key, w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const fullKey = `${key}|${w}x${h}|${repeat[0]}x${repeat[1]}`;
  if (TEX_CACHE.has(fullKey)) return TEX_CACHE.get(fullKey);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  TEX_CACHE.set(fullKey, tex);
  return tex;
}

export function woodPlanks25DTex(base = "#7D5636", dark = "#52351E", repeat = [3, 3]) {
  return makeCanvasTex(`wood25d:${base}:${dark}`, 512, 512, (ctx, w, h) => {
    const r = seededRng(41);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let i = 0; i < rows; i++) {
      const y = i * rh;
      ctx.fillStyle = i % 2 ? "rgba(255,240,210,0.06)" : "rgba(20,10,5,0.07)";
      ctx.fillRect(0, y, w, rh);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = r() > 0.5 ? dark : "rgba(255,220,175,0.12)";
        ctx.globalAlpha = 0.16 + r() * 0.14;
        ctx.fillRect(0, y + r() * rh, w, 1 + r() * 2.5);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const jx = (i * 173 + 64) % w;
      ctx.beginPath(); ctx.moveTo(jx, y); ctx.lineTo(jx, y + rh); ctx.stroke();
    }
  }, { repeat });
}

export function wallStripeFleurTex(base = "#4B3B45", stripe = "#3E2F39", motif = "#695561", repeat = [3, 1.5]) {
  return makeCanvasTex(`fleur:${base}:${stripe}:${motif}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe;
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 14, h);
    ctx.fillStyle = motif; ctx.globalAlpha = 0.36;
    for (let y = 32; y < h; y += 64) {
      for (let x = 23; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y - 10); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 7, y);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }, { repeat });
}

export function mortarBrick25DTex(brick = "#8C4A32", mortar = "#C7B8A3", repeat = [4, 2]) {
  return makeCanvasTex(`brick:${brick}:${mortar}`, 512, 256, (ctx, w, h) => {
    const r = seededRng(77);
    ctx.fillStyle = mortar; ctx.fillRect(0, 0, w, h);
    const rows = 8, cols = 8, bw = w / cols, bh = h / rows;
    for (let ry = 0; ry < rows; ry++) {
      const off = (ry % 2) * (bw * 0.5);
      for (let cx = -1; cx <= cols; cx++) {
        const shade = (r() - 0.5) * 0.14;
        ctx.fillStyle = brick;
        ctx.fillRect(cx * bw + off + 3, ry * bh + 3, bw - 6, bh - 6);
        ctx.fillStyle = shade > 0 ? `rgba(255,235,210,${shade})` : `rgba(20,10,8,${-shade})`;
        ctx.fillRect(cx * bw + off + 3, ry * bh + 3, bw - 6, bh - 6);
      }
    }
  }, { repeat });
}

export function speckGround25DTex(base = "#8E7A62", speck = "#5C4D3B", repeat = [4, 4]) {
  return makeCanvasTex(`speck:${base}:${speck}`, 256, 256, (ctx, w, h) => {
    const r = seededRng(91);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = r() > 0.45 ? speck : "rgba(255,245,220,0.22)";
      ctx.globalAlpha = 0.25 + r() * 0.35;
      ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, { repeat });
}

export function roadMap25DTexture(title = "CATSKILLS · 1937", fakeTown = "AGLOE") {
  return makeCanvasTex(`roadmap:${title}:${fakeTown}`, 2048, 1448, (ctx, w, h) => {
    const r = seededRng(1937);
    ctx.fillStyle = "#ECE1C2"; ctx.fillRect(0, 0, w, h);
    // Warm parchment vignette
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.65);
    vg.addColorStop(0, "rgba(255,250,232,0.1)"); vg.addColorStop(1, "rgba(130,98,60,0.34)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    // Contour rings
    ctx.strokeStyle = "rgba(138,108,74,0.28)"; ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const cx = 300 + r() * (w - 600), cy = 260 + r() * (h - 520), rad = 90 + r() * 200;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath(); ctx.ellipse(cx, cy, rad * k * 0.42, rad * k * 0.28, r(), 0, Math.PI * 2); ctx.stroke();
      }
    }
    // River
    ctx.strokeStyle = "#79A8BE"; ctx.lineWidth = 22; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.bezierCurveTo(w * 0.3, h * 0.58, w * 0.58, h * 0.80, w, h * 0.44); ctx.stroke();
    // Highway network
    const roads = [
      [[0, 320], [520, 480], [1040, 620], [1640, 420], [w, 290]],
      [[240, 0], [520, 480], [760, 1020], [920, h]],
      [[1040, 620], [1280, 920], [1780, 1180], [w, 1280]],
      [[1040, 620], [1160, 260], [1340, 0]],
    ];
    for (const pts of roads) {
      ctx.strokeStyle = "#C94A38"; ctx.lineWidth = 10;
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.strokeStyle = "#F5E9C8"; ctx.lineWidth = 2.5;
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    }
    // Fold creases
    ctx.strokeStyle = "rgba(80,58,34,0.22)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    // Fake town pin + red dashed circle!
    const px = 1040, py = 620;
    ctx.fillStyle = "#B8292F"; ctx.strokeStyle = "#291B24"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([20, 14]); ctx.strokeStyle = "#B8292F"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(px, py, 96, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = "bold 74px Georgia, serif"; ctx.fillStyle = "#291B24"; ctx.textAlign = "center";
    ctx.fillText(fakeTown, px, py - 118);
    // Border & title cartouche
    ctx.strokeStyle = "#3A2C22"; ctx.lineWidth = 18; ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.fillStyle = "#F7EFE0"; ctx.fillRect(88, 86, 620, 150);
    ctx.strokeStyle = "#3A2C22"; ctx.lineWidth = 8; ctx.strokeRect(88, 86, 620, 150);
    ctx.fillStyle = "#291B24"; ctx.font = "bold 54px Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText(title, 120, 178);
    // Compass rose
    const rx = w - 210, ry = 210;
    ctx.strokeStyle = "#3A2C22"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(rx, ry, 86, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#C94A38";
    ctx.beginPath(); ctx.moveTo(rx, ry - 76); ctx.lineTo(rx + 20, ry); ctx.lineTo(rx, ry + 76); ctx.lineTo(rx - 20, ry); ctx.closePath(); ctx.fill(); ctx.stroke();
  }, { repeat: [1, 1] });
}

export function newspaper25DTexture(headline = "COFFIN SHIPS EXPOSED!", sub = "HARBOUR BOARD CALLS EMERGENCY VOTE") {
  return makeCanvasTex(`news:${headline}:${sub}`, 1024, 720, (ctx, w, h) => {
    ctx.fillStyle = "#EFE7D2"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#291B24"; ctx.lineWidth = 10; ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.fillStyle = "#291B24"; ctx.font = "bold 46px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("THE DAILY CHRONICLE", w / 2, 102);
    ctx.fillRect(60, 122, w - 120, 8);
    ctx.font = "bold 62px Impact, 'Arial Black', sans-serif";
    ctx.fillStyle = "#B8292F";
    ctx.fillText(headline.slice(0, 26), w / 2, 210);
    ctx.fillStyle = "#291B24"; ctx.font = "bold 28px Georgia, serif";
    ctx.fillText(sub.slice(0, 44), w / 2, 264);
    ctx.fillStyle = "#8C7D68"; ctx.fillRect(80, 300, 420, 280);
    ctx.strokeStyle = "#291B24"; ctx.lineWidth = 5; ctx.strokeRect(80, 300, 420, 280);
    ctx.fillStyle = "#3A3129";
    for (let i = 0; i < 12; i++) ctx.fillRect(540, 308 + i * 24, i === 11 ? 260 : 396, 10);
    for (let i = 0; i < 3; i++) ctx.fillRect(80, 610 + i * 22, w - 160, 10);
  }, { repeat: [1, 1] });
}

export function contract25DTexture(title = "RIDER · ARTICLE 126", clause = "NO BROWN M&M'S") {
  return makeCanvasTex(`contract:${title}:${clause}`, 800, 1040, (ctx, w, h) => {
    ctx.fillStyle = "#FAF3E2"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#291B24"; ctx.lineWidth = 10; ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.fillStyle = "#291B24"; ctx.font = "bold 46px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(title, w / 2, 130);
    ctx.fillStyle = "#5C4D42";
    for (let i = 0; i < 8; i++) ctx.fillRect(90, 210 + i * 44, w - 180, 12);
    // Highlighted rider clause
    ctx.fillStyle = "rgba(255, 224, 96, 0.72)"; ctx.fillRect(72, 570, w - 144, 120);
    ctx.strokeStyle = "#B8292F"; ctx.lineWidth = 6; ctx.strokeRect(72, 570, w - 144, 120);
    ctx.fillStyle = "#B8292F"; ctx.font = "bold 44px 'Arial Black', sans-serif";
    ctx.fillText(clause, w / 2, 646);
    for (let i = 0; i < 3; i++) ctx.fillRect(90, 740 + i * 44, w - 260, 12);
    // Red wax stamp
    ctx.fillStyle = "#B8292F"; ctx.beginPath(); ctx.arc(w - 160, h - 140, 56, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#6E161A"; ctx.lineWidth = 6; ctx.stroke();
  }, { repeat: [1, 1] });
}

export function makeSignTex(text, bg = "#2B2118", fg = "#F5DFB0", w = 768, h = 192, fs = 58) {
  return makeCanvasTex(`sign:${text}:${bg}:${fg}`, w, h, (ctx, cw, ch) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(10, 10, cw - 20, ch - 20);
    ctx.fillStyle = fg; ctx.font = `bold ${fs}px Georgia, "Times New Roman", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lines = String(text).split("\n");
    lines.forEach((ln, i) => ctx.fillText(ln, cw / 2, ch / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
  }, { repeat: [1, 1] });
}

// ----------------------------------------------------------------------------- Atmospheric Builders

export function skyDome25D(top = "#24344D", mid = "#58728F", bot = "#E8B685", radius = 48) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, top); g.addColorStop(0.52, mid); g.addColorStop(0.76, bot); g.addColorStop(1.0, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
  dome.userData.noDepthFX = true;
  return dome;
}

export function parallaxHillRing(radius = 28, color = 0x3D4C5E, height = 5.5) {
  const g = new THREE.Group();
  const r = seededRng(505);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const h = height * (0.65 + r() * 0.7);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5 + r() * 3, h, 7), mat);
    cone.position.set(Math.sin(a) * radius, h * 0.42, Math.cos(a) * radius);
    cone.rotation.y = r() * Math.PI;
    g.add(cone);
  }
  return g;
}

export function duskSkylineParallax(z = -15) {
  const g = new THREE.Group();
  const r = seededRng(88);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x262B38, roughness: 0.9 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xFFD98A });
  for (let i = -8; i <= 8; i++) {
    const bw = 1.6 + r() * 1.4, bh = 3.5 + r() * 5.8;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 1.4), bMat);
    b.position.set(i * 2.1, bh * 0.5 - 0.1, z - r() * 4);
    g.add(b);
    for (let wy = 0.8; wy < bh - 0.6; wy += 0.9) {
      if (r() > 0.35) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), winMat);
        w.position.set(b.position.x + (r() - 0.5) * bw * 0.5, wy, b.position.z + 0.72);
        g.add(w);
      }
    }
  }
  return g;
}

export function animatedWaterPlane(w = 48, d = 32, color = 0x2D5268) {
  const geo = new THREE.PlaneGeometry(w, d, 24, 16);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const baseY = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) baseY[i] = pos.getY(i);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.18, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.userData.updateWater = (t, storm = 0) => {
    const amp = 0.08 + storm * 0.22;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i);
      pos.setY(i, baseY[i] + Math.sin(px * 0.55 + t * 2.1) * amp + Math.cos(pz * 0.72 + t * 1.6) * amp * 0.65);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return mesh;
}

// ----------------------------------------------------------------------------- Practical Warm Lights

export function bankerDeskLamp(x = 0, y = 0, z = 0, shadeColor = 0x1F6B48) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const brass = new THREE.MeshStandardMaterial({ color: 0xC8A14B, roughness: 0.35, metalness: 0.65 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 16), brass));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 10), brass);
  stem.position.y = 0.22; g.add(stem);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.18, 0.14, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: shadeColor, emissive: shadeColor, emissiveIntensity: 0.45, roughness: 0.3, side: THREE.DoubleSide })
  );
  shade.rotation.z = Math.PI * 0.5; shade.position.set(0, 0.44, 0.05);
  g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF2C8 }));
  bulb.position.set(0, 0.40, 0.05); g.add(bulb);
  const pt = new THREE.PointLight(0xFFD28C, 2.2, 5.5, 2);
  pt.position.set(0, 0.36, 0.08);
  g.add(pt);
  return g;
}

export function warmWallSconce(x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = rotY;
  const plate = new THREE.Mesh(RBOX(0.16, 0.28, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: 0xB88E3E, metalness: 0.5, roughness: 0.4 }));
  g.add(plate);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshBasicMaterial({ color: 0xFFE6B0 }));
  globe.position.set(0, 0.06, 0.10); g.add(globe);
  return g;
}

export function vanityMirrorBulbs(w = 2.4, h = 1.45) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(RBOX(w + 0.18, h + 0.18, 0.10, 0.03), new THREE.MeshStandardMaterial({ color: 0x4A2E20, roughness: 0.6 }));
  g.add(frame);
  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ color: 0x3A4154, roughness: 0.14, metalness: 0.55 })
  );
  mirror.position.z = 0.056; g.add(mirror);
  const bGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const bMat = new THREE.MeshBasicMaterial({ color: 0xFFE6AA });
  for (let i = 0; i < 7; i++) {
    const bx = -w * 0.46 + (i / 6) * w * 0.92;
    for (const by of [h * 0.5 + 0.04, -h * 0.5 - 0.04]) {
      const b = new THREE.Mesh(bGeo, bMat); b.position.set(bx, by, 0.08); g.add(b);
    }
  }
  for (let i = 1; i < 4; i++) {
    const by = -h * 0.5 + (i / 4) * h;
    for (const bx of [-w * 0.5 - 0.04, w * 0.5 + 0.04]) {
      const b = new THREE.Mesh(bGeo, bMat); b.position.set(bx, by, 0.08); g.add(b);
    }
  }
  return g;
}

// ----------------------------------------------------------------------------- Hero Animated Props (Stateless per A4!)

export function glassCandyBowl3D(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const bowlPivot = new THREE.Group();
  g.add(bowlPivot);

  const glass = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.18, 0.00),
      new THREE.Vector2(0.28, 0.08), new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.29, 0.23), new THREE.Vector2(0.25, 0.09),
      new THREE.Vector2(0.16, 0.02), new THREE.Vector2(0.00, 0.02),
    ], 20),
    new THREE.MeshPhysicalMaterial({ color: 0xEEF6FF, transparent: true, opacity: 0.44, roughness: 0.08, side: THREE.DoubleSide })
  );
  bowlPivot.add(glass);

  // 70 M&M candies including prominent brown candies!
  const palette = [0xD92B2B, 0xF5C428, 0x269E4B, 0x2574D9, 0xF27D24, 0x5C331A];
  const r = seededRng(1980);
  const candyGeo = new THREE.SphereGeometry(0.036, 10, 8);
  candyGeo.scale(1.0, 0.54, 1.0);
  const candies = [];
  for (let i = 0; i < 70; i++) {
    const col = i < 14 ? 0x5C331A : palette[i % 5];
    const m = new THREE.Mesh(candyGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.28 }));
    const rad = Math.sqrt(r()) * 0.21;
    const ang = r() * Math.PI * 2;
    const home = new THREE.Vector3(Math.cos(ang) * rad, 0.055 + (i / 70) * 0.145, Math.sin(ang) * rad);
    const spill = new THREE.Vector3(
      0.38 + r() * 0.95,
      0.018,
      (r() - 0.5) * 0.85
    );
    const delay = r() * 0.28;
    m.position.copy(home);
    m.rotation.set(r() * 3, r() * 3, r() * 3);
    g.add(m);
    candies.push({ m, home, spill, delay, spin: (r() - 0.5) * 8 });
  }

  // Strictly stateless spill updater (A4): calling updateSpill(0) resets 100%!
  const updateSpill = (uRaw) => {
    const u = Math.max(0, Math.min(1, uRaw || 0));
    const bowlT = Math.min(1, u * 1.9);
    bowlPivot.rotation.z = -bowlT * 1.48;
    bowlPivot.position.x = bowlT * 0.14;
    bowlPivot.position.y = bowlT * 0.06;
    for (const c of candies) {
      if (u <= 0.001) {
        c.m.position.copy(c.home);
        c.m.rotation.x = 0;
      } else {
        const k = Math.max(0, Math.min(1, (u - c.delay) / 0.65));
        const ease = 1 - Math.pow(1 - k, 2.2);
        const arc = Math.sin(Math.min(1, k) * Math.PI) * 0.18;
        c.m.position.lerpVectors(c.home, c.spill, ease);
        c.m.position.y += arc;
        c.m.rotation.x = ease * c.spin;
      }
    }
  };
  updateSpill(0);
  return { group: g, updateSpill };
}

export function facetedSteamship3D(x = 0, y = 0, z = -1.2) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.88, 1.32),
    new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.72, flatShading: true })
  );
  hull.position.y = 0.44; hull.castShadow = true; g.add(hull);
  const redKeel = new THREE.Mesh(
    new THREE.BoxGeometry(4.56, 0.24, 1.34),
    new THREE.MeshStandardMaterial({ color: 0x9C2B2B, roughness: 0.68 })
  );
  redKeel.position.y = 0.12; g.add(redKeel);
  const deck = new THREE.Mesh(RBOX(3.4, 0.46, 1.05, 0.04), new THREE.MeshStandardMaterial({ color: 0xD8CCB8, roughness: 0.75 }));
  deck.position.set(-0.2, 1.10, 0); g.add(deck);

  // Signature Plimsoll Load Line (⊖) decals on hull sides facing camera (clear of center actors!)
  const plimTex = makeCanvasTex("plimsoll_mark", 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#F5F2EA"; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, h / 2); ctx.lineTo(w - 22, h / 2); ctx.stroke();
  }, { repeat: [1, 1] });
  const plimMat = new THREE.MeshBasicMaterial({ map: plimTex, transparent: true });
  for (const px of [-1.18, 1.18]) {
    const plim = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), plimMat);
    plim.position.set(px, 0.50, 0.68);
    g.add(plim);
  }

  // Two smoky funnels
  const puffs = [];
  for (const fx of [-0.65, 0.28]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 1.05, 12), new THREE.MeshStandardMaterial({ color: 0xB8462E, roughness: 0.55 }));
    f.position.set(fx, 1.72, 0); g.add(f);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.188, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0x1D1A22 }));
    band.position.set(fx, 2.08, 0); g.add(band);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xD8DCE0, transparent: true, opacity: 0.55 }));
      g.add(p);
      puffs.push({ m: p, fx, i });
    }
  }
  const updateWave = (t, storm = 0) => {
    g.position.y = y + Math.sin(t * 1.45) * (0.06 + storm * 0.14);
    g.rotation.z = Math.sin(t * 1.05) * (0.025 + storm * 0.06);
    for (const p of puffs) {
      const ph = ((t * 0.55 + p.i * 0.25) % 1);
      p.m.position.set(p.fx - ph * 1.45, 2.28 + ph * 1.15, 0);
      p.m.scale.setScalar(0.65 + ph * 1.35);
      p.m.material.opacity = (1 - ph) * 0.52;
    }
  };
  updateWave(0, 0);
  return { group: g, updateWave };
}

export function vintageParcelScale(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const iron = new THREE.MeshStandardMaterial({ color: 0x3D2B24, roughness: 0.5, metalness: 0.4 });
  g.add(new THREE.Mesh(RBOX(0.46, 0.12, 0.42, 0.02), iron));
  const body = new THREE.Mesh(RBOX(0.28, 0.34, 0.24, 0.03), iron);
  body.position.y = 0.22; g.add(body);
  const dialTex = makeCanvasTex("scale_dial", 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#F5E9CE"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 58, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#291B24"; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(w / 2 + 28, h / 2 - 22); ctx.stroke();
  }, { repeat: [1, 1] });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshBasicMaterial({ map: dialTex }));
  dial.position.set(0, 0.24, 0.126); g.add(dial);
  const tray = new THREE.Mesh(RBOX(0.42, 0.03, 0.38, 0.01), new THREE.MeshStandardMaterial({ color: 0xC8A14B, metalness: 0.55, roughness: 0.35 }));
  tray.position.y = 0.42; g.add(tray);
  return g;
}

export function spokedWagon3D(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x6E482C, roughness: 0.8 });
  const bed = new THREE.Mesh(RBOX(2.4, 0.48, 1.25, 0.04), wood);
  bed.position.y = 0.82; bed.castShadow = true; g.add(bed);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x422A19, roughness: 0.78 });
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-0.66, 0.66]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 16), wheelMat);
      w.position.set(wx, 0.46, wz); g.add(w);
    }
  }
  return g;
}

// ----------------------------------------------------------------------------- 7 Hybrid 2.5D Sets (Angled 14°–20° + Distinct Palettes + Context A2)

function addRoomShell(root, { w = 13, h = 6.2, d = 10, wallTex, floorTex, wainscot = 0x3D2A20, trim = 0x261B16 }) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const backMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), backMat);
  back.position.set(0, h / 2, -d / 2 + 0.05); back.receiveShadow = true; root.add(back);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(d, h), backMat);
    sw.position.set(sx * w / 2, h / 2, 0); sw.rotation.y = -sx * Math.PI / 2;
    root.add(sw);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, 0.08), new THREE.MeshStandardMaterial({ color: wainscot, roughness: 0.75 }));
  rail.position.set(0, 0.58, -d / 2 + 0.08); root.add(rail);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.10, 0.14), new THREE.MeshStandardMaterial({ color: trim, roughness: 0.6 }));
  cap.position.set(0, 1.18, -d / 2 + 0.10); root.add(cap);
}

// 1. Cartographer's Drafting Office (Agloe / Fake Town)
export function buildPhongBanDo(root) {
  addRoomShell(root, {
    wallTex: wallStripeFleurTex("#565D4E", "#485041", "#7E8468"),
    floorTex: woodPlanks25DTex("#6E4E34", "#47301E", [4, 3]),
    wainscot: 0x3D2E22, trim: 0x261B14,
  });
  const wallMap = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.5), new THREE.MeshStandardMaterial({ map: roadMap25DTexture("NEW YORK STATE", "AGLOE") }));
  wallMap.position.set(0, 3.25, -4.85); root.add(wallMap);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.52), new THREE.MeshBasicMaterial({ map: makeSignTex("AGLOE GENERAL STORE", "#3D2B1F", "#F2D492", 512, 112, 34) }));
  sign.position.set(-3.4, 3.6, -4.84); root.add(sign);

  // Angled drafting table (16° — Lesson L004!)
  const desk = new THREE.Group();
  desk.position.set(0, 0, -1.65); desk.rotation.y = 0.28;
  const top = new THREE.Mesh(RBOX(3.4, 0.12, 1.55, 0.03), new THREE.MeshStandardMaterial({ map: woodPlanks25DTex("#8E6138", "#613F20", [2, 1]), roughness: 0.62 }));
  top.position.y = 1.02; top.castShadow = true; top.receiveShadow = true; desk.add(top);
  const mapSheet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), new THREE.MeshStandardMaterial({ map: roadMap25DTexture("CATSKILLS · 1937", "AGLOE") }));
  mapSheet.rotation.x = -Math.PI / 2; mapSheet.position.set(-0.2, 1.088, 0.05); desk.add(mapSheet);
  for (const lx of [-1.45, 1.45]) for (const lz of [-0.6, 0.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.02, 0.12), new THREE.MeshStandardMaterial({ color: 0x3D291C }));
    leg.position.set(lx, 0.51, lz); desk.add(leg);
  }
  desk.add(bankerDeskLamp(1.18, 1.08, -0.35));
  root.add(desk);
  return { clock: null, context: "drafting_office", hasSign: true };
}

// 2. Rock Concert Backstage Dressing Room (Van Halen Brown M&M's!)
export function buildHauTruong(root) {
  addRoomShell(root, {
    wallTex: wallStripeFleurTex("#422D38", "#35222C", "#6E4A5C"),
    floorTex: woodPlanks25DTex("#5C3D2E", "#3D261C", [4, 3]),
    wainscot: 0x2B1D24, trim: 0x1A1116,
  });
  const mirror = vanityMirrorBulbs(2.9, 1.55);
  mirror.position.set(-1.1, 2.72, -4.84); root.add(mirror);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ map: makeSignTex("LIVE\n1980\nTOUR", "#8C222A", "#F7D358", 320, 440, 56) }));
  poster.position.set(2.9, 2.85, -4.84); root.add(poster);
  root.add(warmWallSconce(-3.6, 2.95, -4.82));
  root.add(warmWallSconce(4.2, 2.95, -4.82));

  // Angled vanity counter (14°) + animated glass M&M bowl (stateless updateSpill!)
  const counter = new THREE.Group();
  counter.position.set(0, 0, -1.75); counter.rotation.y = -0.22;
  const top = new THREE.Mesh(RBOX(3.6, 0.14, 1.15, 0.03), new THREE.MeshStandardMaterial({ color: 0x4A3229, roughness: 0.45 }));
  top.position.y = 0.96; top.castShadow = true; top.receiveShadow = true; counter.add(top);
  const base = new THREE.Mesh(RBOX(3.4, 0.92, 0.98, 0.02), new THREE.MeshStandardMaterial({ color: 0x2D1E1A, roughness: 0.65 }));
  base.position.y = 0.46; counter.add(base);
  const candyBowl = glassCandyBowl3D(0.25, 1.03, 0.08);
  counter.add(candyBowl.group);
  root.add(counter);

  return { clock: null, context: "backstage", hasSign: true, updateSpill: candyBowl.updateSpill };
}

// 3. Vintage Post Office (Bank of Vernal Parcel Post!)
export function buildBuuDien(root) {
  addRoomShell(root, {
    wallTex: wallStripeFleurTex("#5B4636", "#4D3B2C", "#7F654F"),
    floorTex: woodPlanks25DTex("#876340", "#5C4026", [4, 3]),
    wainscot: 0x3D2A1C, trim: 0x261A10,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.85), new THREE.MeshBasicMaterial({ map: makeSignTex("BANK OF VERNAL · PARCEL POST", "#2B2118", "#F2CE74", 768, 160, 42) }));
  sign.position.set(0, 4.05, -4.84); root.add(sign);
  // Mail cubbies
  for (let gx = -2.2; gx <= 2.2; gx += 1.1) {
    root.add(new THREE.Mesh(RBOX(0.08, 1.6, 0.35, 0.01), new THREE.MeshStandardMaterial({ color: 0x4A311E })).translateX(gx).translateY(2.2).translateZ(-4.7));
  }
  const counter = new THREE.Group();
  counter.position.set(0, 0, -1.65); counter.rotation.y = 0.24;
  const top = new THREE.Mesh(RBOX(3.8, 0.14, 1.2, 0.03), new THREE.MeshStandardMaterial({ map: woodPlanks25DTex("#946B43", "#614426", [2, 1]) }));
  top.position.y = 1.0; top.castShadow = true; counter.add(top);
  const body = new THREE.Mesh(RBOX(3.6, 0.96, 1.02, 0.02), new THREE.MeshStandardMaterial({ color: 0x573B26, roughness: 0.72 }));
  body.position.y = 0.48; counter.add(body);
  counter.add(vintageParcelScale(-0.85, 1.07, 0));
  const parcel = new THREE.Mesh(RBOX(0.55, 0.42, 0.45, 0.02), new THREE.MeshStandardMaterial({ map: mortarBrick25DTex("#B88E58", "#8A6538", [1, 1]), roughness: 0.88 }));
  parcel.position.set(0.45, 1.28, 0.05); parcel.castShadow = true; counter.add(parcel);
  root.add(counter);
  return { clock: null, context: "post_office", hasSign: true };
}

// 4. Historic Brick Bank & Western Street
export function buildNganHangCo(root) {
  root.add(skyDome25D("#4E6C91", "#8DA6BF", "#F2C894"));
  root.add(parallaxHillRing(28, 0x6E5B48, 6.2));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 34), new THREE.MeshStandardMaterial({ map: speckGround25DTex("#A38969", "#6E5840", [6, 5]), roughness: 0.92 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);

  const bank = new THREE.Mesh(RBOX(6.4, 4.8, 3.2, 0.05), new THREE.MeshStandardMaterial({ map: mortarBrick25DTex("#8E4230", "#CFC2AE", [4, 3]), roughness: 0.84 }));
  bank.position.set(-1.2, 2.4, -5.2); bank.castShadow = true; bank.receiveShadow = true; root.add(bank);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.82), new THREE.MeshBasicMaterial({ map: makeSignTex("BANK OF VERNAL", "#291E18", "#F4D688", 768, 150, 56) }));
  sign.position.set(-1.2, 4.15, -3.56); root.add(sign);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.35, 0.14), new THREE.MeshStandardMaterial({ color: 0x3D2618 }));
  door.position.set(-1.2, 1.18, -3.56); root.add(door);
  root.add(spokedWagon3D(3.6, 0, -2.8));
  return { clock: null, context: "western_street", hasSign: true };
}

// 5. Foggy Victorian Harbour (Plimsoll Line / Coffin Ships!)
export function buildCangBien(root) {
  root.add(skyDome25D("#243242", "#4B6278", "#C8B8A2"));
  root.add(duskSkylineParallax(-18));
  const water = animatedWaterPlane(52, 34, 0x26485E);
  water.position.y = -0.35; root.add(water);
  const pier = new THREE.Mesh(RBOX(14, 0.42, 6.2, 0.04), new THREE.MeshStandardMaterial({ map: woodPlanks25DTex("#614732", "#3A281A", [6, 3]), roughness: 0.82 }));
  pier.position.set(0, -0.05, 1.6); pier.receiveShadow = true; root.add(pier);
  // Bollards
  for (const bx of [-3.6, 3.6]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.62, 10), new THREE.MeshStandardMaterial({ color: 0x2E2A2D, roughness: 0.6, metalness: 0.35 }));
    b.position.set(bx, 0.45, -1.0); b.castShadow = true; root.add(b);
  }
  const ship = facetedSteamship3D(0.2, -0.06, -4.1);
  root.add(ship.group);
  return {
    clock: null, context: "harbour", hasSign: false,
    updateEnv: (t) => { water.userData.updateWater(t, 0.25); ship.updateWave(t, 0.25); },
  };
}

// 6. Victorian Parliament Chamber
export function buildNghiVien(root) {
  addRoomShell(root, {
    wallTex: wallStripeFleurTex("#3D5144", "#304236", "#5E7866"),
    floorTex: woodPlanks25DTex("#5C3D26", "#382414", [4, 3]),
    wainscot: 0x2D1E14, trim: 0xB89342,
  });
  const crest = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshBasicMaterial({ map: makeSignTex("MERCHANT SHIPPING ACT", "#1F2A24", "#EED27B", 768, 180, 44) }));
  crest.position.set(0, 4.1, -4.84); root.add(crest);
  // Angled oak dispatch bench (16°)
  const bench = new THREE.Group();
  bench.position.set(0, 0, -1.8); bench.rotation.y = 0.28;
  const body = new THREE.Mesh(RBOX(3.6, 1.05, 0.92, 0.04), new THREE.MeshStandardMaterial({ color: 0x4A2E1B, roughness: 0.55 }));
  body.position.y = 0.52; body.castShadow = true; bench.add(body);
  bench.add(bankerDeskLamp(-1.2, 1.05, 0, 0x1F5E3F));
  root.add(bench);
  // Green leather gallery seats behind
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x245C42, roughness: 0.65 });
  for (const sx of [-2.8, 2.8]) {
    const s = new THREE.Mesh(RBOX(2.4, 0.9, 0.85, 0.06), seatMat);
    s.position.set(sx, 0.45, -3.9); root.add(s);
  }
  return { clock: null, context: "parliament", hasSign: true };
}

// 7. Moody Cell / Prison Investigation Room (A2 separate context!)
export function buildNhaTu(root) {
  addRoomShell(root, {
    wallTex: mortarBrick25DTex("#5E5A58", "#3D3A39", [4, 3]),
    floorTex: speckGround25DTex("#4F4E52", "#2D2C30", [4, 4]),
    wainscot: 0x2D2C30, trim: 0x1C1B1E,
  });
  const barMat = new THREE.MeshStandardMaterial({ color: 0x26262C, roughness: 0.4, metalness: 0.65 });
  for (let x = -2.2; x <= 2.2; x += 0.55) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 4.4, 8), barMat);
    bar.position.set(x, 2.2, -3.2); bar.castShadow = true; root.add(bar);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.09, 0.09), barMat);
  rail.position.set(0, 2.6, -3.2); root.add(rail);
  root.add(warmWallSconce(-3.8, 3.2, -4.82));
  return { clock: null, context: "prison", hasSign: false };
}

// ----------------------------------------------------------------------------- Tabletop 3D Prop Insert Shot

export function buildTabletopPropInsert3D(propKey, labelText = "") {
  const g = new THREE.Group();
  g.name = "tabletop_insert:" + propKey;
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 4.5),
    new THREE.MeshStandardMaterial({ map: woodPlanks25DTex("#69462B", "#422916", [2, 2]), roughness: 0.56 })
  );
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; g.add(table);
  g.add(bankerDeskLamp(-1.15, 0, -0.78));

  const k = String(propKey || "").toLowerCase();
  let updateFn = null;
  if (k === "bat_keo") {
    const bowl = glassCandyBowl3D(0, 0.01, 0);
    bowl.group.scale.setScalar(1.45);
    g.add(bowl.group);
    updateFn = (u) => bowl.updateSpill(u);
  } else if (k === "ban_do" || k === "kinh_lup") {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.65), new THREE.MeshStandardMaterial({ map: roadMap25DTexture("NEW YORK · 1937", labelText || "AGLOE") }));
    sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.015, 0); sheet.rotation.z = -0.08; g.add(sheet);
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 10, 24), new THREE.MeshStandardMaterial({ color: 0xC9A14A, metalness: 0.7, roughness: 0.25 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(0.22, 0.08, 0.14); g.add(lens);
  } else if (k === "to_bao") {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.55), new THREE.MeshStandardMaterial({ map: newspaper25DTexture(labelText || "COFFIN SHIPS EXPOSED!") }));
    paper.rotation.x = -Math.PI / 2; paper.position.set(0, 0.016, 0); paper.rotation.z = 0.06; g.add(paper);
  } else if (k === "hop_dong") {
    const doc = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.9), new THREE.MeshStandardMaterial({ map: contract25DTexture("RIDER · ARTICLE 126", labelText || "NO BROWN M&M'S") }));
    doc.rotation.x = -Math.PI / 2; doc.position.set(0, 0.016, 0); doc.rotation.z = -0.07; g.add(doc);
  } else if (k === "can_buu_pham") {
    const scale = vintageParcelScale(0, 0, 0); scale.scale.setScalar(1.85); g.add(scale);
  } else if (k === "vach_tau") {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.7 }));
    plate.rotation.x = -Math.PI / 2; plate.position.set(0, 0.012, 0); g.add(plate);
    const pTex = makeCanvasTex("plimsoll_insert", 512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#FAF5EB"; ctx.lineWidth = 28;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 128, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(42, h / 2); ctx.lineTo(w - 42, h / 2); ctx.stroke();
    }, { repeat: [1, 1] });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: pTex, transparent: true }));
    pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.02, 0); g.add(pl);
  }
  return { group: g, updateFn };
}
