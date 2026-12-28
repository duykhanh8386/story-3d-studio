// Stylized 3D Environments with Dynamic Time-of-Day Lighting & Animated Wall Clock
import * as THREE from "three";

function makeLabelTexture(text, bg, fg, w = 512, h = 192, fontSize = 48) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = fg;
  ctx.font = `bold ${fontSize}px "Segoe UI", sans-serif`;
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

function makeClock(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 24),
    new THREE.MeshBasicMaterial({ color: 0xfefce8 })
  );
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

function makeBox(w, h, d, color, x, y, z, rough = 0.8) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: rough })
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildLopHoc(root) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0xc29564, roughness: 0.78 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Back wall + chalkboard
  root.add(makeBox(18, 5.2, 0.2, 0xf2eadc, 0, 2.6, -4.6, 0.9));
  root.add(makeBox(0.2, 5.2, 14, 0xe8decb, -8.9, 2.6, 0, 0.9));
  root.add(makeBox(0.2, 5.2, 14, 0xe8decb, 8.9, 2.6, 0, 0.9));

  // Green chalkboard with text (pushed cleanly in front of frame to avoid z-fighting)
  const boardTex = makeLabelTexture("TOÁN · KỲ THI CUỐI KỲ\nĐỀ SỐ 01 — 90 PHÚT", "#1f4d3a", "#f8fafc", 768, 256, 42);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.9),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 })
  );
  board.position.set(0, 2.45, -4.41);
  root.add(board);
  root.add(makeBox(5.85, 2.1, 0.08, 0x6b4423, 0, 2.45, -4.5, 0.7));

  // Windows on left wall
  for (const wz of [-2.2, 0.8]) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 1.9),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd })
    );
    win.rotation.y = Math.PI / 2;
    win.position.set(-8.75, 2.4, wz);
    root.add(win);
  }

  // Student desks & chairs
  const deskPositions = [
    [-2.4, -1.6], [0, -1.6], [2.4, -1.6],
    [-2.4, 0.5], [0, 0.5], [2.4, 0.5],
  ];
  for (const [dx, dz] of deskPositions) {
    root.add(makeBox(1.5, 0.08, 0.75, 0xd4a373, dx, 0.76, dz, 0.65));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx - 0.65, 0.38, dz - 0.28, 0.5));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx + 0.65, 0.38, dz - 0.28, 0.5));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx - 0.65, 0.38, dz + 0.28, 0.5));
    root.add(makeBox(0.08, 0.76, 0.08, 0x475569, dx + 0.65, 0.38, dz + 0.28, 0.5));
    // Chair behind desk
    root.add(makeBox(0.6, 0.06, 0.5, 0x9c6644, dx, 0.44, dz + 0.72, 0.7));
  }

  const clock = makeClock(4.2, 3.25, -4.45);
  root.add(clock.group);
  return { clock };
}

function buildPhongNgu(root) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(14, 4.8, 0.2, 0x262f47, 0, 2.4, -3.8, 0.92));
  root.add(makeBox(0.2, 4.8, 12, 0x1f273c, -6.5, 2.4, 0, 0.92));
  root.add(makeBox(0.2, 4.8, 12, 0x1f273c, 6.5, 2.4, 0, 0.92));

  // Night window with moon
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  win.position.set(0, 2.5, -3.66);
  root.add(win);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  moon.position.set(0.55, 2.85, -3.64);
  root.add(moon);

  // Bed
  root.add(makeBox(2.2, 0.48, 3.1, 0x475569, -3.0, 0.24, -1.8, 0.85));
  root.add(makeBox(2.05, 0.22, 2.3, 0x3b82f6, -3.0, 0.56, -1.4, 0.9));
  root.add(makeBox(1.5, 0.16, 0.55, 0xf8fafc, -3.0, 0.62, -2.9, 0.9));

  // Study desk + glowing lamp + water basin
  root.add(makeBox(2.1, 0.08, 0.95, 0x9a6b43, 2.2, 0.78, -2.5, 0.7));
  root.add(makeBox(0.1, 0.78, 0.8, 0x5c3d28, 1.25, 0.39, -2.5, 0.7));
  root.add(makeBox(0.1, 0.78, 0.8, 0x5c3d28, 3.15, 0.39, -2.5, 0.7));
  const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 14), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  lamp.position.set(2.85, 1.28, -2.6);
  root.add(lamp);

  // Training water basin
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.26, 20), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }));
  basin.position.set(0.35, 0.13, 0.85);
  root.add(basin);

  // Floating training balloons
  const balloons = [];
  const colors = [0xef4444, 0xf59e0b, 0x22c55e, 0xa855f7];
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.3 }));
    b.position.set(-1.3 + i * 0.95, 1.9 + (i % 2) * 0.35, -0.5);
    root.add(b);
    balloons.push(b);
  }
  const clock = makeClock(3.6, 3.1, -3.65);
  root.add(clock.group);
  return { clock, balloons };
}

function buildCangTin(root) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  root.add(makeBox(18, 5, 0.2, 0xfef3c7, 0, 2.5, -4.8, 0.9));
  // Serving counter
  root.add(makeBox(9.5, 1.15, 1.4, 0xf97316, 0, 0.58, -3.8, 0.55));
  const signTex = makeLabelTexture("CĂNG TIN TRƯỜNG HỌC", "#b91c1c", "#fef08a", 640, 128, 44);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.95), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 3.35, -4.65);
  root.add(sign);

  // Dining tables
  for (const [tx, tz] of [[-3.1, 0.4], [3.1, 0.4], [0, 2.3]]) {
    root.add(makeBox(2.2, 0.08, 1.0, 0xd6d3d1, tx, 0.78, tz, 0.5));
    root.add(makeBox(2.0, 0.06, 0.4, 0x64748b, tx, 0.44, tz + 0.78, 0.6));
    root.add(makeBox(2.0, 0.06, 0.4, 0x64748b, tx, 0.44, tz - 0.78, 0.6));
  }
  const clock = makeClock(5.8, 3.3, -4.65);
  root.add(clock.group);
  return { clock };
}

function buildSanTruong(root) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 22),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Grass strips
  root.add(makeBox(28, 0.08, 3.2, 0x22c55e, 0, 0.04, -5.2, 0.95));

  // 3-story school facade with 3rd-floor balcony
  root.add(makeBox(16, 7.6, 2.6, 0xfef3c7, 0, 3.8, -7.2, 0.85));
  root.add(makeBox(16.4, 0.35, 3.1, 0xd97706, 0, 7.7, -7.2, 0.8));
  // Balcony ledge on 3rd floor
  root.add(makeBox(12, 0.25, 1.1, 0xe2e8f0, 0, 5.2, -5.5, 0.75));
  root.add(makeBox(12, 0.6, 0.12, 0x64748b, 0, 5.6, -5.0, 0.6));
  // Windows across 3 floors
  for (let floor = 0; floor < 3; floor++) {
    for (let x = -5.5; x <= 5.5; x += 2.2) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.25), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      w.position.set(x, 1.5 + floor * 2.3, -5.88);
      root.add(w);
    }
  }
  // Trees
  for (const tx of [-8.2, 8.2]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 2.4, 10), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    trunk.position.set(tx, 1.2, -2.5);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
    crown.position.set(tx, 3.2, -2.5);
    crown.castShadow = true;
    root.add(trunk, crown);
  }
  return { clock: null };
}

function buildMall(root) {
  // Glossy marble floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.22, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Back wall + shopfronts
  root.add(makeBox(24, 7.2, 0.3, 0xdbeafe, 0, 3.6, -6.2, 0.5));
  const bannerTex = makeLabelTexture("TRUNG TÂM THƯƠNG MẠI\nCITY PLAZA", "#0f172a", "#38bdf8", 768, 192, 46);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.55), new THREE.MeshBasicMaterial({ map: bannerTex }));
  banner.position.set(0, 4.9, -5.98);
  root.add(banner);

  // Structural columns
  for (const px of [-6.5, -2.8, 2.8, 6.5]) {
    root.add(makeBox(0.75, 7.2, 0.75, 0xf8fafc, px, 3.6, -4.4, 0.35));
  }
  // Cashier counter where Dad emerges from
  root.add(makeBox(3.6, 1.12, 1.15, 0x0f766e, 3.8, 0.56, -2.4, 0.45));
  root.add(makeBox(3.7, 0.1, 1.25, 0xf1f5f9, 3.8, 1.16, -2.4, 0.25));

  // Glass bullet-proof box for bomb scene (hidden until needed by engine)
  const glassBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.95),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.05 })
  );
  glassBox.position.set(0, 0.48, -0.5);
  glassBox.visible = false;
  root.add(glassBox);

  // Ceiling skylight panels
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

export function buildEnvironment3D(locationKey, timeOfDay = "sang") {
  const root = new THREE.Group();
  let extra = { clock: null };
  if (locationKey === "phong_ngu") extra = buildPhongNgu(root);
  else if (locationKey === "cang_tin") extra = buildCangTin(root);
  else if (locationKey === "san_truong") extra = buildSanTruong(root);
  else if (locationKey === "trung_tam_thuong_mai") extra = buildMall(root);
  else extra = buildLopHoc(root);

  const skyColor =
    timeOfDay === "toi" ? 0x0f172a :
    timeOfDay === "chieu" ? 0x3b2f4a :
    timeOfDay === "trua" ? 0x60a5fa :
    0x7dd3fc;

  return { root, skyColor, ...extra };
}
