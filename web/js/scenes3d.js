// Cinema Roblox Studio 3D Environments v2.0 (13 Locations):
// Beveled RoundedBoxGeometry furniture, procedural PBR bump maps, potted terracotta plants,
// warm emissive fixtures (UnrealBloomPass), sky backdrops,
// + NEW Ancient Golden City (thanh_pho_co) & Cosmic Sword Planet (hanh_tinh)!
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createCharacter3D, poseCharacter } from "./characters3d.js";
import { Studio3DExtensions } from "./custom_extensions.js";
import { KIT25D } from "./kit25d.js";
import {
  buildPhongBanDo,
  buildNgaTuAgloe,
  buildHauTruong,
  buildBuuDien,
  buildNganHangCo,
  buildCangBien,
  buildNghiVien,
  buildNhaTu,
  buildSieuThiDienMay,
} from "./sets25d_kit.js";

const SCENE_LABELS = {
  vi: {
    board: "TOÁN · KỲ THI CUỐI KỲ\nĐỀ SỐ 01 — 90 PHÚT",
    canteen: "CĂNG TIN TRƯỜNG HỌC",
    mall: "TRUNG TÂM THƯƠNG MẠI\nCITY PLAZA",
    office: "KẾ HOẠCH DỰ ÁN\nQ4 — MỤC TIÊU 100%",
  },
  en: {
    board: "MATH · FINAL EXAM\nTEST 01 — 90 MIN",
    canteen: "SCHOOL CAFETERIA",
    mall: "SHOPPING MALL\nCITY PLAZA",
    office: "PROJECT ROADMAP\nQ4 — GOAL 100%",
  },
  ko: {
    board: "수학 · 기말고사\n시험지 01 — 90분",
    canteen: "학교 급식실",
    mall: "시티 플라자\n쇼핑몰",
    office: "프로젝트 계획\nQ4 — 목표 100%",
  },
  ja: {
    board: "数学・期末テスト\n第1回 — 90分",
    canteen: "学校の食堂",
    mall: "シティプラザ\nショッピングモール",
    office: "プロジェクト計画\nQ4 — 目標 100%",
  },
  zh: {
    board: "数学 · 期末考试\n试卷 01 — 90分钟",
    canteen: "学校食堂",
    mall: "城市广场\n购物中心",
    office: "项目计划\nQ4 — 目标 100%",
  },
};

const FONT_STACK = `"Segoe UI", system-ui, "Malgun Gothic", "Yu Gothic", "Meiryo", "Microsoft YaHei", sans-serif`;
const RBOX = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w * 0.42, h * 0.42, d * 0.42));

function makeLabelTexture(text, bg, fg, w = 512, h = 192, fontSize = 48, border = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  }
  ctx.fillStyle = fg;
  ctx.font = `bold ${fontSize}px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  lines.forEach((ln, idx) => {
    const y = h / 2 + (idx - (lines.length - 1) / 2) * (fontSize * 1.22);
    ctx.fillText(ln, w / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeTileTexture(c1 = "#f1ece2", c2 = "#e6dfd2", grid = 8, w = 512, repeat = 3) {
  const c = document.createElement("canvas");
  c.width = w; c.height = w;
  const ctx = c.getContext("2d");
  const b = document.createElement("canvas");
  b.width = w; b.height = w;
  const bctx = b.getContext("2d");
  bctx.fillStyle = "#c8c8c8";
  bctx.fillRect(0, 0, w, w);

  const step = w / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * step, y * step, step, step);
      // Subtle organic speckle
      ctx.fillStyle = ((x * 7 + y * 13) % 3 === 0) ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)";
      ctx.fillRect(x * step + 4, y * step + 4, step - 8, step - 8);
      ctx.strokeStyle = "rgba(15,23,42,0.10)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x * step, y * step, step, step);

      bctx.strokeStyle = "#303030";
      bctx.lineWidth = 5;
      bctx.strokeRect(x * step, y * step, step, step);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  return { map, bumpMap };
}

function makeWoodTexture(base = "#c79a68", grain = "#b0824f", repeat = 3) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  const b = document.createElement("canvas");
  b.width = 512; b.height = 512;
  const bctx = b.getContext("2d");

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = "#b8b8b8";
  bctx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 8; p++) {
    const py = p * 64;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(0, py, 512, 64);
    ctx.strokeStyle = "rgba(60,34,14,0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(512, py); ctx.stroke();
    bctx.strokeStyle = "#3c3c3c";
    bctx.lineWidth = 4;
    bctx.beginPath(); bctx.moveTo(0, py); bctx.lineTo(512, py); bctx.stroke();
    // Subtle wood streaks
    for (let s = 0; s < 14; s++) {
      ctx.fillStyle = grain;
      ctx.globalAlpha = 0.14;
      ctx.fillRect(((s * 97 + p * 31) % 480), py + ((s * 17) % 58), 64 + (s % 4) * 28, 3);
    }
    ctx.globalAlpha = 1;
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  return { map, bumpMap };
}

function makeSkyTexture(top = "#4f9cf9", mid = "#93ccff", bot = "#f7ead4") {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1.0, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Soft sunlit puffy clouds
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  for (const [cx, cy, rx, ry] of [[95, 165, 78, 28], [130, 152, 48, 32], [355, 130, 88, 30], [395, 118, 52, 34], [240, 240, 105, 24]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePosterTexture(kind = "space") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 320;
  const ctx = c.getContext("2d");
  if (kind === "space") {
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.arc(128, 130, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(128, 130, 88, 22, -0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#e11d48";
    ctx.beginPath(); ctx.arc(68, 230, 24, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = "#dcfce7";
    ctx.fillRect(0, 0, 256, 320);
    for (const [x, y, s] of [[78, 240, 1], [148, 215, 1.2], [190, 250, 0.85]]) {
      ctx.fillStyle = "#166534";
      ctx.beginPath(); ctx.moveTo(x, y - 95 * s); ctx.lineTo(x - 42 * s, y); ctx.lineTo(x + 42 * s, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#78350f"; ctx.fillRect(x - 8, y, 16, 26);
    }
  }
  ctx.strokeStyle = "#1b1442"; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 246, 310);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLockerFrontTexture(color = "#dc2626", borderColor = "#7f1d1d", ventColor = "#450a0a") {
  const c = document.createElement("canvas");
  c.width = 160; c.height = 420;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color; ctx.fillRect(0, 0, 160, 420);
  ctx.strokeStyle = borderColor; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 150, 410);
  ctx.fillStyle = "#f1f5f9"; ctx.fillRect(46, 38, 68, 22);
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3; ctx.strokeRect(46, 38, 68, 22);
  ctx.fillStyle = ventColor;
  for (let i = 0; i < 4; i++) ctx.fillRect(36, 92 + i * 18, 88, 8);
  for (let i = 0; i < 4; i++) ctx.fillRect(36, 312 + i * 18, 88, 8);
  ctx.fillStyle = "#e2e8f0"; ctx.fillRect(116, 190, 18, 56);
  ctx.fillStyle = "#eab308"; ctx.beginPath(); ctx.arc(125, 258, 7, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClock(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.09, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.3 })
  );
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), new THREE.MeshBasicMaterial({ color: 0xfefce8 }));
  face.position.z = 0.05;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.19, 0.02), new THREE.MeshBasicMaterial({ color: 0x111827 }));
  hourHand.geometry.translate(0, 0.08, 0); hourHand.position.z = 0.065;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.27, 0.02), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  minHand.geometry.translate(0, 0.12, 0); minHand.position.z = 0.075;
  g.add(rim, face, hourHand, minHand);
  return { group: g, hourHand, minHand };
}

function makeBox(w, h, d, color, x, y, z, rough = 0.65) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: rough })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeRoundedBox(w, h, d, color, x, y, z, rough = 0.55, r = 0.04, extraMat = {}) {
  const m = new THREE.Mesh(
    RBOX(w, h, d, r),
    new THREE.MeshStandardMaterial({ color, roughness: rough, ...extraMat })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makePottedPlant(x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc25e36, roughness: 0.72 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.42, 18), potMat);
  pot.position.y = 0.21; pot.castShadow = true; pot.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.08, 18), potMat);
  rim.position.y = 0.41; rim.castShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 }));
  soil.position.y = 0.43;
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2f8545, roughness: 0.65 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x46a758, roughness: 0.60 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), i % 2 === 0 ? leafMat1 : leafMat2);
    leaf.scale.set(0.65, 1.55, 0.35);
    leaf.position.set(Math.cos(ang) * 0.14, 0.68 + (i % 2) * 0.08, Math.sin(ang) * 0.14);
    leaf.rotation.set(Math.sin(ang) * 0.45, -ang, -Math.cos(ang) * 0.45);
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.add(pot, rim, soil);
  return g;
}

let SHARED_SHAFT_TEX = null;
function getSunShaftTexture() {
  if (SHARED_SHAFT_TEX) return SHARED_SHAFT_TEX;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const ctx = c.getContext("2d");
  // Soft feathered gradient on ALL 4 edges -> ZERO harsh rectangular clip line!
  const hx = ctx.createLinearGradient(0, 0, 256, 0);
  hx.addColorStop(0.0, "rgba(255,244,196,0)");
  hx.addColorStop(0.35, "rgba(255,244,196,0.28)");
  hx.addColorStop(0.5, "rgba(255,248,214,0.34)");
  hx.addColorStop(0.65, "rgba(255,244,196,0.28)");
  hx.addColorStop(1.0, "rgba(255,244,196,0)");
  ctx.fillStyle = hx;
  ctx.fillRect(0, 0, 256, 512);
  ctx.globalCompositeOperation = "destination-in";
  const vy = ctx.createLinearGradient(0, 0, 0, 512);
  vy.addColorStop(0.0, "rgba(255,255,255,0)");
  vy.addColorStop(0.22, "rgba(255,255,255,1)");
  vy.addColorStop(0.75, "rgba(255,255,255,0.7)");
  vy.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = vy;
  ctx.fillRect(0, 0, 256, 512);
  SHARED_SHAFT_TEX = new THREE.CanvasTexture(c);
  return SHARED_SHAFT_TEX;
}

function addSunShafts(root, positions) {
  const mat = new THREE.MeshBasicMaterial({
    map: getSunShaftTexture(),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const [x, y, z, rz] of positions) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.6), mat);
    plane.position.set(x, y, z);
    plane.rotation.set(0.25, 0.25, rz);
    plane.userData.noDepthFX = true;
    root.add(plane);
  }
}

function addExtraStudent(root, name, roleType, x, z, rotY, pose = "idle", emotion = "binh_thuong") {
  const ex = createCharacter3D(name, roleType);
  ex.root.position.set(x, 0, z);
  ex.root.rotation.y = rotY;
  poseCharacter(ex, { pose, emotion, t: 0, mouthOpen: 0 });
  root.add(ex.root);
  return ex;
}

function buildHanhLang(root) {
  const tile = makeTileTexture("#efe8da", "#e0d5c1", 10, 512, 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.015, roughness: 0.24, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  root.add(makeBox(18, 5.4, 0.25, 0xf3ead8, 0, 2.7, -3.5, 0.82));
  root.add(makeBox(18, 0.18, 0.30, 0xd6cab5, 0, 0.09, -3.42, 0.65)); // baseboard
  root.add(makeBox(0.25, 5.4, 18, 0xf5efe0, -5.6, 2.7, 0, 0.82));
  root.add(makeBox(0.25, 5.4, 18, 0xf5efe0, 5.6, 2.7, 0, 0.82));

  const lockTex = makeLockerFrontTexture("#dc2626");
  const lockMat = new THREE.MeshStandardMaterial({ map: lockTex, roughness: 0.28, metalness: 0.18 });
  const sideMat = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.34, metalness: 0.12 });
  for (let i = -5; i <= 5; i++) {
    const lx = i * 0.92;
    const locker = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 2.55, 0.62),
      [sideMat, sideMat, sideMat, sideMat, lockMat, sideMat]
    );
    locker.position.set(lx, 1.28, -3.05);
    locker.castShadow = true;
    locker.receiveShadow = true;
    root.add(locker);
  }
  root.add(makeRoundedBox(0.88, 0.55, 0.56, 0xd4a373, -0.5, 2.83, -3.05, 0.78, 0.03));
  root.add(makePottedPlant(-4.7, 0, -2.5, 1.05));
  root.add(makePottedPlant(4.7, 0, -2.5, 1.05));

  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), new THREE.MeshBasicMaterial({ map: makePosterTexture("space") }));
  p1.position.set(-2.9, 3.65, -3.36);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), new THREE.MeshBasicMaterial({ map: makePosterTexture("trees") }));
  p2.position.set(2.9, 3.65, -3.36);
  root.add(p1, p2);

  for (const wz of [-1.2, 1.8]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.1), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#5ca9ff", "#b8dcff", "#fff5db") }));
    w.rotation.y = Math.PI / 2;
    w.position.set(-5.45, 2.55, wz);
    root.add(w);
  }
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.38),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: makeLabelTexture("EXIT →", "#16a34a", "#ffffff", 256, 96, 40, false) })
  );
  exitSign.position.set(-4.3, 4.15, -3.35);
  root.add(exitSign);

  addSunShafts(root, [[-1.8, 2.2, -1.6, -0.35], [1.4, 2.2, -1.2, -0.35]]);

  const extras = [
    addExtraStudent(root, "bg1", "ban nu", -3.85, -0.5, 1.15, "idle", "ngac_nhien"),
    addExtraStudent(root, "bg2", "ban nam", -4.45, 1.05, 1.32, "idle", "lo"),
    addExtraStudent(root, "bg3", "an", 3.9, -0.6, -1.25, "hands_on_hips", "cuoi"),
  ];
  const clock = makeClock(0, 4.15, -3.35);
  root.add(clock.group);
  return { clock, extras };
}

function buildLopHoc(root, labels) {
  const wood = makeWoodTexture("#d9b382", "#b98e58", 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.014, roughness: 0.46 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  root.add(makeBox(18, 5.2, 0.25, 0xf8f3e8, 0, 2.6, -4.6, 0.85));
  root.add(makeBox(18, 0.22, 0.30, 0x9c7b56, 0, 0.11, -4.48, 0.65)); // warm wood baseboard
  root.add(makeBox(0.25, 5.2, 14, 0xf2ebdc, -8.9, 2.6, 0, 0.85));
  root.add(makeBox(0.25, 5.2, 14, 0xf2ebdc, 8.9, 2.6, 0, 0.85));

  // Green chalkboard with rounded walnut frame (raised cleanly above characters!)
  const boardTex = makeLabelTexture(labels.board, "#1b4332", "#f8fafc", 768, 256, 42);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.9), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 }));
  board.position.set(0, 2.95, -4.38);
  root.add(board);
  root.add(makeRoundedBox(5.95, 2.18, 0.12, 0x6b4423, 0, 2.95, -4.46, 0.58, 0.04));

  // Pinned notice sheets on chalkboard corners
  const noteMat1 = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.8 });
  const noteMat2 = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.8 });
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  for (const [nx, ny, rotZ, mat] of [[-2.48, 3.50, -0.08, noteMat1], [-2.32, 2.42, 0.06, noteMat2], [2.46, 2.44, -0.05, noteMat1]]) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), mat);
    note.position.set(nx, ny, -4.36);
    note.rotation.z = rotZ;
    const pin = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), pinMat);
    pin.position.set(0, 0.20, 0.01);
    note.add(pin);
    root.add(note);
  }

  // Bank of 6 steel-blue school lockers along the right-back classroom wall
  const blueLockTex = makeLockerFrontTexture("#2b6cb0", "#1e3a5f", "#172554");
  const blueLockMat = new THREE.MeshStandardMaterial({ map: blueLockTex, roughness: 0.34, metalness: 0.16 });
  const blueSideMat = new THREE.MeshStandardMaterial({ color: "#1e4e8c", roughness: 0.38, metalness: 0.12 });
  for (let i = 0; i < 6; i++) {
    const lx = 3.32 + i * 0.64;
    const locker = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 2.38, 0.54),
      [blueSideMat, blueSideMat, blueSideMat, blueSideMat, blueLockMat, blueSideMat]
    );
    locker.position.set(lx, 1.19, -4.16);
    locker.castShadow = true;
    locker.receiveShadow = true;
    root.add(locker);
  }

  // Warm overhead ceiling panel with crisp frame
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xfff9eb, emissive: 0xfff2c6, emissiveIntensity: 0.65, roughness: 0.3 });
  for (const lx of [-2.8, 2.8]) {
    root.add(makeRoundedBox(2.58, 0.11, 0.72, 0x334155, lx, 4.78, -1.2, 0.5, 0.02));
    const pan = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.55), ceilMat);
    pan.position.set(lx, 4.75, -1.2);
    root.add(pan);
  }

  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.40), new THREE.MeshBasicMaterial({ map: makePosterTexture("space") }));
  p1.position.set(-4.35, 2.82, -4.44);
  root.add(p1);
  root.add(makePottedPlant(-4.95, 0, -3.78, 1.15));
  addCornerContactAO(root, 18, 14, -4.46, -8.76, 8.76);

  // Sunny windows with blue sky gradient outside
  for (const wz of [-2.2, 0.8]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.0), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#57a6ff", "#b8e0ff", "#fff7e0") }));
    win.rotation.y = Math.PI / 2;
    win.position.set(-8.74, 2.45, wz);
    root.add(win);
  }
  addSunShafts(root, [[-3.5, 2.1, -1.5, -0.35], [-1.0, 2.1, -0.4, -0.35]]);

  // Beveled student desks & chairs
  const deskPositions = [[-2.6, -1.6], [0, -1.6], [2.6, -1.6], [-2.6, 0.6], [0, 0.6], [2.6, 0.6]];
  for (const [dx, dz] of deskPositions) {
    root.add(makeRoundedBox(1.56, 0.09, 0.80, 0xd8a878, dx, 0.76, dz, 0.45, 0.025));
    for (const [lx, lz] of [[-0.66, -0.30], [0.66, -0.30], [-0.66, 0.30], [0.66, 0.30]]) {
      root.add(makeRoundedBox(0.08, 0.76, 0.08, 0x475569, dx + lx, 0.38, dz + lz, 0.4, 0.015));
    }
    root.add(makeRoundedBox(0.40, 0.03, 0.30, 0xfefce8, dx - 0.25, 0.82, dz, 0.7, 0.01));
    root.add(makeRoundedBox(0.64, 0.07, 0.54, 0x9c6644, dx, 0.44, dz + 0.74, 0.52, 0.025));
  }

  const extras = [
    addExtraStudent(root, "cl1", "ban nam", -2.6, -0.92, Math.PI, "sit", "binh_thuong"),
    addExtraStudent(root, "cl2", "ban nu", 2.6, -0.92, Math.PI, "sit", "cuoi"),
  ];
  const clock = makeClock(4.2, 3.25, -4.42);
  root.add(clock.group);

  // Stateless Teacher Podium + Chalkboard "1 + 1 = 3" swap + Snapping Yellow Pencil (v8.0.0!)
  const mathBoardTex = makeLabelTexture("TOÁN LỚP 10\n1 + 1 = 3  ???", "#1b4332", "#fef08a", 768, 256, 54);
  const podium = makeRoundedBox(1.25, 0.96, 0.68, 0x8b5a2b, -3.55, 0.48, -3.15, 0.55, 0.04);
  root.add(podium);
  const pencilGrp = new THREE.Group();
  pencilGrp.position.set(0.0, 0.85, 0.62);
  const penMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const pHalfL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), penMat);
  pHalfL.rotation.z = Math.PI / 2;
  const pHalfR = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), penMat);
  pHalfR.rotation.z = Math.PI / 2;
  pencilGrp.add(pHalfL, pHalfR);
  pencilGrp.visible = false;
  root.add(pencilGrp);

  const updateState = ({ u, ev }) => {
    const isMath = ev && ev.choreo === "class_math_board";
    board.material.map = isMath ? mathBoardTex : boardTex;
    board.material.needsUpdate = true;
    const isSnap = ev && ev.choreo === "class_snap_pencil";
    pencilGrp.visible = Boolean(isSnap);
    if (isSnap) {
      const k = Math.max(0, Math.min(1, (u - 0.15) / 0.5));
      pHalfL.position.set(-0.12 - k * 0.08, -k * 0.02, 0);
      pHalfL.rotation.z = Math.PI / 2 + k * 0.48;
      pHalfR.position.set(0.12 + k * 0.08, -k * 0.02, 0);
      pHalfR.rotation.z = Math.PI / 2 - k * 0.48;
    }
  };
  return { clock, extras, updateState };
}

// --- TOI Cozy 3/4 Stylized Room Helpers (v3.0.0 — matching irlvsHaVVl4 / Ảnh 2!) ---
function makeWallpaperTexture(baseHex = "#eddcb6", sprigHex = "#d9c291", repeatX = 4, repeatY = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = sprigHex;
  ctx.strokeStyle = sprigHex;
  ctx.lineWidth = 3;
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      const ox = (Math.floor(y / 64) % 2) * 32;
      const sx = (x + ox) % 256;
      ctx.beginPath(); ctx.moveTo(sx, y + 10); ctx.lineTo(sx, y - 10); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx - 6, y - 3, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + 6, y - 6, 6, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function makeWainscotTexture(baseHex = "#76a28e", grooveHex = "#5c8573", repeatX = 6) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(x, 0, 32, 256);
    ctx.fillStyle = grooveHex;
    ctx.fillRect(x, 0, 3, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, 1);
  return tex;
}

function makePlayRugTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 384;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e8eedc";
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = "#8eb89b";
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, 492, 364);
  ctx.fillStyle = "#b8d6b2";
  ctx.beginPath(); ctx.ellipse(120, 290, 95, 58, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2d896";
  ctx.beginPath(); ctx.ellipse(395, 110, 88, 62, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c9dfea";
  ctx.beginPath(); ctx.ellipse(270, 215, 110, 72, 0.08, 0, Math.PI * 2); ctx.fill();
  // Cute painted miniature trees on play rug
  for (const [tx, ty] of [[110, 120], [160, 260], [380, 250]]) {
    ctx.fillStyle = "#8c6239"; ctx.fillRect(tx - 4, ty, 8, 18);
    ctx.fillStyle = "#61986e"; ctx.beginPath(); ctx.arc(tx, ty - 6, 18, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCornerContactAO(root, w = 12, d = 10, backZ = -3.8, leftX = -5.5, rightX = 5.5) {
  const mkGrad = () => {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "rgba(36, 27, 75, 0.30)");
    g.addColorStop(1, "rgba(36, 27, 75, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  };
  const tex = mkGrad();
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const backStrip = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.65), mat);
  backStrip.rotation.x = -Math.PI / 2;
  backStrip.position.set(0, 0.006, backZ + 0.32);
  backStrip.userData.noDepthFX = true;
  root.add(backStrip);

  const leftStrip = new THREE.Mesh(new THREE.PlaneGeometry(d, 0.65), mat);
  leftStrip.rotation.x = -Math.PI / 2;
  leftStrip.rotation.z = -Math.PI / 2;
  leftStrip.position.set(leftX + 0.32, 0.006, 0.2);
  leftStrip.userData.noDepthFX = true;
  root.add(leftStrip);

  const rightStrip = new THREE.Mesh(new THREE.PlaneGeometry(d, 0.65), mat);
  rightStrip.rotation.x = -Math.PI / 2;
  rightStrip.rotation.z = Math.PI / 2;
  rightStrip.position.set(rightX - 0.32, 0.006, 0.2);
  rightStrip.userData.noDepthFX = true;
  root.add(rightStrip);
}

function addFloorSunPatch(root, x = 0.8, z = -0.2, w = 4.2, d = 3.2, rotY = -0.22) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(255, 244, 198, 0.34)";
  ctx.fillRect(10, 10, 236, 236);
  ctx.clearRect(122, 0, 12, 256);
  ctx.clearRect(0, 122, 256, 12);
  const tex = new THREE.CanvasTexture(c);
  const patch = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.rotation.z = rotY;
  patch.position.set(x, 0.012, z);
  patch.userData.noDepthFX = true;
  root.add(patch);
}

function addFramedArt(root, x, y, z, w, h, kind = "family", rotY = 0) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff9ed"; ctx.fillRect(0, 0, 256, 192);
  if (kind === "cat") {
    ctx.fillStyle = "#f2b84b";
    ctx.beginPath(); ctx.arc(128, 108, 44, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(92, 82); ctx.lineTo(100, 44); ctx.lineTo(122, 70); ctx.fill();
    ctx.beginPath(); ctx.moveTo(164, 82); ctx.lineTo(156, 44); ctx.lineTo(134, 70); ctx.fill();
    ctx.fillStyle = "#241b4b";
    ctx.beginPath(); ctx.arc(114, 102, 5, 0, Math.PI * 2); ctx.arc(142, 102, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Stick-figure family drawing matching TOI cozy room wall art!
    ctx.strokeStyle = "#241b4b"; ctx.lineWidth = 5;
    for (const [fx, r, hy] of [[68, 16, 78], [116, 15, 84], [160, 12, 102], [198, 11, 110]]) {
      ctx.beginPath(); ctx.arc(fx, hy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx, hy + r); ctx.lineTo(fx, 152); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx - 12, hy + r + 14); ctx.lineTo(fx + 12, hy + r + 14); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  grp.add(makeRoundedBox(w + 0.10, h + 0.10, 0.05, kind === "cat" ? 0xc06a8a : 0xd9a14a, 0, 0, 0, 0.55, 0.02));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  art.position.z = 0.028;
  grp.add(art);
  root.add(grp);
}

function addOpenHallwayDoor(root, x = 0.25, z = -3.8) {
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.52 });
  // Outer cream doorframe beams
  const l = new THREE.Mesh(RBOX(0.18, 2.72, 0.30, 0.03), frameMat); l.position.set(x - 0.86, 1.36, z + 0.08); l.castShadow = true;
  const r = new THREE.Mesh(RBOX(0.18, 2.72, 0.30, 0.03), frameMat); r.position.set(x + 0.86, 1.36, z + 0.08); r.castShadow = true;
  const t = new THREE.Mesh(RBOX(1.94, 0.20, 0.32, 0.03), frameMat); t.position.set(x, 2.76, z + 0.08); t.castShadow = true;
  root.add(l, r, t);

  // Recessed lit back hallway/kitchenette room behind doorway (z = -3.8 .. -6.5) for real 3D depth!
  const backFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.0), new THREE.MeshStandardMaterial({ color: 0xc2986b, roughness: 0.58 }));
  backFloor.rotation.x = -Math.PI / 2; backFloor.position.set(x, 0.002, z - 1.5); backFloor.receiveShadow = true;
  root.add(backFloor);
  root.add(makeBox(4.4, 3.8, 0.2, 0xe8d9be, x, 1.9, z - 2.95, 0.85));
  root.add(makeBox(4.4, 1.15, 0.18, 0x82b3a4, x, 0.58, z - 2.86, 0.72));
  // Subtle kitchenette shelf & chair inside back room
  root.add(makeRoundedBox(1.5, 0.78, 0.52, 0x99d1c2, x - 0.65, 0.39, z - 2.45, 0.5, 0.03));
  root.add(makeRoundedBox(0.95, 0.07, 0.40, 0xd8a878, x + 0.55, 0.74, z - 2.15, 0.48, 0.02));
  const backLight = new THREE.PointLight(0xfff0cc, 1.25, 6.5);
  backLight.position.set(x, 2.45, z - 1.4);
  root.add(backLight);
}

function addCurtainedPatioWindow(root, sideX = 5.45, z = -1.2, isNight = false) {
  const g = new THREE.Group();
  g.position.set(sideX, 0, z);
  g.rotation.y = sideX > 0 ? -Math.PI / 2 : Math.PI / 2;

  // Outside bright garden sky & lush green stylized foliage!
  const skyTex = isNight
    ? makeSkyTexture("#0f172a", "#1e3a8a", "#3b82f6")
    : makeSkyTexture("#59a8f8", "#bde0fe", "#fff6d8");
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.65), new THREE.MeshBasicMaterial({ map: skyTex }));
  winPane.position.set(0, 1.68, -0.14);
  g.add(winPane);

  if (!isNight) {
    const foliageMat1 = new THREE.MeshStandardMaterial({ color: 0x4ca657, roughness: 0.78 });
    const foliageMat2 = new THREE.MeshStandardMaterial({ color: 0x67bf69, roughness: 0.74 });
    for (const [fx, fy, fr] of [[-0.85, 1.9, 0.68], [0.1, 2.25, 0.76], [0.88, 1.72, 0.62], [0.25, 1.15, 0.58]]) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(fr, 14, 10), fx > 0 ? foliageMat2 : foliageMat1);
      bush.position.set(fx, fy, -0.95);
      g.add(bush);
    }
  }

  // White beveled patio window frame
  const fMat = 0xf8f3e8;
  g.add(makeRoundedBox(3.38, 0.16, 0.24, fMat, 0, 3.04, 0.0, 0.45, 0.03));
  g.add(makeRoundedBox(3.38, 0.14, 0.24, fMat, 0, 0.34, 0.0, 0.45, 0.03));
  g.add(makeRoundedBox(0.16, 2.82, 0.24, fMat, -1.62, 1.68, 0.0, 0.45, 0.03));
  g.add(makeRoundedBox(0.16, 2.82, 0.24, fMat, 1.62, 1.68, 0.0, 0.45, 0.03));

  // Pleated 3D cream curtains + wooden rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.9, 12), new THREE.MeshStandardMaterial({ color: 0x8b5e34, roughness: 0.5 }));
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 3.22, 0.18);
  g.add(rod);
  const curtMat = new THREE.MeshStandardMaterial({ color: 0xeee1c4, roughness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.05, 10), curtMat);
    fold.position.set(-1.72 + i * 0.16, 1.68, 0.18 + (i % 2) * 0.03);
    g.add(fold);
  }
  root.add(g);
}

function buildPhongNgu(root, timeOfDay = "sang") {
  const isNight = timeOfDay === "toi";
  const wood = makeWoodTexture(isNight ? "#9e7552" : "#cf9e6e", isNight ? "#845f3f" : "#b38152", 4);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 11),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.018, roughness: 0.48 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Two-tone cozy TOI bedroom walls (warm cream-peach wallpaper + pastel blue-sage wainscoting + chair rail!)
  const wallTex = makeWallpaperTexture(isNight ? "#4f5f85" : "#f2dfd0", isNight ? "#3f4e73" : "#e0c8b8", 4, 2);
  const wainsTex = makeWainscotTexture(isNight ? "#38516b" : "#7ca8b2", isNight ? "#2a3e54" : "#618b96", 6);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 });
  const wainsMat = new THREE.MeshStandardMaterial({ map: wainsTex, roughness: 0.76 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13, 4.6, 0.24), wallMat);
  backWall.position.set(0, 2.3, -3.8); backWall.receiveShadow = true; root.add(backWall);
  const backWains = new THREE.Mesh(new THREE.BoxGeometry(13, 1.15, 0.27), wainsMat);
  backWains.position.set(0, 0.58, -3.79); backWains.receiveShadow = true; root.add(backWains);
  root.add(makeRoundedBox(13, 0.10, 0.34, 0xf6efe0, 0, 1.17, -3.78, 0.52, 0.02));
  root.add(makeRoundedBox(13, 0.16, 0.34, 0xf6efe0, 0, 0.08, -3.78, 0.55, 0.02));

  // Left & Right side walls for genuine 3/4 corner camera perspective!
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 11), wallMat);
  leftWall.position.set(-5.6, 2.3, 0.4); leftWall.receiveShadow = true; root.add(leftWall);
  const leftWains = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.15, 11), wainsMat);
  leftWains.position.set(-5.59, 0.58, 0.4); root.add(leftWains);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 11), wallMat);
  rightWall.position.set(5.6, 2.3, 0.4); rightWall.receiveShadow = true; root.add(rightWall);
  const rightWains = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.15, 11), wainsMat);
  rightWains.position.set(5.59, 0.58, 0.4); root.add(rightWains);

  // Soft pastel ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshStandardMaterial({ color: isNight ? 0x3b486b : 0xf4ecdc, roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.55, 0.4); root.add(ceil);

  // Corner Ambient Occlusion strips
  addCornerContactAO(root, 12, 10, -3.68, -5.48, 5.48);

  // Right curtained window letting in warm morning sunlight onto oak floor!
  addCurtainedPatioWindow(root, 5.46, -1.0, isNight);
  if (!isNight) {
    addSunShafts(root, [[2.65, 2.2, -1.0, 0.42], [1.4, 2.1, -0.4, 0.42]]);
    addFloorSunPatch(root, 1.65, -0.45, 4.2, 3.0, -0.18);
  }

  // Soft pastel bedside rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.8),
    new THREE.MeshStandardMaterial({ map: makePlayRugTexture(), roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2; rug.position.set(-0.2, 0.008, -0.4); rug.receiveShadow = true;
  root.add(rug);

  // Wall framed art & cozy wall shelf (replacing plain flat poster!)
  addFramedArt(root, -2.5, 2.55, -3.65, 1.15, 0.88, "family");
  addFramedArt(root, -1.1, 2.65, -3.65, 0.72, 0.58, "cat");
  root.add(makeRoundedBox(1.8, 0.08, 0.36, 0xc28f61, 1.9, 2.55, -3.55, 0.52, 0.02));
  root.add(makePottedPlant(2.35, 2.59, -3.55, 0.42));

  // Cozy beveled bed (left corner)
  root.add(makeRoundedBox(2.25, 0.46, 3.05, 0x8d6342, -3.45, 0.23, -1.85, 0.65, 0.06));
  root.add(makeRoundedBox(2.12, 0.28, 2.38, 0x4b8fe8, -3.45, 0.56, -1.52, 0.75, 0.08));
  root.add(makeRoundedBox(1.52, 0.22, 0.62, 0xf8fafc, -3.45, 0.66, -2.95, 0.82, 0.09));

  // Full-length beveled oak standing bedroom mirror (angled cleanly toward hero!)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(1.38, 0, -2.35);
  mirrorGroup.rotation.y = -0.38;
  mirrorGroup.add(makeRoundedBox(0.96, 2.12, 0.10, 0x8b5e34, 0, 1.14, 0, 0.52, 0.04));
  const glassMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x94a3b8 : 0xdcf2ff,
    metalness: 0.48,
    roughness: 0.08,
    emissive: isNight ? 0x1e293b : 0xbae6fd,
    emissiveIntensity: isNight ? 0.10 : 0.22,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.90), glassMat);
  glass.position.set(0, 1.14, 0.056);
  mirrorGroup.add(glass);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  const sh1 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 1.65), shineMat);
  sh1.position.set(-0.14, 1.24, 0.06); sh1.rotation.z = -0.36;
  const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1.20), shineMat);
  sh2.position.set(0.06, 1.10, 0.06); sh2.rotation.z = -0.36;
  mirrorGroup.add(sh1, sh2);
  mirrorGroup.add(makeRoundedBox(0.92, 0.09, 0.54, 0x6f4726, 0, 0.045, -0.05, 0.6, 0.02));
  root.add(mirrorGroup);

  // Study desk + terracotta indoor plant (v8.0.0: splittable desk + duct-tape strips + midnight violet light!)
  const deskIntact = new THREE.Group();
  deskIntact.add(makeRoundedBox(1.85, 0.10, 0.88, 0xc99664, 3.35, 0.78, -2.65, 0.52, 0.03));
  deskIntact.add(makeRoundedBox(0.12, 0.78, 0.78, 0x785032, 2.52, 0.39, -2.65, 0.6, 0.02));
  deskIntact.add(makeRoundedBox(0.12, 0.78, 0.78, 0x785032, 4.18, 0.39, -2.65, 0.6, 0.02));
  const notebook = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.025, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.75 })
  );
  notebook.position.set(3.15, 0.85, -2.58);
  deskIntact.add(notebook);
  root.add(deskIntact);

  const deskCracked = new THREE.Group();
  const halfL = makeRoundedBox(0.92, 0.10, 0.88, 0xc99664, 2.88, 0.72, -2.65, 0.52, 0.03);
  halfL.rotation.z = -0.26;
  const halfR = makeRoundedBox(0.92, 0.10, 0.88, 0xc99664, 3.82, 0.72, -2.65, 0.52, 0.03);
  halfR.rotation.z = 0.26;
  deskCracked.add(halfL, halfR);
  deskCracked.add(makeRoundedBox(0.12, 0.78, 0.78, 0x785032, 2.52, 0.39, -2.65, 0.6, 0.02));
  deskCracked.add(makeRoundedBox(0.12, 0.78, 0.78, 0x785032, 4.18, 0.39, -2.65, 0.6, 0.02));
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.25 });
  const tapeGrp = new THREE.Group();
  for (const tz of [-2.92, -2.65, -2.38]) {
    const tp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.10), tapeMat);
    tp.position.set(3.35, 0.67, tz);
    tapeGrp.add(tp);
  }
  deskCracked.add(tapeGrp);
  deskCracked.visible = false;
  root.add(deskCracked);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.34, 20),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: isNight ? 1.5 : 0.28, roughness: 0.3 })
  );
  lampShade.position.set(3.65, 1.32, -2.65);
  root.add(lampShade);
  root.add(makePottedPlant(4.35, 0, -1.75, 1.15));

  const purpleGlow = new THREE.PointLight(0xa855f7, 0.0, 9.5, 1.4);
  purpleGlow.position.set(0.2, 1.85, -0.35);
  root.add(purpleGlow);

  // Optional water basin (hidden unless beat uses dunk_face / chậu nước)
  const basinGroup = new THREE.Group();
  basinGroup.add(makeRoundedBox(1.18, 0.52, 0.90, 0xb07c4f, 0.2, 0.26, 0.98, 0.6, 0.04));
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.36, 0.28, 24),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.24 })
  );
  basin.position.set(0.2, 0.66, 0.98); basin.castShadow = true;
  basinGroup.add(basin);
  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 24),
    new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.3, roughness: 0.08, transparent: true, opacity: 0.88 })
  );
  waterDisc.rotation.x = -Math.PI / 2; waterDisc.position.set(0.2, 0.79, 0.98);
  basinGroup.add(waterDisc);
  basinGroup.visible = false;
  root.add(basinGroup);

  const clock = makeClock(0.05, 3.05, -3.65);
  root.add(clock.group);

  const updateState = ({ t, ev, idx, events }) => {
    let split = false;
    let taped = false;
    if (ev && events && Array.isArray(events)) {
      for (let i = 0; i <= idx && i < events.length; i++) {
        const pe = events[i];
        if (!pe || pe.sceneIndex !== ev.sceneIndex) continue;
        if (pe.choreo === "bedroom_desk_split") split = true;
        if (pe.choreo === "bedroom_desk_tape") { split = true; taped = true; }
      }
    }
    deskIntact.visible = !split;
    deskCracked.visible = split;
    tapeGrp.visible = taped;

    const isPurple = Boolean(ev && (ev.choreo === "bedroom_midnight_purple" || (ev.sysPanel && ev.sysPanel.theme === "purple")));
    purpleGlow.intensity = isPurple ? 2.6 + Math.sin(t * 4.5) * 0.45 : 0.0;
    if (isPurple) {
      clock.minHand.rotation.z = 0;
      clock.hourHand.rotation.z = 0;
    }
  };
  return { clock, waterDisc, basinGroup, mirrorGroup, basinPos: new THREE.Vector3(0.2, 0.82, 0.98), updateState };
}

function buildCangTin(root, labels) {
  const tile = makeTileTexture("#f8fafc", "#e2e8f0", 10, 512, 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.012, roughness: 0.3 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(18, 5, 0.25, 0xfef3c7, 0, 2.5, -4.8, 0.85));
  root.add(makeRoundedBox(9.8, 1.15, 1.4, 0xf97316, 0, 0.58, -3.8, 0.42, 0.05));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.95), new THREE.MeshBasicMaterial({ map: makeLabelTexture(labels.canteen, "#b91c1c", "#fef08a", 640, 128, 44) }));
  sign.position.set(0, 3.35, -4.64);
  root.add(sign);
  for (const [tx, tz] of [[-3.3, 0.4], [3.3, 0.4], [0, 2.4]]) {
    root.add(makeRoundedBox(2.2, 0.09, 1.0, 0xe7e5e4, tx, 0.78, tz, 0.4, 0.025));
    root.add(makeRoundedBox(2.0, 0.07, 0.42, 0x64748b, tx, 0.44, tz + 0.78, 0.5, 0.02));
    root.add(makeRoundedBox(2.0, 0.07, 0.42, 0x64748b, tx, 0.44, tz - 0.78, 0.5, 0.02));
  }
  root.add(makePottedPlant(-6.0, 0, -3.6, 1.1));
  root.add(makePottedPlant(6.0, 0, -3.6, 1.1));
  const extras = [addExtraStudent(root, "ct1", "an", -3.3, -0.35, 0, "sit", "cuoi")];
  const clock = makeClock(5.8, 3.3, -4.64);
  root.add(clock.group);
  return { clock, extras };
}

function buildSanTruong(root) {
  const tile = makeTileTexture("#cbd5e1", "#bcc8d8", 12, 512, 4);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 26),
    new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.015, roughness: 0.82 })
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  root.add(ground);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(46, 22), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#4f9cf9", "#a3d3ff", "#fef2d4") }));
  sky.position.set(0, 9.5, -12.5);
  root.add(sky);

  // 4-Lane Terracotta 400m Running Track + painted lane numbers (v8.0.0!)
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 5.4),
    new THREE.MeshStandardMaterial({ color: 0xc8553d, roughness: 0.86 })
  );
  track.rotation.x = -Math.PI / 2; track.position.set(0, 0.016, 0.35); track.receiveShadow = true;
  root.add(track);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const lz of [-2.2, -0.95, 0.35, 1.65, 2.9]) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(23.8, 0.08), lineMat);
    ln.rotation.x = -Math.PI / 2; ln.position.set(0, 0.022, lz);
    root.add(ln);
  }
  // Painted white lane numbers 1-4
  [[-1.58, "1"], [-0.30, "2"], [1.00, "3"], [2.28, "4"]].forEach(([nz, numStr]) => {
    const nt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.56),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture(numStr, "rgba(0,0,0,0)", "#f8fafc", 128, 96, 68, false), transparent: true })
    );
    nt.rotation.x = -Math.PI / 2; nt.position.set(-1.6, 0.025, nz);
    root.add(nt);
  });
  // White Finish Line Posts + Outer-Post Pivoting Red Finish Tape Halves
  for (const fz of [-2.15, 2.85]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.65, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    post.position.set(2.35, 0.82, fz); post.castShadow = true; root.add(post);
  }
  const tapePivotL = new THREE.Group();
  tapePivotL.position.set(2.35, 1.08, -2.15);
  const finishTapeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 2.52), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
  finishTapeL.position.set(0, 0, 1.26);
  tapePivotL.add(finishTapeL);
  const tapePivotR = new THREE.Group();
  tapePivotR.position.set(2.35, 1.08, 2.85);
  const finishTapeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 2.52), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
  finishTapeR.position.set(0, 0, -1.26);
  tapePivotR.add(finishTapeR);
  root.add(tapePivotL, tapePivotR);

  // School Gate ("TRƯỜNG THPT") at far left (for Day 2 tripping scene!)
  const gateG = new THREE.Group();
  gateG.position.set(-5.8, 0, -2.5);
  gateG.add(makeRoundedBox(0.55, 3.4, 0.55, 0xfef3c7, -1.6, 1.7, 0, 0.72, 0.04));
  gateG.add(makeRoundedBox(0.55, 3.4, 0.55, 0xfef3c7, 1.6, 1.7, 0, 0.72, 0.04));
  const gateSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.65),
    new THREE.MeshBasicMaterial({ map: makeLabelTexture("TRƯỜNG THPT", "#1e3a8a", "#fde047", 512, 96, 40) })
  );
  gateSign.position.set(0, 3.35, 0.30);
  gateG.add(gateSign);
  root.add(gateG);

  // Grass border + 3-story school building facade + red banner + framed mullion windows
  root.add(makeRoundedBox(34, 0.1, 3.2, 0x22c55e, 0, 0.05, -4.6, 0.92, 0.03));
  root.add(makeRoundedBox(16, 7.6, 2.6, 0xfef3c7, 0.8, 3.8, -7.2, 0.78, 0.06));
  root.add(makeRoundedBox(16.4, 0.40, 3.2, 0xd97706, 0.8, 7.72, -7.2, 0.7, 0.05));
  root.add(makeRoundedBox(12, 0.26, 1.1, 0xe2e8f0, 0.8, 5.2, -5.5, 0.65, 0.04));
  root.add(makeBox(12, 0.6, 0.12, 0x475569, 0.8, 5.6, -5.0, 0.55));
  const peBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 0.72),
    new THREE.MeshBasicMaterial({ map: makeLabelTexture("KIỂM TRA THỂ DỤC 400M", "#dc2626", "#fef08a", 640, 96, 36) })
  );
  peBanner.position.set(0.8, 5.6, -4.92);
  root.add(peBanner);

  const winC = document.createElement("canvas");
  winC.width = 128; winC.height = 128;
  const wctx = winC.getContext("2d");
  const wg = wctx.createLinearGradient(0, 0, 128, 128);
  wg.addColorStop(0, "#60a5fa"); wg.addColorStop(0.55, "#93c5fd"); wg.addColorStop(1, "#3b82f6");
  wctx.fillStyle = wg; wctx.fillRect(0, 0, 128, 128);
  wctx.strokeStyle = "#ffffff"; wctx.lineWidth = 10;
  wctx.strokeRect(5, 5, 118, 118);
  wctx.lineWidth = 6;
  wctx.beginPath(); wctx.moveTo(64, 0); wctx.lineTo(64, 128); wctx.moveTo(0, 64); wctx.lineTo(128, 64); wctx.stroke();
  const winTex = new THREE.CanvasTexture(winC); winTex.colorSpace = THREE.SRGBColorSpace;
  const winMat = new THREE.MeshBasicMaterial({ map: winTex });
  for (let floor = 0; floor < 3; floor++) {
    for (let x = -4.7; x <= 6.3; x += 2.2) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.28), winMat);
      w.position.set(x, 1.5 + floor * 2.3, -5.88);
      root.add(w);
    }
  }
  for (const tx of [-9.4, 9.2]) {
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })).translateX(tx).translateY(1.4).translateZ(-2.9));
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 }));
    c1.position.set(tx, 3.6, -2.9); c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }));
    c2.position.set(tx + 0.6, 4.2, -2.6); c2.castShadow = true;
    root.add(c1, c2);
  }

  // Stateless Interactive Props: Sunken handprint crater, Flying Red Cap, Scattered Books w/ white page edges
  const handCrater = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.48, 14),
    new THREE.MeshStandardMaterial({ color: 0x5c2b1e, roughness: 0.95, side: THREE.DoubleSide })
  );
  handCrater.rotation.x = -Math.PI / 2; handCrater.position.set(-0.35, 0.032, 0.35);
  handCrater.visible = false;
  root.add(handCrater);

  const flyingCap = new THREE.Group();
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }));
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12, 1, false, -0.8, 1.6), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 }));
  capBrim.position.set(0.14, 0.01, 0);
  flyingCap.add(capDome, capBrim);
  flyingCap.visible = false;
  root.add(flyingCap);

  const scatteredBooks = new THREE.Group();
  const bCols = [0x3b82f6, 0xef4444, 0xfacc15, 0x10b981, 0x8b5cf6, 0xf97316];
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
  bCols.forEach((col, i) => {
    const covMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.70 });
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.28), [pageMat, covMat, covMat, covMat, pageMat, pageMat]);
    bk.position.set(-4.2 + i * 0.28, 0.04, 0.25 + (i % 2 === 0 ? 0.30 : -0.22));
    bk.rotation.y = i * 0.75;
    scatteredBooks.add(bk);
  });
  scatteredBooks.visible = false;
  root.add(scatteredBooks);

  const updateState = ({ u, ev }) => {
    const ch = (ev && ev.choreo) || "";
    const isSprint = ch === "pe_supersonic_sprint";
    const isSink = ch === "pe_ground_sink";
    const isTrip = ch === "gate_fake_trip";
    handCrater.visible = isSink;
    scatteredBooks.visible = isTrip;
    if (isTrip) {
      scatteredBooks.children.forEach((bk, i) => {
        const k = Math.min(1, u * 1.4);
        bk.position.y = 0.04 + Math.sin(k * Math.PI) * (0.06 + (i % 3) * 0.04);
        bk.rotation.x = Math.sin(k * Math.PI) * 0.25;
      });
    }
    flyingCap.visible = isSprint;
    if (isSprint) {
      flyingCap.position.set(1.4 + u * 3.8, 1.9 + Math.sin(u * Math.PI) * 1.2, 0.05);
      flyingCap.rotation.set(u * 4.5, u * 6.0, u * 3.2);
      tapePivotL.rotation.y = 1.15 * Math.min(1, u * 2.4);
      tapePivotR.rotation.y = -1.15 * Math.min(1, u * 2.4);
    } else {
      tapePivotL.rotation.y = 0;
      tapePivotR.rotation.y = 0;
    }
  };
  return { clock: null, updateState };
}

function buildMall(root, labels) {
  const tile = makeTileTexture("#f1f5f9", "#e2e8f0", 12, 512, 4);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.008, roughness: 0.16, metalness: 0.16 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(24, 7.2, 0.3, 0xdbeafe, 0, 3.6, -6.2, 0.45));
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.55),
    new THREE.MeshStandardMaterial({ map: makeLabelTexture(labels.mall, "#0f172a", "#38bdf8", 768, 192, 46), emissive: 0x1e3a8a, emissiveIntensity: 0.35 })
  );
  banner.position.set(0, 4.9, -5.98);
  root.add(banner);
  for (const px of [-6.5, -2.8, 2.8, 6.5]) {
    root.add(makeRoundedBox(0.80, 7.2, 0.80, 0xf8fafc, px, 3.6, -4.4, 0.28, 0.06));
  }
  root.add(makeRoundedBox(3.6, 1.12, 1.15, 0x0f766e, 3.8, 0.56, -2.4, 0.42, 0.05));
  root.add(makeRoundedBox(3.75, 0.12, 1.25, 0xf1f5f9, 3.8, 1.16, -2.4, 0.22, 0.03));
  root.add(makePottedPlant(-4.8, 0, -2.6, 1.25));
  root.add(makePottedPlant(5.9, 0, -2.6, 1.25));
  const glassBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.95),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.05 })
  );
  glassBox.position.set(0, 0.48, -0.5);
  glassBox.visible = false;
  root.add(glassBox);
  for (const lx of [-5, 0, 5]) {
    const lightPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfefce8, emissiveIntensity: 1.5 })
    );
    lightPanel.rotation.x = Math.PI / 2; lightPanel.position.set(lx, 6.8, -1.5);
    root.add(lightPanel);
  }
  const clock = makeClock(-4.8, 4.4, -5.98);
  root.add(clock.group);
  return { clock, glassBox };
}

function buildDuongPho(root) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })).rotateX(-Math.PI / 2));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#57a6ff", "#a9d6ff", "#ffecc9") }));
  sky.position.set(0, 9.5, -13);
  root.add(sky);
  root.add(makeRoundedBox(30, 0.18, 5.2, 0xe2e8f0, 0, 0.09, -3.5, 0.8, 0.04));
  for (let x = -4; x <= 4; x += 1.4) {
    root.add(makeBox(0.7, 0.02, 2.8, 0xf8fafc, x, 0.015, 2.2, 0.8));
  }
  const shopColors = [0xf59e0b, 0x3b82f6, 0xec4899, 0x10b981];
  shopColors.forEach((col, idx) => {
    const sx = -7.5 + idx * 5.0;
    root.add(makeRoundedBox(4.4, 5.8, 3.2, col, sx, 2.9, -7.2, 0.62, 0.08));
    root.add(makeBox(3.4, 2.1, 0.12, 0xe0f2fe, sx, 1.5, -5.56, 0.2));
    root.add(makeRoundedBox(4.5, 0.36, 1.1, 0xf8fafc, sx, 2.95, -5.1, 0.45, 0.05));
  });
  return { clock: null };
}

function makeAnh2FrameTex(kind = "portrait") {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = kind === "sailboat" ? "#d9c2e9" : kind === "house" ? "#f4f2de" : "#eed8ba";
  ctx.fillRect(0, 0, 256, 256);
  if (kind === "portrait") {
    // Smiling bald TOI portrait frame (Ảnh 2 left frame!)
    ctx.fillStyle = "#4b7da8";
    ctx.beginPath(); ctx.ellipse(128, 256, 76, 62, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#faf0ea"; ctx.strokeStyle = "#241b4b"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(128, 122, 64, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#241b4b";
    ctx.beginPath(); ctx.ellipse(104, 120, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(152, 120, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(128, 140, 20, 0.15, Math.PI - 0.15); ctx.stroke();
  } else if (kind === "house") {
    // Kid's sun & cozy house drawing (Ảnh 2 center frame!)
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(62, 62, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7cb57e"; ctx.fillRect(0, 188, 256, 68);
    ctx.fillStyle = "#eab308"; ctx.fillRect(88, 126, 88, 72);
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.moveTo(76, 128); ctx.lineTo(132, 82); ctx.lineTo(188, 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#241b4b"; ctx.fillRect(120, 156, 24, 42);
  } else if (kind === "paws") {
    // Cute colorful paw prints & little flowers (Ảnh 2 4th small center-bottom frame!)
    ctx.fillStyle = "#f4efe1"; ctx.fillRect(0, 0, 256, 256);
    const cols = ["#4aa58b", "#e8a84a", "#7f63ad"];
    cols.forEach((col, i) => {
      const px = 64 + i * 64;
      const py = 148 + (i === 1 ? -16 : 6);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(px, py, 20, 17, 0, 0, Math.PI * 2); ctx.fill();
      for (const [ox, oy] of [[-18, -22], [0, -28], [18, -22]]) {
        ctx.beginPath(); ctx.arc(px + ox, py + oy, 7.5, 0, Math.PI * 2); ctx.fill();
      }
    });
  } else {
    // Sunset sailboat painting (Ảnh 2 right frame!)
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

function addWallArtFrame(root, x, y, z, w, h, frameHex, kind) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.add(makeRoundedBox(w + 0.14, h + 0.14, 0.06, frameHex, 0, 0, 0, 0.55, 0.02));
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: makeAnh2FrameTex(kind) })
  );
  art.position.set(0, 0, 0.036);
  grp.add(art);
  root.add(grp);
  return grp;
}

// --- Exact Ảnh 1 TOI Nursery / Kindergarten Mural Room (`nha_tre`) ---
function makeToiNurseryMuralTexture() {
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 512;
  const ctx = c.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, "#ead6ce");
  sky.addColorStop(0.45, "#e7d2ca");
  sky.addColorStop(1, "#dfcac4");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 2048, 512);

  // Peeking soft golden sun & pastel puffy clouds
  ctx.fillStyle = "#e6b85c";
  ctx.beginPath(); ctx.arc(140, 68, 56, 0, Math.PI * 2); ctx.fill();
  const drawCloud = (cx, cy, s) => {
    ctx.fillStyle = "rgba(255,248,244,0.68)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 48 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 28 * s, cy + 8 * s, 32 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 6 * s, 34 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(420, 92, 1.0);
  drawCloud(890, 74, 1.15);
  drawCloud(1520, 88, 1.05);
  drawCloud(1880, 108, 0.85);

  // Layer 1: far pale sage hills
  ctx.fillStyle = "#b5c5af";
  ctx.beginPath(); ctx.moveTo(0, 512);
  for (let x = 0; x <= 2048; x += 32) {
    const y = 218 + Math.sin(x * 0.0048) * 44 + Math.cos(x * 0.0022) * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(2048, 512); ctx.closePath(); ctx.fill();

  // Layer 2: mid sage-green hills
  ctx.fillStyle = "#8aa78e";
  ctx.beginPath(); ctx.moveTo(0, 512);
  for (let x = 0; x <= 2048; x += 32) {
    const y = 286 + Math.sin(x * 0.0062 + 1.4) * 38 + Math.cos(x * 0.0031) * 18;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(2048, 512); ctx.closePath(); ctx.fill();

  // Round pastel lollipop trees along mid ridge
  const drawTree = (tx, ty, r, col) => {
    ctx.strokeStyle = "#8e735b"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tx, ty + r * 1.45); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(tx, ty - 6, r * 0.92, r * 1.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.ellipse(tx - r * 0.25, ty - r * 0.35, r * 0.34, r * 0.42, -0.25, 0, Math.PI * 2); ctx.fill();
  };
  for (const [tx, ty, r, col] of [
    [260, 210, 32, "#7d9c76"], [620, 198, 28, "#88a682"], [980, 206, 34, "#74946e"],
    [1380, 196, 30, "#86a480"], [1680, 208, 36, "#6f8f69"], [1920, 204, 28, "#7e9d77"],
  ]) drawTree(tx, ty, r, col);

  // Layer 3: foreground lush forest-sage meadow band
  ctx.fillStyle = "#698d71";
  ctx.beginPath(); ctx.moveTo(0, 512);
  for (let x = 0; x <= 2048; x += 32) {
    const y = 376 + Math.sin(x * 0.0055 + 2.8) * 24 + Math.cos(x * 0.0028 + 0.6) * 14;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(2048, 512); ctx.closePath(); ctx.fill();

  // Fluffy grazing sheep (white wool puffs + dark snout & legs — Exact Ảnh 1!)
  const drawSheep = (sx, sy, sc = 1.0, flip = 1) => {
    ctx.save(); ctx.translate(sx, sy); ctx.scale(flip * sc, sc);
    ctx.strokeStyle = "#5c4d52"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (const lx of [-18, -8, 10, 20]) {
      ctx.beginPath(); ctx.moveTo(lx, 12); ctx.lineTo(lx, 30); ctx.stroke();
    }
    ctx.fillStyle = "#f4edf0";
    for (const [px, py, pr] of [[-18, 0, 16], [0, -10, 20], [18, 0, 16], [-6, 8, 16], [10, 8, 15]]) {
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#63545b";
    ctx.beginPath(); ctx.ellipse(28, -2, 13, 10, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f4edf0";
    ctx.beginPath(); ctx.arc(31, -4, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  drawSheep(495, 315, 0.96, 1);
  drawSheep(780, 326, 0.90, -1);
  drawSheep(1220, 318, 0.94, 1);
  drawSheep(1560, 330, 0.88, -1);

  // Cute sleeping curled orange foxes with cream tail tip (Exact Ảnh 1!)
  const drawFox = (fx, fy, sc = 1.0, flip = 1) => {
    ctx.save(); ctx.translate(fx, fy); ctx.scale(flip * sc, sc);
    ctx.fillStyle = "#d97a46";
    ctx.beginPath(); ctx.ellipse(0, 8, 42, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-28, -8, 22, 18, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-44, -18); ctx.lineTo(-42, -38); ctx.lineTo(-26, -24); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, -22); ctx.lineTo(-12, -38); ctx.lineTo(-8, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4dfd2";
    ctx.beginPath(); ctx.ellipse(32, 10, 18, 12, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-34, -2, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#523232";
    ctx.beginPath(); ctx.arc(-44, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#523232"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-28, -8, 5, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  };
  drawFox(515, 424, 1.02, 1);
  drawFox(1140, 434, 0.96, -1);
  drawFox(1730, 426, 1.0, 1);

  // Scattered tiny red, yellow & orange wildflowers along foreground meadow
  const flCols = ["#e8a84a", "#d96e62", "#f5d76e", "#f4edf0"];
  for (let i = 0; i < 64; i++) {
    const fx = (i * 33.7 + 19) % 2040;
    const fy = 408 + ((i * 29.3) % 86);
    ctx.fillStyle = flCols[i % flCols.length];
    ctx.beginPath(); ctx.arc(fx, fy, 4.5 + (i % 3) * 1.4, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeOvalRugTexture(rings) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 512);
  for (const r of rings) {
    ctx.beginPath();
    ctx.ellipse(256, 256, r.rx, r.ry, 0, 0, Math.PI * 2);
    if (r.dash) {
      ctx.strokeStyle = r.col; ctx.lineWidth = r.w || 6; ctx.setLineDash([14, 12]); ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.fillStyle = r.col; ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildHangingBackpack(x, y, z, color, accent) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(makeRoundedBox(0.50, 0.56, 0.16, color, 0, -0.28, 0.08, 0.78, 0.07));
  g.add(makeRoundedBox(0.36, 0.24, 0.08, accent, 0, -0.38, 0.17, 0.80, 0.04));
  for (const sx of [-1, 1]) {
    g.add(makeRoundedBox(0.11, 0.34, 0.10, accent, sx * 0.27, -0.28, 0.07, 0.78, 0.04));
  }
  const loop = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7 })
  );
  loop.position.set(0, 0.01, 0.06);
  g.add(loop);
  return g;
}

function buildNhaTre(root) {
  // Exact Ảnh 1 TOI Nursery / Playroom: cream upper wall + rolling hills/sheep/foxes mural + 4 backpacks rack + sage 2-porthole door + layered oval rugs!
  const floorTex = makeWoodTexture("#cfa78c", "#c89f84", 2);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 11),
    new THREE.MeshStandardMaterial({ color: 0xcca68b, map: floorTex.map, roughness: 0.92 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);

  const upperMat = new THREE.MeshStandardMaterial({ color: 0xf2dace, roughness: 0.92 });
  const muralTexBack = makeToiNurseryMuralTexture();
  const muralTexSide = muralTexBack.clone(); muralTexSide.needsUpdate = true; muralTexSide.repeat.set(0.85, 1);
  const muralMatBack = new THREE.MeshStandardMaterial({ map: muralTexBack, roughness: 0.88 });
  const muralMatSide = new THREE.MeshStandardMaterial({ map: muralTexSide, roughness: 0.88 });

  const backUp = new THREE.Mesh(new THREE.BoxGeometry(13, 2.58, 0.24), upperMat);
  backUp.position.set(0, 3.31, -3.8); backUp.castShadow = false; backUp.receiveShadow = true; root.add(backUp);
  const backMural = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 1.98), muralMatBack);
  backMural.position.set(0, 1.03, -3.66); backMural.castShadow = false; backMural.receiveShadow = true; root.add(backMural);
  root.add(makeRoundedBox(13, 0.09, 0.30, 0xb48052, 0, 2.02, -3.74, 0.62, 0.02));
  root.add(makeRoundedBox(13, 0.14, 0.30, 0xb48052, 0, 0.07, -3.74, 0.62, 0.02));

  for (const sx of [-1, 1]) {
    const wx = sx * 5.6;
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.58, 11), upperMat);
    sw.position.set(wx, 3.31, 0.4); sw.castShadow = false; sw.receiveShadow = true; root.add(sw);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 1.98), muralMatSide);
    sm.position.set(wx - sx * 0.14, 1.03, 0.4);
    sm.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    sm.castShadow = false; sm.receiveShadow = true;
    root.add(sm);
    root.add(makeRoundedBox(0.30, 0.09, 11, 0xb48052, wx - sx * 0.05, 2.02, 0.4, 0.62, 0.02));
    root.add(makeRoundedBox(0.30, 0.14, 11, 0xb48052, wx - sx * 0.05, 0.07, 0.4, 0.62, 0.02));
  }

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshStandardMaterial({ color: 0xf6e6de, roughness: 0.92 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.55, 0.4); root.add(ceil);
  addCornerContactAO(root, 12, 10, -3.62, -5.44, 5.44);

  // Sage-teal door with 2 vertical round frosted porthole windows (Exact Ảnh 1!)
  const doorG = new THREE.Group();
  doorG.position.set(1.18, 0, -3.63);
  doorG.add(makeRoundedBox(1.42, 2.48, 0.10, 0xc2956e, 0, 1.24, 0, 0.62, 0.02));
  doorG.add(makeRoundedBox(1.18, 2.38, 0.09, 0x698886, 0, 1.19, 0.025, 0.72, 0.015));
  for (const py of [1.72, 0.74]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0xd4c8c2, roughness: 0.65 }));
    rim.rotation.x = Math.PI / 2; rim.position.set(0, py, 0.068); doorG.add(rim);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), new THREE.MeshStandardMaterial({ color: 0xe6e0de, emissive: 0xfff5f0, emissiveIntensity: 0.14, roughness: 0.25 }));
    glass.position.set(0, py, 0.092); doorG.add(glass);
  }
  doorG.add(makeRoundedBox(0.20, 0.055, 0.06, 0xb48052, -0.44, 1.10, 0.09, 0.55, 0.015));
  root.add(doorG);

  // Wooden coat-peg rail + 4 colorful rounded kid backpacks (all 4 clearly framed!)
  root.add(makeRoundedBox(4.35, 0.12, 0.08, 0xc2956e, -1.68, 1.66, -3.61, 0.62, 0.02));
  const packs = [
    [-3.18, 0xc95b6b, 0xaa4252],
    [-2.02, 0x4f7958, 0x3b5e42],
    [-1.34, 0x5e3e8c, 0x452a6b],
    [-0.42, 0xc9732c, 0xa3591d],
  ];
  for (const [px, col, acc] of packs) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0x9e6f46, roughness: 0.6 }));
    peg.rotation.x = Math.PI / 2; peg.position.set(px, 1.66, -3.53); root.add(peg);
    root.add(buildHangingBackpack(px, 1.66, -3.55, col, acc));
  }

  // Low wooden kindergarten bench underneath backpack rack
  root.add(makeRoundedBox(4.35, 0.09, 0.54, 0xc2956e, -1.68, 0.36, -3.32, 0.65, 0.02));
  for (const lx of [-3.60, -2.35, -1.00, 0.25]) {
    root.add(makeRoundedBox(0.09, 0.36, 0.42, 0x9e6f46, lx, 0.18, -3.32, 0.65, 0.015));
  }

  // Layered pastel oval floor rugs (Exact Ảnh 1!)
  const centerRug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.3),
    new THREE.MeshBasicMaterial({
      map: makeOvalRugTexture([
        { rx: 246, ry: 214, col: "#df9d90" },
        { rx: 222, ry: 192, col: "#f2e5d9" },
        { rx: 198, ry: 170, col: "#9ab5a3" },
        { rx: 174, ry: 148, col: "#f0e3d6" },
        { rx: 156, ry: 132, col: "#9ab5a3", dash: true, w: 5 },
        { rx: 120, ry: 100, col: "#ecc064" },
      ]),
      transparent: true,
    })
  );
  centerRug.rotation.x = -Math.PI / 2; centerRug.position.set(-0.35, 0.010, -0.55); root.add(centerRug);

  const rightRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.7),
    new THREE.MeshBasicMaterial({
      map: makeOvalRugTexture([
        { rx: 244, ry: 205, col: "#8d9aad" },
        { rx: 214, ry: 178, col: "#9ba8ba" },
      ]),
      transparent: true,
    })
  );
  rightRug.rotation.x = -Math.PI / 2; rightRug.position.set(3.25, 0.008, -1.05); root.add(rightRug);

  const leftMat = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.25),
    new THREE.MeshBasicMaterial({ map: makeOvalRugTexture([{ rx: 240, ry: 200, col: "#e4be6e" }]), transparent: true })
  );
  leftMat.rotation.x = -Math.PI / 2; leftMat.position.set(-3.35, 0.009, -1.65); root.add(leftMat);

  return { clock: null };
}

function buildPhongKhach(root) {
  // Cozy TOI Living Room — exact match to reference Ảnh 2 (teal 3-cushion sofa + warm floor lamp + 3 frames + left doorway)!
  const wood = makeWoodTexture("#cf9a62", "#ad7946", 4);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 11),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.018, roughness: 0.44 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);

  const wallTex = makeWallpaperTexture("#ead7b0", "#d3bb8b", 5, 2);
  const wainsTex = makeWainscotTexture("#6f9c88", "#57816f", 7);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86 });
  const wainsMat = new THREE.MeshStandardMaterial({ map: wainsTex, roughness: 0.72 });

  // Split back wall with OPEN doorway on the LEFT (x=-3.25, clear opening [-4.05, -2.45]), flush with zero slit!
  const backL = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.6, 0.24), wallMat);
  backL.position.set(-4.825, 2.3, -3.8); backL.receiveShadow = true; root.add(backL);
  const backR = new THREE.Mesh(new THREE.BoxGeometry(8.17, 4.6, 0.24), wallMat);
  backR.position.set(1.635, 2.3, -3.8); backR.receiveShadow = true; root.add(backR);
  const backTop = new THREE.Mesh(new THREE.BoxGeometry(1.60, 1.94, 0.24), wallMat);
  backTop.position.set(-3.25, 3.63, -3.8); backTop.receiveShadow = true; root.add(backTop);

  // Sage-green lower wainscoting strips (1.16m) + chair rail (1.18m) & baseboard
  const wl = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.16, 0.27), wainsMat); wl.position.set(-4.825, 0.58, -3.79); root.add(wl);
  const wr = new THREE.Mesh(new THREE.BoxGeometry(8.17, 1.16, 0.27), wainsMat); wr.position.set(1.635, 0.58, -3.79); root.add(wr);
  root.add(makeRoundedBox(1.55, 0.09, 0.34, 0xf6efe0, -4.825, 1.18, -3.78, 0.5, 0.02));
  root.add(makeRoundedBox(8.17, 0.09, 0.34, 0xf6efe0, 1.635, 1.18, -3.78, 0.5, 0.02));
  root.add(makeRoundedBox(1.55, 0.16, 0.34, 0xf6efe0, -4.825, 0.08, -3.78, 0.52, 0.02));
  root.add(makeRoundedBox(8.17, 0.16, 0.34, 0xf6efe0, 1.635, 0.08, -3.78, 0.52, 0.02));

  // Side walls for true 3/4 corner room depth
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 11), wallMat); leftW.position.set(-5.6, 2.3, 0.4); root.add(leftW);
  const leftWains = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.16, 11), wainsMat); leftWains.position.set(-5.59, 0.58, 0.4); root.add(leftWains);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 11), wallMat); rightW.position.set(5.6, 2.3, 0.4); root.add(rightW);
  const rightWains = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.16, 11), wainsMat); rightWains.position.set(5.59, 0.58, 0.4); root.add(rightWains);

  // Soft ceiling + corner AO
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.55, 0.4); root.add(ceil);
  addCornerContactAO(root, 12, 10, -3.68, -5.48, 5.48);

  // Open hallway doorway on left revealing lit room behind!
  addOpenHallwayDoor(root, -3.25, -3.8);

  // Tall curtained patio door/window on right wall casting diagonal warm sunlight!
  addCurtainedPatioWindow(root, 5.46, -1.0, false);
  addSunShafts(root, [[2.6, 2.2, -0.8, 0.42], [1.4, 2.0, -0.2, 0.42]]);
  addFloorSunPatch(root, 1.0, 0.52, 4.4, 2.8, -0.20);

  // --- Cozy Beveled 3-Cushion Teal Fabric Sofa (exact Ảnh 2 centerpiece!) ---
  const sofa = new THREE.Group();
  sofa.position.set(0.05, 0, -2.52);
  const tealMain = 0x136a74;
  const tealDark = 0x0d4f57;
  // Tapered oak legs
  for (const [lx, lz] of [[-1.72, 0.46], [1.72, 0.46], [-1.72, -0.46], [1.72, -0.46]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0xa67346, roughness: 0.6 }));
    leg.position.set(lx, 0.12, lz); leg.castShadow = true; sofa.add(leg);
  }
  // Base deck & 3 plush seat cushions (top at y=0.54m, backrest top at y=1.10m!)
  sofa.add(makeRoundedBox(3.75, 0.26, 1.18, tealDark, 0, 0.32, 0, 0.85, 0.06));
  for (const cx of [-1.10, 0.0, 1.10]) {
    sofa.add(makeRoundedBox(1.06, 0.22, 1.02, tealMain, cx, 0.43, 0.08, 0.88, 0.07));
    sofa.add(makeRoundedBox(1.04, 0.68, 0.30, tealMain, cx, 0.76, -0.36, 0.88, 0.08));
  }
  // Rounded sofa armrests with cross-stitched wooden button accents & cute lower-left stitched patch!
  for (const sx of [-1, 1]) {
    sofa.add(makeRoundedBox(0.36, 0.68, 1.16, tealDark, sx * 1.80, 0.54, 0.0, 0.86, 0.09));
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0xc29560, roughness: 0.5 }));
    btn.rotation.x = Math.PI / 2;
    btn.position.set(sx * 1.80, 0.48, 0.59);
    sofa.add(btn);
    // Tiny cross-stitch "x" mark on wooden button
    for (const rotZ of [Math.PI / 4, -Math.PI / 4]) {
      const stMesh = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.01), new THREE.MeshBasicMaterial({ color: 0x5c3c1e }));
      stMesh.position.set(sx * 1.80, 0.48, 0.614);
      stMesh.rotation.z = rotZ;
      sofa.add(stMesh);
    }
  }
  // Cute triangular stitched fabric patch on lower-left front armrest corner (Ảnh 2!)
  const patchGeo = new THREE.BufferGeometry();
  patchGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -1.94, 0.21, 0.585,
    -1.68, 0.21, 0.585,
    -1.81, 0.39, 0.585,
  ], 3));
  patchGeo.computeVertexNormals();
  sofa.add(new THREE.Mesh(patchGeo, new THREE.MeshStandardMaterial({ color: 0xc7a272, roughness: 0.85, side: THREE.DoubleSide })));

  // Cute cream-striped throw pillow on center cushion (Ảnh 2!)
  sofa.add(makeRoundedBox(0.60, 0.50, 0.16, 0xede2d4, 0.02, 0.80, -0.14, 0.92, 0.07));
  for (const py of [0.71, 0.81, 0.91]) {
    sofa.add(makeBox(0.48, 0.032, 0.18, 0x9b5a68, 0.02, py, -0.135, 0.9));
  }
  root.add(sofa);

  // --- Warm Glowing Floor Lamp beside right sofa armrest (Ảnh 2!) ---
  const lampG = new THREE.Group();
  lampG.position.set(2.24, 0, -2.46);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.72, 10), new THREE.MeshStandardMaterial({ color: 0xb07c49, roughness: 0.5 }));
  pole.position.y = 0.86; lampG.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0x8f6237, roughness: 0.55 }));
  base.position.y = 0.03; lampG.add(base);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.42, 0.48, 20, 1, false),
    new THREE.MeshStandardMaterial({ color: 0xfff5cb, emissive: 0xffd166, emissiveIntensity: 0.88, roughness: 0.5 })
  );
  shade.position.y = 1.76; lampG.add(shade);
  const warmHalo = new THREE.PointLight(0xffb85c, 1.45, 6.8, 1.6);
  warmHalo.position.set(0, 1.76, 0.35);
  lampG.add(warmHalo);
  root.add(lampG);

  // Small side accent table at far right
  const sTab = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x4b9aa0, roughness: 0.55 }));
  sTab.position.set(3.25, 0.72, -1.65); root.add(sTab);
  const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.72, 12), new THREE.MeshStandardMaterial({ color: 0x3b7d82, roughness: 0.55 }));
  sLeg.position.set(3.25, 0.36, -1.65); root.add(sLeg);

  // 4 Framed Wall Artworks positioned cleanly above chair rail behind sofa (exact Ảnh 2 composition!)
  addWallArtFrame(root, -1.02, 1.88, -3.65, 0.70, 0.86, 0x9b6639, "portrait");
  addWallArtFrame(root, -0.12, 2.16, -3.65, 0.58, 0.48, 0x5c8b78, "house");
  addWallArtFrame(root, -0.10, 1.62, -3.65, 0.48, 0.38, 0xc2935b, "paws");
  const sailboatFrame = addWallArtFrame(root, 0.94, 1.92, -3.65, 1.10, 0.76, 0xf1ece2, "sailboat");

  // Pastel patterned play-rug in foreground center
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.0),
    new THREE.MeshStandardMaterial({ map: makePlayRugTexture(), roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.15, 0.008, 0.45); rug.receiveShadow = true;
  root.add(rug);

  const blkCols = [0x6e85c2, 0xe8a84a, 0x7cb57e, 0xd96e7d];
  blkCols.forEach((col, bi) => {
    root.add(makeRoundedBox(0.24, 0.24, 0.24, col, 2.46, 0.12 + bi * 0.24, 0.22, 0.48, 0.03));
  });

  // Clean upper-left wall above doorway molding + portrait frame (exact Ảnh 2 composition, no wall clock)

  // --- Ảnh 6 Left-Wall Montessori 3-Cubby Oak Storage Shelf + Floating Upper Shelf ---
  const shelfG = new THREE.Group();
  shelfG.position.set(-4.85, 0, -1.25);
  shelfG.rotation.y = Math.PI / 2;
  const oakHex = 0xc9965c;
  const oakDark = 0xa8753e;
  // Back panel, top/bottom, outer sides, 2 internal dividers (3 cubbies)
  shelfG.add(makeRoundedBox(2.28, 0.88, 0.04, oakDark, 0, 0.44, -0.22, 0.65, 0.01));
  shelfG.add(makeRoundedBox(2.32, 0.06, 0.48, oakHex, 0, 0.88, 0, 0.58, 0.015));
  shelfG.add(makeRoundedBox(2.32, 0.08, 0.48, oakHex, 0, 0.04, 0, 0.58, 0.015));
  for (const sx of [-1.12, -0.37, 0.37, 1.12]) {
    shelfG.add(makeRoundedBox(0.06, 0.82, 0.46, oakHex, sx, 0.45, 0, 0.6, 0.01));
  }
  // Cubby 1: Yellow woven toy basket
  shelfG.add(makeRoundedBox(0.58, 0.44, 0.38, 0xe5b84b, -0.74, 0.30, 0.02, 0.88, 0.04));
  // Cubby 2: Cat-art & House-art storybook boxes (Ảnh 6!)
  shelfG.add(makeRoundedBox(0.28, 0.50, 0.06, 0x9ec09f, -0.17, 0.33, 0.14, 0.55, 0.01));
  const catArt = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.42), new THREE.MeshBasicMaterial({ map: makeAnh2FrameTex("paws") }));
  catArt.position.set(-0.17, 0.33, 0.175); catArt.userData.noDepthFX = true; shelfG.add(catArt);
  shelfG.add(makeRoundedBox(0.28, 0.50, 0.06, 0xf2d0c2, 0.16, 0.33, 0.14, 0.55, 0.01));
  const houseArt = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.42), new THREE.MeshBasicMaterial({ map: makeAnh2FrameTex("house") }));
  houseArt.position.set(0.16, 0.33, 0.175); houseArt.userData.noDepthFX = true; shelfG.add(houseArt);
  // Cubby 3: Mauve woven toy basket + tiny colorful ring inside
  shelfG.add(makeRoundedBox(0.60, 0.42, 0.38, 0xa86b86, 0.74, 0.29, 0.02, 0.88, 0.04));
  const ringToy = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.45 }));
  ringToy.position.set(0.84, 0.53, 0.04); shelfG.add(ringToy);
  const blockToy = makeRoundedBox(0.14, 0.14, 0.14, 0xd95b43, 0.62, 0.53, 0.0, 0.5, 0.02);
  shelfG.add(blockToy);
  // Tiny wooden sailboat resting on top of Montessori shelf
  const boatG = new THREE.Group();
  boatG.position.set(0.32, 0.91, 0.02);
  boatG.add(makeRoundedBox(0.38, 0.09, 0.14, 0x8f5d32, 0, 0.045, 0, 0.6, 0.02));
  const sailGeo = new THREE.ConeGeometry(0.14, 0.30, 3);
  const sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.8 }));
  sail.position.set(-0.04, 0.24, 0); sail.scale.set(1, 1, 0.22); boatG.add(sail);
  const sail2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 3), new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.8 }));
  sail2.position.set(0.08, 0.20, 0); sail2.scale.set(1, 1, 0.22); boatG.add(sail2);
  shelfG.add(boatG);
  // Floating upper shelf with yellow giraffe toy & potted green plant
  shelfG.add(makeRoundedBox(1.55, 0.07, 0.30, oakHex, -0.25, 2.02, -0.09, 0.58, 0.015));
  shelfG.add(makeRoundedBox(0.06, 0.22, 0.22, oakDark, -0.78, 1.88, -0.11, 0.6, 0.01));
  shelfG.add(makeRoundedBox(0.06, 0.22, 0.22, oakDark, 0.28, 1.88, -0.11, 0.6, 0.01));
  // Cute yellow giraffe plush toy
  const girG = new THREE.Group();
  girG.position.set(-0.52, 2.06, -0.06);
  const girMat = new THREE.MeshStandardMaterial({ color: 0xf0be43, roughness: 0.72 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x9b5a25, roughness: 0.8 });
  girG.add(makeRoundedBox(0.16, 0.20, 0.14, 0xf0be43, 0, 0.10, 0, 0.75, 0.04));
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.22, 10), girMat);
  neck.position.set(0, 0.28, 0.01); girG.add(neck);
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), girMat);
  gHead.position.set(0, 0.42, 0.02); girG.add(gHead);
  for (const sx of [-0.04, 0.04]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.06, 6), spotMat);
    h.position.set(sx, 0.50, 0.02); girG.add(h);
  }
  shelfG.add(girG);
  shelfG.add(makePottedPlant(-0.02, 2.06, -0.06, 0.42));
  root.add(shelfG);

  // Stateless Living Room Door-Rip & Shattering Glass Pickle Jar (v8.0.0 — hidden on v7.0.0 sofa shots!)
  const limDoor = makeRoundedBox(1.48, 2.52, 0.14, 0x6b3a1f, -3.25, 1.26, -3.72, 0.62, 0.03);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.25 }));
  knob.position.set(0.55, -0.05, 0.12);
  limDoor.add(knob);
  limDoor.visible = false;
  root.add(limDoor);

  const pickleJar = new THREE.Group();
  const jarBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: 0xcffafe, transparent: true, opacity: 0.58, roughness: 0.12 })
  );
  const pickleIn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.11, 0.24, 12),
    new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.65 })
  );
  pickleJar.add(jarBody, pickleIn);
  pickleJar.position.set(-0.2, 1.08, 0.35);
  pickleJar.visible = false;
  root.add(pickleJar);

  const glassPowder = new THREE.Group();
  const gpMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 18; i++) {
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), gpMat);
    const a = (i / 18) * Math.PI * 2;
    sh.userData = { dx: Math.cos(a), dy: 0.3 + (i % 4) * 0.22, dz: Math.sin(a) };
    glassPowder.add(sh);
  }
  glassPowder.position.set(-0.2, 1.08, 0.35);
  glassPowder.visible = false;
  root.add(glassPowder);

  const updateState = ({ u, ev, idx, events }) => {
    const ch = (ev && ev.choreo) || "";
    const isJar = ch === "living_jar_shatter";
    pickleJar.visible = isJar;
    glassPowder.visible = isJar;
    if (isJar) {
      jarBody.visible = u < 0.28;
      const pk = Math.max(0, Math.min(1, (u - 0.28) / 0.65));
      glassPowder.children.forEach((sh) => {
        sh.position.set(sh.userData.dx * pk * 0.9, sh.userData.dy * pk - pk * pk * 1.1, sh.userData.dz * pk * 0.9);
      });
    }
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
      // Heavy lim-wood door lying flat on clear foreground oak floor + knocked sailboat painting!
      limDoor.position.set(-0.95, 0.08, 0.75);
      limDoor.rotation.set(-Math.PI / 2, 0, 0.32);
    }
    if (sailboatFrame) {
      sailboatFrame.rotation.z = doorRipped ? 0.28 : 0;
    }
  };
  return { clock: null, sofaSeatZ: -1.86, sofaSeatY: 0.0, updateState };
}

function buildVanPhong(root, labels) {
  const tile = makeTileTexture("#e2e8f0", "#cbd5e1", 10, 512, 3);
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.01, roughness: 0.42 })).rotateX(-Math.PI / 2));
  root.add(makeBox(18, 5.0, 0.25, 0xf8fafc, 0, 2.5, -4.5, 0.85));
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshBasicMaterial({ map: makeLabelTexture(labels.office, "#ffffff", "#0f172a", 640, 220, 40) }));
  wb.position.set(0, 2.6, -4.34);
  root.add(wb);
  for (const dx of [-3.2, 3.2]) {
    root.add(makeRoundedBox(2.2, 0.09, 1.0, 0xd6d3d1, dx, 0.78, -1.6, 0.45, 0.025));
    root.add(makeRoundedBox(0.95, 0.62, 0.08, 0x0f172a, dx, 1.25, -1.9, 0.3, 0.02));
  }
  root.add(makePottedPlant(5.2, 0, -3.5, 1.15));
  const clock = makeClock(4.8, 3.2, -4.34);
  root.add(clock.group);
  return { clock };
}

function buildQuanCaPhe(root) {
  const wood = makeWoodTexture("#a87b54", "#8a603b", 3);
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.014, roughness: 0.56 })).rotateX(-Math.PI / 2));
  root.add(makeBox(16, 5.0, 0.25, 0xfef3c7, 0, 2.5, -4.4, 0.85));
  root.add(makeRoundedBox(5.2, 1.15, 1.2, 0x78350f, 0, 0.58, -3.4, 0.55, 0.06));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.85), new THREE.MeshBasicMaterial({ map: makeLabelTexture("COFFEE HOUSE", "#451a03", "#fde68a", 512, 128, 46) }));
  sign.position.set(0, 3.2, -4.24);
  root.add(sign);
  for (const tx of [-2.8, 2.8]) {
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.09, 24), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 })).translateX(tx).translateY(0.76).translateZ(0.2));
  }
  root.add(makePottedPlant(-4.8, 0, -3.2, 1.15));
  root.add(makePottedPlant(4.8, 0, -3.2, 1.15));
  return { clock: null };
}

function buildCongVien(root, timeOfDay = "sang") {
  const isNight = timeOfDay === "toi";
  const grassCol = isNight ? 0x164e3f : 0x4ade80;
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(36, 28), new THREE.MeshStandardMaterial({ color: grassCol, roughness: 0.92 })).rotateX(-Math.PI / 2));
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 24),
    new THREE.MeshBasicMaterial({ map: isNight ? makeSkyTexture("#090d1f", "#172554", "#312e81") : makeSkyTexture("#4f9cf9", "#9ed0ff", "#fef5dd") })
  );
  sky.position.set(0, 10.5, -13.5);
  root.add(sky);

  if (isNight) {
    // Glowing moon + distant residential apartment skyline silhouettes with warm yellow windows!
    const moon = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    moon.position.set(-6.5, 9.2, -12.8);
    root.add(moon);
    const winLitMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    for (let i = -3; i <= 3; i++) {
      const bh = 4.2 + (Math.abs(i * 3) % 3) * 1.4;
      const bld = makeBox(2.8, bh, 1.4, 0x0f172a, i * 3.4, bh / 2, -11.2, 0.9);
      root.add(bld);
      const rowsN = Math.max(2, Math.floor(bh / 1.1));
      for (let wr = 0; wr < rowsN; wr++) {
        for (let wc = -1; wc <= 1; wc++) {
          if ((Math.abs(i * 7 + wr * 3 + wc * 5) % 3) === 0) continue;
          const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), winLitMat);
          wn.position.set(i * 3.4 + wc * 0.72, 1.0 + wr * 0.98, -10.48);
          root.add(wn);
        }
      }
    }
  }

  root.add(makeRoundedBox(5.0, 0.06, 24, isNight ? 0x475569 : 0xe5e7eb, 0, 0.03, 0, 0.82, 0.02));
  root.add(makeRoundedBox(2.4, 0.11, 0.65, 0x92400e, 0, 0.48, -1.8, 0.65, 0.03));
  root.add(makeRoundedBox(2.4, 0.48, 0.11, 0x78350f, 0, 0.84, -2.08, 0.65, 0.03));

  // Warm wrought-iron park streetlamps
  for (const lx of [-4.2, 4.2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));
    pole.position.set(lx, 1.9, -1.8); root.add(pole);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfde047, emissiveIntensity: isNight ? 2.0 : 0.4 })
    );
    bulb.position.set(lx, 3.9, -1.8); root.add(bulb);
    if (isNight) {
      const lp = new THREE.PointLight(0xffd27d, 1.8, 9.5, 1.5);
      lp.position.set(lx, 3.6, -1.4); root.add(lp);
    }
  }

  // Tall 12m sculpted Ancient Tree ("cây cổ thụ") for Bi's leap + Spy Tree Branch Perch for Long!
  const buildAncientTree = (tx, tz, scale = 1.0, trunkH = 6.2) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const barkMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x3b2618 : 0x6b4226, roughness: 0.92 });
    const leafCol1 = isNight ? 0x14532d : 0x16a34a;
    const leafCol2 = isNight ? 0x166534 : 0x22c55e;
    tg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.36 * scale, 0.56 * scale, trunkH, 12), barkMat).translateY(trunkH / 2));
    // Thick horizontal spying branch
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 2.8 * scale, 10), barkMat);
    branch.rotation.z = Math.PI / 2;
    branch.position.set(-1.1 * scale, trunkH * 0.68, 0.2);
    tg.add(branch);
    for (const [ox, oy, oz, r, col] of [[0, trunkH + 0.8, 0, 2.1, leafCol1], [-1.3, trunkH + 0.3, 0.3, 1.5, leafCol2], [1.3, trunkH + 0.5, -0.2, 1.6, leafCol1], [0.2, trunkH + 2.0, 0.1, 1.4, leafCol2]]) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 14, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
      f.position.set(ox * scale, oy, oz * scale); tg.add(f);
    }
    root.add(tg);
    return tg;
  };
  buildAncientTree(-3.4, -3.2, 1.15, 6.2);
  buildAncientTree(3.6, -4.0, 0.95, 5.2);

  // 36 Autumn Dry Leaves scattered on grass (bigger bright gold/amber so radial blast reads cleanly at night!)
  const leavesGrp = new THREE.Group();
  const leafColors = [0xf59e0b, 0xeab308, 0xd97706, 0xfbbf24];
  const leafGeo = new THREE.PlaneGeometry(0.28, 0.17);
  for (let i = 0; i < 36; i++) {
    const lf = new THREE.Mesh(leafGeo, new THREE.MeshStandardMaterial({ color: leafColors[i % 4], side: THREE.DoubleSide, roughness: 0.85 }));
    const a = (i / 36) * Math.PI * 2;
    const r = 0.5 + (i % 5) * 0.45;
    lf.userData = { a, r };
    lf.rotation.x = -Math.PI / 2;
    lf.position.set(Math.cos(a) * r, 0.04, Math.sin(a) * r + 0.25);
    leavesGrp.add(lf);
  }
  root.add(leavesGrp);

  const airRing = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.72, 28),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  airRing.rotation.x = -Math.PI / 2;
  airRing.position.set(0, 0.85, 0.25);
  airRing.visible = false;
  root.add(airRing);

  const updateState = ({ u, ev }) => {
    const isPunch = ev && ev.choreo === "park_air_punch";
    airRing.visible = Boolean(isPunch);
    if (isPunch) {
      const k = Math.max(0, Math.min(1, u * 1.35));
      airRing.scale.setScalar(0.5 + k * 6.5);
      airRing.material.opacity = (1 - k) * 0.72;
      leavesGrp.children.forEach((lf, i) => {
        const rr = lf.userData.r + k * 4.4;
        lf.position.set(Math.cos(lf.userData.a) * rr, 0.04 + Math.sin(k * Math.PI) * (0.4 + (i % 4) * 0.2), Math.sin(lf.userData.a) * rr + 0.25);
        lf.rotation.z = k * 4.5 + i;
      });
    } else {
      leavesGrp.children.forEach((lf) => {
        lf.position.set(Math.cos(lf.userData.a) * lf.userData.r, 0.04, Math.sin(lf.userData.a) * lf.userData.r + 0.25);
        lf.rotation.z = 0;
      });
    }
  };
  return { clock: null, spyPerch: new THREE.Vector3(2.45, 3.55, -3.7), updateState };
}

// --- NEW v8.0.0 Built-in High-School Stadium ("san_van_dong") ---
function buildSanVanDong(root) {
  // Lush striped green stadium turf infield + white chalk lines
  const turfC = document.createElement("canvas");
  turfC.width = 512; turfC.height = 512;
  const tc = turfC.getContext("2d");
  for (let i = 0; i < 8; i++) {
    tc.fillStyle = i % 2 === 0 ? "#2f8f46" : "#287a3b";
    tc.fillRect(0, i * 64, 512, 64);
  }
  tc.strokeStyle = "rgba(255,255,255,0.88)";
  tc.lineWidth = 6;
  tc.strokeRect(18, 18, 476, 476);
  tc.beginPath(); tc.arc(256, 256, 78, 0, Math.PI * 2); tc.stroke();
  const turfTex = new THREE.CanvasTexture(turfC);
  turfTex.colorSpace = THREE.SRGBColorSpace;
  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 24),
    new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.90 })
  );
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true;
  root.add(field);

  // Outer terracotta running track strip along bottom & rear edge
  const trackRear = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.2), new THREE.MeshStandardMaterial({ color: 0xc2543a, roughness: 0.86 }));
  trackRear.rotation.x = -Math.PI / 2; trackRear.position.set(0, 0.014, -4.1);
  root.add(trackRear);

  // Golden afternoon stadium sky dome
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(52, 24), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#3b82f6", "#93c5fd", "#fde68a") }));
  sky.position.set(0, 10.5, -14.8);
  root.add(sky);

  // Helper: Draw TOI Cel-Shaded Crowd Billboard Row (replaces un-outlined Lego blocks!)
  const makeCrowdRowTex = (rowIdx, mood) => {
    const c = document.createElement("canvas");
    c.width = 1280; c.height = 160;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    const shirts = ["#ef4444", "#3b82f6", "#facc15", "#ec4899", "#10b981", "#f97316", "#8b5cf6", "#0ea5e9"];
    const hairs = ["#231955", "#4c2f1f", "#1e293b", "#6b3e26", "#f59e0b", "#374151"];
    const count = 20;
    const step = c.width / count;
    for (let i = 0; i < count; i++) {
      const sx = step * i + step * 0.5;
      if (rowIdx >= 2 && Math.abs(sx - c.width * 0.5) < 175) continue; // gap for Jumbotron truss
      const shirt = shirts[(i * 3 + rowIdx * 5) % shirts.length];
      const hair = hairs[(i * 7 + rowIdx * 3) % hairs.length];
      const yOff = ((i + rowIdx) % 3) * 4;
      const by = 112 + yOff;
      // Arms raised cheering or waving!
      ctx.strokeStyle = "#231955"; ctx.lineWidth = 6; ctx.lineCap = "round";
      if (mood === "cheer" || (mood === "laugh" && i % 2 === 0)) {
        ctx.beginPath(); ctx.moveTo(sx - 20, by); ctx.lineTo(sx - 30, by - 38); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + 20, by); ctx.lineTo(sx + 30, by - 38); ctx.stroke();
      }
      // School shirt torso
      ctx.fillStyle = shirt;
      ctx.beginPath(); ctx.roundRect(sx - 22, by - 8, 44, 62, 12); ctx.fill();
      ctx.strokeStyle = "#231955"; ctx.lineWidth = 4; ctx.stroke();
      // Big TOI chibi porcelain head
      const hy = by - 30;
      ctx.fillStyle = "#fcf3f6";
      ctx.beginPath(); ctx.arc(sx, hy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#231955"; ctx.lineWidth = 4.2; ctx.stroke();
      // Hair cap
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.arc(sx, hy - 3, 24.5, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
      // Simple eyes & mouth expression
      ctx.fillStyle = "#231955";
      if (mood === "laugh") {
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx - 8, hy + 1, 4, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx + 8, hy + 1, 4, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = "#e11d48";
        ctx.beginPath(); ctx.arc(sx, hy + 10, 7, 0, Math.PI); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(sx - 8, hy + 2, 3.2, 0, Math.PI * 2); ctx.arc(sx + 8, hy + 2, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, hy + 8, 5, 0.2, Math.PI - 0.2); ctx.stroke();
      }
      // Mini cheering/laughing banner signs on select spectators
      if (mood === "cheer" && rowIdx === 1 && (i === 4 || i === 15)) {
        ctx.fillStyle = "#fef08a"; ctx.fillRect(sx - 44, hy - 68, 88, 28);
        ctx.strokeStyle = "#231955"; ctx.lineWidth = 3; ctx.strokeRect(sx - 44, hy - 68, 88, 28);
        ctx.fillStyle = "#b91c1c"; ctx.font = "bold 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("SIÊU NHÂN BI!", sx, hy - 50);
      } else if (mood === "laugh" && rowIdx === 1 && (i === 4 || i === 15)) {
        ctx.fillStyle = "#fde68a"; ctx.fillRect(sx - 38, hy - 68, 76, 28);
        ctx.strokeStyle = "#231955"; ctx.lineWidth = 3; ctx.strokeRect(sx - 38, hy - 68, 76, 28);
        ctx.fillStyle = "#1e293b"; ctx.font = "bold 15px Segoe UI, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("HAHAHA!", sx, hy - 48);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  // Tiered 3D Concrete Grandstands + Animated TOI Cel-Shaded Crowd Billboards!
  const crowdRows = [];
  const standGeo = new THREE.BoxGeometry(28, 0.85, 1.35);
  const standMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
  for (let row = 0; row < 4; row++) {
    const sy = 0.42 + row * 0.85;
    const sz = -6.2 - row * 1.25;
    const step = new THREE.Mesh(standGeo, standMat);
    step.position.set(0, sy, sz); step.receiveShadow = true;
    root.add(step);
    const texIdle = makeCrowdRowTex(row, "idle");
    const texCheer = makeCrowdRowTex(row, "cheer");
    const texLaugh = makeCrowdRowTex(row, "laugh");
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 1.65),
      new THREE.MeshBasicMaterial({ map: texIdle, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })
    );
    const baseY = sy + 1.02;
    board.position.set(0, baseY, sz + 0.56);
    board.userData = { baseY, row, texIdle, texCheer, texLaugh, mood: "idle" };
    root.add(board);
    crowdRows.push(board);
  }

  // Stadium Floodlight Towers
  for (const lx of [-11.5, 11.5]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 10.5, 10), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4, roughness: 0.5 }));
    mast.position.set(lx, 5.2, -9.2); root.add(mast);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.35), new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef08a, emissiveIntensity: 1.4 }));
    panel.position.set(lx, 10.4, -9.0); root.add(panel);
  }

  // Colossal Stadium LED Jumbotron Screen (Live replay of Bi jumping in Night Park!)
  const ledC = document.createElement("canvas");
  ledC.width = 640; ledC.height = 360;
  const ledCtx = ledC.getContext("2d");
  const ledTex = new THREE.CanvasTexture(ledC);
  ledTex.colorSpace = THREE.SRGBColorSpace;
  const drawLedIdle = () => {
    ledCtx.fillStyle = "#0f172a"; ledCtx.fillRect(0, 0, 640, 360);
    ledCtx.strokeStyle = "#facc15"; ledCtx.lineWidth = 10; ledCtx.strokeRect(10, 10, 620, 340);
    ledCtx.fillStyle = "#fef08a"; ledCtx.font = `900 44px ${FONT_STACK}`;
    ledCtx.textAlign = "center"; ledCtx.textBaseline = "middle";
    ledCtx.fillText("ĐẠI HỘI VÕ THUẬT", 320, 148);
    ledCtx.fillStyle = "#38bdf8"; ledCtx.font = `700 32px ${FONT_STACK}`;
    ledCtx.fillText("TRỰC TIẾP · 1.000 KHÁN GIẢ", 320, 218);
    ledTex.needsUpdate = true;
  };
  const drawLedParkReplay = (tVal) => {
    ledCtx.fillStyle = "#0b132b"; ledCtx.fillRect(0, 0, 640, 360);
    // Moon + Night park tree silhouette
    ledCtx.fillStyle = "#fef9c3"; ledCtx.beginPath(); ledCtx.arc(110, 74, 34, 0, Math.PI * 2); ledCtx.fill();
    ledCtx.fillStyle = "#166534"; ledCtx.beginPath(); ledCtx.arc(470, 140, 86, 0, Math.PI * 2); ledCtx.fill();
    ledCtx.fillStyle = "#452719"; ledCtx.fillRect(458, 170, 26, 180);
    // Animated tiny glowing NaruTOI jumping up tree canopy!
    const jumpY = 260 - Math.abs(Math.sin(tVal * 3.2)) * 185;
    ledCtx.fillStyle = "#facc15"; ledCtx.beginPath(); ledCtx.arc(310, jumpY - 26, 20, 0, Math.PI * 2); ledCtx.fill();
    ledCtx.fillStyle = "#0e7ce8"; ledCtx.fillRect(294, jumpY - 8, 32, 42);
    ledCtx.fillStyle = "#ef4444"; ledCtx.fillRect(18, 18, 128, 42);
    ledCtx.fillStyle = "#ffffff"; ledCtx.font = `900 22px ${FONT_STACK}`; ledCtx.textAlign = "center";
    ledCtx.fillText("● REC 02:14", 82, 40);
    ledCtx.fillStyle = "#facc15"; ledCtx.font = `800 28px ${FONT_STACK}`;
    ledCtx.fillText("SIÊU NHÂN BI BAY TRONG CÔNG VIÊN!", 320, 328);
    ledTex.needsUpdate = true;
  };
  drawLedIdle();

  const ledFrame = makeRoundedBox(6.8, 3.85, 0.42, 0x1e293b, 0, 5.15, -7.25, 0.4, 0.05);
  const ledScreen = new THREE.Mesh(new THREE.PlaneGeometry(6.35, 3.45), new THREE.MeshBasicMaterial({ map: ledTex }));
  ledScreen.position.set(0, 5.15, -7.02);
  root.add(ledFrame, ledScreen);
  for (const px of [-2.4, 2.4]) {
    root.add(makeBox(0.32, 4.4, 0.32, 0x334155, px, 2.2, -7.32, 0.6));
  }

  // Trackside Black Mud Puddle + Snagged Dry Branch (centered right where Bi lands in duck-boxer trip!)
  const mudPuddle = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 22),
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.25, metalness: 0.12 })
  );
  mudPuddle.rotation.x = -Math.PI / 2; mudPuddle.scale.set(1.35, 0.72, 1.0);
  mudPuddle.position.set(0.25, 0.025, 0.45);
  root.add(mudPuddle);
  const dryBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }));
  dryBranch.rotation.z = 1.25; dryBranch.rotation.y = 0.4;
  dryBranch.position.set(1.15, 0.18, 0.50);
  root.add(dryBranch);

  // Stateless 3D Punch Crater + Flying Turf Clods
  const craterGroup = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.98 }));
  hole.rotation.x = -Math.PI / 2; hole.position.set(-0.2, 0.028, 0.35);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.16, 8, 22), new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.95 }));
  rim.rotation.x = Math.PI / 2; rim.position.set(-0.2, 0.05, 0.35);
  craterGroup.add(hole, rim);
  craterGroup.visible = false;
  root.add(craterGroup);

  // Stateless 3D Golden / Dust Shockwave Ring (VÔ CỰC awakening & 1-finger block!)
  const shockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.95, 32),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.set(0, 0.85, 0.32);
  shockRing.visible = false;
  root.add(shockRing);

  const updateState = ({ t, u, ev }) => {
    const ch = (ev && ev.choreo) || "";
    const stage = (ev && ev.stadiumStage) || "";
    const showVideo = ch === "stadium_led_video" || ch === "stadium_crowd_praise_drain" || stage === "led_replay" || stage === "crater";
    if (showVideo) drawLedParkReplay(t);
    else drawLedIdle();

    const hideCraterCh = new Set([
      "stadium_self_trip_mud_ducks", "stadium_crowd_mock_overload", "stadium_golden_awakening",
      "stadium_god_walk", "stadium_one_finger_block", "stadium_forehead_flick",
      "stadium_fake_bellyache", "stadium_linh_kneel",
    ]);
    const showCrater = !hideCraterCh.has(ch) && (stage === "crater" || ch === "stadium_crater_dodge" || ch === "stadium_sweep_tumble");
    craterGroup.visible = showCrater;

    // Animate 4 tiered TOI Cel-Shaded Crowd Billboards: cheering bounce vs laughing shake!
    const isCheer = ch === "stadium_crowd_praise_drain" || ch === "stadium_led_video";
    const isLaugh = ch === "stadium_crowd_mock_overload";
    const nextMood = isCheer ? "cheer" : isLaugh ? "laugh" : "idle";
    for (let i = 0; i < crowdRows.length; i++) {
      const br = crowdRows[i];
      if (br.userData.mood !== nextMood) {
        br.userData.mood = nextMood;
        br.material.map = nextMood === "cheer" ? br.userData.texCheer : nextMood === "laugh" ? br.userData.texLaugh : br.userData.texIdle;
        br.material.needsUpdate = true;
      }
      if (isCheer) {
        br.position.y = br.userData.baseY + Math.abs(Math.sin(t * 9.5 + i * 1.1)) * 0.24;
        br.position.x = 0;
      } else if (isLaugh) {
        br.position.y = br.userData.baseY + Math.abs(Math.sin(t * 14.0 + i * 0.9)) * 0.12;
        br.position.x = Math.sin(t * 16.0 + i * 1.3) * 0.10;
      } else {
        br.position.y = br.userData.baseY + Math.sin(t * 1.8 + i * 0.8) * 0.03;
        br.position.x = 0;
      }
    }

    const isShock = ch === "stadium_golden_awakening" || ch === "stadium_one_finger_block";
    shockRing.visible = isShock;
    if (isShock) {
      const k = Math.max(0, Math.min(1, u * 1.4));
      shockRing.scale.setScalar(0.6 + k * 7.8);
      shockRing.material.color.setHex(ch === "stadium_golden_awakening" ? 0xfacc15 : 0xfef9c3);
      shockRing.material.opacity = (1 - k) * 0.78;
    }
  };
  return { clock: null, updateState };
}

// NEW Epic Environment 1: Ancient Golden City (Screenshots 2 & 3!)
function buildThanhPhoCo(root) {
  const stone = makeTileTexture("#efe0c4", "#e0cca6", 8, 512, 5);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 28),
    new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.022, roughness: 0.68 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);

  // Raised golden-sandstone terrace stage with steps
  root.add(makeRoundedBox(10.5, 0.42, 4.4, 0xecd3a6, 0, 0.21, -1.6, 0.62, 0.06));
  root.add(makeRoundedBox(10.9, 0.16, 4.7, 0xd8a85f, 0, 0.08, -1.6, 0.55, 0.04));

  // Colossal creamy fluted marble pillar with golden bands (Screenshot 2!)
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xefe6d5, roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdba037, roughness: 0.28, metalness: 0.72 });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.35, 9.5, 28), pillarMat);
  pillar.position.set(0, 4.6, -4.6); pillar.castShadow = true; pillar.receiveShadow = true;
  root.add(pillar);
  for (let i = -3; i <= 3; i++) {
    const flute = new THREE.Mesh(new THREE.BoxGeometry(0.11, 9.2, 0.12), new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.75 }));
    const a = i * 0.26;
    flute.position.set(Math.sin(a) * 1.56, 4.6, -4.6 + Math.cos(a) * 1.56);
    flute.rotation.y = a;
    root.add(flute);
  }
  for (const ry of [1.8, 2.08, 2.36]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.075, 10, 32), goldMat);
    band.rotation.x = Math.PI / 2; band.position.set(0, ry, -4.6);
    root.add(band);
  }

  // Potted terracotta plants on terrace flanks (Screenshot 2!)
  root.add(makePottedPlant(-3.4, 0.42, -1.4, 1.15));
  root.add(makePottedPlant(3.4, 0.42, -1.4, 1.15));

  // Distant multi-tiered sandstone city skyline with teal domes!
  const bMat1 = new THREE.MeshStandardMaterial({ color: 0xd9a76a, roughness: 0.78 });
  const bMat2 = new THREE.MeshStandardMaterial({ color: 0xc99156, roughness: 0.8 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x2f8f83, roughness: 0.38, metalness: 0.25 });
  const towers = [
    [-9.5, -13.5, 3.6, 7.2, 2.8, true],
    [-5.8, -14.2, 3.2, 5.4, 2.6, false],
    [5.8, -14.0, 3.4, 5.8, 2.6, false],
    [9.4, -13.2, 3.8, 7.8, 2.8, true],
    [-12.8, -11.5, 3.4, 6.2, 2.8, true],
    [12.8, -11.5, 3.4, 6.2, 2.8, true],
  ];
  for (const [bx, bz, bw, bh, bd, dome] of towers) {
    const b = new THREE.Mesh(RBOX(bw, bh, bd, 0.08), bx < 0 ? bMat1 : bMat2);
    b.position.set(bx, bh / 2, bz);
    root.add(b);
    // Warm sunlit arched windows
    for (let wy = 1.6; wy < bh - 0.8; wy += 1.55) {
      for (let wx = -0.9; wx <= 0.9; wx += 0.9) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.68), new THREE.MeshBasicMaterial({ color: 0x3b2a1e }));
        win.position.set(bx + wx, wy, bz + bd / 2 + 0.02);
        root.add(win);
      }
    }
    if (dome) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(bw * 0.36, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), domeMat);
      d.position.set(bx, bh - 0.1, bz);
      root.add(d);
    }
  }

  // Bright blue sky backdrop with puffy sunlit clouds
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(54, 28), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#4a98f5", "#a3d3ff", "#f8e9cb") }));
  sky.position.set(0, 11.5, -18.5);
  root.add(sky);

  addSunShafts(root, [[-2.6, 3.2, -2.5, -0.35], [2.4, 3.2, -2.2, -0.32]]);
  return { clock: null, terraceY: 0.42 };
}

function makeEarthTexture() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const ctx = c.getContext("2d");
  // Deep ocean gradient
  const og = ctx.createLinearGradient(0, 0, 0, 512);
  og.addColorStop(0, "#1d4ed8"); og.addColorStop(0.5, "#0284c7"); og.addColorStop(1, "#0369a1");
  ctx.fillStyle = og; ctx.fillRect(0, 0, 1024, 512);
  // Rich detailed green continents + sandy deserts + coastlines
  const blobs = [
    [220, 210, 140, 88, "#16a34a"], [310, 240, 110, 62, "#15803d"],
    [540, 185, 170, 92, "#16a34a"], [660, 245, 120, 74, "#ca8a04"],
    [820, 200, 130, 78, "#15803d"], [460, 320, 145, 72, "#16a34a"],
    [495, 225, 165, 115, "#16a34a"], [585, 260, 95, 68, "#ca8a04"],
  ];
  for (const [bx, by, rx, ry, col] of blobs) {
    ctx.fillStyle = "#fde68a";
    ctx.beginPath(); ctx.ellipse(bx, by, rx + 8, ry + 6, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4ade80";
    ctx.beginPath(); ctx.ellipse(bx - 16, by - 12, rx * 0.42, ry * 0.38, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  // Ocean clouds
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  for (const [cx, cy, rw] of [[150, 140, 95], [420, 175, 115], [700, 160, 88], [520, 290, 125]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rw, 22, -0.15, 0, Math.PI * 2); ctx.fill();
  }
  // Mountain snow streaks
  ctx.fillStyle = "rgba(248,250,252,0.75)";
  for (const [sx, sy, rw] of [[240, 175, 48], [520, 160, 62], [600, 210, 36], [490, 305, 42]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, rw, 14, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpaceNebulaTexture() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#030712"; ctx.fillRect(0, 0, 1024, 1024);
  // Subtle swirling milky nebula cloud
  for (const [nx, ny, r, col] of [
    [320, 300, 320, "rgba(56,189,248,0.14)"],
    [700, 420, 340, "rgba(168,85,247,0.13)"],
    [520, 220, 260, "rgba(226,232,240,0.14)"],
  ]) {
    const g = ctx.createRadialGradient(nx, ny, 20, nx, ny, r);
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 1024);
  }
  // Deep crisp starry field (aspect-corrected round pinpoint stars on 2:1 sphere!)
  for (let i = 0; i < 720; i++) {
    const sx = (i * 197 + (i * i) % 113) % 1024;
    const sy = (i * 353 + (i * 29) % 97) % 1024;
    const sr = (i % 13 === 0) ? 1.8 : (i % 4 === 0 ? 1.15 : 0.75);
    ctx.fillStyle = i % 11 === 0 ? "#bae6fd" : "#f8fafc";
    ctx.globalAlpha = 0.60 + (i % 4) * 0.12;
    ctx.beginPath(); ctx.ellipse(sx, sy, sr * 0.5, sr, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// NEW Epic Environment 2: Cosmic Planet & Giant Glowing Rune Sword (Screenshot 1!)
function buildHanhTinh(root) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(28, 32, 24),
    new THREE.MeshBasicMaterial({ map: makeSpaceNebulaTexture(), side: THREE.BackSide })
  );
  root.add(sky);

  // Richly textured stylized Earth planet at lower half of frame
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 48, 36),
    new THREE.MeshStandardMaterial({ map: makeEarthTexture(), roughness: 0.62, metalness: 0.08 })
  );
  planet.position.set(0, -3.9, -1.6);
  planet.rotation.set(0.28, 0.55, 0.08);
  root.add(planet);

  // Cyan atmospheric glow rim shell
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(4.82, 36, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.BackSide })
  );
  atmo.position.copy(planet.position);
  root.add(atmo);

  // Swirling white cloud vortex right where the giant sword strikes!
  const vortexMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x7dd3fc, emissiveIntensity: 0.18, transparent: true, opacity: 0.74, roughness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95 + i * 0.42, 0.14 - i * 0.015, 10, 32), vortexMat);
    ring.rotation.x = Math.PI / 2 - 0.15;
    ring.position.set(0.1, 0.72 - i * 0.06, -1.35);
    root.add(ring);
  }

  // COLOSSAL GLOWING CYAN RUNE SWORD embedded straight into planet (Screenshot 1!)
  const sword = new THREE.Group();
  sword.position.set(0.1, 1.35, -1.35);
  sword.rotation.z = -0.06;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.26, metalness: 0.86 });
  const glowCyan = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 2.2, roughness: 0.1 });

  const blade = new THREE.Mesh(RBOX(0.95, 3.6, 0.24, 0.08), steelMat);
  blade.position.y = 0.6;
  sword.add(blade);
  for (const rx of [-0.18, 0.18]) {
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.1, 0.28), glowCyan);
    rune.position.set(rx, 0.65, 0);
    sword.add(rune);
  }
  // SYMMETRIC downward-curving crossguard horns (matching Screenshot 1!)
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 12, 24, Math.PI * 1.12), steelMat);
    horn.position.set(s * 0.78, 2.22, 0);
    horn.rotation.z = s < 0 ? 0.52 : -0.52;
    if (s > 0) horn.scale.x = -1;
    const hGlow = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.048, 8, 20, Math.PI * 1.05), glowCyan);
    hGlow.position.set(s * 0.78, 2.22, 0.13);
    hGlow.rotation.z = horn.rotation.z;
    if (s > 0) hGlow.scale.x = -1;
    sword.add(horn, hGlow);
  }
  const coreGem = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), glowCyan);
  coreGem.position.set(0, 2.28, 0.14);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 1.9, 16), new THREE.MeshStandardMaterial({ color: 0x2b201b, roughness: 0.78 }));
  grip.position.y = 3.25;
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), glowCyan);
  pommel.position.y = 4.35;
  sword.add(coreGem, grip, pommel);
  root.add(sword);

  // Secondary divine weapons glowing in pink & gold behind horizon (Screenshot 1!)
  const pinkGlow = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xec4899, emissiveIntensity: 2.2 });
  const scythe = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 10, 28, Math.PI * 0.8), pinkGlow);
  scythe.position.set(-2.3, 0.4, -2.8); scythe.rotation.z = 0.5;
  const goldGlow = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.0 });
  const chakram = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.10, 10, 32, Math.PI), goldGlow);
  chakram.position.set(1.6, 0.2, -3.1); chakram.rotation.z = -0.35;
  root.add(scythe, chakram);

  return { clock: null, planet, sword, cosmic: true };
}

function makeBrickTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e8dfd2"; // white mortar
  ctx.fillRect(0, 0, 512, 256);
  const cols = ["#c47a5b", "#b86d4f", "#ce8667", "#ab6144"];
  const rows = 6, bw = 102, bh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let x = -bw; x < 560; x += bw) {
      ctx.fillStyle = cols[(r * 3 + Math.abs(Math.floor(x / bw))) % cols.length];
      ctx.fillRect(x + off + 4, r * bh + 4, bw - 8, bh - 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeWallCounterDisplay(x, y, z, w = 0.72, h = 0.28, initial = "000 $") {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // Small wooden shelf bracket under display
  const shelf = makeRoundedBox(w + 0.14, 0.06, 0.26, 0x9b6b3e, 0, -h * 0.62, -0.02, 0.6, 0.015);
  group.add(shelf);
  // Dark bezel frame
  const bezel = makeRoundedBox(w, h, 0.09, 0x1e2433, 0, 0, 0, 0.35, 0.02);
  group.add(bezel);

  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 192;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  let lastText = "";

  const drawScreen = (txt) => {
    const s = String(txt || "000 $").trim() || "000 $";
    if (s === lastText) return;
    lastText = s;
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 180);
    ctx.fillStyle = "#f8fafc";
    ctx.font = `900 ${s.length > 8 ? 64 : 84}px "Consolas", "Segoe UI", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s, 256, 102);
    tex.needsUpdate = true;
  };
  drawScreen(initial);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.90, h * 0.78),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.position.z = 0.048;
  group.add(screen);

  return { group, update: drawScreen };
}

function makeVineCluster(root, x, y0, y1, z) {
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2d5e2f, roughness: 0.85 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x3f8241, roughness: 0.72 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x62ab56, roughness: 0.68 });
  const leafLite = new THREE.MeshStandardMaterial({ color: 0x8ed172, roughness: 0.62 });
  const blossomW = new THREE.MeshBasicMaterial({ color: 0xfffdf5 });
  const blossomP = new THREE.MeshBasicMaterial({ color: 0xf9a8d4 });
  const mats = [leafDark, leafMid, leafLite];

  // Thin vertical climbing vine stems
  for (const sx of [-0.12, 0.08]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, y1 - y0, 6), stemMat);
    stem.position.set(x + sx, (y0 + y1) / 2, z + 0.02);
    g.add(stem);
  }

  const steps = 22;
  for (let i = 0; i < steps; i++) {
    const f = i / Math.max(1, steps - 1);
    const vy = y0 + f * (y1 - y0);
    for (let j = 0; j < 5; j++) {
      const a = i * 2.15 + j * 1.25;
      const rad = 0.09 + ((i * 3 + j) % 3) * 0.032;
      const spread = 0.16 + ((i + j * 2) % 4) * 0.09;
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), mats[(i + j) % mats.length]);
      leaf.position.set(x + Math.cos(a) * spread, vy + Math.sin(a * 1.3) * 0.08, z + 0.06 + Math.abs(Math.sin(a)) * 0.14);
      leaf.rotation.set(i * 0.6, j * 0.9, a * 0.3);
      leaf.castShadow = true;
      g.add(leaf);
    }
    if (i % 2 === 0) {
      for (let b = 0; b < 3; b++) {
        const ba = i * 2.7 + b * 2.1;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 6), (i + b) % 3 === 0 ? blossomP : blossomW);
        fl.position.set(x + Math.cos(ba) * 0.30, vy + (b - 1) * 0.07, z + 0.22 + (b % 2) * 0.05);
        g.add(fl);
      }
    }
  }
  root.add(g);
}

// NEW 2.5D Storytime Scene 1: Sunlit Yellow Porch & Open Foyer (matches reference!)
function buildHienNha(root) {
  // Warm sunlit porch cream-stone tile floor
  const porchTile = makeTileTexture("#dedbd2", "#d0cbc0", 8, 512, 3);
  const porchFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9),
    new THREE.MeshStandardMaterial({ map: porchTile.map, bumpMap: porchTile.bumpMap, bumpScale: 0.01, roughness: 0.65 })
  );
  porchFloor.rotation.x = -Math.PI / 2;
  porchFloor.position.set(0, 0, 2.5);
  porchFloor.receiveShadow = true;
  root.add(porchFloor);

  // Welcome doormat in front of doorway
  root.add(makeRoundedBox(1.55, 0.032, 0.92, 0x805e3a, 0.88, 0.016, -0.78, 0.9, 0.015));
  root.add(makeRoundedBox(1.26, 0.036, 0.68, 0x9b744a, 0.88, 0.018, -0.78, 0.9, 0.012));

  // Warm butter-yellow stucco exterior walls + terracotta brick wainscoting
  const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xf4dca0, roughness: 0.82 });
  const brickTex = makeBrickTexture();
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.58 });

  // Left wall (x = -6.5 .. -0.62)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(5.9, 5.4, 0.3), stuccoMat);
  leftWall.position.set(-3.57, 2.7, -1.82); leftWall.receiveShadow = true; root.add(leftWall);
  const leftBrick = new THREE.Mesh(new THREE.BoxGeometry(5.92, 0.78, 0.34), brickMat);
  leftBrick.position.set(-3.57, 0.39, -1.80); leftBrick.receiveShadow = true; root.add(leftBrick);
  root.add(makeRoundedBox(5.96, 0.09, 0.40, 0xf2ede2, -3.57, 0.81, -1.78, 0.65, 0.02));

  // Right exterior wall wing (x = 2.38 .. 6.5)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.4, 0.3), stuccoMat);
  rightWall.position.set(4.48, 2.7, -1.82); rightWall.receiveShadow = true; root.add(rightWall);
  const rightBrick = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.78, 0.34), brickMat);
  rightBrick.position.set(4.48, 0.39, -1.80); root.add(rightBrick);
  root.add(makeRoundedBox(4.26, 0.09, 0.40, 0xf2ede2, 4.48, 0.81, -1.78, 0.65, 0.02));
  // Header above doorway
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.15, 0.32), stuccoMat);
  doorHeader.position.set(0.88, 4.32, -1.82); root.add(doorHeader);

  // Sage-green louvered window shutter on left wall
  const shutterG = new THREE.Group();
  shutterG.position.set(-3.45, 2.38, -1.62);
  shutterG.add(makeRoundedBox(1.12, 1.98, 0.08, 0x7ba98a, 0, 0, 0, 0.65, 0.02));
  for (let sy = -0.80; sy <= 0.80; sy += 0.14) {
    shutterG.add(makeRoundedBox(0.86, 0.055, 0.10, 0x679476, 0, sy, 0.02, 0.68, 0.01));
  }
  shutterG.add(makeRoundedBox(0.14, 0.06, 0.08, 0x2f2538, 0.48, -0.35, 0.05, 0.4, 0.01));
  root.add(shutterG);

  // Warm wooden planter box + lush climbing flowering ivy vine column
  root.add(makeRoundedBox(0.95, 0.74, 0.62, 0xb88248, -1.88, 0.37, -1.26, 0.72, 0.03));
  root.add(makeRoundedBox(1.04, 0.09, 0.70, 0xd19858, -1.88, 0.75, -1.26, 0.65, 0.025));
  makeVineCluster(root, -1.88, 0.92, 3.85, -1.32);

  // Low flowering bush bottom-left
  makeVineCluster(root, -3.72, 0.16, 0.78, -0.78);

  // Wall-mounted digital "$" counter display beside front door (clear of Max's tag!)
  const counterDisp = makeWallCounterDisplay(-0.34, 1.52, -1.56, 0.72, 0.26, "000 $");
  root.add(counterDisp.group);

  // White front doorway trim pillars + open mahogany door
  root.add(makeRoundedBox(0.24, 3.35, 0.38, 0xf8f6f0, -0.62, 1.67, -1.78, 0.5, 0.02));
  root.add(makeRoundedBox(0.24, 3.35, 0.38, 0xf8f6f0, 2.38, 1.67, -1.78, 0.5, 0.02));
  root.add(makeRoundedBox(3.32, 0.24, 0.40, 0xf8f6f0, 0.88, 3.32, -1.78, 0.5, 0.02));
  const openDoor = makeRoundedBox(0.10, 3.16, 1.05, 0xb34c32, -0.46, 1.58, -2.35, 0.55, 0.02);
  root.add(openDoor);

  // --- Deep Sunlit Interior Foyer & Hallway ---
  const foyerTile = makeTileTexture("#dde6e2", "#edf2ef", 6, 512, 2);
  const foyerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.2),
    new THREE.MeshStandardMaterial({ map: foyerTile.map, roughness: 0.28, metalness: 0.06 })
  );
  foyerFloor.rotation.x = -Math.PI / 2;
  foyerFloor.position.set(0.88, 0.004, -3.28);
  foyerFloor.receiveShadow = true;
  root.add(foyerFloor);

  const wood = makeWoodTexture("#c99862", "#ad7c46", 3);
  const hallFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.8),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.012, roughness: 0.42 })
  );
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0.88, 0.003, -7.25);
  hallFloor.receiveShadow = true;
  root.add(hallFloor);

  // Interior cream walls & ceiling
  const intWallMat = new THREE.MeshStandardMaterial({ color: 0xf4eddc, roughness: 0.85 });
  const intL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 8.2), intWallMat);
  intL.position.set(-1.12, 2.1, -5.8); root.add(intL);
  const intR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 8.2), intWallMat);
  intR.position.set(2.88, 2.1, -5.8); root.add(intR);
  const intBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.2, 0.24), intWallMat);
  intBack.position.set(0.88, 2.1, -9.2); root.add(intBack);
  const intCeil = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 8.2), new THREE.MeshStandardMaterial({ color: 0xf8f3e6, roughness: 0.9 }));
  intCeil.position.set(0.88, 4.15, -5.8); root.add(intCeil);

  // Wooden staircase & balustrade ascending on right interior wall
  const railMat = new THREE.MeshStandardMaterial({ color: 0xb68148, roughness: 0.52 });
  for (let s = 0; s < 9; s++) {
    const step = makeRoundedBox(0.95, 0.24, 0.44, 0xb8844c, 2.18, 0.12 + s * 0.24, -2.55 - s * 0.42, 0.55, 0.02);
    root.add(step);
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8), railMat);
    bal.position.set(1.86, 0.72 + s * 0.24, -2.55 - s * 0.42);
    root.add(bal);
  }
  const newel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.38, 12), railMat);
  newel.position.set(1.86, 0.69, -2.32); root.add(newel);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), railMat);
  finial.position.set(1.86, 1.44, -2.32); root.add(finial);
  const handRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 4.3), railMat);
  handRail.position.set(1.86, 2.02, -4.25); handRail.rotation.x = 0.52; root.add(handRail);

  // Sunny back interior window with coral-pink curtains & potted plant
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.85),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture("#9fd8a6", "#cfeec4", "#fef7db") })
  );
  winGlow.position.set(0.72, 2.25, -9.05); root.add(winGlow);
  // White window mullions
  root.add(makeBox(1.82, 0.06, 0.06, 0xf8fafc, 0.72, 2.25, -9.02, 0.5));
  root.add(makeBox(0.06, 1.9, 0.06, 0xf8fafc, 0.72, 2.25, -9.02, 0.5));
  // Soft coral-pink curtains
  const curtMat = new THREE.MeshStandardMaterial({ color: 0xf2b5ab, roughness: 0.78 });
  root.add(makeRoundedBox(0.42, 2.2, 0.14, 0xf2b5ab, -0.25, 2.15, -8.92, 0.8, 0.05));
  root.add(makeRoundedBox(0.42, 2.2, 0.14, 0xf2b5ab, 1.68, 2.15, -8.92, 0.8, 0.05));
  root.add(makePottedPlant(1.38, 0, -7.85, 0.92));

  // Diagonal warm sun-shaft through doorway
  addSunShafts(root, [[0.85, 1.9, -2.5, -0.28]]);
  return { clock: null, updateWallCounter: counterDisp.update };
}

// NEW 2.5D Storytime Scene 2: Sunlit Gym / Motorized Treadmill Room
function buildPhongGym(root) {
  const wood = makeWoodTexture("#d9b98c", "#be9866", 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.012, roughness: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  root.add(makeBox(18, 5.2, 0.25, 0xf1f5f9, 0, 2.6, -4.4, 0.85));
  root.add(makeBox(18, 0.22, 0.30, 0x334155, 0, 0.11, -4.28, 0.5));
  // Large sunny gym window + dark mirror panel
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#57a6ff", "#bae6fd", "#fff5db") }));
  win.position.set(-2.4, 2.65, -4.24); root.add(win);
  const mirror = makeRoundedBox(3.8, 2.5, 0.08, 0xbae6fd, 2.8, 2.15, -4.22, 0.08, 0.03, { metalness: 0.65 });
  root.add(mirror);

  // Motorized 3D Treadmill centered at (0, 0, -0.15)
  const tm = new THREE.Group();
  tm.position.set(0, 0, -0.15);
  tm.add(makeRoundedBox(1.16, 0.18, 2.15, 0x334155, 0, 0.09, 0, 0.45, 0.04));
  tm.add(makeRoundedBox(0.86, 0.06, 1.92, 0x0f172a, 0, 0.19, 0.02, 0.88, 0.015));
  // Upright posts & handrails
  for (const sx of [-0.52, 0.52]) {
    const post = makeRoundedBox(0.11, 1.38, 0.11, 0x475569, sx, 0.82, -0.82, 0.38, 0.025);
    post.rotation.x = 0.16; tm.add(post);
    const rail = makeRoundedBox(0.09, 0.08, 0.92, 0x1e293b, sx, 1.12, -0.34, 0.4, 0.025);
    tm.add(rail);
  }
  const counterDisp = makeWallCounterDisplay(0, 1.56, -0.78, 0.92, 0.36, "000 $");
  counterDisp.group.rotation.x = -0.32;
  tm.add(counterDisp.group);
  root.add(tm);

  // Rubber mat + dumbbell rack + plant
  root.add(makeRoundedBox(2.4, 0.02, 3.0, 0x1e293b, 0, 0.01, -0.15, 0.9, 0.01));
  root.add(makePottedPlant(-4.4, 0, -3.5, 1.1));
  root.add(makeRoundedBox(1.6, 0.72, 0.45, 0x334155, 3.6, 0.36, -3.2, 0.5, 0.03));
  for (let dx = -0.5; dx <= 0.5; dx += 0.5) {
    const db = new THREE.Mesh(
      new THREE.CylinderGeometry(0.10, 0.10, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    db.position.set(3.6 + dx, 0.80, -3.2);
    db.rotation.z = Math.PI / 2;
    root.add(db);
  }
  addSunShafts(root, [[-2.4, 2.2, -2.0, -0.3]]);
  return { clock: null, updateWallCounter: counterDisp.update, treadmillDeckY: 0.22 };
}

// NEW v2.6.0 Scene 1: Monumental Skyscraper Tower Plaza ("toa_thap")
function buildToaThap(root) {
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 34),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture("#4a98f5", "#bae6fd", "#fff5db") })
  );
  sky.position.set(0, 14, -18);
  root.add(sky);

  // Polished granite plaza floor
  const plazaTile = makeTileTexture("#cbd5e1", "#e2e8f0", 10, 512, 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 28),
    new THREE.MeshStandardMaterial({ map: plazaTile.map, roughness: 0.34, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);

  // Wide marble entrance steps
  root.add(makeRoundedBox(10.8, 0.24, 3.8, 0xf1f5f9, 0, 0.12, -2.4, 0.48, 0.03));
  root.add(makeRoundedBox(9.8, 0.24, 3.0, 0xe2e8f0, 0, 0.36, -2.9, 0.48, 0.03));

  // Giant cyan-glass corporate tower matching the notebook tower drawing!
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.16, metalness: 0.55 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.5 });
  const towerCore = new THREE.Mesh(new THREE.BoxGeometry(9.6, 18.0, 4.2), glassMat);
  towerCore.position.set(0, 9.0, -5.8); towerCore.receiveShadow = true; towerCore.castShadow = true;
  root.add(towerCore);
  // Tiered upper spire crown
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.5, 3.4), glassMat);
  tier2.position.set(0, 18.2, -5.8); root.add(tier2);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 4.2, 10), frameMat);
  spire.position.set(0, 23.0, -5.8); root.add(spire);
  // Glass curtain-wall mullions
  for (let mx = -4.2; mx <= 4.2; mx += 1.4) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 18.0, 0.18), frameMat);
    col.position.set(mx, 9.0, -3.65); root.add(col);
  }
  for (let my = 4.6; my <= 17.5; my += 1.65) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.75, 0.12, 0.18), frameMat);
    beam.position.set(0, my, -3.65); root.add(beam);
  }

  // Monumental Grand Lobby Portal Doorway (3.4m wide x 4.6m tall so character looks tiny!)
  const lobbyBack = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 4.4),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  lobbyBack.position.set(0, 2.2, -3.64); root.add(lobbyBack);
  // Warm interior lobby glow
  const lobbyGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 3.9),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.36 })
  );
  lobbyGlow.position.set(0, 2.1, -3.62); root.add(lobbyGlow);
  // Portal bronze/steel pillars + overhanging canopy
  root.add(makeRoundedBox(0.45, 4.9, 0.65, 0x334155, -1.92, 2.45, -3.45, 0.35, 0.04));
  root.add(makeRoundedBox(0.45, 4.9, 0.65, 0x334155, 1.92, 2.45, -3.45, 0.35, 0.04));
  root.add(makeRoundedBox(5.2, 0.48, 1.6, 0x0f172a, 0, 4.85, -3.0, 0.35, 0.05));
  root.add(makeRoundedBox(4.8, 0.12, 1.3, 0x38bdf8, 0, 4.58, -2.95, 0.25, 0.02));

  // Flanking potted plaza trees
  root.add(makePottedPlant(-3.8, 0.18, -1.8, 1.25));
  root.add(makePottedPlant(3.8, 0.18, -1.8, 1.25));
  addSunShafts(root, [[-2.8, 4.0, -2.0, -0.32], [2.8, 4.0, -2.0, -0.28]]);
  return { clock: null, terraceY: 0 };
}

// NEW v2.6.0 Scene 2: Dark Coastal Lighthouse ("hai_dang") with dynamic lamp ignition!
function buildHaiDang(root) {
  // Deep night sky backdrop
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 30),
    new THREE.MeshBasicMaterial({ map: makeSpaceNebulaTexture() })
  );
  sky.position.set(0, 10, -18); root.add(sky);

  // Dark ocean water plane below cliff
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 32),
    new THREE.MeshStandardMaterial({ color: 0x0a1e38, roughness: 0.22, metalness: 0.65 })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.55, -8.5);
  root.add(ocean);

  // Subtle moonlight wave glints
  const glintMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.26 });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(1.4 + (i % 3) * 0.7, 0.04, 0.12), glintMat);
    g.position.set(((i * 3.1) % 14) - 7, -0.51, -3.5 - i * 1.1);
    root.add(g);
  }

  // Round stone lighthouse lantern-room platform
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.6, 0.6, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  deck.position.set(0, -0.3, 0); deck.receiveShadow = true; root.add(deck);
  // White/red railing posts
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 });
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 0.15 + (i / 9) * Math.PI * 0.7;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), railMat);
    p.position.set(Math.cos(a) * 3.85, 0.55, -Math.sin(a) * 3.4);
    root.add(p);
  }
  // Curved arched lighthouse stone wall behind lantern
  const backTower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.9, 3.9, 4.8, 24, 1, true, Math.PI * 0.68, Math.PI * 0.64),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, side: THREE.DoubleSide })
  );
  backTower.position.set(0, 2.3, -0.2); root.add(backTower);

  // Central Brass Oil Lamp Pedestal (right beside protagonist!)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0.85, 0, -0.35);
  lampGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.92, 16), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.45 })));
  lampGroup.children[0].position.y = 0.46;
  const brass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.82 });
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.14, 16), brass);
  baseRing.position.y = 0.98; lampGroup.add(baseRing);
  const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.24, 16), brass);
  topCap.position.y = 1.66; lampGroup.add(topCap);

  // Glass lantern cylinder & switchable flame + volumetric searchlight beam!
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0x334155, emissive: 0xffc83d, emissiveIntensity: 0.0, roughness: 0.18, transparent: true, opacity: 0.88,
  });
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.52, 16), bulbMat);
  bulb.position.y = 1.30; lampGroup.add(bulb);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff3a1, transparent: true, opacity: 0.0 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), flameMat);
  flame.scale.set(0.8, 1.45, 0.8); flame.position.y = 1.28; lampGroup.add(flame);

  const beamGeo = new THREE.ConeGeometry(1.15, 7.5, 24, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(3.75, 0, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0.18, 1.32, -0.15);
  beam.rotation.y = 0.06;
  lampGroup.add(beam);
  beam.userData.noDepthFX = true;

  const lampPoint = new THREE.PointLight(0xffcf6e, 0.0, 10);
  lampPoint.position.set(0, 1.35, 0.45);
  lampGroup.add(lampPoint);
  root.add(lampGroup);

  const updateLampLit = (lit, power = 1.0) => {
    const p = lit ? Math.max(0, Math.min(1, power)) : 0;
    bulbMat.emissiveIntensity = p * 2.2;
    bulbMat.color.setHex(p > 0.1 ? 0xfff6c7 : 0x334155);
    flameMat.opacity = p * 0.96;
    beamMat.opacity = p * 0.24;
    lampPoint.intensity = p * 4.2;
  };
  return { clock: null, updateLampLit, terraceY: 0 };
}

// NEW v2.6.0 Scene 3: Racing Circuit & Checkered Finish Arch ("duong_dua")
function buildDuongDua(root) {
  // Bright green infield grass
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 34),
    new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.9 })
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; root.add(grass);

  // Dark asphalt straightaway & sweeping final curve
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const straight = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.4), roadMat);
  straight.rotation.x = -Math.PI / 2; straight.position.set(0, 0.015, -0.4); straight.receiveShadow = true;
  root.add(straight);

  // Red & white alternating racing kerbs on both track edges
  for (let i = -11; i <= 11; i++) {
    const col = Math.abs(i) % 2 === 0 ? 0xef4444 : 0xf8fafc;
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 });
    const kTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.42), m);
    kTop.position.set(i, 0.03, -3.15);
    const kBot = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.42), m);
    kBot.position.set(i, 0.03, 2.35);
    root.add(kTop, kBot);
  }
  // Dashed white lane divider
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let x = -10; x <= 10; x += 2.2) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.16), dashMat);
    d.rotation.x = -Math.PI / 2; d.position.set(x, 0.025, -0.4); root.add(d);
  }

  // Checkered FINISH line painted on asphalt at x = 2.6
  const chkC = document.createElement("canvas");
  chkC.width = 64; chkC.height = 256;
  const cx = chkC.getContext("2d");
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 4; c++) {
      cx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#0f172a";
      cx.fillRect(c * 16, r * 16, 16, 16);
    }
  }
  const chkTex = new THREE.CanvasTexture(chkC);
  chkTex.colorSpace = THREE.SRGBColorSpace;
  const finishLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 5.2),
    new THREE.MeshBasicMaterial({ map: chkTex })
  );
  finishLine.rotation.x = -Math.PI / 2; finishLine.position.set(2.6, 0.03, -0.4); root.add(finishLine);

  // Overhead FINISH gantry arch (legs at sides; top beam pushed high & excluded from top-down obstacle!)
  root.add(makeRoundedBox(0.32, 3.8, 0.32, 0xe2e8f0, 2.6, 1.9, -3.55, 0.4, 0.04));
  root.add(makeRoundedBox(0.32, 3.8, 0.32, 0xe2e8f0, 2.6, 1.9, 2.75, 0.4, 0.04));
  const banner = makeRoundedBox(0.42, 0.55, 6.7, 0x0f172a, 2.6, 3.65, -0.4, 0.4, 0.03);
  banner.userData.noTopDown = true;
  root.add(banner);
  // Subtle grandstand & clouds behind
  root.add(makeRoundedBox(10.0, 1.4, 2.2, 0xd6d3d1, -1.5, 0.7, -5.8, 0.7, 0.06));
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 24),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture("#4a98f5", "#bae6fd", "#fef3c7") })
  );
  sky.position.set(0, 10, -14); root.add(sky);
  return { clock: null, terraceY: 0 };
}

// NEW v2.6.0 Scene 4: Caribbean Pirate Ship Deck ("boong_tau")
function buildBoongTau(root) {
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 30),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture("#2b6cb0", "#90cdf4", "#fbd38d") })
  );
  sky.position.set(0, 11, -18); root.add(sky);

  // Rolling turquoise ocean surrounding deck
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.25, metalness: 0.35 })
  );
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.7, -6); root.add(sea);

  // Wooden ship deck planks
  const wood = makeWoodTexture("#9e6b3f", "#7a4e2a", 4);
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.9, 6.4),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.015, roughness: 0.72 })
  );
  deck.position.set(0, -0.45, -0.2); deck.receiveShadow = true; root.add(deck);

  // Wooden gunwale railing at back & sides
  root.add(makeRoundedBox(11.6, 0.85, 0.28, 0x6b4226, 0, 0.42, -3.25, 0.75, 0.04));
  root.add(makeRoundedBox(11.8, 0.14, 0.36, 0x925f36, 0, 0.88, -3.25, 0.65, 0.03));
  for (let rx = -5.2; rx <= 5.2; rx += 1.3) {
    root.add(makeRoundedBox(0.18, 0.9, 0.18, 0x5c361d, rx, 0.44, -3.15, 0.7, 0.02));
  }

  // Tall wooden mast + billowing cream sail
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 9.5, 14),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 })
  );
  mast.position.set(-0.2, 4.4, -2.55); mast.castShadow = true; root.add(mast);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.4, 10), new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.7 }));
  yard.rotation.z = Math.PI / 2; yard.position.set(-0.2, 6.2, -2.45); root.add(yard);
  const sailGeo = new THREE.PlaneGeometry(5.6, 3.6, 8, 6);
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const sy = sp.getY(i);
    sp.setZ(i, Math.cos((sy / 3.6) * Math.PI) * 0.48);
  }
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ color: 0xf8f3e6, roughness: 0.9, side: THREE.DoubleSide }));
  sail.position.set(-0.2, 4.35, -2.2); root.add(sail);

  // Two dark deck net-launcher cannons on rear deck
  for (const cx of [-3.4, 3.2]) {
    const base = makeRoundedBox(0.75, 0.42, 0.95, 0x452a17, cx, 0.21, -2.15, 0.7, 0.04);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 1.05, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 }));
    barrel.rotation.x = Math.PI / 2 - 0.18;
    barrel.position.set(cx, 0.56, -2.45);
    root.add(base, barrel);
  }
  return { clock: null, terraceY: 0 };
}

export const SCENE_HELPERS = {
  K: KIT25D,
  makeBox,
  makeRoundedBox,
  makeWoodTexture,
  makeTileTexture,
  makeSkyTexture,
  makeLabelTexture,
  makePosterTexture,
  makeLockerFrontTexture,
  makePottedPlant,
  makeClock,
  addSunShafts,
};

// Blender-style Freestyle 2.0px toon outline edges (#2a204f) on simple architectural/prop meshes
export function applyFreestyleToonEdges(envGroup, enabled = true) {
  if (!envGroup) return;
  envGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const ud = obj.userData || {};
    if (ud.noDepthFX || ud.isFreestyleLine || ud.noEdges) return;
    let line = obj.children.find((ch) => ch.userData && ch.userData.isFreestyleLine);
    if (!enabled) {
      if (line) line.visible = false;
      return;
    }
    if (line) {
      line.visible = true;
      return;
    }
    const gType = obj.geometry.type || "";
    const isSimple = gType === "BoxGeometry" || gType === "RoundedBoxGeometry" || gType === "CylinderGeometry" || gType === "ExtrudeGeometry";
    if (!isSimple) return;
    const pos = obj.geometry.attributes && obj.geometry.attributes.position;
    if (!pos || pos.count > 2400) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat || mat.transparent || mat.isMeshBasicMaterial) return;
    // Skip huge sky/wall planes
    if (gType === "BoxGeometry") {
      obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      if (bb) {
        const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
        if (Math.max(sx, sy, sz) > 16) return;
      }
    }
    try {
      const eGeo = new THREE.EdgesGeometry(obj.geometry, 28);
      const eMat = new THREE.LineBasicMaterial({ color: 0x241b4b, transparent: true, opacity: 0.34 });
      line = new THREE.LineSegments(eGeo, eMat);
      line.userData = { isFreestyleLine: true, noDepthFX: true };
      obj.add(line);
    } catch (_) {}
  });
}

export function buildEnvironment3D(locationKey, timeOfDay = "sang", lang = "vi") {
  const root = new THREE.Group();
  const labels = SCENE_LABELS[lang] || SCENE_LABELS.vi;
  let extra = { clock: null };
  let customSky = null;

  // Built-in @engine/kit 2.5D & cinema rooms ALWAYS take priority over dynamic custom extensions!
  if (locationKey === "san_van_dong") extra = buildSanVanDong(root, timeOfDay);
  else if (locationKey === "phong_ban_do") extra = buildPhongBanDo(root);
  else if (locationKey === "nga_tu_agloe") extra = buildNgaTuAgloe(root);
  else if (locationKey === "hau_truong") extra = buildHauTruong(root);
  else if (locationKey === "buu_dien") extra = buildBuuDien(root);
  else if (locationKey === "ngan_hang_co") extra = buildNganHangCo(root);
  else if (locationKey === "cang_bien") extra = buildCangBien(root);
  else if (locationKey === "nghi_vien") extra = buildNghiVien(root);
  else if (locationKey === "nha_tu") extra = buildNhaTu(root);
  else if (locationKey === "sieu_thi_dien_may") extra = buildSieuThiDienMay(root);
  else if (locationKey === "hien_nha") extra = buildHienNha(root);
  else if (locationKey === "phong_gym") extra = buildPhongGym(root);
  else if (locationKey === "toa_thap") extra = buildToaThap(root);
  else if (locationKey === "hai_dang") extra = buildHaiDang(root);
  else if (locationKey === "duong_dua") extra = buildDuongDua(root);
  else if (locationKey === "boong_tau") extra = buildBoongTau(root);
  else if (locationKey === "hanh_tinh") extra = buildHanhTinh(root);
  else if (locationKey === "thanh_pho_co") extra = buildThanhPhoCo(root);
  else if (locationKey === "hanh_lang") extra = buildHanhLang(root);
  else if (locationKey === "nha_tre") extra = buildNhaTre(root, labels);
  else if (locationKey === "phong_ngu") extra = buildPhongNgu(root, timeOfDay);
  else if (locationKey === "cang_tin") extra = buildCangTin(root, labels);
  else if (locationKey === "san_truong") extra = buildSanTruong(root);
  else if (locationKey === "trung_tam_thuong_mai") extra = buildMall(root, labels);
  else if (locationKey === "duong_pho") extra = buildDuongPho(root);
  else if (locationKey === "phong_khach") extra = buildPhongKhach(root);
  else if (locationKey === "van_phong") extra = buildVanPhong(root, labels);
  else if (locationKey === "quan_ca_phe") extra = buildQuanCaPhe(root);
  else if (locationKey === "cong_vien") extra = buildCongVien(root, timeOfDay);
  else if (Studio3DExtensions.hasScene(locationKey)) {
    const res = Studio3DExtensions.buildScene(locationKey, root, THREE, SCENE_HELPERS, timeOfDay, labels);
    if (res) {
      extra = res.extra || { clock: null };
      customSky = res.skyColor;
    }
    // Defensive guard: unwrap `{ map, bumpMap }` if a custom scene passed texture bundles directly as `material.map`
    root.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.map && !obj.material.map.isTexture && obj.material.map.map) {
        const bundle = obj.material.map;
        obj.material.map = bundle.map;
        if (bundle.bumpMap && !obj.material.bumpMap) obj.material.bumpMap = bundle.bumpMap;
        obj.material.needsUpdate = true;
      }
    });
  } else if (String(locationKey || "").startsWith("custom_")) {
    const isOutdoor = /(san|duong|rung|bien|nui|cong_vien|bai|cau|cho|ngoai|vuon|dao|thung_lung)/.test(locationKey);
    extra = isOutdoor ? buildDuongPho(root) : buildPhongKhach(root);
  } else extra = buildLopHoc(root, labels);

  const skyColor =
    customSky !== null ? (timeOfDay === "toi" ? 0x162038 : customSky) :
    locationKey === "nha_tre" ? 0xf3dfd8 :
    locationKey === "hanh_tinh" ? 0x050914 :
    locationKey === "hai_dang" ? 0x071024 :
    timeOfDay === "toi" ? 0x2c3b5e :
    timeOfDay === "hoang_hon" ? 0xf7a568 :
    timeOfDay === "chieu" ? 0xf6c99a :
    timeOfDay === "trua" ? 0x8ad0ff :
    0xbfe6ff;

  return { root, skyColor, ...extra };
}
