// Cinema Roblox Studio 3D Environments v2.0 (13 Locations):
// Beveled RoundedBoxGeometry furniture, procedural PBR bump maps, potted terracotta plants,
// warm emissive fixtures (UnrealBloomPass), sky backdrops,
// + NEW Ancient Golden City (thanh_pho_co) & Cosmic Sword Planet (hanh_tinh)!
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createCharacter3D, poseCharacter } from "./characters3d.js";
import { Studio3DExtensions } from "./custom_extensions.js";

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
  return { clock, extras };
}

function buildPhongNgu(root, timeOfDay = "sang") {
  const isNight = timeOfDay === "toi";
  const wood = makeWoodTexture(isNight ? "#9e7552" : "#c9a074", isNight ? "#845f3f" : "#b08456", 3);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.016, roughness: 0.52 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(14, 5.0, 0.25, isNight ? 0x465882 : 0xd8e6f8, 0, 2.5, -3.8, 0.85));
  root.add(makeBox(14, 0.18, 0.30, isNight ? 0x334155 : 0xf1f5f9, 0, 0.09, -3.72, 0.65)); // baseboard
  root.add(makeBox(0.25, 5.0, 12, isNight ? 0x3f5077 : 0xcbdcf2, -6.5, 2.5, 0, 0.85));
  root.add(makeBox(0.25, 5.0, 12, isNight ? 0x3f5077 : 0xcbdcf2, 6.5, 2.5, 0, 0.85));

  // Window: sunny blue sky + morning sunbeam in daytime, moonlit night sky only at night!
  const winTex = isNight
    ? makeSkyTexture("#0f172a", "#1e3a8a", "#3b82f6")
    : makeSkyTexture("#4da3ff", "#bae6fd", "#fef9c3");
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.9), new THREE.MeshBasicMaterial({ map: winTex }));
  win.position.set(-0.2, 2.6, -3.65);
  root.add(win);
  root.add(makeRoundedBox(2.78, 0.12, 0.18, 0xf8fafc, -0.2, 1.62, -3.60, 0.45, 0.03));
  root.add(makeRoundedBox(2.72, 0.10, 0.14, 0xf8fafc, -0.2, 3.55, -3.60, 0.45, 0.03));
  if (isNight) {
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    moon.position.set(0.35, 2.95, -3.62);
    root.add(moon);
  } else {
    // Clean white window cross-mullions & warm morning sunlight beam
    root.add(makeBox(0.07, 1.9, 0.06, 0xf8fafc, -0.2, 2.6, -3.61, 0.4));
    root.add(makeBox(2.5, 0.07, 0.06, 0xf8fafc, -0.2, 2.6, -3.61, 0.4));
    addSunShafts(root, [[0.15, 2.25, -1.55, -0.28]]);
  }

  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), new THREE.MeshBasicMaterial({ map: makePosterTexture("space") }));
  p1.position.set(-3.1, 2.75, -3.64);
  root.add(p1);

  // Cozy beveled bed (left side)
  root.add(makeRoundedBox(2.3, 0.48, 3.15, 0x64748b, -3.05, 0.24, -1.75, 0.72, 0.06));
  root.add(makeRoundedBox(2.14, 0.26, 2.34, 0x3b82f6, -3.05, 0.58, -1.35, 0.75, 0.07));
  root.add(makeRoundedBox(1.58, 0.20, 0.62, 0xf8fafc, -3.05, 0.65, -2.85, 0.8, 0.08));

  // Full-length standing bedroom mirror (angled cleanly toward center floor!)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(1.42, 0, -2.05);
  mirrorGroup.rotation.y = -0.34;
  // Wooden easel back stand & bottom rail
  mirrorGroup.add(makeRoundedBox(0.96, 2.08, 0.09, 0x8b5e34, 0, 1.12, 0, 0.55, 0.03));
  const glassMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x94a3b8 : 0xe0f2fe,
    metalness: 0.45,
    roughness: 0.08,
    emissive: isNight ? 0x1e293b : 0xbae6fd,
    emissiveIntensity: isNight ? 0.12 : 0.28,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 1.88), glassMat);
  glass.position.set(0, 1.12, 0.052);
  mirrorGroup.add(glass);
  // Crisp diagonal specular sheen streaks on mirror glass
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52 });
  const sh1 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 1.65), shineMat);
  sh1.position.set(-0.14, 1.24, 0.056); sh1.rotation.z = -0.38;
  const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1.20), shineMat);
  sh2.position.set(0.06, 1.10, 0.056); sh2.rotation.z = -0.38;
  mirrorGroup.add(sh1, sh2);
  // Stand feet
  mirrorGroup.add(makeRoundedBox(0.92, 0.08, 0.56, 0x6f4726, 0, 0.04, -0.06, 0.6, 0.02));
  mirrorGroup.add(makeRoundedBox(0.08, 1.4, 0.08, 0x6f4726, -0.34, 0.68, -0.28, 0.6, 0.02));
  mirrorGroup.add(makeRoundedBox(0.08, 1.4, 0.08, 0x6f4726, 0.34, 0.68, -0.28, 0.6, 0.02));
  root.add(mirrorGroup);

  // Study desk (shifted slightly right so bed, mirror, and center floor stay cleanly separated)
  root.add(makeRoundedBox(2.05, 0.10, 0.96, 0xc28f61, 3.15, 0.78, -2.55, 0.55, 0.03));
  root.add(makeRoundedBox(0.12, 0.78, 0.82, 0x785032, 2.24, 0.39, -2.55, 0.6, 0.02));
  root.add(makeRoundedBox(0.12, 0.78, 0.82, 0x785032, 4.06, 0.39, -2.55, 0.6, 0.02));
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.36, 20),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: isNight ? 1.5 : 0.32, roughness: 0.3 })
  );
  lampShade.position.set(3.55, 1.32, -2.6);
  root.add(lampShade);
  const lampLight = new THREE.PointLight(0xfef08a, isNight ? 5.2 : 1.1, 10);
  lampLight.position.set(3.05, 1.8, -1.8);
  root.add(lampLight);

  // Stool + blue water basin wrapped in basinGroup — hidden unless beat actually uses dunk_face / chậu nước!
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

  const clock = makeClock(3.6, 3.1, -3.63);
  root.add(clock.group);
  return { clock, waterDisc, basinGroup, mirrorGroup, basinPos: new THREE.Vector3(0.2, 0.82, 0.98) };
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
    new THREE.PlaneGeometry(30, 24),
    new THREE.MeshStandardMaterial({ map: tile.map, bumpMap: tile.bumpMap, bumpScale: 0.015, roughness: 0.82 })
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  root.add(ground);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(42, 22), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#4f9cf9", "#a3d3ff", "#fef2d4") }));
  sky.position.set(0, 9.5, -12.5);
  root.add(sky);

  root.add(makeRoundedBox(30, 0.1, 3.2, 0x22c55e, 0, 0.05, -5.2, 0.92, 0.03));
  root.add(makeRoundedBox(16, 7.6, 2.6, 0xfef3c7, 0, 3.8, -7.2, 0.78, 0.06));
  root.add(makeRoundedBox(16.4, 0.40, 3.2, 0xd97706, 0, 7.72, -7.2, 0.7, 0.05));
  root.add(makeRoundedBox(12, 0.26, 1.1, 0xe2e8f0, 0, 5.2, -5.5, 0.65, 0.04));
  root.add(makeBox(12, 0.6, 0.12, 0x475569, 0, 5.6, -5.0, 0.55));
  for (let floor = 0; floor < 3; floor++) {
    for (let x = -5.5; x <= 5.5; x += 2.2) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.28), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      w.position.set(x, 1.5 + floor * 2.3, -5.88);
      root.add(w);
    }
  }
  for (const tx of [-8.2, 8.2]) {
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })).translateX(tx).translateY(1.4).translateZ(-2.5));
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 }));
    c1.position.set(tx, 3.6, -2.5); c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }));
    c2.position.set(tx + 0.6, 4.2, -2.2); c2.castShadow = true;
    root.add(c1, c2);
  }
  return { clock: null };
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

function buildPhongKhach(root) {
  const wood = makeWoodTexture("#d6b58f", "#bc966c", 3);
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.014, roughness: 0.5 })).rotateX(-Math.PI / 2));
  root.add(makeBox(16, 5.0, 0.25, 0xfef3c7, 0, 2.5, -4.4, 0.85));
  root.add(makeRoundedBox(4.5, 0.05, 3.0, 0x3b82f6, 0, 0.025, -0.5, 0.95, 0.02));
  root.add(makeRoundedBox(3.6, 0.65, 1.2, 0x0f766e, 0, 0.33, -2.5, 0.78, 0.09));
  root.add(makeRoundedBox(3.6, 0.95, 0.36, 0x115e59, 0, 0.85, -3.0, 0.78, 0.08));
  root.add(makeRoundedBox(1.85, 0.42, 0.92, 0x92400e, 0, 0.21, -0.8, 0.48, 0.05));
  root.add(makePottedPlant(-3.6, 0, -2.9, 1.2));
  const clock = makeClock(3.8, 3.1, -4.24);
  root.add(clock.group);
  return { clock };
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

function buildCongVien(root) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 })).rotateX(-Math.PI / 2));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(42, 22), new THREE.MeshBasicMaterial({ map: makeSkyTexture("#4f9cf9", "#9ed0ff", "#fef5dd") }));
  sky.position.set(0, 9.5, -13);
  root.add(sky);
  root.add(makeRoundedBox(5.2, 0.06, 24, 0xe5e7eb, 0, 0.03, 0, 0.82, 0.02));
  root.add(makeRoundedBox(2.4, 0.11, 0.65, 0x92400e, 0, 0.48, -1.8, 0.65, 0.03));
  root.add(makeRoundedBox(2.4, 0.48, 0.11, 0x78350f, 0, 0.84, -2.08, 0.65, 0.03));
  for (const [tx, tz] of [[-5.5, -3.0], [5.5, -3.2], [-6.5, 2.0], [6.5, 1.5]]) {
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.35, 2.6, 12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })).translateX(tx).translateY(1.3).translateZ(tz));
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 }));
    c1.position.set(tx, 3.5, tz); c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.74 }));
    c2.position.set(tx + 0.5, 4.1, tz + 0.3); c2.castShadow = true;
    root.add(c1, c2);
  }
  return { clock: null };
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

export function buildEnvironment3D(locationKey, timeOfDay = "sang", lang = "vi") {
  const root = new THREE.Group();
  const labels = SCENE_LABELS[lang] || SCENE_LABELS.vi;
  let extra = { clock: null };
  let customSky = null;

  if (Studio3DExtensions.hasScene(locationKey)) {
    const res = Studio3DExtensions.buildScene(locationKey, root, THREE, SCENE_HELPERS, timeOfDay, labels);
    if (res) {
      extra = res.extra || { clock: null };
      customSky = res.skyColor;
    }
  } else if (locationKey === "hien_nha") extra = buildHienNha(root);
  else if (locationKey === "phong_gym") extra = buildPhongGym(root);
  else if (locationKey === "toa_thap") extra = buildToaThap(root);
  else if (locationKey === "hai_dang") extra = buildHaiDang(root);
  else if (locationKey === "duong_dua") extra = buildDuongDua(root);
  else if (locationKey === "boong_tau") extra = buildBoongTau(root);
  else if (locationKey === "hanh_tinh") extra = buildHanhTinh(root);
  else if (locationKey === "thanh_pho_co") extra = buildThanhPhoCo(root);
  else if (locationKey === "hanh_lang") extra = buildHanhLang(root);
  else if (locationKey === "phong_ngu") extra = buildPhongNgu(root, timeOfDay);
  else if (locationKey === "cang_tin") extra = buildCangTin(root, labels);
  else if (locationKey === "san_truong") extra = buildSanTruong(root);
  else if (locationKey === "trung_tam_thuong_mai") extra = buildMall(root, labels);
  else if (locationKey === "duong_pho") extra = buildDuongPho(root);
  else if (locationKey === "phong_khach") extra = buildPhongKhach(root);
  else if (locationKey === "van_phong") extra = buildVanPhong(root, labels);
  else if (locationKey === "quan_ca_phe") extra = buildQuanCaPhe(root);
  else if (locationKey === "cong_vien") extra = buildCongVien(root);
  else if (String(locationKey || "").startsWith("custom_")) {
    const isOutdoor = /(san|duong|rung|bien|nui|cong_vien|bai|cau|cho|ngoai|vuon|dao|thung_lung)/.test(locationKey);
    extra = isOutdoor ? buildDuongPho(root) : buildPhongKhach(root);
  } else extra = buildLopHoc(root, labels);

  const skyColor =
    customSky !== null ? (timeOfDay === "toi" ? 0x162038 : customSky) :
    locationKey === "hanh_tinh" ? 0x050914 :
    locationKey === "hai_dang" ? 0x071024 :
    timeOfDay === "toi" ? 0x2c3b5e :
    timeOfDay === "hoang_hon" ? 0xf7a568 :
    timeOfDay === "chieu" ? 0xf6c99a :
    timeOfDay === "trua" ? 0x8ad0ff :
    0xbfe6ff;

  return { root, skyColor, ...extra };
}
