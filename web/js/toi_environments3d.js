// TOI True-3D Architectural Rooms & Sunlit Environments (v9.0.0)
// Modeled directly on 1080p frames of irlvsHaVVl4 (toi_survey_1..3.jpg & seq1..6):
//   - Warm honey-oak plank floors (#C89B6C), botanical sprig cream wallpaper (#EADDC8),
//     sage-green vertical wainscoting (#6F9E8E), beveled wood chair rails & baseboards
//   - Real segmented wall cutouts around open doorways revealing furnished mint kitchen / corridor behind!
//   - Real 3D sliding patio glass doors & mullioned windows casting diagonal golden sunlight across floors & rugs
//   - Hinged 3D interactive doorActors (push/close door in 3D!) + exact seatAnchors + safe cameraZones!
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TOI_INK_HEX, createToiToonMaterial, makeToiMesh } from "./toi_toon_pipeline.js";

const RBOX = (w, h, d, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w * 0.42, h * 0.42, d * 0.42));

function mkBox(w, h, d, color, x, y, z, r = 0.04, outlines = true) {
  const m = makeToiMesh(RBOX(w, h, d, r), color, { shadowTint: 0x8278a4 }, outlines ? { thickness: 0.008 } : false);
  m.position.set(x, y, z);
  return m;
}

function makeWoodFloorTex(base = "#cf9b68", grain = "#b07b47", repeatX = 4, repeatY = 3) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 8; p++) {
    const py = p * 64;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.045)";
    ctx.fillRect(0, py, 512, 64);
    ctx.strokeStyle = "rgba(86,48,22,0.24)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(512, py); ctx.stroke();
    // Staggered vertical plank joints
    const jx = ((p * 173 + 90) % 440) + 32;
    ctx.beginPath(); ctx.moveTo(jx, py); ctx.lineTo(jx, py + 64); ctx.stroke();
    for (let s = 0; s < 12; s++) {
      ctx.fillStyle = grain;
      ctx.globalAlpha = 0.14;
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

function makeBotanicalWallpaperTex(base = "#ebe0c9", sprig = "#e1d2b5", rx = 5, ry = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle cozy plaster texture + ultra-soft delicate curved leaf ovals (~6% contrast, zero arrow artifacts!)
  ctx.fillStyle = sprig;
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      const ox = (Math.floor(y / 64) % 2) * 32;
      const sx = (x + ox) % 256;
      ctx.beginPath(); ctx.ellipse(sx - 6, y - 3, 7, 3.2, -0.65, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + 6, y + 3, 7, 3.2, -0.65, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, y - 10, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

function makeWainscotTex(base = "#6f9c88", groove = "#547e6b", rx = 6) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.045)";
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

function makeToiPlayRugTex() {
  const c = document.createElement("canvas");
  c.width = 768; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e6ecd8";
  ctx.fillRect(0, 0, 768, 512);
  ctx.strokeStyle = "#8cb598";
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 744, 488);
  // Pastel rolling meadow hills & curved pond matching toi_survey_1 #03 & #07
  ctx.fillStyle = "#b5d4ae";
  ctx.beginPath(); ctx.ellipse(170, 385, 160, 88, 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f0d696";
  ctx.beginPath(); ctx.ellipse(585, 145, 140, 82, -0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c8dfeb";
  ctx.beginPath(); ctx.ellipse(410, 290, 175, 98, 0.08, 0, Math.PI * 2); ctx.fill();
  // Cute painted miniature trees & wildflowers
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
  } else if (kind === "family") {
    ctx.fillStyle = "#fff9ed"; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#2a1f4d"; ctx.lineWidth = 6;
    for (const [fx, r, hy] of [[54, 18, 92], [108, 17, 98], [158, 14, 118], [202, 13, 126]]) {
      ctx.beginPath(); ctx.arc(fx, hy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx, hy + r); ctx.lineTo(fx, 184); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx - 13, hy + r + 16); ctx.lineTo(fx + 13, hy + r + 16); ctx.stroke();
    }
  } else if (kind === "cat") {
    ctx.fillStyle = "#fff9ed"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#f2b84b";
    ctx.beginPath(); ctx.arc(128, 132, 52, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(82, 98); ctx.lineTo(94, 52); ctx.lineTo(122, 84); ctx.fill();
    ctx.beginPath(); ctx.moveTo(174, 98); ctx.lineTo(162, 52); ctx.lineTo(134, 84); ctx.fill();
    ctx.fillStyle = "#2a1f4d";
    ctx.beginPath(); ctx.arc(110, 124, 6, 0, Math.PI * 2); ctx.arc(146, 124, 6, 0, Math.PI * 2); ctx.fill();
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
  g.add(mkBox(w + 0.12, h + 0.12, 0.055, frameHex, 0, 0, 0, 0.02));
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: makeWallArtTex(kind) })
  );
  art.position.z = 0.032;
  art.userData.noDepthFX = true;
  g.add(art);
  return g;
}

function makeToiPottedPlant(x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const pot = makeToiMesh(new THREE.CylinderGeometry(0.26, 0.18, 0.40, 16), 0xc8643a, {}, { thickness: 0.007 });
  pot.position.y = 0.20;
  const rim = makeToiMesh(new THREE.CylinderGeometry(0.30, 0.28, 0.075, 16), 0xd47146, {}, { thickness: 0.006 });
  rim.position.y = 0.40;
  g.add(pot, rim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = makeToiMesh(new THREE.SphereGeometry(0.18, 10, 8), i % 2 === 0 ? 0x3b8f50 : 0x52ad62, {}, { thickness: 0.006 });
    leaf.scale.set(0.60, 1.55, 0.28);
    leaf.position.set(Math.cos(a) * 0.14, 0.68 + (i % 2) * 0.08, Math.sin(a) * 0.14);
    leaf.rotation.set(Math.sin(a) * 0.48, -a, -Math.cos(a) * 0.48);
    g.add(leaf);
  }
  return g;
}

function makeSunPatchQuad(x, z, w = 4.6, d = 3.2, rotY = -0.22, intensity = 0.34) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = `rgba(255, 245, 200, ${intensity})`;
  ctx.fillRect(10, 10, 236, 236);
  // Window mullion shadows cut cleanly through warm floor sunlight!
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

function makeSunbeamPlane(x, y, z, rz = 0.44, w = 2.8, h = 5.4, opacity = 0.18) {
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

// Hinged interactive 3D door with world handle coordinates & setOpen(angleRad)
function makeInteractiveToiDoor(x, z, doorHex = 0x628b82, frameHex = 0xf4ece0, withPortholes = true) {
  const frameGrp = new THREE.Group();
  frameGrp.position.set(x, 0, z);
  frameGrp.add(mkBox(0.16, 2.66, 0.26, frameHex, -0.74, 1.33, 0, 0.02));
  frameGrp.add(mkBox(0.16, 2.66, 0.26, frameHex, 0.74, 1.33, 0, 0.02));
  frameGrp.add(mkBox(1.66, 0.18, 0.28, frameHex, 0, 2.62, 0, 0.02));

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.64, 0, 0.02); // hinge on left side!
  const slab = mkBox(1.28, 2.48, 0.09, doorHex, 0.64, 1.24, 0, 0.015);
  doorPivot.add(slab);
  if (withPortholes) {
    for (const py of [1.72, 0.78]) {
      const rim = makeToiMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 22), 0xe6ddd6, {}, { thickness: 0.005 });
      rim.rotation.x = Math.PI / 2; rim.position.set(0.64, py, 0.042);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: 0xf4efea }));
      gl.position.set(0.64, py, 0.066); gl.userData.noDepthFX = true;
      doorPivot.add(rim, gl);
    }
  } else {
    doorPivot.add(mkBox(0.92, 0.86, 0.03, 0x527a72, 0.64, 1.80, 0.048, 0.01, false));
    doorPivot.add(mkBox(0.92, 0.72, 0.03, 0x527a72, 0.64, 0.68, 0.048, 0.01, false));
  }
  const handle = makeToiMesh(new THREE.SphereGeometry(0.065, 12, 10), 0xd9a14a, {}, { thickness: 0.004 });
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

// Furnished mint-tiled kitchen revealed behind open doorways (true 3D parallax matching toi_survey_1 #03/#09/#11!)
function buildBackKitchenParallax(root, x = -2.2, z = -3.8) {
  const kFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 3.6),
    createToiToonMaterial(0xe7dfd0, { shadowTint: 0x9b96b0 })
  );
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(x, 0.003, z - 1.8);
  kFloor.receiveShadow = true;
  root.add(kFloor);
  root.add(mkBox(5.8, 4.0, 0.2, 0xe8f0e4, x, 2.0, z - 3.55, 0.02, false));
  root.add(mkBox(5.8, 1.25, 0.22, 0x8ec0b0, x, 0.62, z - 3.48, 0.02, false));
  // Mint lower kitchen cabinets & cream countertop
  root.add(mkBox(2.6, 0.88, 0.62, 0x6ea696, x - 0.9, 0.44, z - 3.12, 0.03));
  root.add(mkBox(2.68, 0.08, 0.68, 0xf8f3e6, x - 0.9, 0.90, z - 3.10, 0.02));
  // Upper mint wall cabinets + sunlit window
  root.add(mkBox(1.8, 0.82, 0.38, 0x6ea696, x - 1.2, 2.38, z - 3.24, 0.03));
  const kw = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.1),
    new THREE.MeshBasicMaterial({ color: 0xdff2ff })
  );
  kw.position.set(x + 1.15, 2.15, z - 3.42);
  kw.userData.noDepthFX = true;
  root.add(kw);
  // Warm kitchen table
  root.add(mkBox(1.3, 0.07, 0.8, 0xc89660, x + 0.8, 0.72, z - 1.95, 0.02));
  const pl = new THREE.PointLight(0xfff0cc, 1.35, 7.5);
  pl.position.set(x, 2.75, z - 1.7);
  root.add(pl);
}

// Sunlit sliding patio glass door on right wall with lush 3D rounded green trees outside!
function buildRightPatioDoor(root, wallX = 5.48, zCenter = -0.8, isNight = false) {
  const g = new THREE.Group();
  g.position.set(wallX, 0, zCenter);
  g.rotation.y = -Math.PI / 2;

  const skyCol = isNight ? 0x162447 : 0xbde2ff;
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 4.4),
    new THREE.MeshBasicMaterial({ color: skyCol })
  );
  sky.position.set(0, 2.0, -3.2);
  sky.userData.noDepthFX = true;
  g.add(sky);

  // Exterior sunlit green patio deck + lush rounded 3D tree clusters
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 4.2),
    createToiToonMaterial(isNight ? 0x1b4332 : 0x76c064, { shadowTint: 0x3b6e52 })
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
    const bush = makeToiMesh(new THREE.SphereGeometry(tr, 14, 12), col, { shadowTint: 0x356e4e }, { thickness: 0.012 });
    bush.position.set(tx, ty, -1.7);
    g.add(bush);
  }

  // Beveled cream sliding door frame & center mullion
  g.add(mkBox(3.88, 0.16, 0.24, 0xf8f3e8, 0, 3.04, 0, 0.03));
  g.add(mkBox(3.88, 0.14, 0.24, 0xf8f3e8, 0, 0.08, 0, 0.02));
  g.add(mkBox(0.16, 3.04, 0.24, 0xf8f3e8, -1.86, 1.54, 0, 0.02));
  g.add(mkBox(0.16, 3.04, 0.24, 0xf8f3e8, 1.86, 1.54, 0, 0.02));
  g.add(mkBox(0.10, 2.94, 0.16, 0xf8f3e8, 0.0, 1.54, 0.02, 0.02));

  // Pleated cream curtains framing patio glass
  for (let i = 0; i < 3; i++) {
    const fold = makeToiMesh(new THREE.CylinderGeometry(0.11, 0.13, 3.06, 10), 0xefe2c6, {}, { thickness: 0.005 });
    fold.position.set(-2.02 + i * 0.14, 1.58, 0.16);
    g.add(fold);
    const foldR = makeToiMesh(new THREE.CylinderGeometry(0.11, 0.13, 3.06, 10), 0xefe2c6, {}, { thickness: 0.005 });
    foldR.position.set(2.02 - i * 0.14, 1.58, 0.16);
    g.add(foldR);
  }
  root.add(g);
}

// Build flagship open-plan TOI Living Room & Nursery Playroom (matches toi_survey_1 #02-#09 & seq1..3!)
export function buildToiLivingOrNursery(root, mode = "living", isNight = false) {
  const isNursery = mode === "nursery";
  const floorTex = makeWoodFloorTex("#cf9b68", "#ad7845", 4, 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    createToiToonMaterial(0xffffff, { map: floorTex, shadowTint: 0x997978, rimStrength: 0.04 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const wallTex = makeBotanicalWallpaperTex(isNight ? "#4f5f85" : "#ecdcb8", isNight ? "#3f4e73" : "#d4be8e", 5, 2);
  const wainsTex = makeWainscotTex(isNight ? "#3a566b" : "#6f9c88", isNight ? "#2a4152" : "#547e6b", 7);
  const wallMat = createToiToonMaterial(0xffffff, { map: wallTex, shadowTint: 0x8d82a8, rimStrength: 0.03 });
  const wainsMat = createToiToonMaterial(0xffffff, { map: wainsTex, shadowTint: 0x566480, rimStrength: 0.04 });

  // Segmented back wall with real OPEN doorway on left-center (x = -2.85) + hinged door on right-center (x = 1.65)!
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
  // Lower sage wainscoting strips matching openings cleanly
  for (const [wx, ww] of [[-4.65, 1.85], [-0.15, 3.65], [4.05, 3.25]]) {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.16, 0.27), wainsMat);
    ws.position.set(wx, 0.58, -3.79); ws.receiveShadow = true;
    root.add(ws);
    root.add(mkBox(ww, 0.09, 0.34, 0xf6efe0, wx, 1.18, -3.78, 0.02, false));
    root.add(mkBox(ww, 0.16, 0.34, 0xf6efe0, wx, 0.08, -3.78, 0.02, false));
  }

  // Left & Right walls (with real opening on right wall for sunlit patio sliding door!)
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 12), wallMat);
  leftW.position.set(-5.6, 2.3, 0.4); leftW.receiveShadow = true; root.add(leftW);
  const leftWs = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.16, 12), wainsMat);
  leftWs.position.set(-5.59, 0.58, 0.4); root.add(leftWs);
  root.add(mkBox(0.32, 0.09, 12, 0xf6efe0, -5.58, 1.18, 0.4, 0.02, false));

  for (const [rz, rd] of [[-3.35, 1.35], [3.65, 5.2]]) {
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, rd), wallMat);
    rw.position.set(5.6, 2.3, rz); root.add(rw);
  }
  const rwTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.56, 3.85), wallMat);
  rwTop.position.set(5.6, 3.82, -0.8); root.add(rwTop);

  // Soft cream ceiling
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 12),
    createToiToonMaterial(isNight ? 0x3b486b : 0xf4ecdc, { shadowTint: 0x8b84a8, rimStrength: 0.0 })
  );
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.55, 0.4); root.add(ceil);

  // Back furnished mint kitchen + hinged 2-porthole green door + sunlit patio door!
  buildBackKitchenParallax(root, -2.85, -3.8);
  const mainDoor = makeInteractiveToiDoor(1.65, -3.76, 0x628b82, 0xf4ece0, true);
  root.add(mainDoor.group);
  buildRightPatioDoor(root, 5.48, -0.8, isNight);

  if (!isNight) {
    root.add(makeSunPatchQuad(0.85, -0.25, 4.9, 3.4, -0.24, 0.34));
    root.add(makeSunbeamPlane(3.15, 2.15, -0.75, 0.46, 3.1, 5.6, 0.16));
    root.add(makeSunbeamPlane(1.85, 1.95, -0.15, 0.46, 2.5, 4.8, 0.11));
  }

  // --- Stitched 3-Cushion Teal Fabric Sofa (exact toi_survey_1 #04/#05/#07!) ---
  const sofa = new THREE.Group();
  sofa.position.set(-0.22, 0, -2.56);
  const tealMain = 0x136a74;
  const tealDark = 0x0e5159;
  for (const [lx, lz] of [[-1.68, 0.44], [1.68, 0.44], [-1.68, -0.44], [1.68, -0.44]]) {
    const leg = makeToiMesh(new THREE.CylinderGeometry(0.055, 0.036, 0.24, 10), 0xa67346, {}, { thickness: 0.005 });
    leg.position.set(lx, 0.12, lz); sofa.add(leg);
  }
  sofa.add(mkBox(3.72, 0.26, 1.16, tealDark, 0, 0.32, 0, 0.06));
  for (const cx of [-1.08, 0.0, 1.08]) {
    sofa.add(mkBox(1.04, 0.22, 1.00, tealMain, cx, 0.44, 0.08, 0.07));
    sofa.add(mkBox(1.02, 0.68, 0.28, tealMain, cx, 0.78, -0.36, 0.08));
  }
  for (const sx of [-1, 1]) {
    sofa.add(mkBox(0.36, 0.68, 1.14, tealDark, sx * 1.78, 0.54, 0, 0.09));
    const btn = makeToiMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14), 0xc29560, {}, { thickness: 0.004 });
    btn.rotation.x = Math.PI / 2; btn.position.set(sx * 1.78, 0.48, 0.58);
    sofa.add(btn);
  }
  // Cute triangular stitched fabric patch on lower-left armrest!
  const patchGeo = new THREE.BufferGeometry();
  patchGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -1.92, 0.22, 0.585, -1.66, 0.22, 0.585, -1.79, 0.39, 0.585,
  ], 3));
  patchGeo.computeVertexNormals();
  sofa.add(new THREE.Mesh(patchGeo, createToiToonMaterial(0xc8a372, { side: THREE.DoubleSide })));
  // Center striped throw pillow
  sofa.add(mkBox(0.58, 0.48, 0.16, 0xede2d4, 0.02, 0.80, -0.14, 0.07));
  root.add(sofa);

  // Warm Glowing Floor Lamp right beside sofa!
  const lampG = new THREE.Group();
  lampG.position.set(3.25, 0, -2.65);
  const pole = makeToiMesh(new THREE.CylinderGeometry(0.032, 0.042, 1.72, 10), 0xb07c49, {}, { thickness: 0.004 });
  pole.position.y = 0.86;
  const base = makeToiMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 16), 0x8f6237, {}, { thickness: 0.005 });
  base.position.y = 0.03;
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.42, 0.48, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff5cb })
  );
  shade.position.y = 1.76;
  const halo = new THREE.PointLight(0xffbc68, isNight ? 2.4 : 1.5, 7.5, 1.5);
  halo.position.set(0, 1.72, 0.35);
  lampG.add(pole, base, shade, halo);
  root.add(lampG);

  // 4 Framed Wall Artworks above sofa!
  root.add(makeWallFrame(-1.20, 1.92, -3.65, 0.68, 0.84, 0x9b6639, "portrait"));
  root.add(makeWallFrame(-0.28, 2.22, -3.65, 0.56, 0.46, 0x5c8b78, "house"));
  root.add(makeWallFrame(-0.26, 1.66, -3.65, 0.46, 0.36, 0xc2935b, "paws"));
  const sailboatFrame = makeWallFrame(0.62, 1.94, -3.65, 0.94, 0.72, 0xf1ece2, "sailboat");
  root.add(sailboatFrame);

  // Montessori 3-Cubby Oak Storage Shelf + Floating Upper Shelf (left wall)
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
  // Cute wooden sailboat on shelf top
  shelfG.add(mkBox(0.38, 0.09, 0.14, 0x8f5d32, 0.32, 0.94, 0.02, 0.02));
  root.add(shelfG);

  // Potted corner monstera plant near patio glass
  root.add(makeToiPottedPlant(4.35, 0, -2.55, 1.25));

  // Large pastel play-rug on center floor + ABC stacked toy blocks
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.6),
    createToiToonMaterial(0xffffff, { map: makeToiPlayRugTex(), shadowTint: 0x9ea3ad, rimStrength: 0.0 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.15, 0.008, 0.15);
  rug.receiveShadow = true;
  root.add(rug);

  // Nursery-specific colorful hanging backpacks along wall rack + ABC blocks
  if (isNursery) {
    root.add(mkBox(3.4, 0.10, 0.08, 0xc2956e, -0.2, 1.68, -3.62, 0.02));
    [[-1.35, 0xc95b6b], [-0.55, 0x4f7958], [0.22, 0x5e3e8c], [0.98, 0xc9732c]].forEach(([px, col]) => {
      root.add(mkBox(0.46, 0.50, 0.16, col, px, 1.38, -3.54, 0.06));
    });
  }
  [0x6e85c2, 0xe8a84a, 0x7cb57e, 0xd96e7d].forEach((col, bi) => {
    root.add(mkBox(0.24, 0.24, 0.24, col, 2.38, 0.12 + bi * 0.24, 0.25, 0.03));
  });

  // Cute green 3D ride-on toy car with yellow wheels & steering wheel (irlvsHaVVl4 #03 & #09!)
  const toyCar = new THREE.Group();
  toyCar.position.set(3.05, 0, -1.18);
  toyCar.rotation.y = -0.62;
  toyCar.add(mkBox(0.92, 0.30, 0.48, 0x4ca662, 0, 0.26, 0, 0.09));
  toyCar.add(mkBox(0.36, 0.24, 0.42, 0x3b8f50, -0.24, 0.46, 0, 0.06));
  const steer = makeToiMesh(new THREE.TorusGeometry(0.09, 0.022, 8, 14), 0xf4c542, {}, { thickness: 0.004 });
  steer.position.set(0.24, 0.50, 0); steer.rotation.x = 0.55;
  const sPost = makeToiMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), 0x2f6e40, {}, { thickness: 0.003 });
  sPost.position.set(0.24, 0.40, 0); sPost.rotation.z = -0.35;
  toyCar.add(steer, sPost);
  for (const [wx, wz] of [[-0.28, 0.26], [0.28, 0.26], [-0.28, -0.26], [0.28, -0.26]]) {
    const wh = makeToiMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), 0xf2c94c, {}, { thickness: 0.005 });
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.14, wz);
    const hub = makeToiMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 10), 0x4ca662, {}, { thickness: 0.003 });
    hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.14, wz);
    toyCar.add(wh, hub);
  }
  root.add(toyCar);

  // Legacy NaruTOI living-room shattered jar / ripped door state support
  const limDoor = mkBox(1.48, 2.52, 0.14, 0x6b3a1f, -2.85, 1.26, -3.72, 0.03);
  limDoor.visible = false;
  root.add(limDoor);
  const pickleJar = new THREE.Group();
  const jarBody = makeToiMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 14), 0xcffafe, { transparent: true, opacity: 0.65 }, { thickness: 0.005 });
  const pickleIn = makeToiMesh(new THREE.CylinderGeometry(0.09, 0.10, 0.22, 10), 0x65a30d, {}, { thickness: 0.004 });
  pickleJar.add(jarBody, pickleIn);
  pickleJar.position.set(-0.2, 1.08, 0.35);
  pickleJar.visible = false;
  root.add(pickleJar);

  const updateState = ({ u, ev, idx, events }) => {
    const ch = (ev && ev.choreo) || "";
    const isJar = ch === "living_jar_shatter";
    pickleJar.visible = isJar && u < 0.55;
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

    // Interactive hinged door swing on open_door / close_door / walk_to_door beats!
    const txt = String((ev && ev.text) || "").toLowerCase();
    const isCloseDoor = ch === "close_door" || /dong cua|close the door|đóng cửa/.test(txt);
    const isOpenDoor = ch === "open_door" || /mo cua|open the door|mở cửa/.test(txt);
    if (isCloseDoor) mainDoor.setOpen((1 - Math.min(1, u * 1.4)) * 1.15);
    else if (isOpenDoor) mainDoor.setOpen(Math.min(1, u * 1.4) * 1.15);
    else mainDoor.setOpen(0.0);
  };

  return {
    clock: null,
    sofaSeatZ: -1.96,
    sofaSeatY: 0.20,
    seatAnchors: [
      { x: -1.12, seatY: 0.06, z: -2.02, rotY: 0.08, type: "sofa" },
      { x: 0.86, seatY: 0.06, z: -2.02, rotY: -0.14, type: "sofa" },
      { x: 0.0, seatY: 0.0, z: 0.25, rotY: 0.0, type: "floor_rug" },
    ],
    doorActors: [mainDoor],
    cameraZones: { minX: -4.9, maxX: 4.9, minZ: -3.2, maxZ: 5.5, minY: 0.45, maxY: 4.0 },
    updateState,
  };
}

// Huge 60m x 60m sunlit TOI 3D Park (matches toi_survey_3 #24/#26/#28 & seq5/seq6 flycam pullback!)
export function buildToiPark(root, timeOfDay = "sang") {
  const isNight = timeOfDay === "toi";
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    createToiToonMaterial(isNight ? 0x164e3f : 0x6abf62, { shadowTint: 0x356e50, rimStrength: 0.04 })
  );
  lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; root.add(lawn);

  // Subtle cobblestone tile texture on curved park plaza & walkways
  const cobC = document.createElement("canvas");
  cobC.width = 256; cobC.height = 256;
  const cc = cobC.getContext("2d");
  cc.fillStyle = isNight ? "#3f4c5e" : "#dcd0be";
  cc.fillRect(0, 0, 256, 256);
  cc.strokeStyle = isNight ? "rgba(255,255,255,0.06)" : "rgba(120,100,82,0.18)";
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
    new THREE.CircleGeometry(7.2, 32),
    createToiToonMaterial(0xffffff, { map: cobTex, shadowTint: 0x877e94, rimStrength: 0.02 })
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.02, 0); plaza.receiveShadow = true; root.add(plaza);
  for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 34),
      createToiToonMaterial(0xffffff, { map: cobTex, shadowTint: 0x877e94, rimStrength: 0.0 })
    );
    path.rotation.x = -Math.PI / 2; path.rotation.z = ang;
    path.position.set(Math.sin(ang) * 16, 0.016, Math.cos(ang) * 16);
    path.receiveShadow = true; root.add(path);
  }

  // Colorful 3D festival triangle bunting flag garlands strung across park poles (irlvsHaVVl4 #26 & #28!)
  if (!isNight) {
    const bCols = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x4ade80, 0xc084fc, 0xfb923c];
    const flagGeo = new THREE.ConeGeometry(0.24, 0.42, 3);
    const strings = [
      [new THREE.Vector3(-4.2, 3.85, -2.2), new THREE.Vector3(4.2, 3.85, -2.2)],
      [new THREE.Vector3(-4.2, 3.85, -2.2), new THREE.Vector3(-9.5, 4.1, -10.5)],
      [new THREE.Vector3(4.2, 3.85, -2.2), new THREE.Vector3(9.2, 4.0, -13.2)],
    ];
    strings.forEach(([pA, pB], si) => {
      const cnt = 11;
      for (let i = 1; i < cnt; i++) {
        const t = i / cnt;
        const p = pA.clone().lerp(pB, t);
        p.y -= Math.sin(t * Math.PI) * 0.55;
        const fl = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ color: bCols[(i + si * 2) % bCols.length] }));
        fl.position.copy(p);
        fl.rotation.x = Math.PI;
        fl.userData.noDepthFX = true;
        root.add(fl);
      }
    });
  }

  // Stylized wooden park benches
  for (const [bx, bz, ry] of [[-2.6, -2.1, 0.4], [2.6, -2.1, -0.4], [0, -4.6, 0]]) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz); bg.rotation.y = ry;
    bg.add(mkBox(2.2, 0.10, 0.62, 0x9c6234, 0, 0.46, 0, 0.03));
    bg.add(mkBox(2.2, 0.46, 0.10, 0x824f28, 0, 0.80, -0.26, 0.03));
    bg.add(mkBox(0.14, 0.44, 0.54, 0x3b4d44, -0.88, 0.22, 0, 0.02));
    bg.add(mkBox(0.14, 0.44, 0.54, 0x3b4d44, 0.88, 0.22, 0, 0.02));
    root.add(bg);
  }

  // Clustered rounded TOI green & cherry-blossom pink 3D trees around entire diorama!
  const treeCoords = [
    [-7.5, -5.5, 1.15, false], [7.8, -5.2, 1.05, true], [-11.5, 2.5, 1.25, true],
    [11.0, 2.8, 1.15, false], [-8.5, -13.5, 1.35, false], [0.5, -15.5, 1.4, false],
    [9.2, -13.2, 1.3, true], [-16.5, -8.5, 1.4, false], [16.5, -9.0, 1.4, false],
    [-4.2, -8.8, 0.95, true], [4.6, -8.6, 0.92, false],
  ];
  for (const [tx, tz, sc, isPink] of treeCoords) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(sc);
    const trunk = makeToiMesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 10), isNight ? 0x3b2618 : 0x7a4c2e, {}, { thickness: 0.015 });
    trunk.position.y = 1.6;
    tg.add(trunk);
    const leafCol = isNight ? 0x166534 : (isPink ? 0xf2a0b8 : 0x4db058);
    const leafCol2 = isNight ? 0x1d7a40 : (isPink ? 0xf7b8ca : 0x6ec96f);
    for (const [ox, oy, oz, r, col] of [[0, 3.8, 0, 1.75, leafCol], [-1.1, 3.4, 0.25, 1.25, leafCol2], [1.1, 3.5, -0.15, 1.3, leafCol], [0.1, 4.9, 0.1, 1.15, leafCol2]]) {
      const puff = makeToiMesh(new THREE.SphereGeometry(r, 12, 10), col, { shadowTint: isPink ? 0xa3648a : 0x386e4c }, { thickness: 0.018 });
      puff.position.set(ox, oy, oz);
      tg.add(puff);
    }
    root.add(tg);
  }

  // Cheerful striped festival carousel gazebo on left-midground (matching seq5 & seq6!)
  if (!isNight) {
    const car = new THREE.Group();
    car.position.set(-9.5, 0, -10.5);
    car.add(makeToiMesh(new THREE.CylinderGeometry(3.2, 3.3, 0.45, 20), 0xf6eed8, {}, { thickness: 0.015 }));
    const roof = makeToiMesh(new THREE.ConeGeometry(3.6, 2.2, 16), 0x87d0c4, {}, { thickness: 0.018 });
    roof.position.y = 3.9;
    const band = makeToiMesh(new THREE.CylinderGeometry(3.35, 3.35, 0.55, 16), 0xfde047, {}, { thickness: 0.015 });
    band.position.y = 2.7;
    car.add(roof, band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = makeToiMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), 0xf8fafc, {}, { thickness: 0.008 });
      p.position.set(Math.cos(a) * 2.8, 1.4, Math.sin(a) * 2.8);
      car.add(p);
    }
    root.add(car);
  }

  // Distant charming pastel townhouses framing horizon (no empty world edges!)
  const hCols = [0xf2c6b6, 0xebd7a7, 0xb8d4dc, 0xd8c2e0];
  for (let i = -4; i <= 4; i++) {
    const hx = i * 8.2;
    const house = mkBox(6.2, 5.2 + (Math.abs(i) % 2) * 1.4, 4.4, isNight ? 0x1e293b : hCols[Math.abs(i) % 4], hx, 2.6, -24, 0.08);
    const roof = makeToiMesh(new THREE.ConeGeometry(4.6, 2.2, 4), isNight ? 0x0f172a : 0xc86446, {}, { thickness: 0.02 });
    roof.rotation.y = Math.PI / 4;
    roof.position.set(hx, 6.2 + (Math.abs(i) % 2) * 1.4, -24);
    root.add(house, roof);
  }

  // Park wrought-iron streetlamps
  for (const lx of [-4.2, 4.2]) {
    const pole = makeToiMesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 10), 0x262e3d, {}, { thickness: 0.006 });
    pole.position.set(lx, 1.9, -2.2);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshBasicMaterial({ color: isNight ? 0xfff7c2 : 0xfefce8 })
    );
    bulb.position.set(lx, 3.9, -2.2);
    root.add(pole, bulb);
    if (isNight) {
      const lp = new THREE.PointLight(0xffd27d, 2.0, 11.0, 1.4);
      lp.position.set(lx, 3.6, -1.8);
      root.add(lp);
    }
  }

  // Sky dome glow
  const skyGeo = new THREE.SphereGeometry(62, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    color: isNight ? 0x111b36 : 0x8cc8f8,
    side: THREE.BackSide,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.userData.noDepthFX = true;
  root.add(skyDome);

  // Subtle leaves for NaruTOI park punch scene (hidden in daytime serene shots!)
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
