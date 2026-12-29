// Cinema Roblox R15 3D Characters v2.0:
// Sculpted RoundedBoxGeometry clay/vinyl limbs + 3D layered clothing (belts, cuffs, collars, hats, beards)
// + 1024x512 2D-Anime/Cartoon big white sclera eyes & 7-viseme lip-sync
// + 12 Principles of Animation (squash & stretch, easeOutBack overshoot, staggered lead/follow, auto walk-in)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const OUTFIT_PRESETS = {
  bi: { kind: "hoodie", shirt: "#2563eb", trim: "#1d4ed8", pants: "#1e293b", stripe: "#60a5fa", shoe: "#2563eb", skin: "#f5caa6", hair: "#211b29", height: 0.98, width: 0.98, hairStyle: "messy_anime", backpack: "#1e3a8a" },
  minh: { kind: "hoodie", shirt: "#2563eb", trim: "#1d4ed8", pants: "#1e293b", stripe: "#60a5fa", shoe: "#2563eb", skin: "#f6ceb0", hair: "#201c28", height: 0.97, width: 0.97, hairStyle: "messy_anime", backpack: "#1e3a8a" },
  hung: { kind: "varsity", shirt: "#881337", sleeve: "#f5ebd6", trim: "#881337", pants: "#1c1917", stripe: "#f5ebd6", shoe: "#991b1b", skin: "#eab994", hair: "#4a2c1a", height: 1.12, width: 1.12, hairStyle: "spiky_bully", belt: "#451a03" },
  khoi: { kind: "varsity", shirt: "#881337", sleeve: "#f5ebd6", trim: "#881337", pants: "#1c1917", stripe: "#f5ebd6", shoe: "#991b1b", skin: "#ecc09d", hair: "#4a2c1a", height: 1.13, width: 1.12, hairStyle: "neat_parted", belt: "#451a03" },
  linh: { kind: "cardigan", shirt: "#ec4899", inner: "#f8fafc", pants: "#312e81", skirt: true, shoe: "#db2777", skin: "#fbe0c8", hair: "#33201c", height: 0.96, width: 0.94, hairStyle: "long_ponytail", backpack: "#9d174d" },
  an: { kind: "raglan", shirt: "#f8fafc", sleeve: "#16a34a", trim: "#15803d", pants: "#334155", stripe: "#22c55e", shoe: "#16a34a", skin: "#f6ceb0", hair: "#d4a24c", height: 1.0, width: 1.0, hairStyle: "short_wave" },
  tuan: { kind: "zip_jacket", shirt: "#7c3aed", inner: "#f8fafc", pants: "#18181b", stripe: "#a78bfa", shoe: "#6d28d9", skin: "#f2c8a6", hair: "#1f182e", height: 1.03, width: 1.03, hairStyle: "neat_parted" },
  bo: { kind: "apron", shirt: "#64748b", apron: "#166534", pants: "#1f2937", shoe: "#3b2f2a", skin: "#e4b28a", hair: "#334155", height: 1.07, width: 1.06, hairStyle: "short_wave", mustache: true, belt: "#451a03" },
  cuop: { kind: "tactical", shirt: "#1e293b", trim: "#0f172a", pants: "#0f172a", shoe: "#111827", skin: "#dcb08e", hair: "#141414", height: 1.08, width: 1.08, hairStyle: "buzz", mask: true, belt: "#0f172a" },
  // Fantasy / Reel archetypes matching user's 3 reference screenshots
  elder: { kind: "elder_robe", shirt: "#efe5d1", mantle: "#1d7a4f", sleeve: "#efe5d1", trim: "#c58f38", pants: "#6b4728", shoe: "#4d311a", skin: "#ecc3a2", hair: "#f3f4f6", height: 1.06, width: 1.12, hairStyle: "bald_elder", beard: true, belt: "#d99b26", staff: true },
  adventurer: { kind: "striped_tunic", shirt: "#48a14d", stripe: "#d7f0c2", sleeve: "#48a14d", trim: "#2d6a32", pants: "#7a5230", shorts: true, shoe: "#5a3a1e", skin: "#f3c3a0", hair: "#4f311b", height: 0.94, width: 0.96, hairStyle: "short_wave", hat: true, belt: "#5a3a1e" },
  hero: { kind: "adventurer", shirt: "#d9a05b", mantle: "#2a854d", sleeve: "#d9a05b", trim: "#8c5a2b", pants: "#5e3e24", shoe: "#784920", skin: "#f3c3a0", hair: "#5a351c", height: 1.02, width: 1.04, hairStyle: "short_wave", hat: true, belt: "#784920", cape: "#2a854d" },
};

const AUTO_PALETTES = [
  { kind: "hoodie", shirt: "#0284c7", trim: "#0369a1", pants: "#1e293b", stripe: "#38bdf8", shoe: "#0284c7", hairStyle: "short_wave" },
  { kind: "varsity", shirt: "#166534", sleeve: "#f5f5f4", trim: "#14532d", pants: "#1f2937", stripe: "#f5f5f4", shoe: "#15803d", hairStyle: "spiky_bully", belt: "#451a03" },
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
  if (r.includes("ong lao") || r.includes("phu thuy") || r.includes("lao") || r.includes("truong lao") || r.includes("hien triet") || r.includes("elder") || k.includes("lao") || k.includes("su phu")) {
    return { ...OUTFIT_PRESETS.elder };
  }
  if (r.includes("thieu nien") || r.includes("tham hiem") || r.includes("cau be") || r.includes("nha tham hiem") || r.includes("striped") || k.includes("tom") || k.includes("tio") || k.includes("kai")) {
    return { ...OUTFIT_PRESETS.adventurer };
  }
  if (r.includes("hiep si") || r.includes("chien binh") || r.includes("anh hung") || r.includes("hero") || r.includes("dung si") || r.includes("kiem si")) {
    return { ...OUTFIT_PRESETS.hero };
  }
  if (r.includes("dau gau") || r.includes("bully")) return { ...OUTFIT_PRESETS.hung };
  if (r.includes("ban nu") || r.includes("nu") || r.includes("gai") || r.includes("me") || r.includes("cong chua")) {
    return { ...OUTFIT_PRESETS.linh, shirt: r.includes("me") ? "#7e22ce" : "#ec4899", skirt: !r.includes("me") };
  }
  if (r.includes("bo") || r.includes("cha")) return { ...OUTFIT_PRESETS.bo };
  if (r.includes("ong")) return { ...OUTFIT_PRESETS.elder };
  if (r.includes("cuop") || r.includes("trom") || r.includes("ac ma")) return { ...OUTFIT_PRESETS.cuop };
  if (r.includes("canh sat")) return { kind: "zip_jacket", shirt: "#1e3a8a", inner: "#93c5fd", pants: "#0f172a", stripe: "#fbbf24", shoe: "#111827", skin: "#ecc39f", hair: "#1e1b24", height: 1.06, width: 1.06, hairStyle: "buzz", belt: "#0f172a" };
  if (r.includes("bac si")) return { kind: "zip_jacket", shirt: "#f8fafc", inner: "#0ea5e9", pants: "#334155", stripe: "#38bdf8", shoe: "#475569", skin: "#f4c9a8", hair: "#1f2937", height: 1.04, width: 1.0, hairStyle: "neat_parted" };
  if (r.includes("giao vien") || r.includes("thay") || r.includes("co")) return { kind: "zip_jacket", shirt: "#0f766e", inner: "#fef3c7", pants: "#1f2937", stripe: "#5eead4", shoe: "#374151", skin: "#f1c7a5", hair: "#27272a", height: 1.04, width: 1.0, hairStyle: r.includes("co") ? "long_ponytail" : "neat_parted" };

  let hash = 0;
  for (let i = 0; i < k.length; i++) hash = (hash * 31 + k.charCodeAt(i)) | 0;
  const base = AUTO_PALETTES[Math.abs(hash) % AUTO_PALETTES.length];
  return {
    ...base,
    skin: "#f4c8a6",
    hair: ["#211b29", "#4a2c1a", "#27272a", "#5c3921", "#d4a24c"][Math.abs(hash >> 2) % 5],
    height: 0.99 + (Math.abs(hash) % 9) * 0.012,
    width: 0.99 + (Math.abs(hash >> 1) % 6) * 0.015,
    backpack: base.kind === "hoodie" ? base.trim : "",
  };
}

let SHARED_FABRIC_BUMP = null;
function getFabricBumpTexture() {
  if (SHARED_FABRIC_BUMP) return SHARED_FABRIC_BUMP;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.14)";
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.11)" : "rgba(0,0,0,0.10)";
    ctx.fillRect(x, 0, 2, 256);
  }
  // Subtle organic clay grain
  for (let i = 0; i < 900; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 151) % 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(gx, gy, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  SHARED_FABRIC_BUMP = tex;
  return tex;
}

let SHARED_CONTACT_SHADOW = null;
function getContactShadowTexture() {
  if (SHARED_CONTACT_SHADOW) return SHARED_CONTACT_SHADOW;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, "rgba(18, 12, 8, 0.52)");
  g.addColorStop(0.55, "rgba(18, 12, 8, 0.22)");
  g.addColorStop(1, "rgba(18, 12, 8, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  SHARED_CONTACT_SHADOW = tex;
  return tex;
}

function makeTorsoTexture(st) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = st.shirt || "#2563eb";
  ctx.fillRect(0, 0, 512, 512);

  // Soft vertical studio shading gradient baked subtly into fabric
  const vg = ctx.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0, "rgba(255,255,255,0.12)");
  vg.addColorStop(0.6, "rgba(0,0,0,0.0)");
  vg.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 512, 512);

  if (st.kind === "hoodie") {
    ctx.fillStyle = st.trim || "#1d4ed8";
    ctx.fillRect(0, 448, 512, 64);
    ctx.strokeStyle = "rgba(15,23,42,0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(96, 286, 320, 134, 28);
    ctx.fillStyle = "rgba(0,0,0,0.13)";
    ctx.fill();
    ctx.stroke();
    // Drawstrings with metal aglets
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(190, 42, 18, 132);
    ctx.fillRect(304, 42, 18, 110);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(188, 168, 22, 18);
    ctx.fillRect(302, 146, 22, 18);
    // Collar arc
    ctx.fillStyle = st.trim || "#1d4ed8";
    ctx.beginPath();
    ctx.arc(256, 0, 132, 0, Math.PI);
    ctx.fill();
  } else if (st.kind === "varsity") {
    ctx.fillStyle = "#f5ebd6";
    ctx.fillRect(0, 178, 512, 42);
    ctx.fillRect(0, 250, 512, 42);
    ctx.fillStyle = "#f5ebd6";
    ctx.fillRect(0, 428, 512, 32);
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(0, 460, 512, 52);
    for (let y = 72; y <= 400; y += 72) {
      ctx.fillStyle = "#f1f5f9";
      ctx.beginPath();
      ctx.arc(256, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 90px Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", 142, 140);
  } else if (st.kind === "zip_jacket" || st.kind === "cardigan") {
    ctx.fillStyle = st.inner || "#f8fafc";
    ctx.fillRect(178, 0, 156, 512);
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(170, 0, 10, 512);
    ctx.fillRect(332, 0, 10, 512);
    for (let y = 84; y <= 440; y += 88) {
      ctx.fillStyle = "#f1f5f9";
      ctx.beginPath();
      ctx.arc(146, y, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st.kind === "raglan") {
    ctx.fillStyle = st.sleeve || "#16a34a";
    ctx.fillRect(0, 240, 512, 36);
    ctx.fillRect(0, 304, 512, 24);
    ctx.beginPath();
    ctx.moveTo(154, 0);
    ctx.lineTo(256, 144);
    ctx.lineTo(358, 0);
    ctx.closePath();
    ctx.fill();
  } else if (st.kind === "striped_tunic") {
    // Classic green/cream horizontal striped boy tunic (Screenshot 2!)
    for (let y = 28; y < 512; y += 88) {
      ctx.fillStyle = st.stripe || "#d7f0c2";
      ctx.fillRect(0, y, 512, 36);
    }
    ctx.fillStyle = st.trim || "#2d6a32";
    ctx.beginPath();
    ctx.arc(256, 0, 110, 0, Math.PI);
    ctx.fill();
    // Stitched hem
    ctx.strokeStyle = "rgba(255,255,255,0.38)";
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, 484);
    ctx.lineTo(492, 484);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (st.kind === "elder_robe") {
    // Cream robe with emerald shoulder mantle + wooden beaded necklace (Screenshot 2!)
    ctx.fillStyle = st.mantle || "#1d7a4f";
    ctx.fillRect(0, 0, 512, 178);
    ctx.beginPath();
    ctx.ellipse(256, 178, 280, 72, 0, 0, Math.PI);
    ctx.fill();
    // Golden trim edge on mantle
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(256, 178, 272, 68, 0, 0, Math.PI);
    ctx.stroke();
    // Wooden bead necklace arc
    ctx.fillStyle = "#7c4a21";
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.arc(256 + i * 26, 200 - Math.abs(i) * 5 + (25 - i * i) * 1.1, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sash rope line
    ctx.fillStyle = "#d99b26";
    ctx.fillRect(0, 420, 512, 34);
  } else if (st.kind === "adventurer") {
    // Tan traveler coat + green scarf/tabard strip + golden emblem (Screenshot 3!)
    ctx.fillStyle = st.mantle || "#2a854d";
    ctx.fillRect(166, 0, 180, 512);
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 165, 42, 0.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.fillStyle = "#8c5a2b";
    ctx.fillRect(0, 430, 512, 42);
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath();
    ctx.roundRect(222, 424, 68, 54, 10);
    ctx.fill();
  } else if (st.kind === "apron") {
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(164, 0);
    ctx.lineTo(256, 104);
    ctx.lineTo(348, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = st.apron || "#166534";
    ctx.fillRect(56, 112, 400, 400);
    ctx.fillRect(104, 0, 44, 124);
    ctx.fillRect(364, 0, 44, 124);
    ctx.strokeStyle = "#dcfce7";
    ctx.lineWidth = 7;
    ctx.strokeRect(144, 268, 224, 148);
  } else if (st.kind === "tactical") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(84, 0, 56, 512);
    ctx.fillRect(372, 0, 56, 512);
    ctx.fillRect(0, 220, 512, 48);
    ctx.fillRect(0, 336, 512, 56);
    ctx.fillStyle = "#475569";
    ctx.fillRect(216, 224, 80, 40);
  }

  // Subtle fabric stitch frame
  ctx.strokeStyle = "rgba(15,23,42,0.12)";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 504);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSleeveTexture(st) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = st.sleeve || st.shirt || "#2563eb";
  ctx.fillRect(0, 0, 256, 256);
  if (st.kind === "striped_tunic") {
    for (let y = 18; y < 256; y += 64) {
      ctx.fillStyle = st.stripe || "#d7f0c2";
      ctx.fillRect(0, y, 256, 26);
    }
  }
  const vg = ctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, "rgba(255,255,255,0.12)");
  vg.addColorStop(1, "rgba(0,0,0,0.14)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePantsTexture(st) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = st.pants || "#1e293b";
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(0, 0, 256, 28);
  if (st.shorts) {
    // Stitched patch pocket on brown shorts (Screenshot 2!)
    ctx.strokeStyle = "#d9c2a3";
    ctx.lineWidth = 6;
    ctx.strokeRect(148, 92, 68, 72);
    ctx.fillStyle = "#c4d3e3";
    ctx.fillRect(160, 108, 44, 40);
  }
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, 476, 256, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// High-res 1024x512 2D-Anime/Cartoon Roblox Face (big bright white outlined sclera + darting pupils!)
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
  const eyeSep = 78;
  const gx = Math.max(-1, Math.min(1, lookX)) * 18;
  const gy = Math.max(-1, Math.min(1, lookY)) * 12;

  // Soft warm peach blush cheeks
  if (blush || viseme === "puff" || emotion === "cuoi" || emotion === "binh_thuong") {
    const r = viseme === "puff" ? 56 : 44;
    ctx.fillStyle = viseme === "puff" ? "rgba(244,114,182,0.55)" : "rgba(248,113,113,0.32)";
    ctx.beginPath();
    ctx.ellipse(cx - 178, h * 0.64, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 178, h * 0.64, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big bright white 2D cartoon/anime eyes with thick crisp ink outline (Screenshot 2 & 3!)
  const drawEye = (ex, side) => {
    ctx.save();
    ctx.translate(ex, eyeY);
    if (blink) {
      ctx.strokeStyle = "#1b1442";
      ctx.lineWidth = 15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-46, 10);
      ctx.quadraticCurveTo(0, 26, 46, 10);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const shocked = emotion === "ngac_nhien" || emotion === "lo";
    const rx = shocked ? 68 : 64;
    const ry = shocked ? 88 : emotion === "gian" ? 66 : 82;

    // White sclera oval
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#18122b";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, side * -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clip inside sclera so eyelids & pupils sit neatly inside
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx - 4, ry - 4, side * -0.04, 0, Math.PI * 2);
    ctx.clip();

    // Subtle top shadow inside eyeball for 3D depth
    const eg = ctx.createLinearGradient(0, -ry, 0, ry);
    eg.addColorStop(0, "rgba(100,116,139,0.28)");
    eg.addColorStop(0.28, "rgba(255,255,255,0)");
    ctx.fillStyle = eg;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);

    // Expressive dark pupil (shrinks tiny when shocked/scared like Screenshot 3!)
    const prx = shocked ? 16 : 25;
    const pry = shocked ? 22 : 34;
    const px = gx + (side < 0 ? 6 : -6);
    const py = gy + (shocked ? -2 : 4);
    ctx.fillStyle = "#18122b";
    ctx.beginPath();
    ctx.ellipse(px, py, prx, pry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dual glossy anime catchlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px - prx * 0.34, py - pry * 0.36, shocked ? 4.5 : 8, 0, Math.PI * 2);
    ctx.arc(px + prx * 0.32, py + pry * 0.28, shocked ? 2.5 : 4, 0, Math.PI * 2);
    ctx.fill();

    // Dynamic upper eyelid for angry/smug/happy
    if (emotion === "gian") {
      ctx.fillStyle = "#f2c6a2";
      ctx.beginPath();
      ctx.moveTo(-rx - 10, -ry - 10);
      ctx.lineTo(rx + 10, -ry - 10);
      ctx.lineTo(rx + 10, side < 0 ? -4 : -26);
      ctx.lineTo(-rx - 10, side < 0 ? -26 : -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1b1442";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-rx, side < 0 ? -24 : -4);
      ctx.lineTo(rx, side < 0 ? -4 : -24);
      ctx.stroke();
    } else if (emotion === "cuoi") {
      ctx.fillStyle = "#f2c6a2";
      ctx.beginPath();
      ctx.ellipse(0, ry + 18, rx * 1.15, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    // Tears
    if (tears || emotion === "khoc") {
      ctx.fillStyle = "rgba(56,189,248,0.88)";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ex + side * 24, eyeY + 62, 13, 24, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };
  drawEye(cx - eyeSep, -1);
  drawEye(cx + eyeSep, 1);

  // Cute minimal nose dot
  ctx.fillStyle = "rgba(180,108,74,0.45)";
  ctx.beginPath();
  ctx.ellipse(cx + gx * 0.3, h * 0.61, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bold expressive eyebrows
  const drawBrow = (bx, side) => {
    ctx.save();
    ctx.translate(bx + gx * 0.35, eyeY - 92 + gy * 0.25);
    let ang = 0;
    let dy = 0;
    if (emotion === "gian") { ang = side < 0 ? 0.34 : -0.34; dy = 14; }
    else if (emotion === "lo" || emotion === "khoc") { ang = side < 0 ? -0.32 : 0.32; dy = -8; }
    else if (emotion === "ngac_nhien") { ang = side < 0 ? -0.1 : 0.1; dy = -26; }
    else if (emotion === "cuoi") { ang = side < 0 ? -0.06 : 0.06; dy = -12; }
    ctx.translate(0, dy);
    ctx.rotate(ang);
    ctx.strokeStyle = "#1b1442";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-46, 2);
    ctx.quadraticCurveTo(0, -14, 46, 2);
    ctx.stroke();
    ctx.restore();
  };
  drawBrow(cx - eyeSep, -1);
  drawBrow(cx + eyeSep, 1);

  // Dynamic 7-Viseme Cartoon Mouth
  const my = h * 0.78;
  ctx.save();
  ctx.translate(cx + gx * 0.2, my);
  ctx.strokeStyle = "#1b1442";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const open = Math.max(0, Math.min(1, mouthOpen));
  let v = viseme;
  if (v !== "puff" && open < 0.08) v = "closed";

  if (v === "puff") {
    ctx.beginPath();
    ctx.moveTo(-46, 2);
    ctx.quadraticCurveTo(0, -12, 46, 2);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(-62, 2, 18, 0.8, 2.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(62, 2, 18, 0.8, 2.3); ctx.stroke();
  } else if (v === "closed") {
    if (emotion === "cuoi") {
      ctx.beginPath();
      ctx.moveTo(-54, -10);
      ctx.quadraticCurveTo(0, 36, 54, -10);
      ctx.stroke();
    } else if (emotion === "gian") {
      ctx.beginPath();
      ctx.moveTo(-48, 14);
      ctx.quadraticCurveTo(0, -14, 48, 14);
      ctx.stroke();
    } else if (emotion === "lo" || emotion === "khoc") {
      ctx.beginPath();
      ctx.moveTo(-44, 16);
      ctx.quadraticCurveTo(0, -16, 44, 16);
      ctx.stroke();
    } else if (emotion === "ngac_nhien") {
      ctx.fillStyle = "#5c1420";
      ctx.beginPath();
      ctx.ellipse(0, 4, 28, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-40, 2);
      ctx.quadraticCurveTo(0, 18, 40, 2);
      ctx.stroke();
    }
  } else if (v === "oh") {
    const ry = 26 + open * 26;
    const rx = 24 + open * 14;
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
    const mh = v === "ee" ? 28 + open * 22 : 20 + open * 16;
    const mw = v === "ee" ? 72 : 54;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-mw, -mh / 2 + 2, mw * 2, mh, 16);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-mw + 10, 2);
    ctx.lineTo(mw - 10, 2);
    ctx.stroke();
  } else if (v === "shout") {
    const mw = 80;
    const mh = 64 + open * 22;
    ctx.fillStyle = "#5c1420";
    ctx.beginPath();
    ctx.roundRect(-mw, -26, mw * 2, mh, 28);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw + 14, -22, mw * 2 - 28, 18);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(0, mh - 42, 46, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-mw, -26, mw * 2, mh, 28);
    ctx.stroke();
  } else {
    const mh = 28 + open * 42;
    const mw = 48 + open * 24;
    ctx.fillStyle = "#5c1420";
    ctx.beginPath();
    ctx.moveTo(-mw, -14);
    ctx.lineTo(mw, -14);
    ctx.quadraticCurveTo(mw, mh, 0, mh);
    ctx.quadraticCurveTo(-mw, mh, -mw, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-mw + 10, -12, mw * 2 - 20, 14);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.ellipse(0, mh - 12, mw * 0.56, Math.max(9, mh * 0.25), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-mw, -14);
    ctx.lineTo(mw, -14);
    ctx.quadraticCurveTo(mw, mh, 0, mh);
    ctx.quadraticCurveTo(-mw, mh, -mw, -14);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function makeRobloxHeadGeometry() {
  // Chubby soft-beveled vinyl-toy Roblox head
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.245, 0.04),
    new THREE.Vector2(0.275, 0.115),
    new THREE.Vector2(0.275, 0.355),
    new THREE.Vector2(0.245, 0.43),
    new THREE.Vector2(0.16, 0.47),
    new THREE.Vector2(0.0, 0.47),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

const SHARED_HEAD_GEO = makeRobloxHeadGeometry();
const SHARED_FACE_GEO = new THREE.CylinderGeometry(0.281, 0.281, 0.34, 28, 1, true, -0.84, 1.68);
const RBOX = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w * 0.45, h * 0.45, d * 0.45));

function addOutlinedMesh(parent, geo, mat, outlineList, scale = 1.045) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const out = new THREE.Mesh(geo, SHARED_OUTLINE_MAT);
  out.scale.setScalar(scale);
  out.visible = false;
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
  const fabricBump = getFabricBumpTexture();
  const makeMat = (color, opts = {}) => new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.44,
    metalness: opts.metalness ?? 0.03,
    map: opts.map || null,
    bumpMap: opts.fabric ? fabricBump : null,
    bumpScale: opts.fabric ? 0.015 : 0,
  });

  const skinMat = makeMat(st.skin, { roughness: 0.52 });
  const torsoMat = makeMat(0xffffff, { map: makeTorsoTexture(st), roughness: 0.68, fabric: true });
  const sleeveMat = makeMat(0xffffff, { map: makeSleeveTexture(st), roughness: 0.68, fabric: true });
  const cuffMat = makeMat(st.trim || st.shirt, { roughness: 0.68, fabric: true });
  const pantsMat = makeMat(0xffffff, { map: makePantsTexture(st), roughness: 0.74, fabric: true });
  const hairMat = makeMat(st.hair, { roughness: 0.55 });
  const shoeSoleMat = makeMat(0xf8fafc, { roughness: 0.42 });
  const shoeTopMat = makeMat(st.shoe || 0x2563eb, { roughness: 0.42 });
  const beltMat = makeMat(st.belt || 0x3b2316, { roughness: 0.38 });
  const goldMat = makeMat(0xf2c14e, { roughness: 0.25, metalness: 0.78 });

  const body = new THREE.Group();
  const baseScale = [st.width, st.height, st.width];
  body.scale.set(...baseScale);
  root.add(body);

  // Pelvis pivot
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.78;
  body.add(pelvis);

  // Chunky beveled lower torso (hips)
  const lowerTorso = addOutlinedMesh(pelvis, RBOX(0.54, 0.24, 0.30, 0.055), pantsMat, outlineMeshes);
  lowerTorso.position.y = 0.02;

  // 3D waist belt + gold buckle
  if (st.belt) {
    const belt = addOutlinedMesh(pelvis, RBOX(0.57, 0.075, 0.33, 0.025), beltMat, outlineMeshes, 1.03);
    belt.position.y = 0.11;
    const buckle = new THREE.Mesh(RBOX(0.11, 0.085, 0.05, 0.015), goldMat);
    buckle.position.set(0, 0.11, 0.16);
    pelvis.add(buckle);
  }

  // Optional pleated rounded skirt
  if (st.skirt) {
    const skirtMat = makeMat(st.pants || 0x312e81, { roughness: 0.6, fabric: true });
    const skirt = addOutlinedMesh(pelvis, RBOX(0.60, 0.28, 0.38, 0.06), skirtMat, outlineMeshes);
    skirt.position.y = -0.10;
  }

  // Chunky sculpted Roblox R15 2-segment legs + cuffed boots
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.145, -0.05, 0);
    const thighMat = st.shorts ? pantsMat : pantsMat;
    const thigh = addOutlinedMesh(hip, RBOX(0.25, 0.36, 0.26, 0.055), thighMat, outlineMeshes);
    thigh.position.y = -0.18;
    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);
    const shinMat = st.shorts ? skinMat : pantsMat;
    const shin = addOutlinedMesh(knee, RBOX(0.24, 0.29, 0.25, 0.05), shinMat, outlineMeshes);
    shin.position.y = -0.145;
    // Chunky boot cuff collar
    const bootCuff = addOutlinedMesh(knee, RBOX(0.265, 0.065, 0.275, 0.025), st.shorts ? shoeTopMat : cuffMat, outlineMeshes, 1.03);
    bootCuff.position.y = -0.255;
    const shoeTop = addOutlinedMesh(knee, RBOX(0.265, 0.105, 0.34, 0.038), shoeTopMat, outlineMeshes);
    shoeTop.position.set(0, -0.315, 0.045);
    const shoeSole = addOutlinedMesh(knee, RBOX(0.275, 0.05, 0.355, 0.02), shoeSoleMat, outlineMeshes);
    shoeSole.position.set(0, -0.37, 0.045);
    pelvis.add(hip);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Chunky beveled Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 0.14;
  pelvis.add(torso);

  const upperTorso = addOutlinedMesh(torso, RBOX(0.58, 0.48, 0.32, 0.065), torsoMat, outlineMeshes);
  upperTorso.position.y = 0.23;

  // 3D Neck collar / hoodie cowl / emerald mantle
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.045, 10, 22),
    st.mantle ? makeMat(st.mantle, { roughness: 0.55, fabric: true }) : cuffMat
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 0.47, 0);
  torso.add(collarRing);

  if (st.kind === "hoodie") {
    const hood = addOutlinedMesh(torso, RBOX(0.42, 0.17, 0.24, 0.06), cuffMat, outlineMeshes);
    hood.position.set(0, 0.44, -0.15);
  }
  if (st.cape) {
    const capeMat = makeMat(st.cape, { roughness: 0.6, fabric: true });
    const cape = addOutlinedMesh(torso, RBOX(0.50, 0.58, 0.06, 0.028), capeMat, outlineMeshes);
    cape.position.set(0, 0.18, -0.20);
    cape.rotation.x = 0.14;
  }
  if (st.backpack) {
    const packMat = makeMat(st.backpack, { roughness: 0.55, fabric: true });
    const pack = addOutlinedMesh(torso, RBOX(0.40, 0.40, 0.20, 0.065), packMat, outlineMeshes);
    pack.position.set(0, 0.21, -0.24);
    const pocket = new THREE.Mesh(RBOX(0.30, 0.16, 0.06, 0.025), cuffMat);
    pocket.position.set(0, 0.12, -0.35);
    torso.add(pocket);
    // Straps over shoulders
    for (const sx of [-0.18, 0.18]) {
      const strap = new THREE.Mesh(RBOX(0.065, 0.42, 0.34, 0.02), packMat);
      strap.position.set(sx, 0.29, -0.02);
      torso.add(strap);
    }
  }

  // Chunky sculpted Roblox R15 2-segment arms + rounded cuffs + blocky plush hands
  const makeArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.415, 0.40, 0);
    const upper = addOutlinedMesh(shoulder, RBOX(0.235, 0.29, 0.235, 0.055), sleeveMat, outlineMeshes);
    upper.position.y = -0.105;
    const elbow = new THREE.Group();
    elbow.position.y = -0.24;
    shoulder.add(elbow);
    const fore = addOutlinedMesh(elbow, RBOX(0.225, 0.23, 0.225, 0.05), sleeveMat, outlineMeshes);
    fore.position.y = -0.11;
    const cuff = addOutlinedMesh(elbow, RBOX(0.242, 0.068, 0.242, 0.025), cuffMat, outlineMeshes, 1.03);
    cuff.position.y = -0.205;
    const hand = addOutlinedMesh(elbow, RBOX(0.195, 0.16, 0.195, 0.052), skinMat, outlineMeshes);
    hand.position.y = -0.30;
    const socket = new THREE.Group();
    socket.position.set(0, -0.32, 0.08);
    elbow.add(socket);
    torso.add(shoulder);
    return { shoulder, elbow, hand, socket };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Elder carved wooden staff in right hand socket
  if (st.staff) {
    const woodMat = makeMat(0x7c4a21, { roughness: 0.72 });
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 1.38, 12), woodMat);
    staffShaft.position.set(0, 0.28, 0);
    staffShaft.rotation.x = Math.PI / 2 - 0.12;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), goldMat);
    knob.position.set(0, 0.96, 0.08);
    staffShaft.add(knob);
    armR.socket.add(staffShaft);
  }

  // Head Group (soft-beveled vinyl Roblox head + 1024x512 curved animated face decal!)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.455;
  torso.add(headGroup);

  addOutlinedMesh(headGroup, SHARED_HEAD_GEO, skinMat, outlineMeshes, 1.045);

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 1024;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const faceMesh = new THREE.Mesh(SHARED_FACE_GEO, faceMat);
  faceMesh.position.set(0, 0.235, 0);
  headGroup.add(faceMesh);

  drawRobloxFace(faceCtx, 1024, 512, { emotion: "binh_thuong", viseme: "closed", mouthOpen: 0 });
  faceTex.needsUpdate = true;

  // Sculpted organic 3D hair clusters (NO sharp cones or flat slabs!)
  const addPuff = (x, y, z, sx, sy, sz, mat = hairMat, rx = 0, ry = 0, rz = 0) => {
    const m = addOutlinedMesh(headGroup, new THREE.SphereGeometry(0.16, 16, 12), mat, outlineMeshes, 1.05);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, ry, rz);
    return m;
  };

  if (st.hairStyle === "bald_elder") {
    // Snug white side tufts (Screenshot 2!)
    addPuff(-0.22, 0.25, -0.07, 0.44, 0.72, 0.75);
    addPuff(0.22, 0.25, -0.07, 0.44, 0.72, 0.75);
    addPuff(0, 0.24, -0.20, 1.25, 0.90, 0.68);
  } else {
    // Rounded sculpted crown + back volume
    const cap = addOutlinedMesh(headGroup, RBOX(0.56, 0.19, 0.56, 0.085), hairMat, outlineMeshes);
    cap.position.set(0, 0.44, -0.015);
    const back = addOutlinedMesh(headGroup, RBOX(0.54, 0.34, 0.24, 0.095), hairMat, outlineMeshes);
    back.position.set(0, 0.29, -0.19);
    if (st.hairStyle === "long_ponytail") {
      addPuff(-0.26, 0.28, -0.04, 0.52, 1.35, 0.95);
      addPuff(0.26, 0.28, -0.04, 0.52, 1.35, 0.95);
      const pony = addOutlinedMesh(headGroup, RBOX(0.22, 0.44, 0.20, 0.085), hairMat, outlineMeshes);
      pony.position.set(0, 0.14, -0.34);
      pony.rotation.x = 0.28;
    } else if (st.hairStyle === "spiky_bully") {
      for (let i = -2; i <= 2; i++) {
        addPuff(i * 0.105, 0.52, 0.09 - Math.abs(i) * 0.03, 0.62, 1.05, 0.78, hairMat, 0.4, 0, -i * 0.22);
      }
    } else if (st.hairStyle === "messy_anime") {
      addPuff(-0.13, 0.44, 0.20, 0.92, 0.48, 0.62, hairMat, 0.25, 0, -0.22);
      addPuff(0.14, 0.45, 0.20, 0.85, 0.44, 0.58, hairMat, 0.2, 0, 0.18);
      addPuff(0.0, 0.53, 0.02, 1.15, 0.55, 0.95);
    } else if (st.hairStyle === "neat_parted") {
      addPuff(0.06, 0.48, 0.14, 1.45, 0.45, 0.75, hairMat, 0.1, 0, -0.14);
      addPuff(-0.18, 0.43, 0.16, 0.72, 0.38, 0.58);
    } else if (st.hairStyle !== "buzz") {
      addPuff(-0.11, 0.43, 0.18, 0.92, 0.40, 0.55);
      addPuff(0.11, 0.43, 0.18, 0.92, 0.40, 0.55);
    }
  }

  // Sculpted 3D White Elder Beard positioned neatly below mouth line (Screenshot 2!)
  if (st.beard) {
    const bMat = makeMat(0xf3f4f6, { roughness: 0.78 });
    const mainB = addOutlinedMesh(headGroup, new THREE.SphereGeometry(0.16, 18, 14), bMat, outlineMeshes, 1.04);
    mainB.position.set(0, -0.02, 0.21);
    mainB.scale.set(1.18, 1.02, 0.62);
    const tipB = addOutlinedMesh(headGroup, new THREE.SphereGeometry(0.11, 14, 12), bMat, outlineMeshes, 1.04);
    tipB.position.set(0, -0.15, 0.22);
    tipB.scale.set(0.95, 0.95, 0.58);
    const musL = addOutlinedMesh(headGroup, new THREE.SphereGeometry(0.068, 12, 10), bMat, outlineMeshes, 1.04);
    musL.position.set(-0.072, 0.085, 0.268);
    musL.scale.set(1.22, 0.56, 0.52);
    const musR = musL.clone();
    musR.position.x = 0.072;
    headGroup.add(musR);
  } else if (st.mustache) {
    const mu = new THREE.Mesh(RBOX(0.18, 0.045, 0.055, 0.02), hairMat);
    mu.position.set(0, 0.145, 0.28);
    headGroup.add(mu);
  }

  // Sculpted Adventurer Hat with White Feather (Screenshot 2!)
  if (st.hat) {
    const hatMat = makeMat(0xc98a42, { roughness: 0.62, fabric: true });
    const bandMat = makeMat(0x5a3518, { roughness: 0.55 });
    const brim = addOutlinedMesh(headGroup, new THREE.CylinderGeometry(0.41, 0.43, 0.055, 28), hatMat, outlineMeshes, 1.03);
    brim.position.set(0, 0.44, 0);
    brim.rotation.x = -0.06;
    const crown = addOutlinedMesh(headGroup, new THREE.CylinderGeometry(0.24, 0.28, 0.22, 24), hatMat, outlineMeshes, 1.03);
    crown.position.set(0, 0.55, -0.01);
    crown.rotation.x = -0.06;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.288, 0.055, 24), bandMat);
    band.position.set(0, 0.475, -0.01);
    band.rotation.x = -0.06;
    const feather = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
    );
    feather.scale.set(0.55, 2.8, 0.9);
    feather.position.set(-0.27, 0.62, -0.04);
    feather.rotation.set(0.2, 0.1, 0.55);
    headGroup.add(band, feather);
  }

  // Robber removable ski mask
  let maskMesh = null;
  if (st.mask) {
    maskMesh = new THREE.Group();
    const maskMat = makeMat(0x0f172a, { roughness: 0.78, fabric: true });
    const shell = addOutlinedMesh(maskMesh, new THREE.CylinderGeometry(0.292, 0.292, 0.47, 28), maskMat, outlineMeshes, 1.035);
    shell.position.y = 0.235;
    const slitMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const sL = new THREE.Mesh(RBOX(0.11, 0.048, 0.035, 0.012), slitMat);
    sL.position.set(-0.095, 0.27, 0.285);
    const sR = new THREE.Mesh(RBOX(0.11, 0.048, 0.035, 0.012), slitMat);
    sR.position.set(0.095, 0.27, 0.285);
    maskMesh.add(sL, sR);
    headGroup.add(maskMesh);
  }

  // Rope coil when tied
  const ropeGroup = new THREE.Group();
  ropeGroup.visible = false;
  const ropeMat = makeMat(0xd4a359, { roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.038, 10, 24), ropeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08 + i * 0.15;
    ropeGroup.add(ring);
  }
  torso.add(ropeGroup);

  // Soft Ambient-Occlusion contact shadow plane under feet (grounded studio look!)
  const aoShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.18),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  aoShadow.rotation.x = -Math.PI / 2;
  aoShadow.position.y = 0.012;
  root.add(aoShadow);

  return {
    name,
    root,
    body,
    baseScale,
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

function easeOutBack(x) {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

export function computePoseState(c, opts = {}) {
  const {
    pose = "idle",
    t = 0,
    u = 0.5,
    mouthOpen = 0,
    frozen = false,
  } = opts;

  const ph = (c.name || "").split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) * 0.7;
  const animT = frozen ? 0 : t + ph;
  const breath = frozen ? 0 : Math.sin(animT * 2.5) * 0.022;
  const sway = frozen ? 0 : Math.sin(animT * 1.45) * 0.036;
  const weightX = frozen ? 0 : Math.sin(animT * 1.2) * 0.038;
  const nod = frozen ? 0 : Math.sin(animT * 2.2) * 0.052;
  const armSway = frozen ? 0 : Math.sin(animT * 1.9) * 0.068;

  const st = {
    pelvisPos: [weightX, 0.78 + breath, 0],
    pelvisRot: [0, 0, sway * 0.5],
    torsoRot: [breath * 0.9, sway * 1.15, -sway * 0.45],
    headRot: [nod * 0.7, frozen ? 0 : Math.sin(animT * 0.95) * 0.11, frozen ? 0 : Math.sin(animT * 1.5) * 0.038],
    armL: [armSway, 0, 0.12 + Math.abs(breath) * 1.4],
    elbowL: [-0.14 - Math.abs(armSway), 0, 0],
    armR: [-armSway, 0, -0.12 - Math.abs(breath) * 1.4],
    elbowR: [-0.14 - Math.abs(armSway), 0, 0],
    legL: [0, 0, 0],
    kneeL: [0, 0, 0],
    legR: [0, 0, 0],
    kneeR: [0, 0, 0],
    squash: [1 - breath * 0.35, 1 + breath * 0.7, 1 - breath * 0.35],
  };

  if (pose === "sit") {
    st.pelvisPos = [0, 0.50 + breath * 0.45, 0];
    st.legL = [-1.48, 0, 0]; st.kneeL = [1.48, 0, 0];
    st.legR = [-1.48, 0, 0]; st.kneeR = [1.48, 0, 0];
    st.armL = [-0.46 + armSway * 0.5, 0, 0.16]; st.elbowL = [-0.68, 0, 0];
    st.armR = [-0.46 - armSway * 0.5, 0, -0.16]; st.elbowR = [-0.68, 0, 0];
  } else if (pose === "talk") {
    const energy = frozen ? 0 : (0.60 + Math.max(0, Math.min(1, mouthOpen)) * 1.15);
    const g = frozen ? 0 : Math.sin(animT * 6.8) * energy;
    const g2 = frozen ? 0 : Math.cos(animT * 4.8) * energy;
    const sq = frozen ? 0 : Math.sin(animT * 7.2) * 0.032 * energy;
    st.squash = [1 - sq * 0.5, 1 + sq, 1 - sq * 0.5];
    st.torsoRot = [breath * 1.3 + sq * 0.8, g2 * 0.12, -sway * 0.6];
    st.headRot = [Math.sin(animT * 5.6) * 0.095 * energy, Math.sin(animT * 2.7) * 0.15, Math.sin(animT * 3.3) * 0.06 * energy];
    st.armR = [-0.82 + g * 0.36, 0, -0.26]; st.elbowR = [-0.95 + g2 * 0.38, 0, 0];
    st.armL = [-0.52 - g * 0.25, 0, 0.26]; st.elbowL = [-0.68 - g2 * 0.28, 0, 0];
  } else if (pose === "walk") {
    const s = Math.sin(animT * 8.2);
    const bob = Math.abs(s);
    st.pelvisPos = [0, 0.78 + bob * 0.058, 0];
    st.pelvisRot = [0, s * 0.08, -s * 0.04];
    st.torsoRot = [0.08, -s * 0.12, 0];
    st.squash = [1 + (0.5 - bob) * 0.04, 1 - (0.5 - bob) * 0.06, 1 + (0.5 - bob) * 0.04];
    st.legL = [s * 0.64, 0, 0]; st.kneeL = [Math.max(0, -s) * 0.58, 0, 0];
    st.legR = [-s * 0.64, 0, 0]; st.kneeR = [Math.max(0, s) * 0.58, 0, 0];
    st.armL = [-s * 0.58, 0, 0.10]; st.elbowL = [-0.34, 0, 0];
    st.armR = [s * 0.58, 0, -0.10]; st.elbowR = [-0.34, 0, 0];
  } else if (pose === "run") {
    const s = Math.sin(animT * 13.5);
    const bob = Math.abs(s);
    st.pelvisPos = [0, 0.79 + bob * 0.11, 0];
    st.torsoRot = [0.30, -s * 0.18, 0];
    st.squash = [0.95 + (1 - bob) * 0.08, 1.07 - (1 - bob) * 0.12, 0.95 + (1 - bob) * 0.08];
    st.legL = [s * 0.96, 0, 0]; st.kneeL = [Math.max(0, -s) * 1.0, 0, 0];
    st.legR = [-s * 0.96, 0, 0]; st.kneeR = [Math.max(0, s) * 1.0, 0, 0];
    st.armL = [-s * 1.02, 0, 0.14]; st.elbowL = [-0.98, 0, 0];
    st.armR = [s * 1.02, 0, -0.14]; st.elbowR = [-0.98, 0, 0];
  } else if (pose === "jump_lunge") {
    // Explosive anime awakening lunge (Screenshot 3!)
    const arc = Math.sin(clamp01(u) * Math.PI);
    const pop = easeOutBack(clamp01(u * 2.2));
    st.pelvisPos = [0, 0.86 + arc * 0.28, 0];
    st.torsoRot = [-0.24 * pop, -0.12, -0.06];
    st.headRot = [-0.30 * pop, 0, -0.05];
    st.armR = [-2.55 * pop, -0.15, -0.45]; st.elbowR = [-0.25, 0, 0];
    st.armL = [-1.45 * pop, 0.25, 0.58]; st.elbowL = [-0.65, 0, 0];
    st.legL = [-0.55, 0, -0.12]; st.kneeL = [0.75, 0, 0];
    st.legR = [0.35, 0, 0.12]; st.kneeR = [0.45, 0, 0];
    st.squash = [0.92, 1.12, 0.92];
  } else if (pose === "hands_on_hips") {
    st.torsoRot = [-0.06 + breath * 0.9, sway * 1.4, -sway * 0.6];
    st.armL = [0.15, 0, 0.82]; st.elbowL = [-0.22, 0, -1.26];
    st.armR = [0.15, 0, -0.82]; st.elbowR = [-0.22, 0, 1.26];
    st.legL = [0, 0, -0.09]; st.legR = [0, 0, 0.09];
  } else if (pose === "grab_collar") {
    const shake = frozen ? 0 : Math.sin(animT * 7.8) * 0.045;
    st.torsoRot = [0.16 + shake, -0.22 + sway, 0];
    st.armR = [-1.58 + shake * 2, 0.1, -0.08]; st.elbowR = [-0.15, 0, 0];
    st.armL = [-0.22, 0, 0.48]; st.elbowL = [-0.62, 0, 0];
  } else if (pose === "pinned") {
    const tremble = frozen ? 0 : Math.sin(animT * 9.5) * 0.028;
    st.torsoRot = [-0.09, tremble, 0];
    st.armL = [-0.36 + tremble, 0, 0.24]; st.elbowL = [-0.96, 0, 0];
    st.armR = [-0.36 - tremble, 0, -0.24]; st.elbowR = [-0.96, 0, 0];
    st.headRot = [0.06, tremble * 2, 0];
    st.squash = [1.03, 0.96, 1.03];
  } else if (pose === "point") {
    const pop = easeOutBack(clamp01(u * 3));
    st.armR = [-1.58 * pop + armSway * 0.7, 0, -0.08]; st.elbowR = [-0.08, 0, 0];
    st.armL = [0.1, 0, 0.58]; st.elbowL = [0, 0, -0.92];
  } else if (pose === "throw") {
    if (u < 0.34) {
      // Clear anticipation wind-up + squash
      const p = u / 0.34;
      st.torsoRot = [-0.06 * p, -0.78 * p, 0];
      st.armR = [-2.55 * p, 0, -0.42]; st.elbowR = [-0.78 * p, 0, 0];
      st.squash = [1 + 0.08 * p, 1 - 0.09 * p, 1 + 0.08 * p];
    } else if (u < 0.58) {
      // Snappy whip release with easeOutBack overshoot!
      const p = easeOutBack((u - 0.34) / 0.24);
      st.torsoRot = [0.16 * p, -0.78 + 1.38 * p, 0];
      st.armR = [-2.55 + 1.65 * p, 0, -0.18]; st.elbowR = [-0.78 * (1 - clamp01(p)), 0, 0];
      st.squash = [0.94, 1.08, 0.94];
    } else {
      st.torsoRot = [0.11, 0.52, 0];
      st.armR = [-0.90, 0.22, -0.10];
    }
  } else if (pose === "gasp") {
    const pop = frozen ? 1 : easeOutBack(clamp01(u * 4));
    st.torsoRot = [-0.16 * pop, sway * 0.4, 0];
    st.armL = [-1.18 * pop, 0, 0.58]; st.elbowL = [-0.82, 0, 0];
    st.armR = [-1.18 * pop, 0, -0.58]; st.elbowR = [-0.82, 0, 0];
    st.squash = [0.94, 1.07, 0.94];
  } else if (pose === "hold_breath" || pose === "blow_balloon") {
    const puff = frozen ? 0 : Math.sin(animT * 5.2) * 0.032;
    st.armL = [-1.16 + puff, 0.36, 0.16]; st.elbowL = [-0.86, 0, 0];
    st.armR = [-1.16 + puff, -0.36, -0.16]; st.elbowR = [-0.86, 0, 0];
    st.headRot = [-0.05 + puff * 1.6, 0, 0];
    st.squash = [1.05 + puff, 0.97 - puff, 1.05 + puff];
  } else if (pose === "swim_practice") {
    const s = Math.sin(animT * 10);
    st.torsoRot = [0.46, Math.cos(animT * 10) * 0.20, 0];
    st.armL = [-1.6 + s * 1.4, 0, 0.2];
    st.armR = [-1.6 - s * 1.4, 0, -0.2];
    st.legL = [s * 0.32, 0, 0]; st.legR = [-s * 0.32, 0, 0];
  } else if (pose === "dunk_face") {
    const dip = frozen ? 0 : Math.sin(animT * 3.8) * 0.065;
    st.pelvisPos = [0, 0.62, 0];
    st.torsoRot = [1.06 + dip, 0, 0];
    st.headRot = [0.35, 0, 0];
    st.armL = [-0.55, 0, 0.2]; st.armR = [-0.55, 0, -0.2];
    st.kneeL = [0.46, 0, 0]; st.kneeR = [0.46, 0, 0];
  } else if (pose === "fall") {
    const p = easeOutBack(clamp01(u * 2.5));
    st.pelvisPos = [0, 0.24, 0];
    st.pelvisRot = [-1.48 * p, 0, 0];
    st.armL = [-2.25, 0, 0.58]; st.armR = [-2.15, 0, -0.52];
    st.legL = [0.38, 0, 0]; st.legR = [-0.28, 0, 0];
    st.squash = [1.08, 0.92, 1.08];
  } else if (pose === "aim") {
    st.armR = [-1.55, 0.05, 0]; st.elbowR = [-0.05, 0, 0];
    st.armL = [-1.35, -0.35, 0.2]; st.elbowL = [-0.35, 0, 0];
  } else if (pose === "punch") {
    const ext = Math.sin(clamp01(u * 1.9) * Math.PI);
    st.torsoRot = [0.12, 0.58 * ext, 0];
    st.armR = [-1.60 * (0.6 + 0.4 * ext), 0, 0];
    st.armL = [-0.62, 0, 0.46]; st.elbowL = [-1.12, 0, 0];
    st.squash = [0.95, 1.06 * ext + 1.0 * (1 - ext), 0.95];
  } else if (pose === "swat") {
    const sw = Math.sin(clamp01(u) * Math.PI);
    st.torsoRot = [0, -0.52 * sw, 0];
    st.armR = [-1.48, -0.6 * sw, -0.52]; st.elbowR = [-0.2, 0, 0];
  } else if (pose === "fight") {
    const s = Math.sin(animT * 11.5);
    st.pelvisPos = [0, 0.78 + Math.abs(s) * 0.05, 0];
    st.torsoRot = [0.12, s * 0.46, 0];
    st.armR = [-1.38 + s * 0.66, 0, -0.15]; st.elbowR = [-0.65, 0, 0];
    st.armL = [-1.38 - s * 0.66, 0, 0.15]; st.elbowL = [-0.65, 0, 0];
  } else if (pose === "carry") {
    const bob = frozen ? 0 : Math.sin(animT * 9.5) * 0.055;
    st.pelvisPos = [0, 0.78 + Math.abs(bob), 0];
    st.armL = [-1.12, 0.25, 0.2]; st.elbowL = [-0.55, 0, 0];
    st.armR = [-1.12, -0.25, -0.2]; st.elbowR = [-0.55, 0, 0];
  } else if (pose === "clap") {
    const s = Math.abs(Math.sin(animT * 11));
    st.armL = [-1.12, 0.46 - s * 0.36, 0.1]; st.elbowL = [-0.46, 0, 0];
    st.armR = [-1.12, -0.46 + s * 0.36, -0.1]; st.elbowR = [-0.46, 0, 0];
  } else if (pose === "shout") {
    const sh = frozen ? 0 : Math.sin(animT * 13) * 0.075;
    const pop = easeOutBack(clamp01(u * 3));
    st.armL = [-2.38 * pop + sh, 0, 0.50]; st.armR = [-2.38 * pop - sh, 0, -0.50];
    st.headRot = [-0.22 + sh, 0, 0];
    st.squash = [0.94, 1.09, 0.94];
  } else if (pose === "tied") {
    st.pelvisPos = [0, 0.28, 0];
    st.pelvisRot = [-1.25, 0, 0.42];
    st.armL = [0.3, 0, 0.05]; st.armR = [0.3, 0, -0.05];
  } else if (pose === "cry") {
    const sob = frozen ? 0 : Math.sin(animT * 8.5) * 0.045;
    st.headRot = [0.24 + sob, 0, 0];
    st.armL = [-1.88 + sob, 0.36, 0.15]; st.elbowL = [-0.95, 0, 0];
    st.armR = [-1.88 + sob, -0.36, -0.15]; st.elbowR = [-0.95, 0, 0];
    st.squash = [1.03, 0.96, 1.03];
  } else if (pose === "phone") {
    st.armR = [-1.18, -0.15, -0.12]; st.elbowR = [-1.12, 0, 0];
    st.headRot = [0.18 + nod * 0.5, 0, 0];
  } else if (pose === "read") {
    st.armL = [-0.96, 0.2, 0.15]; st.elbowL = [-0.82, 0, 0];
    st.armR = [-0.96, -0.2, -0.15]; st.elbowR = [-0.82, 0, 0];
    st.headRot = [0.22 + nod * 0.5, 0, 0];
  } else if (pose === "sweep") {
    const s = Math.sin(animT * 5.2);
    st.torsoRot = [0.08, s * 0.26, 0];
    st.armR = [-0.85, 0, -0.15]; st.elbowR = [-0.5, 0, 0];
    st.armL = [-1.05, 0.25, 0.15]; st.elbowL = [-0.6, 0, 0];
  } else if (pose === "laugh") {
    const lb = frozen ? 0 : Math.sin(animT * 11.5) * 0.095;
    st.torsoRot = [-0.10 + lb, sway, 0];
    st.headRot = [-0.14 + lb, 0, 0];
    st.armL = [-0.42, 0, 0.36]; st.elbowL = [-0.86, 0, 0];
    st.armR = [-0.42, 0, -0.36]; st.elbowR = [-0.86, 0, 0];
    st.squash = [1 - lb * 0.3, 1 + lb * 0.6, 1 - lb * 0.3];
  }
  return st;
}

function lerpVec(a, b, k) {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

export function applyPoseState(c, st, opts = {}) {
  const {
    pose = "idle",
    emotion = "binh_thuong",
    t = 0,
    mouthOpen = 0,
    viseme = "closed",
    frozen = false,
    maskOn = true,
    tied = false,
    lookX = 0,
    lookY = 0,
  } = opts;

  const sq = st.squash || [1, 1, 1];
  c.body.scale.set(c.baseScale[0] * sq[0], c.baseScale[1] * sq[1], c.baseScale[2] * sq[2]);

  c.pelvis.position.set(...st.pelvisPos);
  c.pelvis.rotation.set(...st.pelvisRot);
  c.torso.rotation.set(...st.torsoRot);
  c.headGroup.rotation.set(...st.headRot);
  c.armL.rotation.set(...st.armL);
  c.elbowL.rotation.set(...st.elbowL);
  c.armR.rotation.set(...st.armR);
  c.elbowR.rotation.set(...st.elbowR);
  c.legL.rotation.set(...st.legL);
  c.kneeL.rotation.set(...st.kneeL);
  c.legR.rotation.set(...st.legR);
  c.kneeR.rotation.set(...st.kneeR);

  if (c.maskMesh) c.maskMesh.visible = maskOn;
  c.ropeGroup.visible = tied;

  const animT = frozen ? 0 : t;
  const blink = !frozen && Math.sin(animT * 0.92 + c.name.length) > 0.972;
  const effViseme = pose === "hold_breath" || pose === "blow_balloon" ? "puff" : pose === "shout" ? "shout" : viseme;
  const mRound = Math.round(mouthOpen * 12);
  const lxRound = Math.round(lookX * 5);
  const lyRound = Math.round(lookY * 5);
  const key = `${emotion}|${effViseme}|${mRound}|${blink ? 1 : 0}|${lxRound}|${lyRound}`;
  if (c.lastFaceKey !== key) {
    c.lastFaceKey = key;
    drawRobloxFace(c.faceCtx, 1024, 512, {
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

// Staggered lead-and-follow blend + automatic stepping walk-in when translating!
export function applyBlendedPose(c, stateA, stateB, blend, opts = {}) {
  const b = clamp01(blend);
  const kHead = easeOutBack(clamp01(b * 1.55));
  const kBody = b * b * (3 - 2 * b);
  const kLimb = easeOutBack(clamp01((b - 0.08) / 0.92));

  const out = {
    pelvisPos: lerpVec(stateA.pelvisPos, stateB.pelvisPos, kBody),
    pelvisRot: lerpVec(stateA.pelvisRot, stateB.pelvisRot, kBody),
    torsoRot: lerpVec(stateA.torsoRot, stateB.torsoRot, kBody),
    headRot: lerpVec(stateA.headRot, stateB.headRot, kHead),
    armL: lerpVec(stateA.armL, stateB.armL, kLimb),
    elbowL: lerpVec(stateA.elbowL, stateB.elbowL, kLimb),
    armR: lerpVec(stateA.armR, stateB.armR, kLimb),
    elbowR: lerpVec(stateA.elbowR, stateB.elbowR, kLimb),
    legL: lerpVec(stateA.legL, stateB.legL, kBody),
    kneeL: lerpVec(stateA.kneeL, stateB.kneeL, kBody),
    legR: lerpVec(stateA.legR, stateB.legR, kBody),
    kneeR: lerpVec(stateA.kneeR, stateB.kneeR, kBody),
    squash: lerpVec(stateA.squash || [1, 1, 1], stateB.squash || [1, 1, 1], kBody),
  };

  // Automatic stepping walk-in cycle so characters NEVER ice-skate across floors!
  const moveSpeed = Number(opts.moveSpeed || 0);
  if (!opts.frozen && moveSpeed > 0.15 && b < 0.96) {
    const env = Math.sin(b * Math.PI) * Math.min(1, moveSpeed * 0.9);
    const step = Math.sin((opts.t || 0) * 14.0);
    out.pelvisPos[1] += Math.abs(step) * 0.065 * env;
    out.legL[0] += step * 0.62 * env;
    out.kneeL[0] += Math.max(0, -step) * 0.55 * env;
    out.legR[0] += -step * 0.62 * env;
    out.kneeR[0] += Math.max(0, step) * 0.55 * env;
    out.armL[0] += -step * 0.35 * env;
    out.armR[0] += step * 0.35 * env;
  }

  applyPoseState(c, out, opts);
}

export function poseCharacter(c, opts = {}) {
  const st = computePoseState(c, opts);
  applyPoseState(c, st, opts);
}
