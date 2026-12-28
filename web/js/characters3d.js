// Authentic Roblox R15 3D Characters with Procedural Outfits, Dynamic 7-Viseme Faces,
// Optional Comic Toon Outlines ("roblox_pbr" vs "roblox_toon") & 25+ Articulated Poses
import * as THREE from "three";

const OUTFIT_PRESETS = {
  bi: { kind: "hoodie", shirt: "#2563eb", trim: "#1d4ed8", pants: "#1e293b", stripe: "#60a5fa", shoe: "#2563eb", skin: "#f4c9a8", hair: "#1e1a24", height: 0.98, width: 0.96, hairStyle: "messy_anime", backpack: "#1e3a8a" },
  minh: { kind: "hoodie", shirt: "#2563eb", trim: "#1d4ed8", pants: "#1e293b", stripe: "#60a5fa", shoe: "#2563eb", skin: "#f5ceb0", hair: "#1f1d28", height: 0.96, width: 0.95, hairStyle: "messy_anime", backpack: "#1e3a8a" },
  hung: { kind: "varsity", shirt: "#881337", sleeve: "#f5ebd6", trim: "#881337", pants: "#1c1917", stripe: "#f5ebd6", shoe: "#991b1b", skin: "#e9b892", hair: "#3b2316", height: 1.12, width: 1.12, hairStyle: "spiky_bully" },
  khoi: { kind: "varsity", shirt: "#881337", sleeve: "#f5ebd6", trim: "#881337", pants: "#1c1917", stripe: "#f5ebd6", shoe: "#991b1b", skin: "#ebc09b", hair: "#3b2316", height: 1.13, width: 1.12, hairStyle: "neat_parted" },
  linh: { kind: "cardigan", shirt: "#ec4899", inner: "#f8fafc", pants: "#312e81", skirt: true, shoe: "#db2777", skin: "#fbe0c8", hair: "#2b1b19", height: 0.96, width: 0.92, hairStyle: "long_ponytail", backpack: "#9d174d" },
  an: { kind: "raglan", shirt: "#f8fafc", sleeve: "#16a34a", trim: "#15803d", pants: "#334155", stripe: "#22c55e", shoe: "#16a34a", skin: "#f5ceb0", hair: "#d4a24c", height: 1.0, width: 1.0, hairStyle: "short_wave" },
  tuan: { kind: "zip_jacket", shirt: "#7c3aed", inner: "#f8fafc", pants: "#18181b", stripe: "#a78bfa", shoe: "#6d28d9", skin: "#f0c7a4", hair: "#1f182e", height: 1.03, width: 1.02, hairStyle: "neat_parted" },
  bo: { kind: "apron", shirt: "#64748b", apron: "#166534", pants: "#1f2937", shoe: "#374151", skin: "#e0b08a", hair: "#334155", height: 1.07, width: 1.05, hairStyle: "short_wave", mustache: true },
  cuop: { kind: "tactical", shirt: "#1e293b", trim: "#0f172a", pants: "#0f172a", shoe: "#111827", skin: "#dcb08e", hair: "#141414", height: 1.08, width: 1.08, hairStyle: "buzz", mask: true },
};

const AUTO_PALETTES = [
  { kind: "hoodie", shirt: "#0284c7", trim: "#0369a1", pants: "#1e293b", stripe: "#38bdf8", shoe: "#0284c7", hairStyle: "short_wave" },
  { kind: "varsity", shirt: "#166534", sleeve: "#f5f5f4", trim: "#14532d", pants: "#1f2937", stripe: "#f5f5f4", shoe: "#15803d", hairStyle: "spiky_bully" },
  { kind: "zip_jacket", shirt: "#7c3aed", inner: "#f8fafc", pants: "#18181b", stripe: "#c4b5fd", shoe: "#6d28d9", hairStyle: "neat_parted" },
  { kind: "hoodie", shirt: "#ea580c", trim: "#c2410c", pants: "#1f2937", stripe: "#fdba74", shoe: "#c2410c", hairStyle: "messy_anime" },
  { kind: "raglan", shirt: "#f8fafc", sleeve: "#0d9488", trim: "#0f766e", pants: "#334155", stripe: "#5eead4", shoe: "#0f766e", hairStyle: "short_wave" },
  { kind: "cardigan", shirt: "#e11d48", inner: "#fff1f2", pants: "#1e293b", stripe: "#fda4af", shoe: "#be123c", hairStyle: "long_ponytail" },
];

const OUTLINE_COLOR = 0x1b1442;
const SHARED_OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide });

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
  if (r.includes("dau gau") || r.includes("bully")) return { ...OUTFIT_PRESETS.hung };
  if (r.includes("ban nu") || r.includes("nu") || r.includes("gai") || r.includes("me")) {
    return { ...OUTFIT_PRESETS.linh, shirt: r.includes("me") ? "#7e22ce" : "#ec4899", skirt: !r.includes("me") };
  }
  if (r.includes("bo") || r.includes("cha") || r.includes("ong")) return { ...OUTFIT_PRESETS.bo };
  if (r.includes("cuop") || r.includes("trom")) return { ...OUTFIT_PRESETS.cuop };
  if (r.includes("canh sat")) return { kind: "zip_jacket", shirt: "#1e3a8a", inner: "#93c5fd", pants: "#0f172a", stripe: "#fbbf24", shoe: "#111827", skin: "#ecc39f", hair: "#1e1b24", height: 1.06, width: 1.06, hairStyle: "buzz" };
  if (r.includes("bac si")) return { kind: "zip_jacket", shirt: "#f8fafc", inner: "#0ea5e9", pants: "#334155", stripe: "#38bdf8", shoe: "#475569", skin: "#f4c9a8", hair: "#1f2937", height: 1.04, width: 1.0, hairStyle: "neat_parted" };
  if (r.includes("giao vien") || r.includes("thay") || r.includes("co")) return { kind: "zip_jacket", shirt: "#0f766e", inner: "#fef3c7", pants: "#1f2937", stripe: "#5eead4", shoe: "#374151", skin: "#f1c7a5", hair: "#27272a", height: 1.04, width: 1.0, hairStyle: r.includes("co") ? "long_ponytail" : "neat_parted" };

  let hash = 0;
  for (let i = 0; i < k.length; i++) hash = (hash * 31 + k.charCodeAt(i)) | 0;
  const base = AUTO_PALETTES[Math.abs(hash) % AUTO_PALETTES.length];
  return {
    ...base,
    skin: "#f3c9a6",
    hair: ["#1e1a24", "#3b2316", "#27272a", "#4a3222", "#d4a24c"][Math.abs(hash >> 2) % 5],
    height: 0.99 + (Math.abs(hash) % 9) * 0.012,
    width: 0.98 + (Math.abs(hash >> 1) % 6) * 0.015,
    backpack: base.kind === "hoodie" ? base.trim : "",
  };
}

function makeTorsoTexture(st) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = st.shirt || "#2563eb";
  ctx.fillRect(0, 0, 256, 256);

  if (st.kind === "hoodie") {
    // Hoodie kangaroo pocket + drawstrings + ribbing
    ctx.fillStyle = st.trim || "#1d4ed8";
    ctx.fillRect(0, 224, 256, 32);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 138, 160, 72);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(48, 138, 160, 72);
    // Collar + strings
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(92, 20, 10, 68);
    ctx.fillRect(154, 20, 10, 56);
    ctx.fillStyle = st.trim || "#1d4ed8";
    ctx.beginPath();
    ctx.arc(128, 0, 68, 0, Math.PI);
    ctx.fill();
  } else if (st.kind === "varsity") {
    // Varsity letterman jacket: cream twin stripes + button placket + gold/red cuffs
    ctx.fillStyle = "#f5ebd6";
    ctx.fillRect(0, 88, 256, 22);
    ctx.fillRect(0, 126, 256, 22);
    ctx.fillStyle = "#f5ebd6";
    ctx.fillRect(0, 214, 256, 16);
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(0, 230, 256, 26);
    // Snap buttons down center
    ctx.fillStyle = "#e5e7eb";
    for (let y = 32; y <= 200; y += 36) {
      ctx.beginPath();
      ctx.arc(128, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Varsity "H" badge
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 44px Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", 72, 68);
  } else if (st.kind === "zip_jacket" || st.kind === "cardigan") {
    // Inner white shirt + zipper/buttons
    ctx.fillStyle = st.inner || "#f8fafc";
    ctx.fillRect(88, 0, 80, 256);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(84, 0, 6, 256);
    ctx.fillRect(166, 0, 6, 256);
    ctx.fillStyle = "#e2e8f0";
    for (let y = 40; y <= 220; y += 44) {
      ctx.beginPath();
      ctx.arc(74, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st.kind === "raglan") {
    // White body with sporty green chest stripes & collar V
    ctx.fillStyle = st.sleeve || "#16a34a";
    ctx.fillRect(0, 120, 256, 18);
    ctx.fillRect(0, 152, 256, 12);
    ctx.beginPath();
    ctx.moveTo(78, 0);
    ctx.lineTo(128, 72);
    ctx.lineTo(178, 0);
    ctx.closePath();
    ctx.fill();
  } else if (st.kind === "apron") {
    // Dad janitor shirt collar + green work apron
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(82, 0);
    ctx.lineTo(128, 52);
    ctx.lineTo(174, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = st.apron || "#166534";
    ctx.fillRect(28, 56, 200, 200);
    ctx.fillRect(52, 0, 22, 62);
    ctx.fillRect(182, 0, 22, 62);
    ctx.strokeStyle = "#dcfce7";
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 134, 112, 74);
  } else if (st.kind === "tactical") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(42, 0, 28, 256);
    ctx.fillRect(186, 0, 28, 256);
    ctx.fillRect(0, 110, 256, 24);
    ctx.fillRect(0, 168, 256, 28);
    ctx.fillStyle = "#475569";
    ctx.fillRect(108, 112, 40, 20);
  }

  // Subtle seam border
  ctx.strokeStyle = "rgba(15,23,42,0.18)";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePantsTexture(st) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = st.pants || "#1e293b";
  ctx.fillRect(0, 0, 128, 256);
  // Subtle waist band + hem seam (clean Roblox look without UV wrapping artifacts)
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(0, 0, 128, 16);
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.fillRect(0, 238, 128, 18);
  ctx.strokeStyle = "rgba(15,23,42,0.16)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 252);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// High-res curved Roblox animated face renderer (512×256)
function drawRobloxFace(ctx, w, h, opts) {
  const {
    emotion = "binh_thuong",
    viseme = "closed",
    mouthOpen = 0,
    blink = false,
    lookX = 0,
    lookY = 0,
    blush = false,
    tears = false,
  } = opts;

  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const eyeY = h * 0.43;
  const eyeSep = 96;
  const gx = Math.max(-1, Math.min(1, lookX)) * 12;
  const gy = Math.max(-1, Math.min(1, lookY)) * 8;

  // Rosy cheeks (puff / blush / happy)
  if (blush || viseme === "puff" || emotion === "cuoi") {
    const r = viseme === "puff" ? 36 : 26;
    ctx.fillStyle = viseme === "puff" ? "rgba(244,114,182,0.52)" : "rgba(251,113,133,0.34)";
    ctx.beginPath();
    ctx.ellipse(cx - 122, h * 0.62, r, r * 0.68, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 122, h * 0.62, r, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes
  const drawEye = (ex, side) => {
    ctx.save();
    ctx.translate(ex + gx, eyeY + gy);
    if (blink) {
      ctx.strokeStyle = "#1b1442";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-24, 4);
      ctx.quadraticCurveTo(0, 14, 24, 4);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const rx = emotion === "ngac_nhien" ? 26 : 22;
    const ry = emotion === "ngac_nhien" ? 34 : emotion === "gian" ? 22 : emotion === "lo" || emotion === "khoc" ? 29 : 26;
    // Eye white ring only when shocked
    if (emotion === "ngac_nhien") {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1b1442";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 7, ry + 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#1b1442";
    ctx.beginPath();
    ctx.ellipse(0, 0, emotion === "ngac_nhien" ? rx * 0.72 : rx, emotion === "ngac_nhien" ? ry * 0.72 : ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular shine dots (classic lively Roblox/cartoon look)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-6, -8, 7.5, 0, Math.PI * 2);
    ctx.arc(7, 8, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Smug / half-closed top lid for angry/smirk
    if (emotion === "gian") {
      ctx.fillStyle = "#f4c9a8";
      ctx.beginPath();
      ctx.moveTo(-30, -30);
      ctx.lineTo(30, -30);
      ctx.lineTo(30, side < 0 ? -4 : -14);
      ctx.lineTo(-30, side < 0 ? -14 : -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Tears
    if (tears || emotion === "khoc") {
      ctx.fillStyle = "rgba(56,189,248,0.85)";
      ctx.beginPath();
      ctx.ellipse(ex + side * 10, eyeY + 34, 8, 16, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawEye(cx - eyeSep, -1);
  drawEye(cx + eyeSep, 1);

  // Thick expressive eyebrows
  const drawBrow = (bx, side) => {
    ctx.save();
    ctx.translate(bx + gx * 0.5, eyeY - 46 + gy * 0.4);
    let ang = 0;
    let dy = 0;
    if (emotion === "gian") { ang = side < 0 ? 0.36 : -0.36; dy = 6; }
    else if (emotion === "lo" || emotion === "khoc") { ang = side < 0 ? -0.34 : 0.34; dy = -4; }
    else if (emotion === "ngac_nhien") { ang = 0; dy = -16; }
    else if (emotion === "cuoi") { ang = side < 0 ? -0.08 : 0.08; dy = -8; }
    ctx.translate(0, dy);
    ctx.rotate(ang);
    ctx.strokeStyle = "#1b1442";
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-32, 0);
    ctx.quadraticCurveTo(0, -6, 32, 0);
    ctx.stroke();
    ctx.restore();
  };
  drawBrow(cx - eyeSep, -1);
  drawBrow(cx + eyeSep, 1);

  // Dynamic 7-Viseme Mouth
  const my = h * 0.72;
  ctx.save();
  ctx.translate(cx + gx * 0.25, my);
  ctx.strokeStyle = "#1b1442";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const open = Math.max(0, Math.min(1, mouthOpen));
  let v = viseme;
  if (v !== "puff" && open < 0.08) v = "closed";

  if (v === "puff") {
    // Puffed cheeks holding breath!
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.quadraticCurveTo(0, -6, 26, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-34, 2, 10, 0.8, 2.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(34, 2, 10, 0.8, 2.3);
    ctx.stroke();
  } else if (v === "closed") {
    if (emotion === "cuoi") {
      ctx.beginPath();
      ctx.moveTo(-34, -4);
      ctx.quadraticCurveTo(0, 24, 34, -4);
      ctx.stroke();
    } else if (emotion === "gian") {
      ctx.beginPath();
      ctx.moveTo(-30, 8);
      ctx.quadraticCurveTo(0, -8, 30, 8);
      ctx.stroke();
    } else if (emotion === "lo" || emotion === "khoc") {
      ctx.beginPath();
      ctx.moveTo(-28, 10);
      ctx.quadraticCurveTo(0, -10, 28, 10);
      ctx.stroke();
    } else if (emotion === "ngac_nhien") {
      ctx.fillStyle = "#5c1420";
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.quadraticCurveTo(0, 12, 26, 2);
      ctx.stroke();
    }
  } else if (v === "oh") {
    const ry = 18 + open * 16;
    const rx = 16 + open * 8;
    ctx.fillStyle = "#4c1122";
    ctx.beginPath();
    ctx.ellipse(0, 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.45, rx * 0.65, ry * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (v === "ee" || v === "fv") {
    const mh = v === "ee" ? 18 + open * 14 : 12 + open * 10;
    const mw = v === "ee" ? 42 : 32;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-mw, -mh / 2 + 2, mw * 2, mh, 10);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-mw + 6, 2);
    ctx.lineTo(mw - 6, 2);
    ctx.stroke();
  } else if (v === "shout") {
    const mw = 48;
    const mh = 42 + open * 14;
    ctx.fillStyle = "#5c1420";
    ctx.beginPath();
    ctx.roundRect(-mw, -16, mw * 2, mh, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw + 8, -14, mw * 2 - 16, 13);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(0, mh - 28, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-mw, -16, mw * 2, mh, 18);
    ctx.stroke();
  } else {
    // "aa" — classic lively talking mouth with white teeth & pink tongue!
    const mh = 18 + open * 28;
    const mw = 30 + open * 16;
    ctx.fillStyle = "#5c1420";
    ctx.beginPath();
    ctx.moveTo(-mw, -8);
    ctx.lineTo(mw, -8);
    ctx.quadraticCurveTo(mw, mh, 0, mh);
    ctx.quadraticCurveTo(-mw, mh, -mw, -8);
    ctx.closePath();
    ctx.fill();
    // Upper teeth
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw + 6, -7, mw * 2 - 12, 10);
    // Pink tongue
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(0, mh - 8, mw * 0.55, Math.max(6, mh * 0.25), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-mw, -8);
    ctx.lineTo(mw, -8);
    ctx.quadraticCurveTo(mw, mh, 0, mh);
    ctx.quadraticCurveTo(-mw, mh, -mw, -8);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function makeRobloxHeadGeometry() {
  // Smooth beveled cylindrical classic Roblox head via LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.225, 0.03),
    new THREE.Vector2(0.245, 0.085),
    new THREE.Vector2(0.245, 0.355),
    new THREE.Vector2(0.225, 0.41),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.0, 0.44),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

const SHARED_HEAD_GEO = makeRobloxHeadGeometry();
const SHARED_FACE_GEO = new THREE.CylinderGeometry(0.250, 0.250, 0.32, 24, 1, true, -0.78, 1.56);

function addOutlinedMesh(parent, geo, mat, outlineList, scale = 1.055) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const out = new THREE.Mesh(geo, SHARED_OUTLINE_MAT);
  out.scale.setScalar(scale);
  out.visible = false; // toggled by setStyleMode("roblox_toon")
  mesh.add(out);
  outlineList.push(out);
  parent.add(mesh);
  return mesh;
}

export function createCharacter3D(name, roleType = "") {
  const st = resolveStyle(name, roleType);
  const root = new THREE.Group();
  root.name = `char_${name}`;

  const outlineMeshes = [];
  const makeMat = (color, opts = {}) => new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.42,
    metalness: opts.metalness ?? 0.04,
    map: opts.map || null,
  });

  const skinMat = makeMat(st.skin, { roughness: 0.48 });
  const torsoTex = makeTorsoTexture(st);
  const torsoMat = makeMat(0xffffff, { map: torsoTex, roughness: 0.52 });
  const sleeveColor = st.sleeve || st.shirt;
  const sleeveMat = makeMat(sleeveColor, { roughness: 0.52 });
  const cuffMat = makeMat(st.trim || st.shirt, { roughness: 0.55 });
  const pantsTex = makePantsTexture(st);
  const pantsMat = makeMat(0xffffff, { map: pantsTex, roughness: 0.58 });
  const hairMat = makeMat(st.hair, { roughness: 0.45 });
  const shoeSoleMat = makeMat(0xf8fafc, { roughness: 0.45 });
  const shoeTopMat = makeMat(st.shoe || 0x2563eb, { roughness: 0.48 });

  const body = new THREE.Group();
  body.scale.set(st.width, st.height, st.width);
  root.add(body);

  // Pelvis pivot (waist height where legs attach seamlessly!)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.78;
  body.add(pelvis);

  // Lower torso (hips)
  const lowerTorso = addOutlinedMesh(pelvis, new THREE.BoxGeometry(0.50, 0.22, 0.26), pantsMat, outlineMeshes, 1.055);
  lowerTorso.position.y = 0.02;

  // Optional pleated skirt
  if (st.skirt) {
    const skirtMat = makeMat(st.pants || 0x312e81, { roughness: 0.6 });
    const skirt = addOutlinedMesh(pelvis, new THREE.BoxGeometry(0.56, 0.28, 0.34), skirtMat, outlineMeshes, 1.05);
    skirt.position.y = -0.10;
  }

  // Roblox R15 2-segment legs (hip -> thigh -> knee -> shin -> shoe)
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.135, -0.06, 0);
    const thigh = addOutlinedMesh(hip, new THREE.BoxGeometry(0.225, 0.35, 0.23), pantsMat, outlineMeshes, 1.055);
    thigh.position.y = -0.175;
    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);
    const shin = addOutlinedMesh(knee, new THREE.BoxGeometry(0.215, 0.30, 0.22), pantsMat, outlineMeshes, 1.055);
    shin.position.y = -0.15;
    const shoeTop = addOutlinedMesh(knee, new THREE.BoxGeometry(0.225, 0.085, 0.30), shoeTopMat, outlineMeshes, 1.055);
    shoeTop.position.set(0, -0.31, 0.04);
    const shoeSole = addOutlinedMesh(knee, new THREE.BoxGeometry(0.235, 0.045, 0.315), shoeSoleMat, outlineMeshes, 1.05);
    shoeSole.position.set(0, -0.36, 0.04);
    pelvis.add(hip);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 0.13;
  pelvis.add(torso);

  const upperTorso = addOutlinedMesh(torso, new THREE.BoxGeometry(0.54, 0.44, 0.28), torsoMat, outlineMeshes, 1.052);
  upperTorso.position.y = 0.22;

  // Optional hoodie hood behind neck
  if (st.kind === "hoodie") {
    const hood = addOutlinedMesh(torso, new THREE.BoxGeometry(0.36, 0.14, 0.20), cuffMat, outlineMeshes, 1.06);
    hood.position.set(0, 0.43, -0.14);
  }
  // Optional student backpack
  if (st.backpack) {
    const packMat = makeMat(st.backpack, { roughness: 0.58 });
    const pack = addOutlinedMesh(torso, new THREE.BoxGeometry(0.38, 0.38, 0.18), packMat, outlineMeshes, 1.05);
    pack.position.set(0, 0.20, -0.23);
  }

  // Roblox R15 2-segment arms (shoulder -> upperArm -> elbow -> forearm -> blocky hand)
  const makeArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.38, 0.39, 0);
    const upper = addOutlinedMesh(shoulder, new THREE.BoxGeometry(0.195, 0.28, 0.195), sleeveMat, outlineMeshes, 1.06);
    upper.position.y = -0.11;
    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    shoulder.add(elbow);
    const fore = addOutlinedMesh(elbow, new THREE.BoxGeometry(0.185, 0.22, 0.185), sleeveMat, outlineMeshes, 1.06);
    fore.position.y = -0.11;
    const cuff = addOutlinedMesh(elbow, new THREE.BoxGeometry(0.192, 0.05, 0.192), cuffMat, outlineMeshes, 1.05);
    cuff.position.y = -0.21;
    const hand = addOutlinedMesh(elbow, new THREE.BoxGeometry(0.165, 0.135, 0.165), skinMat, outlineMeshes, 1.07);
    hand.position.y = -0.295;
    const socket = new THREE.Group();
    socket.position.set(0, -0.32, 0.08);
    elbow.add(socket);
    torso.add(shoulder);
    return { shoulder, elbow, hand, socket };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Head Group (Roblox cylindrical-bevel head + curved animated face decal!)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.44;
  torso.add(headGroup);

  const headMesh = addOutlinedMesh(headGroup, SHARED_HEAD_GEO, skinMat, outlineMeshes, 1.055);
  headMesh.position.y = 0.0;

  // Dynamic 512x256 animated face texture curved onto front (+Z) of Roblox head
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 512;
  faceCanvas.height = 256;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const faceMesh = new THREE.Mesh(SHARED_FACE_GEO, faceMat);
  faceMesh.position.set(0, 0.22, 0);
  headGroup.add(faceMesh);

  // Initial face render
  drawRobloxFace(faceCtx, 512, 256, { emotion: "binh_thuong", viseme: "closed", mouthOpen: 0 });
  faceTex.needsUpdate = true;

  // Sculpted Roblox Hair Styles (cleanly positioned above brow line!)
  const hTop = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.515, 0.14, 0.515), hairMat, outlineMeshes, 1.05);
  hTop.position.set(0, 0.43, -0.01);
  const hBack = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.51, 0.34, 0.18), hairMat, outlineMeshes, 1.05);
  hBack.position.set(0, 0.28, -0.185);
  if (st.hairStyle === "long_ponytail") {
    const sideL = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.11, 0.36, 0.30), hairMat, outlineMeshes, 1.05);
    sideL.position.set(-0.245, 0.26, -0.05);
    const sideR = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.11, 0.36, 0.30), hairMat, outlineMeshes, 1.05);
    sideR.position.set(0.245, 0.26, -0.05);
    const pony = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.18, 0.38, 0.16), hairMat, outlineMeshes, 1.05);
    pony.position.set(0, 0.12, -0.32);
    pony.rotation.x = 0.25;
  } else if (st.hairStyle === "spiky_bully") {
    for (let i = -2; i <= 2; i++) {
      const sp = addOutlinedMesh(headGroup, new THREE.ConeGeometry(0.08, 0.18, 5), hairMat, outlineMeshes, 1.06);
      sp.position.set(i * 0.095, 0.52, 0.08 - Math.abs(i) * 0.03);
      sp.rotation.z = -i * 0.2;
      sp.rotation.x = 0.35;
    }
  } else if (st.hairStyle === "messy_anime") {
    const bangL = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.24, 0.10, 0.12), hairMat, outlineMeshes, 1.06);
    bangL.position.set(-0.11, 0.39, 0.22);
    bangL.rotation.z = -0.18;
    const bangR = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.22, 0.09, 0.12), hairMat, outlineMeshes, 1.06);
    bangR.position.set(0.12, 0.395, 0.22);
    bangR.rotation.z = 0.15;
  } else if (st.hairStyle === "neat_parted") {
    const sweep = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.46, 0.11, 0.20), hairMat, outlineMeshes, 1.05);
    sweep.position.set(0.04, 0.44, 0.14);
    sweep.rotation.z = -0.12;
  } else {
    const fringe = addOutlinedMesh(headGroup, new THREE.BoxGeometry(0.48, 0.08, 0.15), hairMat, outlineMeshes, 1.05);
    fringe.position.set(0, 0.40, 0.18);
  }

  // Mustache for Dad
  if (st.mustache) {
    const mu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), hairMat);
    mu.position.set(0, 0.15, 0.252);
    headGroup.add(mu);
  }

  // Robber removable blocky ski mask
  let maskMesh = null;
  if (st.mask) {
    maskMesh = new THREE.Group();
    const maskMat = makeMat(0x0f172a, { roughness: 0.78 });
    const shell = addOutlinedMesh(maskMesh, new THREE.CylinderGeometry(0.262, 0.262, 0.44, 24), maskMat, outlineMeshes, 1.045);
    shell.position.y = 0.22;
    const slitMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const sL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.042, 0.03), slitMat);
    sL.position.set(-0.085, 0.26, 0.256);
    const sR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.042, 0.03), slitMat);
    sR.position.set(0.085, 0.26, 0.256);
    maskMesh.add(sL, sR);
    headGroup.add(maskMesh);
  }

  // Rope coil when tied
  const ropeGroup = new THREE.Group();
  ropeGroup.visible = false;
  const ropeMat = makeMat(0xd4a359, { roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.034, 8, 22), ropeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08 + i * 0.14;
    ropeGroup.add(ring);
  }
  torso.add(ropeGroup);

  // Subtle floor ring accent
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.30, 0.36, 28),
    new THREE.MeshBasicMaterial({ color: st.shirt, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.012;
  root.add(ring);

  return {
    name,
    root,
    pelvis,
    torso,
    headGroup,
    armL: armL.shoulder,
    elbowL: armL.elbow,
    handL: armL.hand,
    armR: armR.shoulder,
    elbowR: armR.elbow,
    handR: armR.hand,
    handSocketR: armR.socket,
    legL: legL.hip,
    kneeL: legL.knee,
    legR: legR.hip,
    kneeR: legR.knee,
    faceCanvas,
    faceCtx,
    faceTex,
    lastFaceKey: "",
    maskMesh,
    ropeGroup,
    outlineMeshes,
    style: st,
    setToonMode(enabled) {
      for (const om of outlineMeshes) om.visible = Boolean(enabled);
    },
  };
}

export function poseCharacter(c, opts = {}) {
  const {
    pose = "idle",
    emotion = "binh_thuong",
    t = 0,
    u = 0.5,
    mouthOpen = 0,
    viseme = "closed",
    frozen = false,
    maskOn = true,
    tied = false,
    lookX = 0,
    lookY = 0,
  } = opts;

  const animT = frozen ? 0 : t;
  const breath = Math.sin(animT * 2.5) * 0.014;

  // Reset all R15 joints cleanly
  c.pelvis.position.set(0, 0.78 + breath, 0);
  c.pelvis.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0);
  c.headGroup.rotation.set(0, 0, 0);
  c.armL.rotation.set(0, 0, 0.08);
  c.elbowL.rotation.set(0, 0, 0);
  c.armR.rotation.set(0, 0, -0.08);
  c.elbowR.rotation.set(0, 0, 0);
  c.legL.rotation.set(0, 0, 0);
  c.kneeL.rotation.set(0, 0, 0);
  c.legR.rotation.set(0, 0, 0);
  c.kneeR.rotation.set(0, 0, 0);

  if (c.maskMesh) c.maskMesh.visible = maskOn;
  c.ropeGroup.visible = tied;

  // Full-body R15 articulated poses
  if (pose === "sit") {
    c.pelvis.position.y = 0.50 + breath * 0.4;
    c.legL.rotation.x = -1.48;
    c.kneeL.rotation.x = 1.48;
    c.legR.rotation.x = -1.48;
    c.kneeR.rotation.x = 1.48;
    c.armL.rotation.set(-0.45, 0, 0.14);
    c.elbowL.rotation.x = -0.65;
    c.armR.rotation.set(-0.45, 0, -0.14);
    c.elbowR.rotation.x = -0.65;
  } else if (pose === "talk") {
    const g = Math.sin(animT * 6.5);
    c.headGroup.rotation.x = Math.sin(animT * 4.5) * 0.06;
    c.headGroup.rotation.y = Math.sin(animT * 2.2) * 0.08;
    c.armR.rotation.set(-0.75 + g * 0.28, 0, -0.22);
    c.elbowR.rotation.set(-0.85 + g * 0.25, 0, 0);
    c.armL.rotation.set(-0.45 - g * 0.18, 0, 0.2);
    c.elbowL.rotation.set(-0.6 - g * 0.2, 0, 0);
  } else if (pose === "walk") {
    const s = Math.sin(animT * 7.8);
    c.pelvis.position.y = 0.78 + Math.abs(s) * 0.04;
    c.legL.rotation.x = s * 0.55;
    c.kneeL.rotation.x = Math.max(0, -s) * 0.45;
    c.legR.rotation.x = -s * 0.55;
    c.kneeR.rotation.x = Math.max(0, s) * 0.45;
    c.armL.rotation.x = -s * 0.50;
    c.elbowL.rotation.x = -0.25;
    c.armR.rotation.x = s * 0.50;
    c.elbowR.rotation.x = -0.25;
  } else if (pose === "run") {
    const s = Math.sin(animT * 13.0);
    c.pelvis.position.y = 0.79 + Math.abs(s) * 0.08;
    c.torso.rotation.x = 0.24;
    c.legL.rotation.x = s * 0.88;
    c.kneeL.rotation.x = Math.max(0, -s) * 0.9;
    c.legR.rotation.x = -s * 0.88;
    c.kneeR.rotation.x = Math.max(0, s) * 0.9;
    c.armL.rotation.x = -s * 0.95;
    c.elbowL.rotation.x = -0.9;
    c.armR.rotation.x = s * 0.95;
    c.elbowR.rotation.x = -0.9;
  } else if (pose === "hands_on_hips") {
    c.torso.rotation.x = -0.05;
    c.armL.rotation.set(0.15, 0, 0.78);
    c.elbowL.rotation.set(-0.2, 0, -1.25);
    c.armR.rotation.set(0.15, 0, -0.78);
    c.elbowR.rotation.set(-0.2, 0, 1.25);
    c.legL.rotation.z = -0.08;
    c.legR.rotation.z = 0.08;
  } else if (pose === "grab_collar") {
    c.torso.rotation.x = 0.14;
    c.torso.rotation.y = -0.2;
    c.armR.rotation.set(-1.55, 0.1, -0.08);
    c.elbowR.rotation.set(-0.15, 0, 0);
    c.armL.rotation.set(-0.2, 0, 0.45);
    c.elbowL.rotation.x = -0.6;
  } else if (pose === "pinned") {
    c.torso.rotation.x = -0.08;
    c.armL.rotation.set(-0.35, 0, 0.22);
    c.elbowL.rotation.x = -0.95;
    c.armR.rotation.set(-0.35, 0, -0.22);
    c.elbowR.rotation.x = -0.95;
    c.headGroup.rotation.x = 0.06;
  } else if (pose === "point") {
    c.armR.rotation.set(-1.55, 0, -0.08);
    c.elbowR.rotation.x = -0.08;
    c.armL.rotation.set(0.1, 0, 0.55);
    c.elbowL.rotation.z = -0.9;
  } else if (pose === "throw") {
    if (u < 0.35) {
      // Wind up
      const p = u / 0.35;
      c.torso.rotation.y = -0.6 * p;
      c.armR.rotation.set(-2.4 * p, 0, -0.35);
      c.elbowR.rotation.x = -0.65 * p;
    } else if (u < 0.58) {
      // Snap release
      const p = (u - 0.35) / 0.23;
      c.torso.rotation.y = -0.6 + 1.05 * p;
      c.armR.rotation.set(-2.4 + 1.45 * p, 0, -0.2);
      c.elbowR.rotation.x = -0.65 * (1 - p);
    } else {
      c.torso.rotation.y = 0.45;
      c.armR.rotation.set(-0.95, 0.2, -0.1);
    }
  } else if (pose === "gasp") {
    c.torso.rotation.x = -0.12;
    c.armL.rotation.set(-1.1, 0, 0.55);
    c.elbowL.rotation.x = -0.8;
    c.armR.rotation.set(-1.1, 0, -0.55);
    c.elbowR.rotation.x = -0.8;
  } else if (pose === "hold_breath" || pose === "blow_balloon") {
    c.armL.rotation.set(-1.15, 0.35, 0.15);
    c.elbowL.rotation.x = -0.85;
    c.armR.rotation.set(-1.15, -0.35, -0.15);
    c.elbowR.rotation.x = -0.85;
    c.headGroup.rotation.x = -0.05;
  } else if (pose === "swim_practice") {
    const s = Math.sin(animT * 10);
    c.torso.rotation.x = 0.45;
    c.armL.rotation.set(-1.6 + s * 1.4, 0, 0.2);
    c.armR.rotation.set(-1.6 - s * 1.4, 0, -0.2);
    c.legL.rotation.x = s * 0.3;
    c.legR.rotation.x = -s * 0.3;
  } else if (pose === "dunk_face") {
    c.pelvis.position.y = 0.62;
    c.torso.rotation.x = 1.05;
    c.headGroup.rotation.x = 0.35;
    c.armL.rotation.set(-0.55, 0, 0.2);
    c.armR.rotation.set(-0.55, 0, -0.2);
    c.kneeL.rotation.x = 0.45;
    c.kneeR.rotation.x = 0.45;
  } else if (pose === "fall") {
    c.pelvis.position.y = 0.24;
    c.pelvis.rotation.x = -1.48;
    c.armL.rotation.set(-2.2, 0, 0.55);
    c.armR.rotation.set(-2.1, 0, -0.5);
    c.legL.rotation.x = 0.35;
    c.legR.rotation.x = -0.25;
  } else if (pose === "aim") {
    c.armR.rotation.set(-1.55, 0.05, 0);
    c.elbowR.rotation.x = -0.05;
    c.armL.rotation.set(-1.35, -0.35, 0.2);
    c.elbowL.rotation.x = -0.35;
  } else if (pose === "punch") {
    c.torso.rotation.y = 0.5;
    c.armR.rotation.set(-1.58, 0, 0);
    c.armL.rotation.set(-0.6, 0, 0.45);
    c.elbowL.rotation.x = -1.1;
  } else if (pose === "swat") {
    c.torso.rotation.y = -0.4;
    c.armR.rotation.set(-1.45, -0.55, -0.5);
    c.elbowR.rotation.x = -0.2;
  } else if (pose === "fight") {
    const s = Math.sin(animT * 11);
    c.torso.rotation.y = s * 0.42;
    c.armR.rotation.set(-1.35 + s * 0.55, 0, -0.15);
    c.elbowR.rotation.x = -0.65;
    c.armL.rotation.set(-1.35 - s * 0.55, 0, 0.15);
    c.elbowL.rotation.x = -0.65;
  } else if (pose === "carry") {
    c.armL.rotation.set(-1.1, 0.25, 0.2);
    c.elbowL.rotation.x = -0.55;
    c.armR.rotation.set(-1.1, -0.25, -0.2);
    c.elbowR.rotation.x = -0.55;
  } else if (pose === "clap") {
    const s = Math.abs(Math.sin(animT * 11));
    c.armL.rotation.set(-1.1, 0.45 - s * 0.35, 0.1);
    c.elbowL.rotation.x = -0.45;
    c.armR.rotation.set(-1.1, -0.45 + s * 0.35, -0.1);
    c.elbowR.rotation.x = -0.45;
  } else if (pose === "shout") {
    c.armL.rotation.set(-2.35, 0, 0.45);
    c.armR.rotation.set(-2.35, 0, -0.45);
    c.headGroup.rotation.x = -0.18;
  } else if (pose === "tied") {
    c.pelvis.position.y = 0.28;
    c.pelvis.rotation.x = -1.25;
    c.pelvis.rotation.z = 0.42;
    c.armL.rotation.set(0.3, 0, 0.05);
    c.armR.rotation.set(0.3, 0, -0.05);
  } else if (pose === "cry") {
    c.headGroup.rotation.x = 0.22;
    c.armL.rotation.set(-1.85, 0.35, 0.15);
    c.elbowL.rotation.x = -0.95;
    c.armR.rotation.set(-1.85, -0.35, -0.15);
    c.elbowR.rotation.x = -0.95;
  } else if (pose === "phone") {
    c.armR.rotation.set(-1.15, -0.15, -0.12);
    c.elbowR.rotation.x = -1.1;
    c.headGroup.rotation.x = 0.18;
  } else if (pose === "read") {
    c.armL.rotation.set(-0.95, 0.2, 0.15);
    c.elbowL.rotation.x = -0.8;
    c.armR.rotation.set(-0.95, -0.2, -0.15);
    c.elbowR.rotation.x = -0.8;
    c.headGroup.rotation.x = 0.22;
  } else if (pose === "sweep") {
    const s = Math.sin(animT * 5.0);
    c.torso.rotation.y = s * 0.22;
    c.armR.rotation.set(-0.85, 0, -0.15);
    c.elbowR.rotation.x = -0.5;
    c.armL.rotation.set(-1.05, 0.25, 0.15);
    c.elbowL.rotation.x = -0.6;
  }

  // Update dynamic 512x256 Roblox face texture (only redraw when state changes!)
  const blink = !frozen && Math.sin(animT * 0.92 + c.name.length) > 0.972;
  const effViseme = pose === "hold_breath" || pose === "blow_balloon" ? "puff" : pose === "shout" ? "shout" : viseme;
  const mRound = Math.round(mouthOpen * 12);
  const lxRound = Math.round(lookX * 5);
  const lyRound = Math.round(lookY * 5);
  const key = `${emotion}|${effViseme}|${mRound}|${blink ? 1 : 0}|${lxRound}|${lyRound}`;
  if (c.lastFaceKey !== key) {
    c.lastFaceKey = key;
    drawRobloxFace(c.faceCtx, 512, 256, {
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
