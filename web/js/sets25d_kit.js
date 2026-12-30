// Module 2B — Authentic @engine/kit Spatial 2.5D Sets for 3D Story Video Studio (v6.0.0)
// Directly modeled on stickman-shorts-engine episodes ep_001..ep_005:
//  - Strict real-world Z-layering: z_foreground_table_or_bars > z_character_marks > z_back_wall
//  - Smooth painted hillTexture parallaxRings (ZERO polygon cone pyramids!)
//  - In-set 3D macro camera anchors (keep room, walls, lighting & characters alive!)
//  - Strictly stateless updateState({ t, u, ev, idx, events, propKey, isFrozen }) (A4)
//  - 9 complete sets:
//      hau_truong | phong_ban_do | nga_tu_agloe | ngan_hang_co | buu_dien |
//      cang_bien | nghi_vien | nha_tu | sieu_thi_dien_may
import * as THREE from "three";
import * as K from "./kit25d.js";

const T = THREE;
const clamp = K.clamp;
const smooth = K.smooth;
const lerp = K.lerp;

function grp(parent, x = 0, y = 0, z = 0, name = "") {
  const g = new T.Group();
  g.position.set(x, y, z);
  if (name) g.name = name;
  parent.add(g);
  return g;
}

function addBox(parent, x, y, z, w, h, d, col, shadow = true, solid = false) {
  const m = K.box(w, h, d, col && col.isMaterial ? col : K.mat(col), { pos: [x, y, z], cast: shadow, receive: true, solid });
  parent.add(m);
  return m;
}

function addSign(parent, x, y, z, w, h, text, bg = "#2B2118", fg = "#F5E2B2", font = "bold 120px Georgia") {
  const s = K.signBoard({ pos: [x, y, z], w, h, text, bg, color: fg, font, emissive: 0.28 });
  parent.add(s);
  return s;
}

function makePaperCardTex(key, title, lines, stamp = "", bg = "#F7F1E2", ink = "#221D29", accent = "#962F47") {
  return K.canvasTexture("card25d:" + key, 768, 960, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#3A2C22"; c.lineWidth = 10; c.strokeRect(24, 24, w - 48, h - 48);
    c.fillStyle = accent; c.font = "bold 54px Georgia"; c.textAlign = "center";
    c.fillText(title, w / 2, 118, w - 96);
    c.fillRect(72, 152, w - 144, 6);
    c.fillStyle = ink; c.textAlign = "left"; c.font = "bold 44px Georgia";
    lines.forEach((ln, i) => {
      if (i === lines.length - 1 && ln.includes("NO BROWN")) {
        c.fillStyle = "rgba(255,224,96,0.75)";
        c.fillRect(58, 224 + i * 74 - 42, w - 116, 68);
        c.strokeStyle = accent; c.lineWidth = 5;
        c.strokeRect(58, 224 + i * 74 - 42, w - 116, 68);
        c.fillStyle = accent;
      }
      c.fillText(ln, 76, 224 + i * 74, w - 152);
    });
    if (stamp) {
      c.save(); c.translate(w - 220, h - 190); c.rotate(-0.22);
      c.strokeStyle = accent; c.lineWidth = 9;
      c.strokeRect(-140, -48, 280, 96);
      c.fillStyle = accent; c.font = "bold 44px Arial"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(stamp, 0, 2);
      c.restore();
    }
    // Faux body lines at bottom
    c.fillStyle = "rgba(40,32,28,0.28)";
    for (let i = 0; i < 4; i++) c.fillRect(76, 620 + i * 42, i === 3 ? w * 0.45 : w - 152, 12);
  });
}

function addRoomLighting(root, { sky = "#FFD8B8", ground = "#5B3B3A", hemi = 1.05, keyPos = [4.5, 6.2, 5.0], keyColor = "#FFF2D6", keyInt = 1.75 } = {}) {
  root.add(new T.HemisphereLight(sky, ground, hemi));
  const key = new T.DirectionalLight(keyColor, keyInt);
  key.position.set(keyPos[0], keyPos[1], keyPos[2]);
  key.castShadow = false;
  root.add(key);
}

// =============================================================================
// 1. HAU TRUONG — Backstage Dressing Room (ep_004: Van Halen Brown M&M's)
// =============================================================================
export function buildHauTruong(root) {
  const s = grp(root, 0, 0, 0, "set_hau_truong");
  const wTex = K.wallTex("ht_wall_v6", "#563858", "#4B2F4D");
  wTex.wrapS = wTex.wrapT = T.RepeatWrapping; wTex.repeat.set(3.5, 1.5);
  s.add(K.roomShell({ w: 9.6, d: 8.6, h: 3.6, center: [0, 0, 1.45], wallTex: wTex, floorColor: "#683445", ceiling: true }));

  // Vanity mirror + 18 glowing tungsten bulbs behind characters (z = -2.35)
  addBox(s, 0, 1.88, -2.42, 2.95, 2.58, 0.14, "#302337", true, true);
  addBox(s, 0, 1.88, -2.33, 2.60, 2.24, 0.06, K.mat("#7A8B9E", { roughness: 0.25, metalness: 0.35 }), false);
  const bulbMat = K.mat("#FFEAAA", { emissive: "#FFBA4F", emissiveIntensity: 1.35, roughness: 0.2 });
  for (let j = -4; j <= 4; j++) {
    for (const d of [-1, 1]) {
      const b = K.mesh(new T.SphereGeometry(0.068, 12, 8), bulbMat, { pos: [d * 1.38, 1.88 + j * 0.265, -2.29], cast: false });
      s.add(b);
    }
  }
  s.add(K.door({ pos: [-2.45, 0, -2.79] }));
  const board = addSign(s, 0, 2.38, -2.22, 2.0, 0.44, "VAN HALEN  •  1980", "#652D43", "#FFEAB8");
  const pinkSpot = new T.PointLight("#FF6D94", 2.8, 5.2, 1.4);
  pinkSpot.position.set(1.9, 2.45, -1.0);
  s.add(pinkSpot);
  const warmFront = new T.PointLight("#FFE1B0", 1.8, 6.0, 1.4);
  warmFront.position.set(-0.6, 2.35, 1.8);
  s.add(warmFront);
  addRoomLighting(s, { sky: "#F2C6DC", ground: "#522E3D", hemi: 0.92, keyPos: [2.2, 4.4, 4.8], keyInt: 1.45 });

  // Foreground red carpet where the swiped bowl lands upside-down (z = 2.48)
  s.add(K.box(5.6, 0.02, 2.2, K.mat("#873449"), { pos: [0, 0.01, 2.52], cast: false }));

  // FOREGROUND TABLE AT z = +1.17 (characters stand BEHIND at z = +0.15!)
  const tableZ = 1.17;
  const tbl = grp(s, 0, 0, tableZ, "backstage_table");
  tbl.add(K.table({ pos: [0, 0, 0], w: 2.28, d: 1.06, h: 0.76, color: "#985C49" }));

  // Glass candy bowl packed with 70 glossy M&Ms (stateless spill physics!)
  const bowl = grp(s, 0.0, 0.766, tableZ, "candy_bowl");
  const glassDome = K.mesh(
    new T.SphereGeometry(0.34, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new T.MeshStandardMaterial({ color: "#A8E0FF", roughness: 0.14, metalness: 0.25, opacity: 0.30, transparent: true, side: T.DoubleSide, depthWrite: false }),
    { pos: [0, 0.25, 0], cast: false }
  );
  bowl.add(glassDome);
  bowl.add(K.mesh(new T.TorusGeometry(0.338, 0.013, 10, 44), K.mat("#D8ECF6", { roughness: 0.2 }), { pos: [0, 0.25, 0], rot: [Math.PI / 2, 0, 0], cast: false }));
  bowl.scale.y = 0.76;

  const BROWN = [0, 7, 12, 18];
  const pieces = [];
  const r = K.rng("mnm_v6");
  const cols = ["#E52937", "#009EF0", "#FCCA26", "#33BA58", "#F26C1D"];
  const candyGeo = new T.SphereGeometry(0.044, 16, 10);
  const candyMats = cols.map((c) => K.mat(c, { roughness: 0.28 }));
  const brownMat = K.mat("#612713", { roughness: 0.28 });
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996;
    const d = i < 44 ? 0.0435 * Math.sqrt(i) : 0.050 * Math.sqrt(i - 43);
    const x = d * Math.cos(a), z = d * Math.sin(a), y = i < 44 ? 0.258 - 0.046 * d : 0.155;
    const isBrown = BROWN.includes(i);
    const m = new T.Mesh(candyGeo, isBrown ? brownMat : candyMats[i % cols.length]);
    m.scale.y = 0.65;
    m.position.set(x, y + (isBrown ? 0.028 : 0), z);
    m.rotation.set(r() * 0.6, r() * 6, r() * 0.6);
    m.castShadow = true;
    s.add(m);
    pieces.push({ m, x, y: m.position.y, z, vx: r() * 1.65 - 0.72, vz: r() * 1.0 + 0.52, h: r() * 0.34 + 0.12, f: r() * 0.14, isBrown });
  }

  // White saucer for picked brown M&Ms (right side of foreground table)
  const saucer = grp(s, 0.62, 0.766, tableZ + 0.08, "saucer");
  saucer.add(K.cyl(0.16, 0.10, 0.024, K.mat("#F5EFE4", { roughness: 0.38 }), { pos: [0, 0.012, 0] }, 28));

  // Tour Rider contract paper sheet (left side) + 16-sheet stack + stand-up plaque
  const riderTex = makePaperCardTex("tour_rider_v6", "TOUR RIDER", [
    "ARTICLE 126:",
    "MUNCHIES — M&M'S",
    "WARNING: ABSOLUTELY",
    "NO BROWN ONES!",
  ], "LOCKED");
  const rider = K.mesh(new T.PlaneGeometry(0.56, 0.68), new T.MeshStandardMaterial({ map: riderTex, roughness: 0.9 }), {
    pos: [-0.66, 0.774, tableZ + 0.02], rot: [-Math.PI / 2, 0, -0.06], cast: false, flat: true, name: "tour_rider",
  });
  s.add(rider);

  const pile = grp(s, -1.04, 0.76, tableZ - 0.28, "contract_pile");
  for (let i = 0; i < 10; i++) addBox(pile, 0.008 * Math.sin(i * 2.1), 0.01 + i * 0.018, 0.008 * Math.cos(i * 1.7), 0.32, 0.016, 0.24, i % 2 ? "#F7F0DF" : "#E9DFC8", false);
  const plaque = grp(s, 0.78, 0.76, tableZ - 0.22, "no_brown_plaque");
  addBox(plaque, 0, 0.14, -0.02, 0.54, 0.26, 0.025, "#5A3826", false);
  addSign(plaque, 0, 0.14, 0, 0.50, 0.22, "NO BROWN\nM&M'S", "#FFF2CD", "#8A2A20", "bold 170px Georgia");

  const updateSpill = (uRaw, pickProgress = 0) => {
    const u = clamp(uRaw || 0, 0, 1);
    const spilled = u > 0.002;
    if (spilled) {
      const fall = Math.min(1, u / 0.74);
      const bounce = Math.max(0, u - 0.74) / 0.26;
      const bx = 0.24 * u;
      const bz = tableZ + 1.18 * u;
      const by = 0.766 * (1 - fall * fall) + 0.44 * fall * (1 - fall) + 0.21 * (fall * fall) + 0.06 * Math.sin(bounce * Math.PI);
      bowl.position.set(bx, Math.max(0.21, by), bz);
      bowl.rotation.set(Math.PI * Math.min(1, u * 1.14), 0, 0.14 * u);
    } else {
      bowl.position.set(0, 0.766, tableZ);
      bowl.rotation.set(0, 0, 0);
    }
    pieces.forEach((p, i) => {
      p.m.visible = true;
      if (spilled) {
        const q = smooth((u - p.f) / 0.80);
        const start = 0.766 + 0.76 * p.y;
        const tt = Math.min(1, q / 0.72);
        const bnc = Math.max(0, q - 0.72) / 0.28;
        p.m.position.set(
          p.x + p.vx * q,
          Math.max(0.048, start * (1 - tt * tt) + p.h * 2.5 * tt * (1 - tt) + 0.048 * tt + 0.09 * Math.sin(bnc * Math.PI)),
          tableZ + p.z + (0.68 + p.vz) * q
        );
        p.m.rotation.x = 0.3 * Math.sin(i) + Math.PI * 2 * q;
      } else {
        const bi = BROWN.indexOf(i);
        const q = bi >= 0 ? smooth((pickProgress - bi * 0.25) / 0.28) : 0;
        p.m.position.set(
          p.x + (0.57 + 0.04 * (bi % 2) - p.x) * q,
          0.766 + 0.76 * p.y + (0.04 - 0.76 * p.y) * q + 0.42 * q * (1 - q),
          tableZ + p.z + (0.08 + 0.03 * Math.floor(bi / 2) - p.z) * q
        );
        p.m.rotation.x = 0.3 * Math.sin(i);
      }
    });
  };
  updateSpill(0, 0);

  return {
    context: "backstage",
    tableZ,
    marks: {
      L: { pos: [-0.66, 0, 0.15], rotY: 0.28 },
      R: { pos: [0.66, 0, 0.15], rotY: -0.28 },
      C: { pos: [0.0, 0, 0.15], rotY: 0.0 },
    },
    anchors: {
      establish:    { pos: [0.35, 1.56, 4.95], look: [0.0, 1.12, 0.35], fov: 39 },
      two_shot:     { pos: [0.28, 1.48, 4.55], look: [0.0, 1.08, 0.42], fov: 38 },
      left:         { pos: [0.18, 1.46, 3.85], look: [-0.46, 1.10, 0.28], fov: 35 },
      right:        { pos: [-0.18, 1.46, 3.85], look: [0.46, 1.10, 0.28], fov: 35 },
      macro_bowl:   { pos: [0.02, 1.56, 1.98], look: [0.0, 0.90, tableZ], fov: 35 },
      carpet_floor: { pos: [0.30, 1.58, 3.88], look: [0.18, 0.16, 2.28], fov: 40 },
      rider_page:   { pos: [-0.64, 1.88, 1.54], look: [-0.66, 0.774, tableZ + 0.02], fov: 34 },
    },
    propAnchors: {
      bat_keo: "macro_bowl",
      hop_dong: "rider_page",
    },
    updateSpill,
    updateState({ u, ev, idx, events, propKey }) {
      const priorSwiped = Array.isArray(events) && events.slice(0, idx).some(
        (pe) => pe && pe.location === "hau_truong" && (pe.inferredPose === "swipe_bowl" || /hat bat|gat bat|do keo/i.test(pe.text || ""))
      );
      const isSwipeNow = Boolean(ev && (ev.inferredPose === "swipe_bowl" || /hat bat|gat bat|do keo/i.test(ev.text || "")));
      const isPickBeat = Boolean(ev && /nhat|chon|tach|dau bep|chef/i.test(ev.text || ""));
      const spillU = isSwipeNow ? clamp((u - 0.14) / 0.56) : (priorSwiped ? 1.0 : 0.0);
      const pickP = (!isSwipeNow && !priorSwiped && (isPickBeat || propKey === "bat_keo")) ? clamp(u * 1.1) : 0.0;
      board.position.x = isSwipeNow ? 0.36 : 0;
      updateSpill(spillU, pickP);
    },
  };
}

// =============================================================================
// 2. PHONG BAN DO — 1937 Drafting Room (ep_001: Agloe Paper Town)
// =============================================================================
export function buildPhongBanDo(root) {
  const s = grp(root, 0, 0, 0, "set_phong_ban_do");
  const BACK_Z = -2.85;
  const fTex = K.woodPlanksTex("dr_floor_v6", "#7A4A35", { plank: 64 });
  fTex.wrapS = fTex.wrapT = T.RepeatWrapping; fTex.repeat.set(5, 5);
  s.add(K.mesh(new T.PlaneGeometry(10.5, 9.5), K.mat("#FFFFFF", { map: fTex, roughness: 0.85 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0, 0.9], cast: false }));

  const wTex = K.wallTex("dr_wall_v6", "#6E5766", "#634C5C");
  wTex.wrapS = wTex.wrapT = T.RepeatWrapping; wTex.repeat.set(4, 1.4);
  const wallM = K.mat("#FFFFFF", { map: wTex });
  const H = 3.45;
  // Back wall with TRUE cut-out mullioned window (x: 1.05..2.95, y: 1.05..2.70)
  const wx0 = 1.05, wx1 = 2.95, wy0 = 1.05, wy1 = 2.70;
  const bw = (x0, x1, y0, y1) => addBox(s, (x0 + x1) / 2, (y0 + y1) / 2, BACK_Z - 0.1, x1 - x0, y1 - y0, 0.2, wallM, true, true);
  bw(-5.0, wx0, 0, H); bw(wx1, 5.0, 0, H); bw(wx0, wx1, 0, wy0); bw(wx0, wx1, wy1, H);
  addBox(s, -5.0, H / 2, 1.2, 0.2, H, 9.0, wallM, false, true);
  addBox(s, 5.0, H / 2, 1.2, 0.2, H, 9.0, wallM, false, true);
  addBox(s, 0, H + 0.1, 1.2, 10.2, 0.2, 9.0, "#3A2C34", false, true);
  // Wainscot
  addBox(s, 0, 0.48, BACK_Z + 0.03, 9.8, 0.96, 0.05, "#523326", false);
  addBox(s, 0, 0.98, BACK_Z + 0.04, 9.8, 0.06, 0.08, "#4A2E22", false);
  // Window mullions + curtains + glowing dusk NYC skyline parallax outside
  const frameM = K.mat("#3A2620", { roughness: 0.6 });
  addBox(s, (wx0 + wx1) / 2, wy0 - 0.02, BACK_Z + 0.02, wx1 - wx0 + 0.14, 0.08, 0.28, frameM, false);
  addBox(s, (wx0 + wx1) / 2, (wy0 + wy1) / 2, BACK_Z - 0.08, wx1 - wx0, 0.05, 0.06, frameM, false);
  addBox(s, (wx0 + wx1) / 2, (wy0 + wy1) / 2, BACK_Z - 0.08, 0.05, wy1 - wy0, 0.06, frameM, false);
  for (const cx of [wx0 - 0.14, wx1 + 0.14]) addBox(s, cx, 1.92, BACK_Z + 0.12, 0.32, 2.25, 0.08, "#7A2F38", false);
  const skyTex = K.gradientTex("dr_sky_v6", [[0, "#2B2C5A"], [0.45, "#5A4D86"], [0.75, "#C77B6A"], [1, "#E8A86A"]]);
  s.add(K.parallaxPlane(skyTex, 14, 7.5, [2.0, 2.2, -9.2], 0, { emissive: 1.0 }));
  s.add(K.parallaxPlane(K.skylineTexture("dr_sky2_v6", { seed: "far_nyc", color: "#3A3560", lit: 0.10, hMin: 120, hMax: 300 }), 12, 5.5, [2.0, 1.85, -7.2], 0, { emissive: 1.0 }));
  s.add(K.parallaxPlane(K.skylineTexture("dr_sky1_v6", { seed: "near_nyc", color: "#2A2440", lit: 0.20, hMin: 160, hMax: 420 }), 10, 4.6, [2.0, 1.55, -5.2], 0, { emissive: 1.0 }));

  // Wall maps, clock, globe cabinet, stools, rug
  [[-3.15, 1.72], [-1.90, 1.72], [-0.65, 1.72]].forEach(([x, y], i) => {
    const tex = K.roadMapTexture("wall_map_v6_" + i, { seed: "wm" + i, labels: false, cross: [0.3 + i * 0.2, 0.45] }, 512, 362);
    s.add(K.framedPicture(tex, 1.02, 0.72, { pos: [x, y, BACK_Z + 0.04] }));
  });
  const clock = K.wallClock({ pos: [-1.90, 2.74, BACK_Z + 0.04], r: 0.27 });
  s.add(clock);
  addBox(s, -3.55, 0.50, -2.38, 1.05, 1.0, 0.65, "#5A3826", true, true);
  const globeTex = K.canvasTexture("globe_v6", 512, 256, (c) => {
    c.fillStyle = "#8FB0B8"; c.fillRect(0, 0, 512, 256);
    const r = K.rng("globe_v6"); c.fillStyle = "#C9B98A";
    for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(r() * 512, 40 + r() * 170, 30 + r() * 60, 20 + r() * 40, r() * 3, 0, Math.PI * 2); c.fill(); }
  });
  s.add(K.cyl(0.03, 0.09, 0.14, K.mat("#3A2620"), { pos: [-3.55, 1.07, -2.38] }));
  s.add(K.mesh(new T.SphereGeometry(0.20, 24, 14), new T.MeshStandardMaterial({ map: globeTex, roughness: 0.5 }), { pos: [-3.55, 1.33, -2.38] }));
  s.add(K.roundStool({ pos: [-2.45, 0, -2.05], h: 0.46 }));
  s.add(K.roundStool({ pos: [-1.35, 0, -2.05], h: 0.46 }));

  const rugTex = K.canvasTexture("dr_rug_v6", 512, 256, (c) => {
    c.fillStyle = "#5A2630"; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = "#C99A3B"; c.lineWidth = 10; c.strokeRect(20, 20, 472, 216);
    c.strokeStyle = "#2E3A5A"; c.lineWidth = 6; c.strokeRect(40, 40, 432, 176);
  });
  s.add(K.mesh(new T.PlaneGeometry(3.8, 2.4), K.mat("#FFFFFF", { map: rugTex, roughness: 1 }), { rot: [-Math.PI / 2, 0, 0], pos: [0.1, 0.005, 0.0], cast: false }));

  // FOREGROUND TILTED DRAFTING TABLE AT z = +0.20 (cartographers stand BEHIND at z = -0.62!)
  const tableZ = 0.20;
  const tableX = 0.08;
  const yFront = 0.64, yBack = 0.84, tD = 1.36, tW = 2.28;
  const tilt = Math.atan2(yBack - yFront, tD);
  const top = grp(s, tableX, (yFront + yBack) / 2, tableZ, "drafting_top");
  top.rotation.x = tilt;
  addBox(top, 0, -0.025, 0, tW, 0.05, tD, "#8C5A3C", true, true);
  addBox(top, 0, 0.015, tD / 2 - 0.02, tW, 0.032, 0.032, "#5A3626", false);

  const mapW = 1.88, mapH = mapW / (2048 / 1448);
  const mapTex = K.roadMapTexture("catskills_agloe_v6", {
    title: "CATSKILLS · 1937",
    subtitle: "GENERAL DRAFTING CO.",
    seed: "gd1",
    mark: { uv: [0.60, 0.56], label: "Agloe", size: 54, color: "#2A2226", ring: true },
  });
  const mapPlane = K.mesh(new T.PlaneGeometry(mapW, mapH), new T.MeshStandardMaterial({ map: mapTex, roughness: 0.9 }), {
    rot: [-Math.PI / 2, 0, 0], pos: [0, 0.003, -0.02], cast: false, flat: true, name: "map_sheet",
  });
  top.add(mapPlane);

  const [cxL, czL] = K.uvToLocal([0.60, 0.56], mapW, mapH);
  // Hopping wooden letter blocks: O G L E A → A G L O E
  const blocks = {};
  const fromX = { O: -0.44, G: -0.22, L: 0.0, E: 0.44, A: 0.66 };
  const toX   = { A: -0.44, G: -0.22, L: 0.0, O: 0.22, E: 0.44 };
  const order = ["O", "G", "L", "E", "A"];
  for (const ch of order) {
    const own = "OGL".includes(ch);
    const bg = new T.Group();
    addBox(bg, 0, 0.09, 0, 0.17, 0.17, 0.075, own ? "#2F5D7C" : "#C2562E", true);
    const ft = K.textTex("blk_v6_" + ch, ch, { w: 192, h: 192, bg: "#F6E8C8", color: own ? "#1F4560" : "#96381A", font: "bold 150px Georgia" });
    bg.add(K.mesh(new T.PlaneGeometry(0.14, 0.14), new T.MeshStandardMaterial({ map: ft, emissiveMap: ft, emissive: "#FFFFFF", emissiveIntensity: 0.2, roughness: 0.8 }), { pos: [0, 0.09, 0.04], cast: false }));
    bg.rotation.x = -tilt;
    top.add(bg);
    blocks[ch] = bg;
  }

  // Animated 2.5D writing hand + pencil & gliding magnifier
  const pen = K.pencil();
  pen.rotation.set(0.15, 0.4, -0.55);
  top.add(pen);
  const hand = K.handSprite("#EDE6D6", "otto_v6");
  top.add(hand);
  const mag = K.magnifier({ r: 0.115, handle: 0.19 });
  mag.position.set(cxL + 0.06, 0.014, czL - 0.02);
  top.add(mag);

  // Table legs
  const legM = K.mat("#4E301F", { roughness: 0.7 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const ly = sz > 0 ? yFront - 0.06 : yBack - 0.08;
    addBox(s, tableX + sx * (tW / 2 - 0.12), ly / 2, tableZ + sz * (tD / 2 - 0.12), 0.07, ly, 0.07, legM, true, true);
  }
  const lamp = K.deskLamp({ base: [tableX - tW / 2 + 0.14, yFront + 0.02, tableZ + 0.46], head: [tableX - 0.72, 1.28, tableZ + 0.24], aim: [tableX + 0.16, 0.74, tableZ - 0.04], intensity: 6.5, color: "#FFD2A0" });
  s.add(lamp.group);

  addRoomLighting(s, { sky: "#9492C8", ground: "#3A2630", hemi: 1.0, keyPos: [4.2, 5.2, 4.6], keyColor: "#FFD7AE", keyInt: 1.45 });

  return {
    context: "drafting_office",
    tableZ,
    clock: clock.userData,
    marks: {
      L: { pos: [-0.46, 0, -0.62], rotY: 0.26 },
      R: { pos: [0.62, 0, -0.62], rotY: -0.26 },
      C: { pos: [0.06, 0, -0.62], rotY: 0.0 },
    },
    anchors: {
      establish:     { pos: [0.42, 1.56, 4.35], look: [0.06, 1.08, -0.15], fov: 39 },
      two_shot:      { pos: [0.32, 1.48, 3.85], look: [0.06, 1.05, -0.22], fov: 38 },
      left:          { pos: [0.22, 1.46, 3.25], look: [-0.34, 1.08, -0.45], fov: 35 },
      right:         { pos: [-0.20, 1.46, 3.25], look: [0.48, 1.08, -0.45], fov: 35 },
      map_write:     { pos: [tableX + 0.22, 2.02, tableZ + 1.08], look: [tableX + 0.08, 0.76, tableZ - 0.06], fov: 36 },
      map_magnifier: { pos: [tableX + 0.28, 1.72, tableZ + 0.88], look: [tableX + cxL + 0.04, 0.76, tableZ + czL - 0.08], fov: 33 },
    },
    propAnchors: {
      ban_do: "map_write",
      kinh_lup: "map_magnifier",
    },
    updateState({ t, u, propKey }) {
      const showMag = propKey === "kinh_lup";
      mag.visible = showMag;
      const showHand = !showMag;
      pen.visible = showHand;
      hand.visible = showHand;
      const writeU = clamp(u);
      if (showHand) {
        pen.position.set(cxL + 0.02 + Math.sin(t * 9.0) * 0.025 + writeU * 0.14, 0.012, czL - 0.03 + Math.cos(t * 7.0) * 0.015);
        K.grip(hand, pen);
      }
      if (showMag) {
        mag.position.set(cxL + 0.05 + Math.sin(u * Math.PI) * 0.09, 0.018, czL - 0.04 + Math.cos(u * Math.PI * 0.8) * 0.04);
      }
      order.forEach((ch, i) => {
        const e = K.EASE.glide(clamp(u * 1.35 - i * 0.08, 0, 1));
        const g = blocks[ch];
        const hop = Math.sin(Math.PI * e);
        g.position.set(lerp(fromX[ch], toX[ch], e), 0.004 + hop * (fromX[ch] === toX[ch] ? 0 : 0.06), -0.40 + hop * (ch === "A" || ch === "E" ? 0.16 : -0.09));
        g.rotation.y = 0.4 * hop * (i % 2 ? 1 : -1);
      });
    },
  };
}

// =============================================================================
// 3. NGA TU AGLOE — Catskills Crossroads & AGLOE GENERAL STORE (ep_001)
// =============================================================================
export function buildNgaTuAgloe(root) {
  const s = grp(root, 0, 0, 0, "set_nga_tu_agloe");
  s.add(K.skyDome({ stops: [[0, "#3E4F96"], [0.38, "#7C96CE"], [0.50, "#C9A7C0"], [0.56, "#E8B88A"], [1, "#E8B88A"]], r: 95, key: "agloe_sky_v6" }));
  s.add(K.parallaxRing({ tex: K.hillTexture("ag_h3_v6", { color: "#8A7FA8", top: 210, amp: 55, trees: false }), R: 58, h: 24, y: 5.5, emissive: 0.78 }));
  s.add(K.parallaxRing({ tex: K.hillTexture("ag_h2_v6", { color: "#5E7A52", top: 270, amp: 38, trees: true }), R: 38, h: 15, y: 3.2, emissive: 0.72 }));

  s.add(K.groundPlane({ size: 120, tex: K.groundTexture("grass"), repeat: 28 }));
  s.add(K.road({ from: [0, -50], to: [0, 50], width: 2.8, kind: "dirt", y: 0.01 }));
  s.add(K.road({ from: [-50, 0], to: [50, 0], width: 2.8, kind: "dirt", y: 0.012 }));
  s.add(K.fence({ from: [-2.2, 2.4], to: [-2.2, 18] }));
  s.add(K.fence({ from: [2.2, 2.4], to: [2.2, 18] }));
  s.add(K.fence({ from: [-2.6, -2.0], to: [-18, -2.0] }));

  [[-5.2, -4.6, 1.25], [-8.0, -1.8, 1.05], [6.4, -4.2, 1.35], [8.5, 4.5, 1.2]].forEach(([x, z, sc], i) => {
    s.add(K.tree({ pos: [x, 0, z], s: sc, seed: "agtree_" + i }));
  });
  s.add(K.pole({ pos: [-3.4, 0, -2.2], h: 4.8 }));
  s.add(K.pole({ pos: [5.4, 0, -2.2], h: 4.8 }));

  // AGLOE GENERAL STORE — wooden country storefront at crossroads corner!
  s.add(K.storefront({
    pos: [0.0, 0, -4.55], w: 5.8, h: 4.1, d: 4.0,
    color: "#B89A6E", sign: "AGLOE GENERAL STORE", signBg: "#2E3E2E", signColor: "#F6E2AC", awning: "#8C3028", lit: 0.65, name: "agloe_store",
  }));
  // Roadside sign & vintage 1930s car
  s.add(K.signBoard({ pos: [-2.35, 0, -1.15], rotY: 0.25, w: 1.45, h: 0.42, text: "AGLOE, N.Y.", bg: "#F4EEDC", color: "#291B24", font: "bold 110px Georgia", posts: true, postH: 1.15 }));
  s.add(K.car({ pos: [3.2, 0, -0.55], rotY: 1.05, color: "#8A3236", style: "vintage" }));
  addRoomLighting(s, { sky: "#D8D6F2", ground: "#6E5A44", hemi: 1.18, keyPos: [7.0, 7.5, 6.0], keyColor: "#FFE2BA", keyInt: 1.75 });

  return {
    context: "country_crossroads",
    fog: { color: 0xB79AAE, density: 0.015 },
    marks: {
      L: { pos: [-0.74, 0, 0.35], rotY: 0.25 },
      R: { pos: [0.74, 0, 0.35], rotY: -0.25 },
      C: { pos: [0.0, 0, 0.35], rotY: 0.0 },
    },
    anchors: {
      establish: { pos: [-0.55, 1.72, 6.35], look: [0.1, 1.38, -2.0], fov: 41 },
      two_shot:  { pos: [-0.25, 1.48, 4.95], look: [0.0, 1.16, -0.4], fov: 39 },
      left:      { pos: [0.18, 1.42, 3.85], look: [-0.55, 1.15, 0.2], fov: 35 },
      right:     { pos: [-0.18, 1.42, 3.85], look: [0.55, 1.15, 0.2], fov: 35 },
    },
    propAnchors: {},
    updateState() {},
  };
}

// =============================================================================
// 4. NGAN HANG CO — 1916 Bank of Vernal Street (ep_002 — ZERO PYRAMIDS!)
// =============================================================================
export function buildNganHangCo(root) {
  const s = grp(root, 0, 0, 0, "set_ngan_hang_co");
  s.add(K.skyDome({ stops: [[0, "#B27059"], [0.42, "#CD9965"], [0.62, "#E8C8AE"], [1, "#E8C8AE"]], r: 95, key: "vernal_sky_v6" }));
  s.add(K.parallaxRing({ tex: K.hillTexture("vt_mesa_v6", { color: "#A26B4F", top: 280, amp: 28, trees: false }), R: 52, h: 16, y: 3.4, emissive: 0.78 }));

  s.add(K.groundPlane({ size: 120, tex: K.groundTexture("dirt"), repeat: 26 }));
  s.add(K.sidewalk({ from: [-10, -2.4], to: [10, -2.4], width: 2.2, h: 0.14, color: "#8A6A4A" }));

  // Flanking DRY GOODS & HOTEL storefronts
  s.add(K.storefront({ pos: [-5.35, 0, -5.6], w: 4.45, h: 3.9, d: 4.0, sign: "DRY GOODS", color: "#B58261", awning: "#8C3028" }));
  s.add(K.storefront({ pos: [5.35, 0, -5.6], w: 4.45, h: 3.9, d: 4.0, sign: "HOTEL", color: "#8D9FA0", awning: "#2E5448" }));
  for (const sx of [-1, 1]) {
    s.add(K.pole({ pos: [sx * 3.15, 0, -1.95], h: 5.0 }));
    s.add(K.bush({ pos: [sx * 2.85, 0, -2.25], s: 0.45 }));
  }

  // Full 2-story Red-Brick BANK OF VERNAL facade with stone cornices & timber scaffolding
  const brick = K.mat("#FFFFFF", { map: K.brickTex("utah_brick_v6", "#AD5037", "#DBAC83") });
  const front = grp(s, 0, 0, -3.08, "bank_of_vernal");
  addBox(front, 0, 2.38, 0, 5.5, 4.76, 0.28, brick, true, true);
  addBox(front, 0, 2.38, -2.0, 5.4, 4.82, 4.0, "#9A674A", true, true);
  for (const x of [-1.78, 0, 1.78]) for (const y of [1.05, 3.68]) {
    if (!x && y < 2) { front.add(K.door({ pos: [0, 0, 0.16] })); continue; }
    front.add(K.wallWindow({ pos: [x, y, 0.16], w: 1.06, h: 1.24 }));
  }
  for (const y of [2.10, 2.95, 4.62, 4.88]) addBox(front, 0, y, 0.14, 5.74, 0.12, 0.32, "#F0CF99", false);
  addSign(front, 0, 2.52, 0.22, 2.75, 0.50, "BANK OF VERNAL", "#2E2118", "#FCE6B0", "bold 118px Georgia");

  // Timber construction scaffolding
  const scaf = grp(s, 0, 0, -2.28, "scaffold");
  for (const x of [-2.62, -1.26, 1.26, 2.62]) addBox(scaf, x, 2.15, 0, 0.10, 4.3, 0.10, "#6F432B", true);
  for (const y of [1.80, 3.38]) addBox(scaf, 0, y, 0.06, 5.72, 0.12, 0.52, "#B69361", false);
  addSign(scaf, 0, 1.82, 0.36, 1.85, 0.36, "VERNAL  •  1916", "#794029", "#FFF2CF");

  // Foreground PARCEL POST crate + dropping red brick (tableZ = +0.86)
  const tableZ = 0.86;
  const parcel = grp(s, 0.0, 0, tableZ, "parcel_post_box");
  parcel.add(K.crate({ pos: [0, 0, 0], w: 0.78, h: 0.68, d: 0.58 }));
  addSign(parcel, 0, 0.50, 0.31, 0.68, 0.20, "PARCEL POST", "#F2D196", "#482522", "bold 115px Georgia");
  const brickProp = addBox(parcel, 0, 0.78, 0, 0.42, 0.17, 0.26, "#BE5636", true);

  // 10-spoke wooden freight wagon loaded with U.S. MAIL crates!
  const wagon = grp(s, 2.35, 0, -1.15, "mail_wagon");
  addBox(wagon, 0, 0.55, 0, 2.35, 0.22, 0.96, "#69432C", true, true);
  for (const side of [-1, 1]) for (const wx of [-0.78, 0.78]) {
    const wh = grp(wagon, wx, 0.36, side * 0.52);
    wh.add(K.mesh(new T.TorusGeometry(0.32, 0.044, 8, 28), K.mat("#412A22")));
    for (let j = 0; j < 5; j++) {
      const sp = addBox(wh, 0, 0, 0, 0.60, 0.032, 0.026, "#91653C", false);
      sp.rotation.z = (j * Math.PI) / 5;
    }
  }
  for (let x = -1; x <= 1; x++) for (let j = 0; j < 2; j++) {
    wagon.add(K.crate({ pos: [x * 0.64, 0.66 + j * 0.46, 0], w: 0.56, h: 0.45, d: 0.48, label: "U.S. MAIL" }));
  }

  addRoomLighting(s, { sky: "#FCE3C8", ground: "#8C5D42", hemi: 1.15, keyPos: [6.0, 8.2, 6.2], keyColor: "#FFE4BE", keyInt: 1.85 });

  return {
    context: "western_street",
    fog: { color: 0xE8C8AE, density: 0.017 },
    tableZ,
    marks: {
      L: { pos: [-0.82, 0, -0.15], rotY: 0.26 },
      R: { pos: [0.82, 0, -0.15], rotY: -0.26 },
      C: { pos: [0.0, 0, -0.18], rotY: 0.0 },
    },
    anchors: {
      establish:    { pos: [0.45, 1.92, 6.95], look: [0.0, 1.48, -1.6], fov: 41 },
      two_shot:     { pos: [-0.28, 1.48, 4.95], look: [0.0, 1.12, -0.2], fov: 39 },
      left:         { pos: [0.22, 1.42, 3.85], look: [-0.62, 1.10, -0.1], fov: 36 },
      right:        { pos: [-0.22, 1.42, 3.85], look: [0.62, 1.10, -0.1], fov: 36 },
      parcel_close: { pos: [0.05, 1.38, 2.75], look: [0.0, 0.52, tableZ], fov: 36 },
    },
    propAnchors: { can_buu_pham: "parcel_close" },
    updateState({ u }) {
      const drop = clamp(u * 1.8);
      brickProp.position.y = 0.78 + 0.52 * (1 - drop * drop);
      brickProp.rotation.y = u * 0.25;
    },
  };
}

// =============================================================================
// 5. BUU DIEN — Vernal Post Office w/ 60 Pigeonholes (ep_002)
// =============================================================================
export function buildBuuDien(root) {
  const s = grp(root, 0, 0, 0, "set_buu_dien");
  s.add(K.roomShell({ w: 9.6, d: 8.2, h: 3.5, center: [0, 0, 1.25], wallColor: "#377074", floorColor: "#855537", ceiling: true }));

  // 15 × 4 = 60 mail pigeonholes stuffed with angled cream envelopes!
  for (let x = -7; x <= 7; x++) {
    for (let j = 0; j < 4; j++) {
      addBox(s, x * 0.41, 1.05 + 0.33 * j, -2.62, 0.39, 0.31, 0.40, "#744931", false);
      addBox(s, x * 0.41, 1.05 + 0.33 * j, -2.41, 0.33, 0.25, 0.02, "#3A2721", false);
      if ((x + j + 10) % 3 !== 0) {
        const env = addBox(s, x * 0.41, 0.99 + 0.33 * j, -2.38, 0.24, 0.095, 0.035, "#F8DFAB", false);
        env.rotation.z = 0.10 * ((j % 3) - 1);
      }
    }
  }
  addSign(s, -0.35, 2.62, -2.52, 2.45, 0.40, "VERNAL   •   POST OFFICE", "#192B42", "#F7E4B6");

  // Rear sorting counter & stacked MAIL crates
  s.add(K.desk({ pos: [0, 0, -1.55], w: 4.2, color: "#5C3A26" }));
  s.add(K.tableLamp({ pos: [1.45, 0.78, -1.55] }));
  for (const x of [-2.45, 2.45]) for (let j = 0; j < 3; j++) {
    s.add(K.crate({ pos: [x, 0.48 * j, -1.15], w: 0.58, h: 0.47, d: 0.48, label: "MAIL", rotY: (j % 2 ? 0.08 : -0.06) }));
  }

  // FOREGROUND WEIGHING TABLE AT z = +0.28 (clerks stand BEHIND at z = -0.58!)
  const tableZ = 0.28;
  s.add(K.table({ pos: [0, 0, tableZ], w: 2.38, d: 0.96, h: 0.76, color: "#8A5638" }));

  const scale = grp(s, -0.06, 0, tableZ, "parcel_scale");
  addBox(scale, 0, 0.88, 0, 0.64, 0.22, 0.52, "#394A4F", true);
  scale.add(K.cyl(0.23, 0.23, 0.12, K.mat("#F4E9CD"), { rot: [Math.PI / 2, 0, 0], pos: [0, 0.92, 0.30] }, 28));
  for (let j = -4; j <= 4; j++) {
    const tk = addBox(scale, 0.18 * Math.sin(j * 0.35), 0.92 + 0.18 * Math.cos(j * 0.35), 0.365, 0.008, 0.032, 0.008, j > 2 ? "#C2242B" : "#54362D", false);
    tk.rotation.z = -j * 0.35;
  }
  const pointer = addBox(scale, 0, 0.92, 0.375, 0.018, 0.17, 0.015, "#AF2C31", false);
  const brickCrate = K.crate({ pos: [0, 1.00, 0], w: 0.56, h: 0.28, d: 0.42, label: "BRICKS" });
  scale.add(brickCrate);

  // 50 LB ½ PRICE rate plaque & gold coin stacks
  const rate = grp(s, 0.76, 0.76, tableZ + 0.08, "rate_plaque");
  addBox(rate, 0, 0.02, -0.03, 0.30, 0.04, 0.12, "#5A3826", false);
  addSign(rate, 0, 0.24, 0, 0.60, 0.40, "50 LB\n½ PRICE", "#F3D492", "#691E27", "bold 190px Georgia");
  s.add(K.coinStack({ pos: [0.36, 0.76, tableZ + 0.24], n: 8 }));
  s.add(K.coinStack({ pos: [0.44, 0.76, tableZ + 0.26], n: 5 }));

  addRoomLighting(s, { sky: "#CBE8E6", ground: "#6A4732", hemi: 1.05, keyPos: [3.2, 5.2, 4.8], keyColor: "#FFF0D0", keyInt: 1.65 });

  return {
    context: "post_office",
    tableZ,
    marks: {
      L: { pos: [-0.90, 0, -0.58], rotY: 0.28 },
      R: { pos: [0.76, 0, -0.58], rotY: -0.26 },
      C: { pos: [0.0, 0, -0.58], rotY: 0.0 },
    },
    anchors: {
      establish:   { pos: [0.38, 1.66, 4.75], look: [0.0, 1.22, -0.35], fov: 40 },
      two_shot:    { pos: [0.26, 1.60, 4.30], look: [0.0, 1.18, -0.22], fov: 39 },
      left:        { pos: [0.18, 1.56, 3.65], look: [-0.56, 1.18, -0.35], fov: 36 },
      right:       { pos: [-0.18, 1.56, 3.65], look: [0.48, 1.18, -0.35], fov: 36 },
      weigh_close: { pos: [0.06, 1.24, 1.98], look: [-0.04, 0.96, tableZ], fov: 35 },
    },
    propAnchors: { can_buu_pham: "weigh_close" },
    updateState({ u }) {
      const drop = smooth(u / 0.45);
      brickCrate.position.y = 1.00 + 0.28 * (1 - drop);
      const ang = 1.22 - 2.15 * drop;
      pointer.rotation.z = ang;
      pointer.position.x = -0.085 * Math.sin(ang);
      pointer.position.y = 0.92 + 0.085 * Math.cos(ang);
    },
  };
}

// =============================================================================
// 6. CANG BIEN — 1875 British Harbour & Plimsoll Steamship (ep_003)
// =============================================================================
export function buildCangBien(root) {
  const s = grp(root, 0, 0, 0, "set_cang_bien");
  s.add(K.skyDome({ stops: [[0, "#6E8594"], [0.52, "#9CB5BA"], [0.76, "#CED9D4"], [1, "#CED9D4"]], r: 95, key: "harbour_sky_v6" }));
  const sea = K.waterPlane({ w: 110, d: 80, pos: [0, -0.17, -6], color: "#246178" });
  s.add(sea);

  // 7.2m faceted-prow steamship angled -12.5° behind the stone quay dock!
  const ship = grp(s, 0.0, 0.0, -3.15, "plimsoll_steamship");
  ship.rotation.y = -0.22;
  addBox(ship, 0, 0.53, 0, 7.2, 2.08, 1.73, "#202F41", true, true);
  addBox(ship, 0, -0.08, 0.875, 7.2, 0.94, 0.04, "#AD432F", false);
  addBox(ship, 0, 1.50, 0.87, 7.3, 0.12, 0.07, "#FCDA9B", false);

  // Knife-edge flared prow
  const facet = (v, col) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(v.flat(), 3));
    geo.setIndex(v.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
    geo.computeVertexNormals();
    ship.add(K.mesh(geo, K.mat(col, { side: T.DoubleSide, flatShading: true }), { cast: true }));
  };
  for (const side of [-1, 1]) {
    const pt = (y, z = 0) => [z ? 3.594 : 3.81 + 0.44 * (y + 0.51), y, z * side];
    for (const [lo, hi, c] of [[-0.51, 0.39, "#AD432F"], [0.39, 1.44, "#23374F"], [1.44, 1.56, "#FCDA9B"]]) {
      facet([pt(lo, 0.868), pt(lo), pt(hi), pt(hi, 0.868)], c);
    }
  }
  facet([[3.59, 1.565, -0.87], [3.59, 1.565, 0.87], [4.73, 1.565, 0]], "#815D43");

  for (let j = -6; j <= 6; j++) {
    ship.add(K.cyl(0.09, 0.09, 0.04, K.mat("#C9C7A2", { roughness: 0.35 }), { pos: [j * 0.52, 1.25, 0.885], rot: [Math.PI / 2, 0, 0] }, 14));
  }
  addBox(ship, -1.84, 1.96, 0, 2.16, 0.80, 1.44, "#F3DEB1", true);
  addBox(ship, -1.84, 2.38, 0, 2.34, 0.10, 1.62, "#362C33", true);
  for (let j = 0; j < 4; j++) addBox(ship, -2.57 + j * 0.48, 2.04, 0.73, 0.32, 0.32, 0.025, "#405568", false);

  const funnel = grp(ship, 0.01, 2.30, 0, "ship_funnel");
  funnel.add(K.cyl(0.39, 0.43, 1.54, K.mat("#C24C29")), K.cyl(0.41, 0.415, 0.27, K.mat("#2C222F"), { pos: [0, 0.72, 0] }));
  const smokeTex = K.softDotTex("coal_smoke_v6", "75,85,102");
  const smoke = Array.from({ length: 12 }, () => {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0.45 }));
    funnel.add(sp);
    return sp;
  });

  // Crisp Plimsoll ⊖ mark on hull!
  const discTex = K.canvasTexture("plimsoll_disc_v6", 1024, 512, (c) => {
    c.strokeStyle = "#FFFBE9"; c.lineWidth = 28;
    c.beginPath(); c.arc(512, 256, 178, 0, Math.PI * 2); c.stroke();
    c.fillStyle = "#FFFBE9"; c.fillRect(112, 242, 800, 28);
  });
  const badge = K.mesh(new T.PlaneGeometry(1.22, 0.61), new T.MeshStandardMaterial({ map: discTex, transparent: true, roughness: 0.5 }), { pos: [0, 0.62, 0.916], cast: false });
  ship.add(badge);

  const cargoItems = [];
  for (let j = 0; j < 6; j++) {
    const q = K.crate({ pos: [0.86 + 0.74 * (j % 3), 1.58 + 0.56 * Math.floor(j / 3), 0], w: 0.72, d: 0.80, h: 0.55 });
    ship.add(q);
    cargoItems.push({ q, y: 1.58 + 0.56 * Math.floor(j / 3) });
  }

  // Foreground stone quay dock & timber gantry
  addBox(s, 0, -0.26, 0.67, 8.6, 0.52, 2.38, "#7F6858", true, true);
  for (const x of [-2.45, 2.45]) addBox(s, x, 1.88, -0.46, 0.15, 3.76, 0.15, "#604333", true);
  addBox(s, 0, 3.62, -0.46, 5.15, 0.18, 0.24, "#7B4F32", true);
  addSign(s, 0, 2.32, -0.55, 2.1, 0.36, "BRITISH PORT  •  1875", "#2B3942", "#F7E6B6");
  const rod = grp(s, 1.25, 1.0, 0.25);
  addBox(rod, 0, 0, 0, 0.07, 1.9, 0.07, "#F3DA8A", false);
  for (let j = 0; j < 14; j++) addBox(rod, 0, j * 0.12 - 0.78, 0.045, 0.075, 0.018, 0.02, "#382524", false);

  addRoomLighting(s, { sky: "#D8E7EC", ground: "#315166", hemi: 1.18, keyPos: [6.0, 7.2, 5.5], keyColor: "#F5F2E4", keyInt: 1.65 });

  return {
    context: "harbour",
    fog: { color: 0xA8C0C3, density: 0.016 },
    marks: {
      L: { pos: [-0.82, 0, 0.32], rotY: 0.28 },
      R: { pos: [0.82, 0, 0.32], rotY: -0.28 },
      C: { pos: [0.0, 0, 0.35], rotY: 0.0 },
    },
    anchors: {
      establish: { pos: [0.85, 1.72, 5.85], look: [0.0, 1.15, -1.2], fov: 41 },
      two_shot:  { pos: [0.22, 1.56, 4.95], look: [0.0, 1.08, -0.2], fov: 39 },
      left:      { pos: [0.20, 1.48, 3.85], look: [-0.58, 1.12, 0.15], fov: 36 },
      right:     { pos: [-0.20, 1.48, 3.85], look: [0.58, 1.12, 0.15], fov: 36 },
      hull_mark: { pos: [0.15, 0.96, 0.25], look: [-0.18, 0.58, -2.26], fov: 34 },
    },
    propAnchors: { vach_tau: "hull_mark" },
    updateEnv(t) { sea.userData.update(t * 30); },
    updateState({ t, u, ev }) {
      const f = t * 30;
      sea.userData.update(f);
      const isLoad = Boolean(ev && /hang|chim|qua tai|load/i.test(ev.text || ""));
      ship.position.y = Math.sin(f * 0.05) * 0.025 - (isLoad ? 0.38 * u : 0);
      smoke.forEach((o, j) => {
        const su = (f / 72 + j / smoke.length) % 1;
        o.position.set(-0.06 - su * 1.9 + 0.05 * Math.sin(9 * su + j), 0.86 + 1.35 * su, 0.03 * Math.cos(j + su * 7));
        o.scale.setScalar(0.32 + 1.05 * su);
        o.material.opacity = 0.38 * Math.pow(1 - su, 1.4);
      });
      cargoItems.forEach(({ q, y }, j) => {
        const k = isLoad ? clamp(u * 1.3 - j * 0.09) : 1;
        q.position.y = y + 0.85 * (1 - k);
      });
    },
  };
}

// =============================================================================
// 7. NGHI VIEN — House of Commons (ep_003)
// =============================================================================
export function buildNghiVien(root) {
  const s = grp(root, 0, 0, 0, "set_nghi_vien");
  s.add(K.roomShell({ w: 9.8, d: 8.6, h: 3.8, center: [0, 0, 1.4], wallColor: "#603F35", floorColor: "#345744", ceiling: true }));

  for (const dir of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      s.add(K.bench({ pos: [dir * (1.58 + 0.56 * j), 0, -0.25], w: 4.4, color: "#285443", rotY: -dir * Math.PI / 2 }));
    }
    for (let j = 0; j < 5; j++) addBox(s, dir * (1.0 + 0.52 * j), 1.9, -2.72, 0.14, 3.8, 0.18, "#875738", false);
  }
  addBox(s, 0, 1.50, -2.28, 1.62, 3.0, 0.38, "#43262F", true, true);
  addBox(s, 0, 1.54, -2.02, 1.30, 2.36, 0.24, "#244F38", false);
  for (const x of [-0.78, 0.78]) addBox(s, x, 1.24, -1.86, 0.12, 2.48, 0.13, "#D6B06A", false);
  addSign(s, 0, 2.66, -1.78, 2.55, 0.42, "HOUSE OF COMMONS", "#22483E", "#F5E2B2");

  // FOREGROUND OAK DISPATCH DESK AT z = +0.85 (MPs stand BEHIND at z = -0.35!)
  const tableZ = 0.85;
  s.add(K.desk({ pos: [0, 0, tableZ], w: 2.02, d: 0.98, h: 0.76, color: "#523124" }));
  for (const x of [-0.82, 0.82]) addBox(s, x, 0.84, tableZ, 0.24, 0.15, 0.38, "#8E302C", true);

  const billTex = makePaperCardTex("commons_bill_v6", "HOUSE OF COMMONS", [
    "MERCHANT SHIPPING",
    "BILL — 1875",
    "SAFETY LOAD LINE",
    "STATUS: PENDING",
  ], "1875");
  const bill = grp(s, 0, 0.80, tableZ, "shipping_bill");
  addBox(bill, 0, 0, 0, 0.48, 0.03, 0.56, "#F3E6C2", false);
  bill.add(K.mesh(new T.PlaneGeometry(0.46, 0.54), new T.MeshStandardMaterial({ map: billTex, roughness: 0.9 }), { pos: [0, 0.018, 0], rot: [-Math.PI / 2, 0, 0], cast: false, flat: true }));
  addBox(bill, 0, 0.022, -0.20, 0.50, 0.012, 0.05, "#8E302C", false);

  addRoomLighting(s, { sky: "#FFE2BF", ground: "#3E2F26", hemi: 1.0, keyPos: [3.2, 5.2, 4.8], keyColor: "#FFE2B6", keyInt: 1.65 });

  return {
    context: "parliament",
    tableZ,
    marks: {
      L: { pos: [-0.68, 0, -0.35], rotY: 0.30 },
      R: { pos: [0.68, 0, -0.35], rotY: -0.30 },
      C: { pos: [0.0, 0, -0.35], rotY: 0.0 },
    },
    anchors: {
      establish:     { pos: [0.22, 1.68, 4.95], look: [0.0, 1.12, -0.15], fov: 40 },
      two_shot:      { pos: [0.20, 1.52, 4.35], look: [0.0, 1.08, -0.05], fov: 38 },
      left:          { pos: [0.18, 1.46, 3.65], look: [-0.48, 1.12, -0.25], fov: 35 },
      right:         { pos: [-0.18, 1.46, 3.65], look: [0.48, 1.12, -0.25], fov: 35 },
      dispatch_bill: { pos: [0.06, 1.82, 1.62], look: [0.0, 0.82, tableZ], fov: 35 },
    },
    propAnchors: { to_bao: "dispatch_bill", hop_dong: "dispatch_bill" },
    updateState({ u, ev }) {
      const drop = Boolean(ev && /gạt|bac bo|tu choi|drop/i.test(ev.text || ""));
      bill.position.set(0.04, 0.80 - (drop ? 0.16 * u : 0), tableZ + (drop ? 0.25 * u : 0));
      bill.rotation.set(drop ? 0.25 * u : 0, 0.08, 0);
    },
  };
}

// =============================================================================
// 8. NHA TU — Stone Prison Cell w/ Bars IN FRONT of Prisoner (ep_003)
// =============================================================================
export function buildNhaTu(root) {
  const s = grp(root, 0, 0, 0, "set_nha_tu");
  const r = K.rng("cell-stone-v6");
  const stoneTex = K.canvasTexture("gaol_masonry_v6", 1024, 768, (c, w, h) => {
    c.fillStyle = "#242E3D"; c.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = -1; i <= 5; i++) {
      const x = i * 205 + (j % 2) * 102, y = j * 96, z = 62 + Math.floor(34 * r());
      c.fillStyle = `rgb(${z},${z + 6},${z + 14})`;
      c.beginPath(); c.roundRect(x + 3, y + 3, 198, 90, 5); c.fill();
      c.fillStyle = "rgba(209,222,236,0.18)"; c.fillRect(x + 10, y + 4, 178, 4);
    }
  });
  const wallM = K.mat("#E4E9F0", { map: stoneTex });
  addBox(s, 0, 1.75, -1.68, 5.8, 3.5, 0.22, wallM, true, true);
  for (const side of [-1, 1]) addBox(s, side * 1.92, 1.75, -0.35, 0.18, 3.5, 2.75, wallM, true, true);
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 4; j++) {
    addBox(s, i * 0.78, -0.06, j * 0.64, 0.77, 0.12, 0.63, ["#465467", "#3D4C5B", "#3D4856"][Math.floor(r() * 3)], false);
  }
  // High barred skylight + blue moonlight spotlight
  addBox(s, -0.26, 2.52, -1.54, 1.12, 0.58, 0.14, "#19202C", false);
  addBox(s, -0.26, 2.52, -1.46, 0.98, 0.44, 0.02, K.mat("#97BAD4", { emissive: "#739EC9", emissiveIntensity: 1.35 }), false);
  for (let k = -2; k <= 2; k++) addBox(s, -0.26 + 0.18 * k, 2.52, -1.42, 0.04, 0.46, 0.07, "#1C2736", false);

  // FOREGROUND IRON CELL GATE BARS AT z = +0.52 (prisoner stands INSIDE at z = -0.34!)
  const tableZ = 0.52;
  for (let k = -3; k <= 3; k++) {
    if (k === 0) continue; // Keep center face clear!
    addBox(s, k * 0.52, 1.40, tableZ, 0.055, 2.8, 0.055, "#20283B", true);
  }
  for (const y of [0.22, 1.98]) addBox(s, 0, y, tableZ, 3.8, 0.078, 0.075, "#222A39", false);
  addSign(s, 0, 1.98, tableZ + 0.05, 1.25, 0.22, "DESERTION  •  GUILTY", "#2B3846", "#ECEDF0", "bold 92px Georgia");

  s.add(new T.HemisphereLight("#AFCBE5", "#354464", 1.25));
  const moon = new T.SpotLight("#9ED7FF", 16, 8, 0.65, 0.4);
  moon.position.set(-0.34, 2.55, -1.15);
  moon.target.position.set(0.06, 0.0, 0.30);
  s.add(moon, moon.target);
  const fill = new T.DirectionalLight("#BCD5FA", 1.15);
  fill.position.set(2.4, 3.2, 3.5);
  s.add(fill);

  return {
    context: "prison",
    tableZ,
    marks: {
      C: { pos: [0.0, 0, -0.34], rotY: 0.0 },
      L: { pos: [-0.46, 0, -0.38], rotY: 0.22 },
      R: { pos: [0.46, 0, -0.38], rotY: -0.22 },
    },
    anchors: {
      establish: { pos: [0.16, 1.38, 4.15], look: [0.0, 1.05, -0.2], fov: 40 },
      two_shot:  { pos: [0.14, 1.34, 3.85], look: [0.0, 1.04, -0.2], fov: 38 },
      left:      { pos: [0.10, 1.32, 3.35], look: [-0.28, 1.06, -0.3], fov: 36 },
      right:     { pos: [-0.10, 1.32, 3.35], look: [0.28, 1.06, -0.3], fov: 36 },
    },
    propAnchors: {},
    updateState({ t }) { moon.intensity = 15 + 1.2 * Math.cos(t * 2.4); },
  };
}

// =============================================================================
// 9. SIEU THI DIEN MAY — 1992 Hoover Appliance Store (ep_005)
// =============================================================================
export function buildSieuThiDienMay(root) {
  const s = grp(root, 0, 0, 0, "set_sieu_thi_dien_may");
  const tileTex = K.canvasTexture("hoover_floor_v6", 512, 512, (c, w, h) => {
    const step = w / 8;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      c.fillStyle = (x + y) % 2 === 0 ? "#F4F0E4" : "#8FC3BE";
      c.fillRect(x * step, y * step, step, step);
    }
  });
  s.add(K.roomShell({ w: 12.0, d: 9.2, h: 4.2, center: [0, 0, 1.4], wallColor: "#E7B65C", floorTex: tileTex, ceiling: true }));
  addBox(s, 0, 3.25, -3.12, 11.8, 0.48, 0.06, "#C64B3C", false);
  addSign(s, -1.65, 2.58, -3.05, 2.3, 0.42, "APPLIANCES", "#C64B3C", "#FFF6E0");
  addSign(s, 1.55, 2.52, -2.55, 2.2, 0.56, "HOOVER HOLIDAY\nPROMOTION 1992", "#23415F", "#FFE9B0", "bold 110px Arial");

  // Steel shelf rack stacked with Hoover boxes
  const rack = grp(s, -1.85, 0, -2.15, "hoover_rack");
  const steel = K.mat("#5E7680", { roughness: 0.5 });
  for (const y of [0.35, 1.28]) addBox(rack, 0, y, 0, 2.9, 0.06, 0.62, steel, true);
  for (const x of [-1.42, 0, 1.42]) for (const z of [-0.28, 0.28]) addBox(rack, x, 1.1, z, 0.07, 2.2, 0.07, steel, false);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    rack.add(K.crate({ pos: [-0.92 + i * 0.92, 0.38 + j * 0.93, 0], w: 0.56, h: 0.34, d: 0.44, color: "#D4CFC4", label: "VAC" }));
  }

  // Display pod: red vacuum + £100 tag + 2 FREE FLIGHTS globe/plane
  const tableZ = 0.72;
  const pod = grp(s, 0.95, 0, tableZ, "flights_pod");
  addBox(pod, 0, 0.34, 0, 1.28, 0.68, 0.76, "#2F5D73", true, true);
  addBox(pod, 0, 0.70, 0, 1.38, 0.06, 0.86, "#F1E3BF", true);
  // Display riser posts holding 2 FREE FLIGHTS clearly above the 0.69–0.72 H caption band (L002)
  for (const px of [-0.42, 0.42]) addBox(pod, px, 0.94, -0.18, 0.06, 0.48, 0.06, "#5E7680", false);
  addSign(pod, 0, 1.28, -0.18, 1.08, 0.30, "2 FREE FLIGHTS", "#8E1F2B", "#FFE9B0", "bold 105px Arial");
  // Mini Eiffel cone + Statue cylinder + orbiting plane
  pod.add(K.cyl(0.02, 0.14, 0.62, K.mat("#8A7552", { metalness: 0.4, roughness: 0.45 }), { pos: [0.16, 1.04, 0] }, 4));
  pod.add(K.cyl(0.05, 0.08, 0.58, K.mat("#5C9E8F"), { pos: [-0.22, 1.02, 0] }, 8));
  const jet = grp(pod, 0, 1.48, 0, "promo_plane");
  addBox(jet, 0, 0, 0, 0.10, 0.08, 0.38, "#F8F6F0", false);
  addBox(jet, 0, 0, 0.02, 0.46, 0.025, 0.10, "#C64B3C", false);

  // Red upright vacuum on display plinth + £100 tag clearly above bottom caption band (L002)
  addBox(s, -0.38, 0.20, tableZ + 0.02, 0.52, 0.40, 0.44, "#2F5D73", true, true);
  const vac = grp(s, -0.38, 0.40, tableZ + 0.02, "red_vacuum");
  addBox(vac, 0, 0.08, 0.08, 0.32, 0.14, 0.24, "#C6382E", true);
  addBox(vac, 0, 0.46, -0.02, 0.14, 0.68, 0.14, "#D64336", true);
  addSign(vac, 0.04, 0.64, 0.14, 0.46, 0.24, "£100", "#FFE28A", "#5E1B22", "bold 170px Arial");

  addRoomLighting(s, { sky: "#FFF2D6", ground: "#8C6F48", hemi: 1.25, keyPos: [-3.5, 6.2, 6.0], keyColor: "#FFF5DF", keyInt: 1.65 });

  return {
    context: "appliance_store",
    tableZ,
    marks: {
      L: { pos: [-0.72, 0, -0.18], rotY: 0.28 },
      R: { pos: [0.68, 0, -0.18], rotY: -0.28 },
      C: { pos: [0.0, 0, -0.18], rotY: 0.0 },
    },
    anchors: {
      establish: { pos: [-0.35, 1.66, 5.45], look: [0.0, 1.06, -0.12], fov: 41 },
      two_shot:  { pos: [-0.24, 1.62, 5.10], look: [0.0, 1.06, -0.08], fov: 40 },
      left:      { pos: [0.18, 1.56, 4.35], look: [-0.52, 1.08, -0.15], fov: 37 },
      right:     { pos: [-0.18, 1.56, 4.35], look: [0.52, 1.08, -0.15], fov: 37 },
    },
    propAnchors: {},
    updateState({ t }) {
      const a = t * 1.45;
      jet.position.set(Math.cos(a) * 0.46, 1.44 + Math.sin(a * 2) * 0.08, Math.sin(a) * 0.30);
      jet.rotation.y = -a;
    },
  };
}

// =============================================================================
// FALLBACK: Tabletop 3D Macro Insert Shot (only used inside legacy non-kit rooms)
// =============================================================================
export const TABLETOP_PROPS_25D = new Set([
  "ban_do", "kinh_lup", "bat_keo", "to_bao", "hop_dong", "can_buu_pham", "vach_tau",
]);

export function buildTabletopPropInsert3D(propKey, labelText = "") {
  const g = new T.Group();
  const tableTex = K.woodPlanksTex("insert_desk_v6", "#6E4A2E", { plank: 64 });
  g.add(K.mesh(new T.PlaneGeometry(4.2, 3.0), K.mat("#FFFFFF", { map: tableTex, roughness: 0.78 }), { rot: [-Math.PI / 2, 0, 0], cast: false }));
  const light = new T.PointLight("#FFE6BA", 2.2, 5.5);
  light.position.set(-0.6, 1.6, 0.5);
  g.add(light);
  if (propKey === "ban_do" || propKey === "kinh_lup") {
    const tex = K.roadMapTexture("insert_map_v6", { title: "CATSKILLS · 1937", mark: { uv: [0.6, 0.56], label: labelText || "AGLOE", size: 54, ring: true } });
    g.add(K.mesh(new T.PlaneGeometry(2.0, 1.42), K.mat("#FFFFFF", { map: tex, roughness: 0.9 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, 0], cast: false }));
    if (propKey === "kinh_lup") g.add(K.magnifier({ r: 0.24, handle: 0.42 }));
  } else {
    const tex = makePaperCardTex("insert_doc_v6_" + propKey, labelText || propKey.toUpperCase(), ["VERIFIED EXHIBIT", "DATE: 1937–1992", "NO BROWN M&M'S"], "DOC");
    g.add(K.mesh(new T.PlaneGeometry(1.15, 1.44), K.mat("#FFFFFF", { map: tex, roughness: 0.9 }), { rot: [-Math.PI / 2, 0, -0.05], pos: [0, 0.01, 0], cast: false }));
  }
  return { group: g, updateFn: null };
}
