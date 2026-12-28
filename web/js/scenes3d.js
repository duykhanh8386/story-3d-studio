// Bright, Crisp Roblox Studio 3D Environments (11 Locations + Sunlight Shafts + Crowd Extras)
import * as THREE from "three";
import { createCharacter3D, poseCharacter } from "./characters3d.js";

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
  ctx.font = `bold ${fontSize}px "Segoe UI", system-ui, "Malgun Gothic", "Yu Gothic", "Meiryo", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  lines.forEach((ln, idx) => {
    const y = h / 2 + (idx - (lines.length - 1) / 2) * (fontSize * 1.22);
    ctx.fillText(ln, w / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTileTexture(c1 = "#f1ece2", c2 = "#e6dfd2", grid = 8, w = 512) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = w;
  const ctx = c.getContext("2d");
  const step = w / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * step, y * step, step, step);
      ctx.strokeStyle = "rgba(15,23,42,0.08)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step, y * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function makePosterTexture(kind = "space") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext("2d");
  if (kind === "space") {
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(128, 130, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(128, 130, 88, 22, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.arc(68, 230, 24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#dcfce7";
    ctx.fillRect(0, 0, 256, 320);
    for (const [x, y, s] of [[78, 240, 1], [148, 215, 1.2], [190, 250, 0.85]]) {
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.moveTo(x, y - 95 * s);
      ctx.lineTo(x - 42 * s, y);
      ctx.lineTo(x + 42 * s, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(x - 8, y, 16, 26);
    }
  }
  ctx.strokeStyle = "#1b1442";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 310);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLockerFrontTexture(color = "#dc2626") {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 420;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 160, 420);
  ctx.strokeStyle = "#7f1d1d";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 150, 410);
  // Nameplate
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(46, 38, 68, 22);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 38, 68, 22);
  // Vents
  ctx.fillStyle = "#450a0a";
  for (let i = 0; i < 4; i++) ctx.fillRect(36, 92 + i * 18, 88, 8);
  for (let i = 0; i < 4; i++) ctx.fillRect(36, 312 + i * 18, 88, 8);
  // Metal handle
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(116, 190, 18, 56);
  ctx.fillStyle = "#eab308";
  ctx.beginPath();
  ctx.arc(125, 258, 7, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClock(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), new THREE.MeshBasicMaterial({ color: 0xfefce8 }));
  face.position.z = 0.045;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.19, 0.02), new THREE.MeshBasicMaterial({ color: 0x111827 }));
  hourHand.geometry.translate(0, 0.08, 0);
  hourHand.position.z = 0.06;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.27, 0.02), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  minHand.geometry.translate(0, 0.12, 0);
  minHand.position.z = 0.07;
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

function addSunShafts(root, positions) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfff7cc,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const [x, y, z, rz] of positions) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), mat);
    plane.position.set(x, y, z);
    plane.rotation.set(0.35, 0.3, rz);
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
  const tileTex = makeTileTexture("#efe8da", "#e0d5c1", 10, 512);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.25, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Cream hallway walls
  root.add(makeBox(18, 5.4, 0.25, 0xf3ead8, 0, 2.7, -3.5, 0.85));
  root.add(makeBox(0.25, 5.4, 18, 0xf5efe0, -5.6, 2.7, 0, 0.85));
  root.add(makeBox(0.25, 5.4, 18, 0xf5efe0, 5.6, 2.7, 0, 0.85));

  // Long glossy RED school lockers along back wall (iconic school hallway look!)
  const lockTex = makeLockerFrontTexture("#dc2626");
  const lockMat = new THREE.MeshStandardMaterial({ map: lockTex, roughness: 0.32, metalness: 0.15 });
  const sideMat = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.38 });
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
  // Cardboard box on top of lockers + framed posters above
  root.add(makeBox(0.85, 0.55, 0.55, 0xd4a373, -0.5, 2.83, -3.05, 0.8));
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), new THREE.MeshBasicMaterial({ map: makePosterTexture("space") }));
  p1.position.set(-2.9, 3.65, -3.36);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), new THREE.MeshBasicMaterial({ map: makePosterTexture("trees") }));
  p2.position.set(2.9, 3.65, -3.36);
  root.add(p1, p2);

  // Sunny windows on left wall + green EXIT sign near back left
  for (const wz of [-1.2, 1.8]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.1), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    w.rotation.y = Math.PI / 2;
    w.position.set(-5.45, 2.55, wz);
    root.add(w);
  }
  const exitTex = makeLabelTexture("EXIT →", "#16a34a", "#ffffff", 256, 96, 40, false);
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.36), new THREE.MeshBasicMaterial({ map: exitTex }));
  exitSign.position.set(-4.3, 4.15, -3.35);
  root.add(exitSign);

  // Golden sunlight shafts slanting across red lockers
  addSunShafts(root, [[-1.8, 2.2, -1.6, -0.35], [1.4, 2.2, -1.2, -0.35]]);

  // Background bystander students watching from left side
  const extras = [
    addExtraStudent(root, "bg1", "ban nu", -3.9, -0.4, 1.2, "idle", "ngac_nhien"),
    addExtraStudent(root, "bg2", "ban nam", -4.4, 1.1, 1.35, "idle", "lo"),
    addExtraStudent(root, "bg3", "an", 3.9, -0.6, -1.25, "hands_on_hips", "cuoi"),
  ];
  const clock = makeClock(0, 4.15, -3.35);
  root.add(clock.group);
  return { clock, extras };
}

function buildLopHoc(root, labels) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ map: makeTileTexture("#d9b382", "#cea673", 8, 512), roughness: 0.6 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  root.add(makeBox(18, 5.2, 0.25, 0xf8f3e8, 0, 2.6, -4.6, 0.85));
  root.add(makeBox(0.25, 5.2, 14, 0xf2ebdc, -8.9, 2.6, 0, 0.85));
  root.add(makeBox(0.25, 5.2, 14, 0xf2ebdc, 8.9, 2.6, 0, 0.85));

  // Green chalkboard pushed clearly forward (zero z-fighting)
  const boardTex = makeLabelTexture(labels.board, "#1f4d3a", "#f8fafc", 768, 256, 42);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.9), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }));
  board.position.set(0, 2.45, -4.38);
  root.add(board);
  root.add(makeBox(5.9, 2.15, 0.10, 0x6b4423, 0, 2.45, -4.46, 0.65));

  // Posters
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.35), new THREE.MeshBasicMaterial({ map: makePosterTexture("space") }));
  p1.position.set(-4.3, 2.8, -4.44);
  root.add(p1);

  for (const wz of [-2.2, 0.8]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.0), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
    win.rotation.y = Math.PI / 2;
    win.position.set(-8.74, 2.45, wz);
    root.add(win);
  }
  addSunShafts(root, [[-3.5, 2.1, -1.5, -0.35], [-1.0, 2.1, -0.4, -0.35]]);

  // Student desks & chairs
  const deskPositions = [[-2.6, -1.6], [0, -1.6], [2.6, -1.6], [-2.6, 0.6], [0, 0.6], [2.6, 0.6]];
  for (const [dx, dz] of deskPositions) {
    root.add(makeBox(1.55, 0.08, 0.78, 0xd4a373, dx, 0.76, dz, 0.55));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx - 0.66, 0.38, dz - 0.30, 0.45));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx + 0.66, 0.38, dz - 0.30, 0.45));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx - 0.66, 0.38, dz + 0.30, 0.45));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx + 0.66, 0.38, dz + 0.30, 0.45));
    // Notebook on desk
    root.add(makeBox(0.38, 0.025, 0.28, 0xfefce8, dx - 0.25, 0.815, dz, 0.7));
    root.add(makeBox(0.62, 0.06, 0.52, 0x9c6644, dx, 0.44, dz + 0.74, 0.6));
  }

  // Seated background classmates
  const extras = [
    addExtraStudent(root, "cl1", "ban nam", -2.6, -0.92, Math.PI, "sit", "binh_thuong"),
    addExtraStudent(root, "cl2", "ban nu", 2.6, -0.92, Math.PI, "sit", "cuoi"),
  ];
  const clock = makeClock(4.2, 3.25, -4.42);
  root.add(clock.group);
  return { clock, extras };
}

function buildPhongNgu(root) {
  // Bright cozy lavender-blue evening room (NOT pitch black!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    new THREE.MeshStandardMaterial({ map: makeTileTexture("#9b7352", "#8e6848", 6, 512), roughness: 0.7 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(14, 5.0, 0.25, 0x465882, 0, 2.5, -3.8, 0.88));
  root.add(makeBox(0.25, 5.0, 12, 0x3f5077, -6.5, 2.5, 0, 0.88));
  root.add(makeBox(0.25, 5.0, 12, 0x3f5077, 6.5, 2.5, 0, 0.88));

  // Cozy moonlight window + glowing curtain trim
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.9), new THREE.MeshBasicMaterial({ color: 0x1e3a8a }));
  win.position.set(0, 2.6, -3.65);
  root.add(win);
  root.add(makeBox(2.7, 0.10, 0.14, 0xe2e8f0, 0, 1.62, -3.62, 0.5));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.36, 22), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  moon.position.set(0.55, 2.95, -3.62);
  root.add(moon);

  // Wall poster
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), new THREE.MeshBasicMaterial({ map: makePosterTexture("space") }));
  p1.position.set(-2.9, 2.75, -3.64);
  root.add(p1);

  // Bed
  root.add(makeBox(2.25, 0.48, 3.1, 0x64748b, -3.05, 0.24, -1.75, 0.75));
  root.add(makeBox(2.10, 0.24, 2.3, 0x3b82f6, -3.05, 0.57, -1.35, 0.78));
  root.add(makeBox(1.55, 0.18, 0.58, 0xf8fafc, -3.05, 0.64, -2.85, 0.8));

  // Desk + warm glowing lamp
  root.add(makeBox(2.2, 0.08, 0.95, 0xc28f61, 2.45, 0.78, -2.55, 0.6));
  root.add(makeBox(0.10, 0.78, 0.82, 0x785032, 1.45, 0.39, -2.55, 0.65));
  root.add(makeBox(0.10, 0.78, 0.82, 0x785032, 3.45, 0.39, -2.55, 0.65));
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.34, 16), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  lampShade.position.set(3.0, 1.32, -2.6);
  root.add(lampShade);
  const lampLight = new THREE.PointLight(0xfef08a, 4.5, 9);
  lampLight.position.set(2.5, 1.8, -1.8);
  root.add(lampLight);

  // Wooden stool + bright BLUE water basin for dunk_face training!
  root.add(makeBox(1.15, 0.52, 0.88, 0xb07c4f, 0.2, 0.26, 0.98, 0.65));
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.36, 0.28, 22),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 })
  );
  basin.position.set(0.2, 0.66, 0.98);
  basin.castShadow = true;
  root.add(basin);
  const waterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 22),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9 })
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.set(0.2, 0.79, 0.98);
  root.add(waterDisc);

  const clock = makeClock(3.6, 3.1, -3.63);
  root.add(clock.group);
  return { clock, waterDisc, basinPos: new THREE.Vector3(0.2, 0.82, 0.98) };
}

function buildCangTin(root, labels) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ map: makeTileTexture("#f8fafc", "#e2e8f0", 10, 512), roughness: 0.35 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(18, 5, 0.25, 0xfef3c7, 0, 2.5, -4.8, 0.85));
  root.add(makeBox(9.8, 1.15, 1.4, 0xf97316, 0, 0.58, -3.8, 0.45));
  const signTex = makeLabelTexture(labels.canteen, "#b91c1c", "#fef08a", 640, 128, 44);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.95), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 3.35, -4.64);
  root.add(sign);
  for (const [tx, tz] of [[-3.3, 0.4], [3.3, 0.4], [0, 2.4]]) {
    root.add(makeBox(2.2, 0.08, 1.0, 0xe7e5e4, tx, 0.78, tz, 0.45));
    root.add(makeBox(2.0, 0.06, 0.4, 0x64748b, tx, 0.44, tz + 0.78, 0.55));
    root.add(makeBox(2.0, 0.06, 0.4, 0x64748b, tx, 0.44, tz - 0.78, 0.55));
  }
  const extras = [addExtraStudent(root, "ct1", "an", -3.3, -0.35, 0, "sit", "cuoi")];
  const clock = makeClock(5.8, 3.3, -4.64);
  root.add(clock.group);
  return { clock, extras };
}

function buildSanTruong(root) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 24),
    new THREE.MeshStandardMaterial({ map: makeTileTexture("#cbd5e1", "#bcc8d8", 12, 512), roughness: 0.85 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  root.add(makeBox(30, 0.08, 3.2, 0x22c55e, 0, 0.04, -5.2, 0.95));
  root.add(makeBox(16, 7.6, 2.6, 0xfef3c7, 0, 3.8, -7.2, 0.8));
  root.add(makeBox(16.4, 0.38, 3.2, 0xd97706, 0, 7.72, -7.2, 0.75));
  root.add(makeBox(12, 0.25, 1.1, 0xe2e8f0, 0, 5.2, -5.5, 0.7));
  root.add(makeBox(12, 0.6, 0.12, 0x475569, 0, 5.6, -5.0, 0.55));
  for (let floor = 0; floor < 3; floor++) {
    for (let x = -5.5; x <= 5.5; x += 2.2) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.28), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      w.position.set(x, 1.5 + floor * 2.3, -5.88);
      root.add(w);
    }
  }
  for (const tx of [-8.2, 8.2]) {
    root.add(makeBox(0.55, 2.6, 0.55, 0x78350f, tx, 1.3, -2.5, 0.85));
    root.add(makeBox(2.5, 2.2, 2.5, 0x16a34a, tx, 3.5, -2.5, 0.8));
  }
  return { clock: null };
}

function buildMall(root, labels) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ map: makeTileTexture("#f1f5f9", "#e2e8f0", 12, 512), roughness: 0.2, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(24, 7.2, 0.3, 0xdbeafe, 0, 3.6, -6.2, 0.45));
  const bannerTex = makeLabelTexture(labels.mall, "#0f172a", "#38bdf8", 768, 192, 46);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.55), new THREE.MeshBasicMaterial({ map: bannerTex }));
  banner.position.set(0, 4.9, -5.98);
  root.add(banner);
  for (const px of [-6.5, -2.8, 2.8, 6.5]) {
    root.add(makeBox(0.75, 7.2, 0.75, 0xf8fafc, px, 3.6, -4.4, 0.32));
  }
  root.add(makeBox(3.6, 1.12, 1.15, 0x0f766e, 3.8, 0.56, -2.4, 0.42));
  root.add(makeBox(3.7, 0.1, 1.25, 0xf1f5f9, 3.8, 1.16, -2.4, 0.25));
  const glassBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.95),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.05 })
  );
  glassBox.position.set(0, 0.48, -0.5);
  glassBox.visible = false;
  root.add(glassBox);
  for (const lx of [-5, 0, 5]) {
    const lightPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ color: 0xfefce8 }));
    lightPanel.rotation.x = Math.PI / 2;
    lightPanel.position.set(lx, 6.8, -1.5);
    root.add(lightPanel);
  }
  const clock = makeClock(-4.8, 4.4, -5.98);
  root.add(clock.group);
  return { clock, glassBox };
}

function buildDuongPho(root) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })).rotateX(-Math.PI / 2));
  root.add(makeBox(30, 0.18, 5.2, 0xe2e8f0, 0, 0.09, -3.5, 0.8));
  // Crosswalk stripes
  for (let x = -4; x <= 4; x += 1.4) {
    root.add(makeBox(0.7, 0.02, 2.8, 0xf8fafc, x, 0.015, 2.2, 0.8));
  }
  // Colorful Roblox shops
  const shopColors = [0xf59e0b, 0x3b82f6, 0xec4899, 0x10b981];
  shopColors.forEach((col, idx) => {
    const sx = -7.5 + idx * 5.0;
    root.add(makeBox(4.4, 5.8, 3.2, col, sx, 2.9, -7.2, 0.65));
    root.add(makeBox(3.4, 2.1, 0.12, 0xe0f2fe, sx, 1.5, -5.56, 0.2));
    root.add(makeBox(4.5, 0.35, 1.1, 0xf8fafc, sx, 2.95, -5.1, 0.5));
  });
  return { clock: null };
}

function buildPhongKhach(root) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: makeTileTexture("#d6b58f", "#c9a67f", 8, 512), roughness: 0.6 })).rotateX(-Math.PI / 2));
  root.add(makeBox(16, 5.0, 0.25, 0xfef3c7, 0, 2.5, -4.4, 0.85));
  root.add(makeBox(4.5, 0.04, 3.0, 0x3b82f6, 0, 0.02, -0.5, 0.95));
  // Sofa
  root.add(makeBox(3.6, 0.65, 1.2, 0x0f766e, 0, 0.33, -2.5, 0.8));
  root.add(makeBox(3.6, 0.95, 0.35, 0x115e59, 0, 0.85, -3.0, 0.8));
  // Coffee table
  root.add(makeBox(1.8, 0.42, 0.9, 0x92400e, 0, 0.21, -0.8, 0.55));
  const clock = makeClock(3.8, 3.1, -4.24);
  root.add(clock.group);
  return { clock };
}

function buildVanPhong(root, labels) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ map: makeTileTexture("#e2e8f0", "#cbd5e1", 10, 512), roughness: 0.45 })).rotateX(-Math.PI / 2));
  root.add(makeBox(18, 5.0, 0.25, 0xf8fafc, 0, 2.5, -4.5, 0.85));
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshBasicMaterial({ map: makeLabelTexture(labels.office, "#ffffff", "#0f172a", 640, 220, 40) }));
  wb.position.set(0, 2.6, -4.34);
  root.add(wb);
  for (const dx of [-3.2, 3.2]) {
    root.add(makeBox(2.2, 0.08, 1.0, 0xd6d3d1, dx, 0.78, -1.6, 0.5));
    root.add(makeBox(0.95, 0.62, 0.08, 0x0f172a, dx, 1.25, -1.9, 0.3));
  }
  const clock = makeClock(4.8, 3.2, -4.34);
  root.add(clock.group);
  return { clock };
}

function buildQuanCaPhe(root) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ map: makeTileTexture("#a87b54", "#986e49", 8, 512), roughness: 0.65 })).rotateX(-Math.PI / 2));
  root.add(makeBox(16, 5.0, 0.25, 0xfef3c7, 0, 2.5, -4.4, 0.85));
  root.add(makeBox(5.2, 1.15, 1.2, 0x78350f, 0, 0.58, -3.4, 0.6));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.85), new THREE.MeshBasicMaterial({ map: makeLabelTexture("COFFEE HOUSE", "#451a03", "#fde68a", 512, 128, 46) }));
  sign.position.set(0, 3.2, -4.24);
  root.add(sign);
  for (const tx of [-2.8, 2.8]) {
    root.add(new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0xfde68a })).translateX(tx).translateY(0.76).translateZ(0.2));
  }
  return { clock: null };
}

function buildCongVien(root) {
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 })).rotateX(-Math.PI / 2));
  root.add(makeBox(5.2, 0.04, 24, 0xe5e7eb, 0, 0.02, 0, 0.85));
  // Park bench
  root.add(makeBox(2.4, 0.10, 0.65, 0x92400e, 0, 0.48, -1.8, 0.7));
  root.add(makeBox(2.4, 0.48, 0.10, 0x78350f, 0, 0.84, -2.08, 0.7));
  for (const [tx, tz] of [[-5.5, -3.0], [5.5, -3.2], [-6.5, 2.0], [6.5, 1.5]]) {
    root.add(makeBox(0.55, 2.6, 0.55, 0x78350f, tx, 1.3, tz, 0.85));
    root.add(makeBox(2.4, 2.2, 2.4, 0x16a34a, tx, 3.5, tz, 0.8));
  }
  return { clock: null };
}

export function buildEnvironment3D(locationKey, timeOfDay = "sang", lang = "vi") {
  const root = new THREE.Group();
  const labels = SCENE_LABELS[lang] || SCENE_LABELS.vi;
  let extra = { clock: null };
  if (locationKey === "hanh_lang") extra = buildHanhLang(root);
  else if (locationKey === "phong_ngu") extra = buildPhongNgu(root);
  else if (locationKey === "cang_tin") extra = buildCangTin(root, labels);
  else if (locationKey === "san_truong") extra = buildSanTruong(root);
  else if (locationKey === "trung_tam_thuong_mai") extra = buildMall(root, labels);
  else if (locationKey === "duong_pho") extra = buildDuongPho(root);
  else if (locationKey === "phong_khach") extra = buildPhongKhach(root);
  else if (locationKey === "van_phong") extra = buildVanPhong(root, labels);
  else if (locationKey === "quan_ca_phe") extra = buildQuanCaPhe(root);
  else if (locationKey === "cong_vien") extra = buildCongVien(root);
  else extra = buildLopHoc(root, labels);

  const skyColor =
    timeOfDay === "toi" ? 0x2c3b5e :
    timeOfDay === "chieu" ? 0xf6c99a :
    timeOfDay === "trua" ? 0x8ad0ff :
    0xbfe6ff;

  return { root, skyColor, ...extra };
}
