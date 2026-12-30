// TOI Soft-Lit Matte 3D PBR Architectural Rooms & Outdoor Worlds (v10.0.0)
// Matches EXACT visual law of irlvsHaVVl4 & Image 1 (media_1798603783759_37330b8d.jpg):
//   - ZERO dark ink outlines & ZERO posterized toon banding on 3D rooms/furniture/trees!
//   - Creamy matte PBR (MeshStandardMaterial, roughness 0.82–0.92, metalness 0.0–0.05)
//   - Warm sunlight key + soft rose-cream GI bounce + warm emissive paper lanterns & lamps
//   - ONLY the 2D vector turnaround puppets carry #271A52 ink outlines & cel-shading!
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const RBOX = (w, h, d, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w * 0.42, h * 0.42, d * 0.42));

function mkPbrMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    map: opts.map || null,
    bumpMap: opts.bumpMap || null,
    bumpScale: opts.bumpScale ?? 0.008,
    roughness: opts.roughness ?? 0.86,
    metalness: opts.metalness ?? 0.02,
    emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
    emissiveMap: opts.emissiveMap || null,
    emissiveIntensity: opts.emissiveIntensity ?? 0.0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
    side: opts.side || THREE.FrontSide,
  });
}

function mkMesh(geometry, color, matOpts = {}) {
  const m = new THREE.Mesh(geometry, mkPbrMat(color, matOpts));
  m.castShadow = matOpts.castShadow !== false;
  m.receiveShadow = matOpts.receiveShadow !== false;
  return m;
}

function mkBox(w, h, d, color, x, y, z, r = 0.04, matOpts = {}) {
  const m = mkMesh(RBOX(w, h, d, r), color, matOpts);
  m.position.set(x, y, z);
  return m;
}

// ============================================================================
// Procedural Cozy PBR Textures
// ============================================================================
function makeWoodFloorTex(base = "#cf9b68", grain = "#b07b47", repeatX = 4, repeatY = 3) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 8; p++) {
    const py = p * 64;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(0, py, 512, 64);
    ctx.strokeStyle = "rgba(86,48,22,0.18)";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(512, py); ctx.stroke();
    const jx = ((p * 173 + 90) % 440) + 32;
    ctx.beginPath(); ctx.moveTo(jx, py); ctx.lineTo(jx, py + 64); ctx.stroke();
    for (let s = 0; s < 12; s++) {
      ctx.fillStyle = grain;
      ctx.globalAlpha = 0.11;
      ctx.fillRect((s * 83 + p * 41) % 460, py + (s * 19) % 56, 72, 3);
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function makeBotanicalWallpaperTex(base = "#ebe0c9", sprig = "#dfd0b2", rx = 5, ry = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = sprig;
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      const ox = (Math.floor(y / 64) % 2) * 32;
      const sx = (x + ox) % 256;
      ctx.beginPath(); ctx.ellipse(sx - 6, y - 3, 7, 3.0, -0.65, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + 6, y + 3, 7, 3.0, -0.65, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, y - 10, 2.0, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

function makeWainscotTex(base = "#6f9c88", groove = "#56806d", rx = 6) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)";
    ctx.fillRect(x, 0, 32, 256);
    ctx.fillStyle = groove;
    ctx.fillRect(x, 0, 3, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, 1);
  return tex;
}

function makeFabricWeaveTex(base = "#166b74", alt = "#135d66", rx = 3, ry = 3) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = alt;
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      if (((x + y) / 8) % 2 === 0) ctx.fillRect(x, y, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

function makeToiPlayRugTex() {
  const c = document.createElement("canvas");
  c.width = 768; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e6ecd8";
  ctx.fillRect(0, 0, 768, 512);
  ctx.strokeStyle = "#8cb598";
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 744, 488);
  ctx.fillStyle = "#b5d4ae";
  ctx.beginPath(); ctx.ellipse(170, 385, 160, 88, 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f0d696";
  ctx.beginPath(); ctx.ellipse(585, 145, 140, 82, -0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c8dfeb";
  ctx.beginPath(); ctx.ellipse(410, 290, 175, 98, 0.08, 0, Math.PI * 2); ctx.fill();
  for (const [tx, ty] of [[155, 165], [225, 345], [570, 340], [320, 140]]) {
    ctx.fillStyle = "#8c6239"; ctx.fillRect(tx - 6, ty, 12, 26);
    ctx.fillStyle = "#629c70"; ctx.beginPath(); ctx.arc(tx, ty - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#f4f6ee";
  for (let i = 0; i < 24; i++) {
    ctx.beginPath(); ctx.arc((i * 97 + 45) % 690 + 38, (i * 61 + 40) % 420 + 42, 6, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Image 1 exact concentric target circle daycare rug (1024x1024!)
function makeTargetCircleRugTex() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 1024, 1024);
  const cx = 512, cy = 512;
  const rings = [
    [504, "#c98b88"],
    [452, "#e8ded6"],
    [400, "#8eb4bd"],
    [340, "#e9dfd7"],
    [212, "#d8a84a"],
  ];
  rings.forEach(([r, col]) => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  });
  // Delicate dashed stitch rings
  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = "rgba(110,82,78,0.34)";
  ctx.lineWidth = 6;
  [478, 370, 276].forEach((r) => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.setLineDash([]);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Image 1 quilted patchwork fabric patterns for stage cushion mountain
function makeQuiltPatternTex(bg, motif, kind = "dots") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 256);
  if (kind === "dots") {
    ctx.fillStyle = motif;
    for (let y = 24; y < 256; y += 48) {
      for (let x = 24; x < 256; x += 48) {
        const ox = ((y - 24) / 48) % 2 === 1 ? 24 : 0;
        ctx.beginPath(); ctx.arc((x + ox) % 256, y, 8.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (kind === "gingham") {
    ctx.fillStyle = motif;
    ctx.globalAlpha = 0.36;
    for (let i = 0; i < 256; i += 42) {
      ctx.fillRect(i, 0, 20, 256);
      ctx.fillRect(0, i, 256, 20);
    }
    ctx.globalAlpha = 1;
  } else if (kind === "stripes") {
    ctx.fillStyle = motif;
    for (let i = -256; i < 512; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i + 20, 0);
      ctx.lineTo(i + 276, 256); ctx.lineTo(i + 256, 256);
      ctx.closePath(); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Image 1 purple starry stitched fabric divider texture
function makePurpleStarDividerTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 768;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#7a53aa"; ctx.fillRect(0, 0, 512, 768);
  // Subtle vertical cloth softness gradient
  const g = ctx.createLinearGradient(0, 0, 512, 768);
  g.addColorStop(0, "rgba(255,255,255,0.08)");
  g.addColorStop(1, "rgba(32,16,58,0.16)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 768);
  // Scattered pale gold stars
  ctx.fillStyle = "rgba(242,204,116,0.45)";
  const stars = [[110, 120, 18], [340, 96, 13], [228, 224, 22], [116, 360, 15], [386, 310, 19],
                 [265, 456, 14], [140, 590, 20], [372, 540, 16], [248, 676, 12]];
  stars.forEach(([sx, sy, sr]) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? sr : sr * 0.45;
      if (i === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  });
  // Cream dashed stitch border
  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = "rgba(248,228,192,0.58)";
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 720);
  ctx.setLineDash([]);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Image 1 exact terracotta-peach crescent-patterned roller blind texture
function makeCrescentBlindTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c88672"; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "rgba(248,226,196,0.38)";
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      const ox = ((y - 32) / 64) % 2 === 1 ? 32 : 0;
      const sx = (x + ox) % 512;
      ctx.beginPath(); ctx.arc(sx, y, 10, 0.35, Math.PI * 1.65);
      ctx.arc(sx + 5, y - 2, 8.5, Math.PI * 1.6, 0.4, true);
      ctx.closePath(); ctx.fill();
    }
  }
  // Horizontal bottom weight rod
  ctx.fillStyle = "#9c604e"; ctx.fillRect(0, 492, 512, 20);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Image 1 sheep pasture wall mural texture for left daycare wall
function makeDaycareMuralTex() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 384;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#eadfd8"; ctx.fillRect(0, 0, 1024, 384);
  ctx.fillStyle = "#bed4be";
  ctx.beginPath(); ctx.moveTo(0, 384); ctx.lineTo(0, 195);
  ctx.quadraticCurveTo(260, 110, 560, 215);
  ctx.quadraticCurveTo(820, 115, 1024, 185);
  ctx.lineTo(1024, 384); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#9dc09d";
  ctx.beginPath(); ctx.moveTo(0, 384); ctx.lineTo(0, 280);
  ctx.quadraticCurveTo(380, 220, 740, 285);
  ctx.quadraticCurveTo(920, 235, 1024, 265);
  ctx.lineTo(1024, 384); ctx.closePath(); ctx.fill();
  // Cute tiny white fluffy sheep grazing on the hill!
  const drawSheep = (sx, sy, sc = 1) => {
    ctx.save(); ctx.translate(sx, sy); ctx.scale(sc, sc);
    ctx.fillStyle = "#6c5c5c"; ctx.fillRect(-14, 14, 6, 16); ctx.fillRect(8, 14, 6, 16);
    ctx.fillStyle = "#f9f6f2";
    for (const [bx, by, br] of [[-14, 0, 14], [0, -8, 17], [14, 0, 14], [0, 6, 15]]) {
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#6c5c5c"; ctx.beginPath(); ctx.arc(24, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  drawSheep(260, 255, 0.95);
  drawSheep(490, 240, 0.78);
  drawSheep(760, 258, 0.9);
  // Subtle polka dots & clouds
  ctx.fillStyle = "rgba(255,255,255,0.52)";
  for (const [cx, cy] of [[180, 88], [660, 72], [880, 105]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 48, 22, 0, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Image 1 exact 2×4 Glowing Illustrated Kid-Portrait Screen Wall inside puppet theater!
function makeStageKidScreensTex() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#261a3b"; ctx.fillRect(0, 0, 1024, 512);
  const screens = [
    ["#ffbe86", "#f4a261", "#3a2520", "#dc2626", "wave"],
    ["#ffd6e0", "#c8e7ff", "#6b3e26", "#facc15", "smile"],
    ["#b7f0ad", "#e2f9dc", "#2f2438", "#3b82f6", "wave"],
    ["#ffe699", "#fff4c2", "#59351e", "#fb923c", "cheer"],
    ["#c2e9fb", "#e6f5ff", "#3b2314", "#ec4899", "smile"],
    ["#fbc2eb", "#fce4f7", "#231942", "#8b5cf6", "cheer"],
    ["#d4fc79", "#f0ffd4", "#704224", "#0ea5e9", "smile"],
    ["#ffecd2", "#fcb69f", "#2f1b38", "#ef4444", "wave"],
  ];
  const pad = 16;
  const sw = (1024 - pad * 5) / 4;
  const sh = (512 - pad * 3) / 2;
  screens.forEach(([bg1, bg2, hairCol, shirtCol, pose], idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = pad + col * (sw + pad);
    const y = pad + row * (sh + pad);
    // Glowing screen bevel
    ctx.fillStyle = "#160e26";
    ctx.beginPath(); ctx.roundRect(x - 4, y - 4, sw + 8, sh + 8, 18); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x, y + sh);
    g.addColorStop(0, bg1); g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x, y, sw, sh, 14); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, sw, sh, 14); ctx.clip();
    const hx = x + sw * 0.5;
    const hy = y + sh * 0.48;
    // Kid shirt
    ctx.fillStyle = shirtCol; ctx.strokeStyle = "#271a52"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(hx, y + sh * 0.96, 56, 48, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
    // Waving hand
    if (pose === "wave" || pose === "cheer") {
      ctx.fillStyle = "#fcf6fa";
      ctx.beginPath(); ctx.arc(hx + 58, hy + 28, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Hair back
    ctx.fillStyle = hairCol;
    ctx.beginPath(); ctx.arc(hx, hy - 10, 56, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); ctx.stroke();
    // Chibi white face
    ctx.fillStyle = "#fdf7fa";
    ctx.beginPath(); ctx.ellipse(hx, hy, 54, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Hair bangs
    ctx.fillStyle = hairCol;
    ctx.beginPath(); ctx.arc(hx, hy - 16, 53, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Glossy indigo eyes & happy mouth
    ctx.fillStyle = "#221646";
    ctx.beginPath(); ctx.ellipse(hx - 18, hy + 4, 8.5, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 18, hy + 4, 8.5, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(hx - 20, hy, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 16, hy, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(244,128,144,0.42)";
    ctx.beginPath(); ctx.ellipse(hx - 30, hy + 14, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 30, hy + 14, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#271a52"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(hx, hy + 16, 13, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Kids' wall drawing card (rainbow / tree / polka dots) for left garland
function makeKidDrawingTex(kind = "rainbow") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#faf6f0"; ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = "#d8ccc0"; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 248, 184);
  if (kind === "rainbow") {
    ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6"].forEach((col, i) => {
      ctx.strokeStyle = col; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(128, 152, 86 - i * 11, Math.PI, 0); ctx.stroke();
    });
  } else if (kind === "tree") {
    ctx.fillStyle = "#8c5a3c"; ctx.fillRect(114, 102, 28, 68);
    ctx.fillStyle = "#62a86b"; ctx.beginPath(); ctx.arc(128, 86, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ef4444";
    [[112, 74], [142, 88], [126, 104]].forEach(([ax, ay]) => {
      ctx.beginPath(); ctx.arc(ax, ay, 7, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    ["#f472b6", "#38bdf8", "#facc15", "#4ade80", "#a78bfa", "#fb923c"].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(54 + (i % 3) * 74, 62 + Math.floor(i / 3) * 68, 22, 0, Math.PI * 2); ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallArtTex(kind = "portrait") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  if (kind === "portrait") {
    ctx.fillStyle = "#eed8ba"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#4b7da8"; ctx.beginPath(); ctx.ellipse(128, 256, 76, 62, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#faf0ea"; ctx.strokeStyle = "#2a1f4d"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(128, 122, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2a1f4d";
    ctx.beginPath(); ctx.ellipse(104, 120, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(152, 120, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(128, 140, 18, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (kind === "house") {
    ctx.fillStyle = "#f4f2de"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(62, 62, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7cb57e"; ctx.fillRect(0, 188, 256, 68);
    ctx.fillStyle = "#eab308"; ctx.fillRect(88, 126, 88, 72);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.moveTo(76, 128); ctx.lineTo(132, 82); ctx.lineTo(188, 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a1f4d"; ctx.fillRect(120, 156, 24, 42);
  } else if (kind === "paws") {
    ctx.fillStyle = "#f4efe1"; ctx.fillRect(0, 0, 256, 256);
    ["#4aa58b", "#e8a84a", "#7f63ad"].forEach((col, i) => {
      const px = 64 + i * 64, py = 148 + (i === 1 ? -16 : 6);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(px, py, 20, 17, 0, 0, Math.PI * 2); ctx.fill();
      for (const [ox, oy] of [[-18, -22], [0, -28], [18, -22]]) {
        ctx.beginPath(); ctx.arc(px + ox, py + oy, 7.5, 0, Math.PI * 2); ctx.fill();
      }
    });
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#d8b4e2"); g.addColorStop(0.55, "#f8c8a0"); g.addColorStop(1, "#5c8eb2");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#487494"; ctx.fillRect(0, 162, 256, 94);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.moveTo(92, 158); ctx.lineTo(114, 72); ctx.lineTo(148, 158); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(156, 158); ctx.lineTo(176, 98); ctx.lineTo(204, 158); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7c3f1c";
    ctx.beginPath(); ctx.moveTo(82, 160); ctx.lineTo(212, 160); ctx.lineTo(194, 178); ctx.lineTo(96, 178); ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWallFrame(x, y, z, w, h, frameHex, kind, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.add(mkBox(w + 0.12, h + 0.12, 0.055, frameHex, 0, 0, 0, 0.02, { roughness: 0.78 }));
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    mkPbrMat(0xffffff, { map: makeWallArtTex(kind), roughness: 0.92 })
  );
  art.position.z = 0.032;
  g.add(art);
  return g;
}

function makeToiPottedPlant(x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const pot = mkMesh(new THREE.CylinderGeometry(0.26, 0.18, 0.40, 16), 0xc86e44, { roughness: 0.88 });
  pot.position.y = 0.20;
  const rim = mkMesh(new THREE.CylinderGeometry(0.30, 0.28, 0.075, 16), 0xd47d54, { roughness: 0.86 });
  rim.position.y = 0.40;
  g.add(pot, rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = mkMesh(new THREE.SphereGeometry(0.18, 12, 10), i % 2 === 0 ? 0x4b995e : 0x62b46f, { roughness: 0.82 });
    leaf.scale.set(0.60, 1.55, 0.28);
    leaf.position.set(Math.cos(a) * 0.14, 0.68 + (i % 2) * 0.08, Math.sin(a) * 0.14);
    leaf.rotation.set(Math.sin(a) * 0.48, -a, -Math.cos(a) * 0.48);
    g.add(leaf);
  }
  return g;
}

function makeTinyCatFigurine(color = 0xf8f4ee, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const body = mkMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12), color, { roughness: 0.72 });
  body.position.y = 0.08;
  const head = mkMesh(new THREE.SphereGeometry(0.072, 12, 10), color, { roughness: 0.72 });
  head.position.y = 0.19;
  for (const sx of [-1, 1]) {
    const ear = mkMesh(new THREE.ConeGeometry(0.028, 0.06, 6), color, { roughness: 0.72 });
    ear.position.set(sx * 0.042, 0.255, 0);
    ear.rotation.z = sx * -0.22;
    g.add(ear);
  }
  g.add(body, head);
  return g;
}

function makeSunPatchQuad(x, z, w = 4.6, d = 3.2, rotY = -0.22, intensity = 0.28) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = `rgba(255, 245, 204, ${intensity})`;
  ctx.fillRect(10, 10, 236, 236);
  ctx.clearRect(120, 0, 16, 256);
  ctx.clearRect(0, 118, 256, 16);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = rotY;
  m.position.set(x, 0.011, z);
  m.userData.noDepthFX = true;
  return m;
}

function makeSunbeamPlane(x, y, z, rz = 0.44, w = 2.8, h = 5.4, opacity = 0.14) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const ctx = c.getContext("2d");
  const hx = ctx.createLinearGradient(0, 0, 128, 0);
  hx.addColorStop(0, "rgba(255,244,198,0)");
  hx.addColorStop(0.5, "rgba(255,246,210,1)");
  hx.addColorStop(1, "rgba(255,244,198,0)");
  ctx.fillStyle = hx;
  ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = "destination-in";
  const vy = ctx.createLinearGradient(0, 0, 0, 256);
  vy.addColorStop(0, "rgba(255,255,255,0)");
  vy.addColorStop(0.2, "rgba(255,255,255,1)");
  vy.addColorStop(0.85, "rgba(255,255,255,0.5)");
  vy.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = vy;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  m.position.set(x, y, z);
  m.rotation.set(0.18, 0.22, rz);
  m.userData.noDepthFX = true;
  return m;
}

// ============================================================================
// 1. FLAGSHIP IMAGE 1 SET: Daycare Puppet-Theater Stage Room (`nha_tre`)
// ============================================================================
export function buildToiDaycareTheaterRoom(root, isNight = false) {
  const floorCol = isNight ? 0x625a6a : 0xc9ab97;
  const wallCol = isNight ? 0x5c5875 : 0xebe1db;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    mkPbrMat(floorCol, { roughness: 0.90, metalness: 0.0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const wallMat = mkPbrMat(wallCol, { roughness: 0.92, metalness: 0.0 });
  // Back wall
  const backW = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.2, 0.24), wallMat);
  backW.position.set(0, 2.1, -4.15); backW.receiveShadow = true;
  root.add(backW);
  // Left wall with painted sheep mural below chair rail!
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 11.5), wallMat);
  leftW.position.set(-5.35, 2.1, 0.4); leftW.receiveShadow = true;
  root.add(leftW);
  const mural = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 1.55),
    mkPbrMat(0xffffff, { map: makeDaycareMuralTex(), roughness: 0.92 })
  );
  mural.rotation.y = Math.PI / 2;
  mural.position.set(-5.21, 0.78, -0.1);
  mural.receiveShadow = true;
  root.add(mural);
  root.add(mkBox(0.10, 0.08, 11.2, 0xc89a6a, -5.20, 1.55, 0.4, 0.02));
  // Hanging twine string garland with 3 clipped kids' drawings on left wall
  const rope = mkMesh(new THREE.CylinderGeometry(0.012, 0.012, 3.2, 6), 0xb88b5a);
  rope.rotation.x = Math.PI / 2; rope.position.set(-5.16, 2.52, -1.65);
  root.add(rope);
  [["rainbow", -2.55, 0.04], ["tree", -1.65, -0.05], ["dots", -0.75, 0.06]].forEach(([k, dz, rz]) => {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.48),
      mkPbrMat(0xffffff, { map: makeKidDrawingTex(k), roughness: 0.90 })
    );
    card.rotation.y = Math.PI / 2; card.rotation.z = rz;
    card.position.set(-5.14, 2.26, dz);
    root.add(card);
  });
  // Corner pastel floor cushions on left
  [[-4.35, 0.09, -2.55, 0xd8a894], [-4.55, 0.09, -1.85, 0x8eb4bd], [-3.85, 0.08, -2.35, 0xa88bc9]].forEach(([cx, cy, cz, col]) => {
    const p = mkMesh(new THREE.CylinderGeometry(0.36, 0.38, 0.14, 16), col, { roughness: 0.92 });
    p.position.set(cx, cy, cz); root.add(p);
  });

  // Right wall with TWO recessed crescent-patterned terracotta roller-blind windows!
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 11.5), wallMat);
  rightW.position.set(4.95, 2.1, 0.4); rightW.receiveShadow = true;
  root.add(rightW);
  const blindTex = makeCrescentBlindTex();
  for (const wz of [-1.75, 0.55]) {
    const winFrame = mkBox(0.14, 1.82, 1.72, 0xe8dfd8, 4.82, 2.22, wz, 0.03);
    const blind = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 1.62),
      mkPbrMat(0xffffff, { map: blindTex, roughness: 0.88, emissive: 0xd99b82, emissiveIntensity: isNight ? 0.02 : 0.18 })
    );
    blind.rotation.y = -Math.PI / 2;
    blind.position.set(4.74, 2.24, wz);
    const sill = mkBox(0.24, 0.08, 1.86, 0xd4a97d, 4.76, 1.28, wz, 0.02);
    root.add(winFrame, blind, sill);
    // Tiny cute sprout pots along windowsill
    for (const oz of [-0.46, 0.05, 0.52]) {
      root.add(makeToiPottedPlant(4.74, 1.32, wz + oz, 0.36));
    }
  }
  root.add(mkBox(0.10, 0.08, 11.2, 0xc89a6a, 4.80, 1.24, 0.4, 0.02));

  // Cream ceiling + 4 exposed natural-oak rafters + 2 glowing paper-lantern pendant lamps!
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 12.0),
    mkPbrMat(isNight ? 0x3b3d5c : 0xf2ebe4, { roughness: 0.94 })
  );
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.92, 0.4); root.add(ceil);
  for (const bz of [-3.0, -1.2, 0.6, 2.4]) {
    root.add(mkBox(11.0, 0.22, 0.22, 0xc49566, -0.1, 3.82, bz, 0.03));
  }
  for (const [lx, lz] of [[-2.45, -1.55], [2.45, 0.15]]) {
    const cord = mkMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6), 0x8a7d72);
    cord.position.set(lx, 3.48, lz);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 16),
      mkPbrMat(0xfff8e6, { emissive: 0xfff0c8, emissiveIntensity: isNight ? 1.15 : 0.72, roughness: 0.92 })
    );
    lantern.position.set(lx, 3.04, lz);
    const pl = new THREE.PointLight(0xffe8c2, isNight ? 1.3 : 0.65, 9.0, 1.6);
    pl.position.set(lx, 2.75, lz);
    root.add(cord, lantern, pl);
  }

  // --- CENTERPIECE: Scalloped Teal & Burgundy Puppet-Theater Stage (Image 1 Exact!) ---
  const stg = new THREE.Group();
  stg.position.set(-0.35, 0, -3.22);
  // Stage backing wall & floor platform
  stg.add(mkBox(4.32, 3.42, 0.18, 0x3b2a52, 0, 1.71, -0.52, 0.02));
  // 2x4 Glowing Illustrated Kid-Portrait TV Screen Wall inside stage!
  const screenTex = makeStageKidScreensTex();
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.68, 1.38),
    mkPbrMat(0xffffff, {
      map: screenTex,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: isNight ? 0.85 : 0.62,
      roughness: 0.35,
    })
  );
  screenMesh.position.set(0, 2.12, -0.40);
  stg.add(screenMesh);

  // Scalloped teal-blue top arch header with cream dot accents!
  stg.add(mkBox(4.56, 0.42, 0.46, 0x4c8b9b, 0, 3.24, 0.20, 0.08));
  [-1.65, -0.82, 0, 0.82, 1.65].forEach((sx, i) => {
    const sc = mkMesh(new THREE.CylinderGeometry(0.50, 0.50, 0.44, 18), 0x4c8b9b, { roughness: 0.86 });
    sc.rotation.x = Math.PI / 2;
    sc.position.set(sx, 3.36 + (i % 2 === 1 ? 0.10 : 0.0), 0.20);
    stg.add(sc);
    const dot = mkMesh(new THREE.SphereGeometry(0.055, 10, 8), 0xf2dfc6, { roughness: 0.88 });
    dot.position.set(sx, 3.22, 0.44);
    stg.add(dot);
  });
  // Burgundy & cream scalloped valance bunting under arch
  for (let i = -5; i <= 5; i++) {
    const vb = mkMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 14), i % 2 === 0 ? 0x7c233e : 0xf0dfd2, { roughness: 0.88 });
    vb.rotation.x = Math.PI / 2;
    vb.position.set(i * 0.38, 2.94, 0.42);
    stg.add(vb);
  }
  // Thick pleated burgundy velvet stage curtains left & right!
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const cx = sx * (1.26 + i * 0.125);
      const fold = mkMesh(new THREE.CylinderGeometry(0.085, 0.105, 2.48, 12), i % 2 === 0 ? 0x6b1b34 : 0x7e2340, { roughness: 0.90 });
      fold.position.set(cx, 1.72, 0.30 + (i % 2) * 0.03);
      stg.add(fold);
    }
    // Side puppet booths w/ coral candy-stripe pillar, gold star panel & cat figurine alcove!
    const bx = sx * 2.12;
    stg.add(mkBox(0.92, 1.88, 0.66, 0x4e8c98, bx, 0.94, 0.24, 0.04));
    stg.add(mkBox(0.66, 0.72, 0.24, 0x2f5f6a, bx, 1.44, 0.50, 0.03)); // upper alcove recess
    stg.add(makeTinyCatFigurine(sx < 0 ? 0xf6f0ea : 0xe59c4e, bx, 1.08, 0.52));
    // Coral & cream candy-stripe pillar trim
    const stripeTex = makeQuiltPatternTex("#d96b52", "#f6ede4", "stripes");
    stg.add(mkBox(0.18, 1.86, 0.12, 0xffffff, bx - sx * 0.42, 0.94, 0.58, 0.02, { map: stripeTex }));
    // Embossed gold star on lower booth face
    const star = mkMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 5), 0xe8b948, { roughness: 0.78 });
    star.rotation.x = Math.PI / 2; star.rotation.z = Math.PI / 10;
    star.position.set(bx, 0.56, 0.58);
    stg.add(star);
  }

  // 3-Tier Quilted Patchwork Cushion Mountain inside stage!
  const qPink = makeQuiltPatternTex("#e8b8a8", "#f6e6dc", "dots");
  const qMint = makeQuiltPatternTex("#a8c8b6", "#eef6ef", "dots");
  const qGingham = makeQuiltPatternTex("#e6a26c", "#f6dec8", "gingham");
  const qLav = makeQuiltPatternTex("#b89ec9", "#efe6f5", "dots");
  const qCream = makeQuiltPatternTex("#f0df9e", "#fff9e0", "dots");
  // Lower patchwork sofa tier
  stg.add(mkBox(2.58, 0.52, 0.68, 0xffffff, 0, 0.58, 0.02, 0.12, { map: qGingham }));
  // Mid & top plump cushions
  [[-0.95, 1.02, -0.14, 0.62, 0.52, qPink], [-0.34, 1.06, -0.18, 0.64, 0.56, qCream],
   [0.32, 1.02, -0.14, 0.66, 0.54, qMint], [0.96, 0.98, -0.10, 0.58, 0.48, qLav],
   [-0.68, 1.38, -0.26, 0.54, 0.44, qLav], [0.02, 1.42, -0.28, 0.58, 0.46, qPink],
   [0.68, 1.36, -0.24, 0.52, 0.42, qCream]].forEach(([px, py, pz, pw, ph, tex]) => {
    stg.add(mkBox(pw, ph, 0.34, 0xffffff, px, py, pz, 0.13, { map: tex }));
  });

  // 4-Tier Pastel Foam Climbing Steps extending forward in front of stage!
  stg.add(mkBox(1.52, 0.36, 0.44, 0xa88bc9, 0, 0.56, 0.58, 0.05));    // lavender top
  stg.add(mkBox(1.58, 0.34, 0.44, 0xd87b56, 0, 0.38, 0.94, 0.05));    // coral step
  stg.add(mkBox(1.62, 0.30, 0.44, 0xe0aa4c, 0, 0.24, 1.28, 0.05));    // mustard step
  // Twin front sage-teal blocks w/ cute cream ring emblems
  for (const sx of [-0.42, 0.42]) {
    stg.add(mkBox(0.76, 0.28, 0.42, 0x6d9b98, sx, 0.14, 1.62, 0.05));
    const ring = mkMesh(new THREE.TorusGeometry(0.085, 0.022, 8, 18), 0xe6dcd4, { roughness: 0.85 });
    ring.position.set(sx, 0.14, 1.84);
    stg.add(ring);
  }
  root.add(stg);

  // --- Left & Right Hinged Purple Starry Folding Room Dividers (Image 1!) ---
  const divTex = makePurpleStarDividerTex();
  const buildDivider = (x, z, rotY) => {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;
    for (let p = 0; p < 2; p++) {
      const pg = new THREE.Group();
      pg.position.set(p * 0.92, 0, p === 1 ? 0.14 : 0);
      pg.rotation.y = p === 1 ? -0.34 : 0;
      pg.add(mkBox(0.92, 1.72, 0.075, 0xb88458, 0.46, 0.86, 0, 0.02));
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 1.58, 0.085),
        mkPbrMat(0xffffff, { map: divTex, roughness: 0.90 })
      );
      panel.position.set(0.46, 0.86, 0); panel.castShadow = true; panel.receiveShadow = true;
      pg.add(panel);
      // Cute arched dark handle loop on top frame
      const hdl = mkMesh(new THREE.TorusGeometry(0.06, 0.014, 6, 10, Math.PI), 0x3b2c4e);
      hdl.position.set(0.46, 1.72, 0);
      pg.add(hdl);
      dg.add(pg);
    }
    return dg;
  };
  root.add(buildDivider(-3.35, -0.65, 0.72));
  root.add(buildDivider(1.98, -1.62, -0.22));

  // --- Right-Side Kids' Low Oak Craft Table & Miniature Chairs (Image 1!) ---
  const tbl = new THREE.Group();
  tbl.position.set(3.25, 0, -0.45);
  tbl.rotation.y = -0.18;
  tbl.add(mkBox(1.88, 0.07, 1.02, 0xd4a97d, 0, 0.56, 0, 0.02));
  for (const [lx, lz] of [[-0.82, -0.40], [0.82, -0.40], [-0.82, 0.40], [0.82, 0.40]]) {
    tbl.add(mkBox(0.08, 0.56, 0.08, 0xc29364, lx, 0.28, lz, 0.015));
  }
  // Papers & pencil cup on craft table
  const sheet = mkBox(0.42, 0.01, 0.30, 0xfaf6f0, -0.28, 0.60, 0.05, 0.005);
  sheet.rotation.y = 0.22;
  const sheet2 = mkBox(0.36, 0.01, 0.26, 0xf8e6c8, 0.32, 0.60, -0.10, 0.005);
  sheet2.rotation.y = -0.16;
  const cup = mkMesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 12), 0x6ea8a6, { roughness: 0.75 });
  cup.position.set(0.02, 0.66, -0.18);
  tbl.add(sheet, sheet2, cup);
  // Two miniature wooden kids' chairs
  [[-0.95, 0.15, Math.PI * 0.45], [0.35, -0.68, 0.12]].forEach(([cx, cz, ry]) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz); ch.rotation.y = ry;
    ch.add(mkBox(0.38, 0.05, 0.36, 0xc99662, 0, 0.30, 0, 0.02));
    ch.add(mkBox(0.38, 0.34, 0.05, 0xc99662, 0, 0.48, -0.16, 0.02));
    [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]].forEach(([lx, lz]) => {
      ch.add(mkBox(0.05, 0.30, 0.05, 0xb07c4a, lx, 0.15, lz, 0.01));
    });
    tbl.add(ch);
  });
  root.add(tbl);

  // --- Foreground Concentric Target Circle Rug (Image 1!) ---
  const tRug = new THREE.Mesh(
    new THREE.CircleGeometry(1.78, 64),
    mkPbrMat(0xffffff, { map: makeTargetCircleRugTex(), roughness: 0.96, metalness: 0.0 })
  );
  tRug.rotation.x = -Math.PI / 2;
  tRug.position.set(0.18, 0.010, 1.38);
  tRug.receiveShadow = true;
  root.add(tRug);

  if (!isNight) {
    root.add(makeSunPatchQuad(2.45, 0.35, 3.6, 2.8, -0.35, 0.22));
  }

  return {
    clock: null,
    sofaSeatZ: -2.45,
    sofaSeatY: 0.0,
    stageSeatAnchor: { x: -0.35, y: 0.72, z: -2.65 },
    seatAnchors: [
      { x: 0.82, seatY: 0.0, z: 0.15, rotY: -0.18, type: "rug" },
      { x: -2.35, seatY: 0.0, z: -0.35, rotY: 0.28, type: "divider_peek" },
      { x: -0.95, seatY: 0.0, z: -1.55, rotY: 0.1, type: "foam_steps" },
      { x: 2.35, seatY: 0.0, z: -0.65, rotY: -0.35, type: "craft_table" },
    ],
    doorActors: [],
    cameraZones: { minX: -4.4, maxX: 4.1, minZ: -2.2, maxZ: 5.5, minY: 0.55, maxY: 3.4 },
  };
}

// ============================================================================
// 2. SOFT-PBR LIVING ROOM (`phong_khach` — matches irlvsHaVVl4 #03/#05/#07 & sofa frame!)
// ============================================================================
function makeInteractiveToiDoor(x, z, doorHex = 0x628b82, frameHex = 0xf4ece0, withPortholes = true) {
  const frameGrp = new THREE.Group();
  frameGrp.position.set(x, 0, z);
  frameGrp.add(mkBox(0.16, 2.66, 0.26, frameHex, -0.74, 1.33, 0, 0.02));
  frameGrp.add(mkBox(0.16, 2.66, 0.26, frameHex, 0.74, 1.33, 0, 0.02));
  frameGrp.add(mkBox(1.66, 0.18, 0.28, frameHex, 0, 2.62, 0, 0.02));

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.64, 0, 0.02);
  doorPivot.add(mkBox(1.28, 2.48, 0.09, doorHex, 0.64, 1.24, 0, 0.015));
  if (withPortholes) {
    for (const py of [1.72, 0.78]) {
      const rim = mkMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 22), 0xe6ddd6, { roughness: 0.85 });
      rim.rotation.x = Math.PI / 2; rim.position.set(0.64, py, 0.042);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: 0xf4efea }));
      gl.position.set(0.64, py, 0.066); gl.userData.noDepthFX = true;
      doorPivot.add(rim, gl);
    }
  } else {
    doorPivot.add(mkBox(0.92, 0.86, 0.03, 0x527a72, 0.64, 1.80, 0.048, 0.01));
    doorPivot.add(mkBox(0.92, 0.72, 0.03, 0x527a72, 0.64, 0.68, 0.048, 0.01));
  }
  const handle = mkMesh(new THREE.SphereGeometry(0.065, 12, 10), 0xd9a14a, { roughness: 0.45, metalness: 0.35 });
  handle.position.set(1.12, 1.05, 0.09);
  doorPivot.add(handle);
  frameGrp.add(doorPivot);

  return {
    group: frameGrp,
    doorPivot,
    handle,
    doorwayPos: new THREE.Vector3(x, 0, z + 0.55),
    getHandleWorldPos(out = new THREE.Vector3()) {
      return handle.getWorldPosition(out);
    },
    setOpen(angleRad = 0) {
      doorPivot.rotation.y = angleRad;
    },
  };
}

function buildBackKitchenParallax(root, x = -2.2, z = -3.8) {
  const kFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 3.6),
    mkPbrMat(0xe7dfd0, { roughness: 0.88 })
  );
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(x, 0.003, z - 1.8);
  kFloor.receiveShadow = true;
  root.add(kFloor);
  root.add(mkBox(5.8, 4.0, 0.2, 0xe8f0e4, x, 2.0, z - 3.55, 0.02));
  root.add(mkBox(5.8, 1.25, 0.22, 0x8ec0b0, x, 0.62, z - 3.48, 0.02));
  root.add(mkBox(2.6, 0.88, 0.62, 0x6ea696, x - 0.9, 0.44, z - 3.12, 0.03));
  root.add(mkBox(2.68, 0.08, 0.68, 0xf8f3e6, x - 0.9, 0.90, z - 3.10, 0.02));
  root.add(mkBox(1.8, 0.82, 0.38, 0x6ea696, x - 1.2, 2.38, z - 3.24, 0.03));
  const kw = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.1),
    new THREE.MeshBasicMaterial({ color: 0xdff2ff })
  );
  kw.position.set(x + 1.15, 2.15, z - 3.42);
  kw.userData.noDepthFX = true;
  root.add(kw);
  root.add(mkBox(1.3, 0.07, 0.8, 0xc89660, x + 0.8, 0.72, z - 1.95, 0.02));
  const pl = new THREE.PointLight(0xfff0cc, 1.15, 7.5);
  pl.position.set(x, 2.75, z - 1.7);
  root.add(pl);
}

function buildRightPatioDoor(root, wallX = 5.48, zCenter = -0.8, isNight = false) {
  const g = new THREE.Group();
  g.position.set(wallX, 0, zCenter);
  g.rotation.y = -Math.PI / 2;

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 4.4),
    new THREE.MeshBasicMaterial({ color: isNight ? 0x162447 : 0xbde2ff })
  );
  sky.position.set(0, 2.0, -3.2);
  sky.userData.noDepthFX = true;
  g.add(sky);

  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 4.2),
    mkPbrMat(isNight ? 0x1b4332 : 0x76c064, { roughness: 0.90 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, 0.02, -1.8);
  g.add(lawn);
  for (const [tx, ty, tr, col] of [
    [-1.4, 2.05, 0.92, isNight ? 0x1f523a : 0x4ca657],
    [-0.1, 2.38, 1.08, isNight ? 0x266144 : 0x67bf69],
    [1.3, 1.95, 0.88, isNight ? 0x1f523a : 0x52ad5b],
    [0.4, 1.15, 0.65, isNight ? 0x266144 : 0x6bc46e],
  ]) {
    const bush = mkMesh(new THREE.SphereGeometry(tr, 14, 12), col, { roughness: 0.88 });
    bush.position.set(tx, ty, -1.7);
    g.add(bush);
  }
  g.add(mkBox(3.88, 0.16, 0.24, 0xf8f3e8, 0, 3.04, 0, 0.03));
  g.add(mkBox(3.88, 0.14, 0.24, 0xf8f3e8, 0, 0.08, 0, 0.02));
  g.add(mkBox(0.16, 3.04, 0.24, 0xf8f3e8, -1.86, 1.54, 0, 0.02));
  g.add(mkBox(0.16, 3.04, 0.24, 0xf8f3e8, 1.86, 1.54, 0, 0.02));
  g.add(mkBox(0.10, 2.94, 0.16, 0xf8f3e8, 0.0, 1.54, 0.02, 0.02));

  for (let i = 0; i < 3; i++) {
    const fold = mkMesh(new THREE.CylinderGeometry(0.11, 0.13, 3.06, 10), 0xefe2c6, { roughness: 0.92 });
    fold.position.set(-2.02 + i * 0.14, 1.58, 0.16);
    g.add(fold);
    const foldR = mkMesh(new THREE.CylinderGeometry(0.11, 0.13, 3.06, 10), 0xefe2c6, { roughness: 0.92 });
    foldR.position.set(2.02 - i * 0.14, 1.58, 0.16);
    g.add(foldR);
  }
  root.add(g);
}

export function buildToiLivingOrNursery(root, mode = "living", isNight = false) {
  if (mode === "nursery") return buildToiDaycareTheaterRoom(root, isNight);
  const floorTex = makeWoodFloorTex("#cf9b68", "#ad7845", 4, 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    mkPbrMat(0xffffff, { map: floorTex, roughness: 0.84 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const wallTex = makeBotanicalWallpaperTex(isNight ? "#4f5f85" : "#ecdcb8", isNight ? "#3f4e73" : "#d9c598", 5, 2);
  const wainsTex = makeWainscotTex(isNight ? "#3a566b" : "#6f9c88", isNight ? "#2a4152" : "#547e6b", 7);
  const wallMat = mkPbrMat(0xffffff, { map: wallTex, roughness: 0.92 });
  const wainsMat = mkPbrMat(0xffffff, { map: wainsTex, roughness: 0.88 });

  const backPanels = [
    [-4.65, 2.3, 1.85, 4.6],
    [-2.85, 3.65, 1.75, 1.9],
    [-0.15, 2.3, 3.65, 4.6],
    [1.65, 3.62, 1.56, 1.96],
    [4.05, 2.3, 3.25, 4.6],
  ];
  for (const [bx, by, bw, bh] of backPanels) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.24), wallMat);
    w.position.set(bx, by, -3.8); w.receiveShadow = true;
    root.add(w);
  }
  for (const [wx, ww] of [[-4.65, 1.85], [-0.15, 3.65], [4.05, 3.25]]) {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.16, 0.27), wainsMat);
    ws.position.set(wx, 0.58, -3.79); ws.receiveShadow = true;
    root.add(ws);
    root.add(mkBox(ww, 0.09, 0.34, 0xf6efe0, wx, 1.18, -3.78, 0.02));
    root.add(mkBox(ww, 0.16, 0.34, 0xf6efe0, wx, 0.08, -3.78, 0.02));
  }

  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 12), wallMat);
  leftW.position.set(-5.6, 2.3, 0.4); leftW.receiveShadow = true; root.add(leftW);
  const leftWs = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.16, 12), wainsMat);
  leftWs.position.set(-5.59, 0.58, 0.4); root.add(leftWs);
  root.add(mkBox(0.32, 0.09, 12, 0xf6efe0, -5.58, 1.18, 0.4, 0.02));

  for (const [rz, rd] of [[-3.35, 1.35], [3.65, 5.2]]) {
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, rd), wallMat);
    rw.position.set(5.6, 2.3, rz); root.add(rw);
  }
  const rwTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.56, 3.85), wallMat);
  rwTop.position.set(5.6, 3.82, -0.8); root.add(rwTop);

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 12),
    mkPbrMat(isNight ? 0x3b486b : 0xf4ecdc, { roughness: 0.94 })
  );
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.55, 0.4); root.add(ceil);

  buildBackKitchenParallax(root, -2.85, -3.8);
  const mainDoor = makeInteractiveToiDoor(1.65, -3.76, 0x628b82, 0xf4ece0, true);
  root.add(mainDoor.group);
  buildRightPatioDoor(root, 5.48, -0.8, isNight);

  if (!isNight) {
    root.add(makeSunPatchQuad(0.85, -0.25, 4.9, 3.4, -0.24, 0.28));
    root.add(makeSunbeamPlane(3.15, 2.15, -0.75, 0.46, 3.1, 5.6, 0.14));
    root.add(makeSunbeamPlane(1.85, 1.95, -0.15, 0.46, 2.5, 4.8, 0.09));
  }

  // --- Stitched 3-Cushion Soft-PBR Teal Woven Fabric Sofa ---
  const sofa = new THREE.Group();
  sofa.position.set(-0.22, 0, -2.56);
  const tealTex = makeFabricWeaveTex("#166b74", "#125c64", 3, 2);
  const tealDarkTex = makeFabricWeaveTex("#11545c", "#0e474e", 3, 2);
  for (const [lx, lz] of [[-1.68, 0.44], [1.68, 0.44], [-1.68, -0.44], [1.68, -0.44]]) {
    const leg = mkMesh(new THREE.CylinderGeometry(0.055, 0.036, 0.24, 10), 0xa67346, { roughness: 0.78 });
    leg.position.set(lx, 0.12, lz); sofa.add(leg);
  }
  sofa.add(mkBox(3.72, 0.26, 1.16, 0xffffff, 0, 0.32, 0, 0.06, { map: tealDarkTex, roughness: 0.92 }));
  for (const cx of [-1.08, 0.0, 1.08]) {
    sofa.add(mkBox(1.04, 0.22, 1.00, 0xffffff, cx, 0.44, 0.08, 0.07, { map: tealTex, roughness: 0.92 }));
    sofa.add(mkBox(1.02, 0.68, 0.28, 0xffffff, cx, 0.78, -0.36, 0.08, { map: tealTex, roughness: 0.92 }));
  }
  for (const sx of [-1, 1]) {
    sofa.add(mkBox(0.36, 0.68, 1.14, 0xffffff, sx * 1.78, 0.54, 0, 0.09, { map: tealDarkTex, roughness: 0.92 }));
    const btn = mkMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14), 0xc29560, { roughness: 0.80 });
    btn.rotation.x = Math.PI / 2; btn.position.set(sx * 1.78, 0.48, 0.58);
    sofa.add(btn);
  }
  const patchGeo = new THREE.BufferGeometry();
  patchGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -1.92, 0.22, 0.585, -1.66, 0.22, 0.585, -1.79, 0.39, 0.585,
  ], 3));
  patchGeo.computeVertexNormals();
  sofa.add(new THREE.Mesh(patchGeo, mkPbrMat(0xc8a372, { side: THREE.DoubleSide, roughness: 0.92 })));
  sofa.add(mkBox(0.58, 0.48, 0.16, 0xede2d4, 0.02, 0.80, -0.14, 0.07, { roughness: 0.92 }));
  root.add(sofa);

  // Warm Glowing Floor Lamp tucked right of sofa (clear of hinged door sightline!)
  const lampG = new THREE.Group();
  lampG.position.set(3.38, 0, -2.65);
  const pole = mkMesh(new THREE.CylinderGeometry(0.032, 0.042, 1.72, 10), 0xb07c49, { roughness: 0.70 });
  pole.position.y = 0.86;
  const base = mkMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 16), 0x8f6237, { roughness: 0.72 });
  base.position.y = 0.03;
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.42, 0.48, 20),
    mkPbrMat(0xfff5cb, { emissive: 0xffe8a8, emissiveIntensity: 0.92, roughness: 0.92 })
  );
  shade.position.y = 1.76;
  const halo = new THREE.PointLight(0xffbc68, isNight ? 2.2 : 1.3, 7.5, 1.5);
  halo.position.set(0, 1.72, 0.35);
  lampG.add(pole, base, shade, halo);
  root.add(lampG);

  // 4 Framed Wall Artworks above sofa
  root.add(makeWallFrame(-1.20, 1.92, -3.65, 0.68, 0.84, 0x9b6639, "portrait"));
  root.add(makeWallFrame(-0.28, 2.22, -3.65, 0.56, 0.46, 0x5c8b78, "house"));
  root.add(makeWallFrame(-0.26, 1.66, -3.65, 0.46, 0.36, 0xc2935b, "paws"));
  const sailboatFrame = makeWallFrame(0.62, 1.94, -3.65, 0.94, 0.72, 0xf1ece2, "sailboat");
  root.add(sailboatFrame);

  // Montessori 3-Cubby Oak Storage Shelf + Floating Upper Shelf w/ Giraffe Plush (irlvsHaVVl4 #01/#03/#05!)
  const shelfG = new THREE.Group();
  shelfG.position.set(-4.95, 0, -1.05);
  shelfG.rotation.y = Math.PI / 2;
  shelfG.add(mkBox(2.36, 0.88, 0.46, 0xc9965c, 0, 0.44, 0, 0.02));
  shelfG.add(mkBox(0.58, 0.44, 0.34, 0xe5b84b, -0.74, 0.34, 0.14, 0.04));
  shelfG.add(mkBox(0.58, 0.42, 0.34, 0xa86b86, 0.74, 0.34, 0.14, 0.04));
  shelfG.add(mkBox(0.28, 0.52, 0.08, 0x9ec09f, -0.16, 0.34, 0.22, 0.01));
  shelfG.add(mkBox(0.28, 0.52, 0.08, 0xf2d0c2, 0.18, 0.34, 0.22, 0.01));
  shelfG.add(mkBox(1.55, 0.07, 0.30, 0xc9965c, -0.25, 2.02, -0.09, 0.015));
  shelfG.add(makeToiPottedPlant(0.10, 2.06, -0.08, 0.42));
  // Cute yellow plush giraffe on floating shelf!
  const gir = new THREE.Group();
  gir.position.set(-0.55, 2.06, -0.08);
  gir.add(mkBox(0.12, 0.14, 0.16, 0xebb844, 0, 0.07, 0, 0.04));
  gir.add(mkBox(0.06, 0.24, 0.06, 0xebb844, 0, 0.22, 0.05, 0.02));
  gir.add(mkBox(0.10, 0.09, 0.12, 0xebb844, 0, 0.35, 0.06, 0.03));
  shelfG.add(gir);
  shelfG.add(mkBox(0.38, 0.09, 0.14, 0x8f5d32, 0.32, 0.94, 0.02, 0.02));
  root.add(shelfG);

  root.add(makeToiPottedPlant(4.35, 0, -2.55, 1.25));

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.6),
    mkPbrMat(0xffffff, { map: makeToiPlayRugTex(), roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.15, 0.008, 0.15);
  rug.receiveShadow = true;
  root.add(rug);

  [0x6e85c2, 0xe8a84a, 0x7cb57e, 0xd96e7d].forEach((col, bi) => {
    root.add(mkBox(0.24, 0.24, 0.24, col, 2.38, 0.12 + bi * 0.24, 0.25, 0.03));
  });

  // Cute green ride-on toy car with yellow wheels & steering wheel
  const toyCar = new THREE.Group();
  toyCar.position.set(3.05, 0, -1.18);
  toyCar.rotation.y = -0.62;
  toyCar.add(mkBox(0.92, 0.30, 0.48, 0x4ca662, 0, 0.26, 0, 0.09));
  toyCar.add(mkBox(0.36, 0.24, 0.42, 0x3b8f50, -0.24, 0.46, 0, 0.06));
  const steer = mkMesh(new THREE.TorusGeometry(0.09, 0.022, 8, 14), 0xf4c542, { roughness: 0.72 });
  steer.position.set(0.24, 0.50, 0); steer.rotation.x = 0.55;
  const sPost = mkMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), 0x2f6e40, { roughness: 0.75 });
  sPost.position.set(0.24, 0.40, 0); sPost.rotation.z = -0.35;
  toyCar.add(steer, sPost);
  for (const [wx, wz] of [[-0.28, 0.26], [0.28, 0.26], [-0.28, -0.26], [0.28, -0.26]]) {
    const wh = mkMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), 0xf2c94c, { roughness: 0.78 });
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.14, wz);
    const hub = mkMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 10), 0x4ca662, { roughness: 0.78 });
    hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.14, wz);
    toyCar.add(wh, hub);
  }
  root.add(toyCar);

  const limDoor = mkBox(1.48, 2.52, 0.14, 0x6b3a1f, -2.85, 1.26, -3.72, 0.03);
  limDoor.visible = false;
  root.add(limDoor);
  const pickleJar = new THREE.Group();
  const jarBody = mkMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 14), 0xcffafe, { transparent: true, opacity: 0.65, roughness: 0.25 });
  const pickleIn = mkMesh(new THREE.CylinderGeometry(0.09, 0.10, 0.22, 10), 0x65a30d, { roughness: 0.75 });
  pickleJar.add(jarBody, pickleIn);
  pickleJar.position.set(-0.2, 1.08, 0.35);
  pickleJar.visible = false;
  root.add(pickleJar);

  const updateState = ({ u, ev, idx, events }) => {
    const ch = (ev && ev.choreo) || "";
    pickleJar.visible = (ch === "living_jar_shatter") && u < 0.55;
    let doorRipped = false;
    if (ev && events && Array.isArray(events)) {
      for (let i = 0; i <= idx && i < events.length; i++) {
        if (events[i] && events[i].sceneIndex === ev.sceneIndex && events[i].choreo === "living_door_rip") {
          doorRipped = true;
        }
      }
    }
    limDoor.visible = doorRipped;
    if (doorRipped) {
      limDoor.position.set(-0.95, 0.08, 0.75);
      limDoor.rotation.set(-Math.PI / 2, 0, 0.32);
    }
    sailboatFrame.rotation.z = doorRipped ? 0.26 : 0;

    const txt = String((ev && ev.text) || "").toLowerCase();
    const isCloseDoor = ch === "close_door" || /dong cua|close the door|đóng cửa/.test(txt);
    const isOpenDoor = ch === "open_door" || /mo cua|open the door|mở cửa/.test(txt);
    if (isCloseDoor) mainDoor.setOpen((1 - Math.min(1, u * 1.4)) * 1.15);
    else if (isOpenDoor) mainDoor.setOpen(Math.min(1, u * 1.4) * 1.15);
    else mainDoor.setOpen(0.0);
  };

  // CRITICAL: toi3d_character.js already places seated hips above GROUND_Y (y = 0) so feet rest squarely on floor!
  return {
    clock: null,
    sofaSeatZ: -1.92,
    sofaSeatY: 0.0,
    seatAnchors: [
      { x: -1.08, seatY: 0.0, z: -1.92, rotY: 0.08, type: "sofa" },
      { x: 0.78, seatY: 0.0, z: -1.92, rotY: -0.14, type: "sofa" },
      { x: 0.0, seatY: 0.0, z: 0.25, rotY: 0.0, type: "floor_rug" },
    ],
    doorActors: [mainDoor],
    cameraZones: { minX: -4.9, maxX: 4.9, minZ: -3.2, maxZ: 5.5, minY: 0.45, maxY: 4.0 },
    updateState,
  };
}

// ============================================================================
// 3. SOFT-PBR SUNLIT PARK WITH ORNATE CAROUSEL (`cong_vien` — irlvsHaVVl4 #26/#28!)
// ============================================================================
function makeCarouselRoofTex() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d");
  const segs = 16;
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#f8e06e" : "#b8e6db";
    ctx.fillRect((i / segs) * 512, 0, 512 / segs + 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildToiPark(root, timeOfDay = "sang") {
  const isNight = timeOfDay === "toi";
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    mkPbrMat(isNight ? 0x1e4a38 : 0x72be68, { roughness: 0.94 })
  );
  lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; root.add(lawn);

  const cobC = document.createElement("canvas");
  cobC.width = 256; cobC.height = 256;
  const cc = cobC.getContext("2d");
  cc.fillStyle = isNight ? "#485466" : "#dfd3c2";
  cc.fillRect(0, 0, 256, 256);
  cc.strokeStyle = isNight ? "rgba(255,255,255,0.06)" : "rgba(120,100,82,0.16)";
  cc.lineWidth = 3;
  for (let r = 0; r < 8; r++) {
    const ox = (r % 2) * 16;
    for (let x = -32; x < 288; x += 32) {
      cc.strokeRect(x + ox, r * 32, 32, 32);
    }
  }
  const cobTex = new THREE.CanvasTexture(cobC);
  cobTex.colorSpace = THREE.SRGBColorSpace;
  cobTex.wrapS = cobTex.wrapT = THREE.RepeatWrapping;
  cobTex.repeat.set(5, 5);
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(7.6, 36),
    mkPbrMat(0xffffff, { map: cobTex, roughness: 0.90 })
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.02, 0); plaza.receiveShadow = true; root.add(plaza);
  for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 34),
      mkPbrMat(0xffffff, { map: cobTex, roughness: 0.90 })
    );
    path.rotation.x = -Math.PI / 2; path.rotation.z = ang;
    path.position.set(Math.sin(ang) * 16, 0.016, Math.cos(ang) * 16);
    path.receiveShadow = true; root.add(path);
  }

  // Ornate Yellow & Mint Striped Vintage Carousel (irlvsHaVVl4 #26 & seq5!)
  const carG = new THREE.Group();
  carG.position.set(-5.8, 0, -7.2);
  carG.add(mkMesh(new THREE.CylinderGeometry(3.4, 3.55, 0.42, 24), 0xf6eed8, { roughness: 0.85 }));
  carG.add(mkMesh(new THREE.CylinderGeometry(0.65, 0.72, 2.8, 16), 0xf4dca4, { roughness: 0.82 }));
  const roof = mkMesh(new THREE.ConeGeometry(3.85, 2.35, 24), 0xffffff, { map: makeCarouselRoofTex(), roughness: 0.80 });
  roof.position.y = 4.18;
  const band = mkMesh(new THREE.CylinderGeometry(3.62, 3.62, 0.56, 24), 0xf7e078, { roughness: 0.82 });
  band.position.y = 2.95;
  const finial = mkMesh(new THREE.SphereGeometry(0.24, 12, 10), 0xe8b948, { roughness: 0.45, metalness: 0.25 });
  finial.position.y = 5.42;
  carG.add(roof, band, finial);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pole = mkMesh(new THREE.CylinderGeometry(0.055, 0.055, 2.65, 8), 0xe8c45e, { roughness: 0.42, metalness: 0.35 });
    pole.position.set(Math.cos(a) * 2.85, 1.48, Math.sin(a) * 2.85);
    // Cute pastel carousel horse silhouette
    const horse = mkBox(0.28, 0.34, 0.68, i % 2 === 0 ? 0xf6e6ec : 0xdbe8f8, Math.cos(a) * 2.85, 1.05 + (i % 2) * 0.25, Math.sin(a) * 2.85, 0.08);
    horse.rotation.y = -a;
    // Glowing rim bulb
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      mkPbrMat(0xfff5c0, { emissive: 0xffe484, emissiveIntensity: 0.9 })
    );
    bulb.position.set(Math.cos(a) * 3.62, 2.95, Math.sin(a) * 3.62);
    carG.add(pole, horse, bulb);
  }
  root.add(carG);

  // Colorful 3D festival triangle bunting flags + floating party balloon clusters!
  if (!isNight) {
    const bCols = [0xf47288, 0xf6d55c, 0x6ec5e9, 0x76c893, 0xc3a0e5, 0xf5a26f];
    const flagGeo = new THREE.ConeGeometry(0.22, 0.38, 3);
    const strings = [
      [new THREE.Vector3(-4.2, 3.85, -2.2), new THREE.Vector3(4.2, 3.85, -2.2)],
      [new THREE.Vector3(-4.2, 3.85, -2.2), new THREE.Vector3(-5.8, 4.1, -7.2)],
      [new THREE.Vector3(4.2, 3.85, -2.2), new THREE.Vector3(9.2, 4.0, -13.2)],
    ];
    strings.forEach(([pA, pB], si) => {
      for (let i = 1; i < 11; i++) {
        const t = i / 11;
        const p = pA.clone().lerp(pB, t);
        p.y -= Math.sin(t * Math.PI) * 0.50;
        const fl = new THREE.Mesh(flagGeo, mkPbrMat(bCols[(i + si * 2) % bCols.length], { roughness: 0.88 }));
        fl.position.copy(p); fl.rotation.x = Math.PI;
        root.add(fl);
      }
    });
    // Cheerful party balloon clusters on right plaza edge (irlvsHaVVl4 #28!)
    [[5.2, -4.8], [6.4, -3.2], [-3.2, -9.8]].forEach(([bx, bz]) => {
      for (let i = 0; i < 5; i++) {
        const bl = mkMesh(new THREE.SphereGeometry(0.28, 12, 10), bCols[(i + Math.abs(Math.round(bx))) % bCols.length], { roughness: 0.45 });
        bl.scale.set(0.92, 1.12, 0.92);
        bl.position.set(bx + Math.cos(i * 1.3) * 0.42, 1.9 + (i % 3) * 0.35, bz + Math.sin(i * 1.3) * 0.38);
        root.add(bl);
      }
    });
  }

  // Soft-PBR Wooden Park Benches
  for (const [bx, bz, ry] of [[-2.6, -2.1, 0.4], [2.6, -2.1, -0.4], [0.4, -4.6, 0]]) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz); bg.rotation.y = ry;
    bg.add(mkBox(2.2, 0.10, 0.62, 0xa87042, 0, 0.46, 0, 0.03));
    bg.add(mkBox(2.2, 0.46, 0.10, 0x8c5a32, 0, 0.80, -0.26, 0.03));
    bg.add(mkBox(0.14, 0.44, 0.54, 0x455850, -0.88, 0.22, 0, 0.02));
    bg.add(mkBox(0.14, 0.44, 0.54, 0x455850, 0.88, 0.22, 0, 0.02));
    root.add(bg);
  }

  // Clustered rounded soft-shaded green & cherry-blossom pink 3D trees
  const treeCoords = [
    [-9.8, -4.2, 1.15, false], [7.8, -5.2, 1.05, true], [-12.5, 2.5, 1.25, true],
    [11.0, 2.8, 1.15, false], [-9.2, -14.2, 1.35, false], [0.5, -15.5, 1.4, false],
    [9.2, -13.2, 1.3, true], [-16.5, -8.5, 1.4, false], [16.5, -9.0, 1.4, false],
    [4.6, -8.6, 0.96, false], [1.8, -11.5, 1.1, true],
  ];
  for (const [tx, tz, sc, isPink] of treeCoords) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(sc);
    const trunk = mkMesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 12), isNight ? 0x3b2618 : 0x825538, { roughness: 0.90 });
    trunk.position.y = 1.6;
    tg.add(trunk);
    const leafCol = isNight ? 0x166534 : (isPink ? 0xf2a6be : 0x56b662);
    const leafCol2 = isNight ? 0x1d7a40 : (isPink ? 0xf7bfd0 : 0x76ce76);
    for (const [ox, oy, oz, r, col] of [[0, 3.8, 0, 1.75, leafCol], [-1.1, 3.4, 0.25, 1.25, leafCol2], [1.1, 3.5, -0.15, 1.3, leafCol], [0.1, 4.9, 0.1, 1.15, leafCol2]]) {
      const puff = mkMesh(new THREE.SphereGeometry(r, 14, 12), col, { roughness: 0.90 });
      puff.position.set(ox, oy, oz);
      tg.add(puff);
    }
    root.add(tg);
  }

  // Charming pastel European townhouses with shuttered windows around horizon
  const hCols = [0xf2c8b8, 0xebd9aa, 0xbcd6de, 0xdac6e2];
  for (let i = -4; i <= 4; i++) {
    const hx = i * 8.2;
    const hh = 5.4 + (Math.abs(i) % 2) * 1.4;
    const house = mkBox(6.2, hh, 4.4, isNight ? 0x263248 : hCols[Math.abs(i) % 4], hx, hh * 0.5, -24, 0.08);
    const roof = mkMesh(new THREE.ConeGeometry(4.6, 2.2, 4), isNight ? 0x182032 : 0xc86b4e, { roughness: 0.88 });
    roof.rotation.y = Math.PI / 4;
    roof.position.set(hx, hh + 1.1, -24);
    root.add(house, roof);
    for (const wx of [-1.4, 1.4]) {
      root.add(mkBox(0.95, 1.15, 0.12, isNight ? 0xffe49e : 0xeef6ff, hx + wx, hh * 0.55, -21.76, 0.02));
      root.add(mkBox(0.24, 1.18, 0.16, 0x5c8070, hx + wx - 0.62, hh * 0.55, -21.76, 0.02));
      root.add(mkBox(0.24, 1.18, 0.16, 0x5c8070, hx + wx + 0.62, hh * 0.55, -21.76, 0.02));
    }
  }

  for (const lx of [-4.2, 4.2]) {
    const pole = mkMesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 10), 0x323b4c, { roughness: 0.65 });
    pole.position.set(lx, 1.9, -2.2);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      mkPbrMat(isNight ? 0xfff7c2 : 0xfefce8, { emissive: 0xffe484, emissiveIntensity: isNight ? 1.2 : 0.3 })
    );
    bulb.position.set(lx, 3.9, -2.2);
    root.add(pole, bulb);
    if (isNight) {
      const lp = new THREE.PointLight(0xffd27d, 2.0, 11.0, 1.4);
      lp.position.set(lx, 3.6, -1.8);
      root.add(lp);
    }
  }

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(62, 24, 16),
    new THREE.MeshBasicMaterial({ color: isNight ? 0x162240 : 0x94cef8, side: THREE.BackSide })
  );
  skyDome.userData.noDepthFX = true;
  root.add(skyDome);

  const leavesGrp = new THREE.Group();
  leavesGrp.visible = isNight;
  for (let i = 0; i < 32; i++) {
    const lf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    const a = (i / 32) * Math.PI * 2;
    const r = 0.6 + (i % 5) * 0.45;
    lf.userData = { a, r };
    lf.rotation.x = -Math.PI / 2;
    lf.position.set(Math.cos(a) * r, 0.04, Math.sin(a) * r + 0.25);
    leavesGrp.add(lf);
  }
  root.add(leavesGrp);

  const updateState = ({ u, ev }) => {
    const isPunch = ev && ev.choreo === "park_air_punch";
    leavesGrp.visible = Boolean(isNight || isPunch);
    leavesGrp.children.forEach((lf, i) => {
      if (isPunch) {
        const k = Math.max(0, Math.min(1, u * 1.35));
        const rr = lf.userData.r + k * 4.4;
        lf.position.set(Math.cos(lf.userData.a) * rr, 0.04 + Math.sin(k * Math.PI) * 0.5, Math.sin(lf.userData.a) * rr + 0.25);
        lf.rotation.z = k * 4.5 + i;
      } else {
        lf.position.set(Math.cos(lf.userData.a) * lf.userData.r, 0.04, Math.sin(lf.userData.a) * lf.userData.r + 0.25);
        lf.rotation.z = 0;
      }
    });
  };

  return {
    clock: null,
    spyPerch: new THREE.Vector3(4.6, 3.3, -8.6),
    cameraZones: { minX: -28, maxX: 28, minZ: -20, maxZ: 28, minY: 0.6, maxY: 22 },
    updateState,
  };
}
