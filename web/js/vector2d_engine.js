// Pure-Code 2D Flat Vector Storybook Puppet Engine (v2.1.0)
// Inspired by "Không Ai Để Ý" editorial fable style:
// - Warm vintage palettes, crisp cream rim outlines (#f3ead8), multi-plane parallax scenes
// - Hierarchical 2D skeletal rigging for Humans & Animals (monkey, hunter w/ non la & net, students, elder, hero)
// - Spring-swaying tail, easeOutBack overshoot, squash & stretch, auto stepping walk gait, 7-viseme lip-sync
// - ZERO generative AI video matrices — 100% deterministic code-driven animation!

const CREAM = "#f3ead8";
const DARK = "#21160f";
const FONT_STACK = `"Segoe UI", system-ui, "Malgun Gothic", "Yu Gothic", "Meiryo", "Microsoft YaHei", sans-serif`;

const SCENE_LABELS_2D = {
  vi: {
    board: "TOÁN · KỲ THI CUỐI KỲ\nĐỀ SỐ 01 — 90 PHÚT",
    canteen: "CĂNG TIN TRƯỜNG HỌC",
    mall: "TRUNG TÂM THƯƠNG MẠI",
    office: "KẾ HOẠCH DỰ ÁN — 100%",
  },
  en: {
    board: "MATH · FINAL EXAM\nTEST 01 — 90 MIN",
    canteen: "SCHOOL CAFETERIA",
    mall: "CITY PLAZA MALL",
    office: "PROJECT ROADMAP — 100%",
  },
  ko: {
    board: "수학 · 기말고사\n시험지 01 — 90분",
    canteen: "학교 급식실",
    mall: "시티 플라자 쇼핑몰",
    office: "프로젝트 계획 — 100%",
  },
  ja: {
    board: "数学・期末テスト\n第1回 — 90分",
    canteen: "学校の食堂",
    mall: "シティプラザ",
    office: "プロジェクト計画 — 100%",
  },
  zh: {
    board: "数学 · 期末考试\n试卷 01 — 90分钟",
    canteen: "学校食堂",
    mall: "城市广场",
    office: "项目计划 — 100%",
  },
};

function stripKey(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(a, b, x) {
  const t = clamp((x - a) / Math.max(1e-5, b - a));
  return t * t * (3 - 2 * t);
}
function easeOutBack(x) {
  const t = clamp(x);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function resolveChar2D(name, roleType = "") {
  const k = stripKey(name);
  const r = stripKey(roleType);
  if (r.includes("khi") || r.includes("vuon") || r.includes("monkey") || k.includes("khi") || k.includes("wukong")) {
    return { species: "monkey", body: "#7b5336", light: "#ebd7b9", skin: "#f0dcc0", eyeBg: "#ffffff", scale: 0.92 };
  }
  if (r.includes("cao") || r.includes("fox") || k.includes("cao")) {
    return { species: "fox", body: "#c96228", light: "#f7ead5", skin: "#f7ead5", eyeBg: "#ffffff", scale: 0.90 };
  }
  if (r.includes("meo") || r.includes("cat") || k.includes("meo")) {
    return { species: "cat", body: "#d49b4f", light: "#fbf2df", skin: "#fbf2df", eyeBg: "#ffffff", scale: 0.86 };
  }
  if (r.includes("cho") || r.includes("dog") || k.includes("cho")) {
    return { species: "dog", body: "#9c6f44", light: "#efe0c4", skin: "#efe0c4", eyeBg: "#ffffff", scale: 0.92 };
  }
  if (r.includes("chim") || r.includes("bird") || k.includes("chim")) {
    return { species: "bird", body: "#3b82a6", light: "#e2f1f8", skin: "#f6b73c", eyeBg: "#ffffff", scale: 0.72 };
  }
  if (r.includes("tho san") || r.includes("nong dan") || r.includes("ngu dan") || r.includes("hunter") || k.includes("tho san") || k.includes("bac ba")) {
    return { species: "human", kind: "hunter", shirt: "#7b5438", trim: "#593b25", pants: "#211d1a", shoe: "#f3ead8", skin: "#f4d1b6", hair: "#2b211a", nonLa: true, hasNet: true, hasRope: true, scale: 1.0 };
  }
  if (r.includes("ong lao") || r.includes("phu thuy") || r.includes("lao") || k.includes("lao")) {
    return { species: "human", kind: "elder", shirt: "#ebe1cd", mantle: "#217a4f", pants: "#694626", shoe: "#4a3019", skin: "#edc3a0", hair: "#f3f4f6", beard: true, staff: true, scale: 1.0 };
  }
  if (r.includes("thieu nien") || r.includes("tham hiem") || k.includes("ti")) {
    return { species: "human", kind: "striped", shirt: "#4a9e4f", stripe: "#d7f0c2", pants: "#7a5230", shoe: "#593a1e", skin: "#f4caa8", hair: "#4f311b", hat: true, scale: 0.90 };
  }
  if (r.includes("hiep si") || r.includes("chien binh") || r.includes("anh hung") || k.includes("kael")) {
    return { species: "human", kind: "hero", shirt: "#d69c56", mantle: "#2a854d", pants: "#593a20", shoe: "#73461f", skin: "#f4caa8", hair: "#52321b", hat: true, cape: "#2a854d", scale: 1.02 };
  }
  if (r.includes("dau gau") || k === "hung" || k === "khoi") {
    return { species: "human", kind: "varsity", shirt: "#882238", sleeve: "#f0e4cd", pants: "#221f1f", shoe: "#991b1b", skin: "#ecc09d", hair: "#472b19", scale: 1.07 };
  }
  if (r.includes("ban nu") || r.includes("nu") || k === "linh") {
    return { species: "human", kind: "cardigan", shirt: "#d94f82", inner: "#f8fafc", pants: "#2f2c6b", skirt: true, shoe: "#be185d", skin: "#f8d8c2", hair: "#33201c", ponytail: true, scale: 0.94 };
  }
  if (r.includes("bo") || k === "bo") {
    return { species: "human", kind: "apron", shirt: "#64748b", apron: "#226341", pants: "#22262e", shoe: "#382c25", skin: "#e3b38b", hair: "#334155", mustache: true, scale: 1.04 };
  }
  if (r.includes("cuop") || k === "cuop") {
    return { species: "human", kind: "tactical", shirt: "#282e38", pants: "#171a20", shoe: "#121316", skin: "#dab08e", hair: "#151515", mask: true, scale: 1.04 };
  }
  if (k === "bi" || k === "minh") {
    return { species: "human", kind: "hoodie", shirt: "#2d63bd", trim: "#1e448a", pants: "#232a36", shoe: "#f3ead8", skin: "#f5cba8", hair: "#211a28", scale: 0.96 };
  }
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  const cols = ["#3573b0", "#c26a36", "#6c4aa3", "#2b856d", "#b54155", "#7b5438"];
  return {
    species: "human",
    kind: "hoodie",
    shirt: cols[Math.abs(h) % cols.length],
    trim: "#26201c",
    pants: "#23211f",
    shoe: "#f3ead8",
    skin: "#f3c9a6",
    hair: ["#261c15", "#4a2c1a", "#2b2b2f"][Math.abs(h >> 2) % 3],
    scale: 0.98,
  };
}

function get2DPose(pose, t, u, mouthOpen, frozen, isAnimal) {
  const animT = frozen ? 0 : t;
  const breath = frozen ? 0 : Math.sin(animT * 2.4) * 0.03;
  const bob = frozen ? 0 : Math.sin(animT * 2.4) * 3;
  const sway = frozen ? 0 : Math.sin(animT * 1.45) * 0.04;
  const p = {
    bodyY: bob,
    torsoAng: sway,
    headAng: frozen ? 0 : Math.sin(animT * 1.2) * 0.06,
    armLAng: 0.25 + sway,
    elbowLAng: 0.2,
    armRAng: -0.25 - sway,
    elbowRAng: -0.2,
    legLAng: 0,
    kneeLAng: 0,
    legRAng: 0,
    kneeRAng: 0,
    tailPhase: animT * 2.2,
    squashX: 1 - breath * 0.5,
    squashY: 1 + breath,
  };

  if (pose === "sit") {
    p.bodyY = isAnimal ? bob * 0.5 : 18 + bob * 0.4;
    p.torsoAng = isAnimal ? 0.14 + sway : 0.02;
    p.legLAng = isAnimal ? -1.1 : -1.2; p.kneeLAng = isAnimal ? 1.15 : 1.2;
    p.legRAng = isAnimal ? -0.95 : -1.2; p.kneeRAng = isAnimal ? 1.05 : 1.2;
    p.armLAng = isAnimal ? 0.55 : -0.4; p.elbowLAng = isAnimal ? -0.85 : -0.5;
    p.armRAng = isAnimal ? 0.72 + Math.sin(animT * 3.1) * 0.12 : -0.45; p.elbowRAng = isAnimal ? -0.9 : -0.5;
  } else if (pose === "hold_net") {
    p.torsoAng = -0.04 + sway * 0.6;
    p.headAng = -0.18 + Math.sin(animT * 1.3) * 0.04;
    p.armRAng = -1.18 + Math.sin(animT * 2.0) * 0.04;
    p.elbowRAng = -0.32;
    p.armLAng = -0.38; p.elbowLAng = -0.45;
  } else if (pose === "reach_trap") {
    const tug = frozen ? 0 : Math.sin(animT * 8.5) * 0.14;
    p.bodyY = 26 + Math.abs(tug) * 14;
    p.torsoAng = 0.48 + tug * 0.4;
    p.headAng = 0.18 + tug * 0.35;
    p.armRAng = 0.92 + tug; p.elbowRAng = 0.05;
    p.armLAng = 0.58 - tug * 0.6; p.elbowLAng = -0.3;
    p.legLAng = -0.45; p.kneeLAng = 0.65;
    p.legRAng = -0.25; p.kneeRAng = 0.45;
    p.squashX = 1.04 + tug * 0.2; p.squashY = 0.96 - tug * 0.2;
  } else if (pose === "let_go") {
    const arc = Math.sin(clamp(u) * Math.PI);
    const pop = easeOutBack(clamp(u * 2.4));
    p.bodyY = -arc * 52;
    p.torsoAng = -0.18 * pop;
    p.headAng = -0.14;
    p.armLAng = -1.9 * pop; p.elbowLAng = -0.3;
    p.armRAng = -2.1 * pop; p.elbowRAng = -0.2;
    p.legLAng = -0.35; p.kneeLAng = 0.65;
    p.legRAng = 0.25; p.kneeRAng = 0.4;
    p.squashX = 0.90; p.squashY = 1.12;
  } else if (pose === "talk") {
    const en = frozen ? 0 : 0.6 + mouthOpen * 0.9;
    const g = Math.sin(animT * 6.4) * en;
    p.torsoAng = g * 0.06;
    p.headAng = Math.sin(animT * 4.2) * 0.09 * en;
    p.armRAng = -0.88 + g * 0.35; p.elbowRAng = -0.58 + Math.cos(animT * 5.2) * 0.28;
    p.armLAng = -0.38 - g * 0.22; p.elbowLAng = -0.42;
  } else if (pose === "walk") {
    const s = Math.sin(animT * 8.0);
    p.bodyY = -Math.abs(s) * 9;
    p.torsoAng = 0.08 + s * 0.04;
    p.legLAng = s * 0.56; p.kneeLAng = Math.max(0, -s) * 0.52;
    p.legRAng = -s * 0.56; p.kneeRAng = Math.max(0, s) * 0.52;
    p.armLAng = -s * 0.48; p.elbowLAng = -0.28;
    p.armRAng = s * 0.48; p.elbowRAng = -0.28;
  } else if (pose === "run") {
    const s = Math.sin(animT * 13.0);
    p.bodyY = -Math.abs(s) * 18;
    p.torsoAng = 0.26;
    p.legLAng = s * 0.88; p.kneeLAng = Math.max(0, -s) * 0.85;
    p.legRAng = -s * 0.88; p.kneeRAng = Math.max(0, s) * 0.85;
    p.armLAng = -s * 0.92; p.elbowLAng = -0.85;
    p.armRAng = s * 0.92; p.elbowRAng = -0.85;
  } else if (pose === "point") {
    p.armRAng = -1.42; p.elbowRAng = -0.05;
    p.armLAng = 0.28; p.elbowLAng = -0.4;
  } else if (pose === "grab_collar") {
    const sh = frozen ? 0 : Math.sin(animT * 8.0) * 0.06;
    p.torsoAng = 0.16 + sh;
    p.armRAng = -1.48 + sh; p.elbowRAng = -0.12;
  } else if (pose === "pinned") {
    const tr = frozen ? 0 : Math.sin(animT * 9.5) * 0.04;
    p.torsoAng = -0.10 + tr;
    p.armLAng = -0.5 + tr; p.elbowLAng = -0.8;
    p.armRAng = -0.5 - tr; p.elbowRAng = -0.8;
  } else if (pose === "jump_lunge" || pose === "shout") {
    const pop = easeOutBack(clamp(u * 2.5));
    p.bodyY = pose === "jump_lunge" ? -Math.sin(clamp(u) * Math.PI) * 58 : -Math.abs(Math.sin(animT * 10)) * 8;
    p.torsoAng = -0.12 * pop;
    p.armLAng = -2.2 * pop; p.armRAng = -2.3 * pop;
    p.squashX = 0.93; p.squashY = 1.09;
  } else if (pose === "fall") {
    p.bodyY = 48; p.torsoAng = -1.35;
    p.armLAng = -2.0; p.armRAng = -1.8;
    p.legLAng = 0.35; p.legRAng = -0.25;
  } else if (pose === "gasp" || pose === "hold_breath") {
    p.armLAng = -1.15; p.elbowLAng = -0.8;
    p.armRAng = -1.15; p.elbowRAng = -0.8;
    p.torsoAng = -0.1;
  } else if (pose === "throw") {
    p.torsoAng = u < 0.35 ? -0.25 : 0.25;
    p.armRAng = u < 0.35 ? -2.4 : -0.7;
  }
  return p;
}

function blend2DPose(a, b, k, t, moveSpeed) {
  const bBody = k * k * (3 - 2 * k);
  const bHead = easeOutBack(clamp(k * 1.55));
  const bLimb = easeOutBack(clamp((k - 0.08) / 0.92));
  const out = {};
  for (const key of Object.keys(b)) {
    const w = key === "headAng" ? bHead : (key.startsWith("arm") || key.startsWith("elbow") ? bLimb : bBody);
    out[key] = lerp(a[key], b[key], w);
  }
  if (moveSpeed > 0.12 && k < 0.95) {
    const env = Math.sin(k * Math.PI) * Math.min(1, moveSpeed);
    const s = Math.sin(t * 13.0);
    out.bodyY -= Math.abs(s) * 10 * env;
    out.legLAng += s * 0.55 * env;
    out.legRAng -= s * 0.55 * env;
    out.armLAng -= s * 0.32 * env;
    out.armRAng += s * 0.32 * env;
  }
  return out;
}

export class Vector2DEngine {
  constructor() {
    this.fireflies = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 173) % 100) / 100,
      y: 0.14 + (((i * 251) % 68) / 100),
      r: 1.5 + (i % 3) * 1.1,
      ph: i * 1.15,
    }));
  }

  _drawSceneBG(ctx, loc, timeOfDay, lang, W, H, t, camX, isPortrait) {
    const labels = SCENE_LABELS_2D[lang] || SCENE_LABELS_2D.vi;
    const gY = isPortrait ? H * 0.72 : H * 0.80;

    if (loc === "rung_dem" || loc === "lang_que") {
      // EXACT warm vintage sepia/amber storybook atmosphere ("Không Ai Để Ý" screenshot!)
      const isNight = loc === "rung_dem";
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (isNight) {
        sky.addColorStop(0.0, "#1c130b");
        sky.addColorStop(0.28, "#3e2a17");
        sky.addColorStop(0.58, "#6a4726");
        sky.addColorStop(0.82, "#462f19");
        sky.addColorStop(1.0, "#1f150d");
      } else {
        sky.addColorStop(0.0, "#4a6fa5");
        sky.addColorStop(0.42, "#d49a52");
        sky.addColorStop(0.75, "#f0c987");
        sky.addColorStop(1.0, "#4f5e2c");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Soft glowing Crescent Moon (upper right) or Warm Sunset Sun
      const mx = W * (isPortrait ? 0.69 : 0.74) - camX * 0.08;
      const my = H * (isPortrait ? 0.34 : 0.30);
      const mr = Math.min(W, H) * (isPortrait ? 0.145 : 0.16);
      const glow = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 2.2);
      glow.addColorStop(0, isNight ? "rgba(252, 227, 151, 0.36)" : "rgba(255, 240, 178, 0.5)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      if (isNight) {
        // Flawless crescent moon using tiny offscreen canvas destination-out (ZERO self-intersection!)
        const mc = this._moonCanvas || (this._moonCanvas = document.createElement("canvas"));
        mc.width = 256; mc.height = 256;
        const mctx = mc.getContext("2d");
        mctx.clearRect(0, 0, 256, 256);
        mctx.globalCompositeOperation = "source-over";
        mctx.fillStyle = "#fce397";
        mctx.beginPath(); mctx.arc(128, 128, 108, 0, Math.PI * 2); mctx.fill();
        mctx.globalCompositeOperation = "destination-out";
        mctx.beginPath(); mctx.arc(92, 114, 92, 0, Math.PI * 2); mctx.fill();
        mctx.globalCompositeOperation = "source-over";
        ctx.drawImage(mc, mx - mr * 1.18, my - mr * 1.18, mr * 2.36, mr * 2.36);
      } else {
        ctx.fillStyle = "#fff1b8";
        ctx.beginPath();
        ctx.arc(mx, my, mr * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Parallax distant misty tree silhouettes
      ctx.fillStyle = isNight ? "rgba(52, 35, 19, 0.72)" : "rgba(96, 114, 58, 0.48)";
      for (const [bx, by, br] of [[0.14, 0.47, 0.13], [0.28, 0.46, 0.11], [0.90, 0.44, 0.14]]) {
        const tx = W * bx - camX * 0.16;
        const ty = H * by;
        ctx.beginPath();
        ctx.arc(tx, ty, Math.min(W, H) * br, 0, Math.PI * 2);
        ctx.arc(tx - 28, ty + 18, Math.min(W, H) * br * 0.72, 0, Math.PI * 2);
        ctx.arc(tx + 32, ty + 14, Math.min(W, H) * br * 0.76, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layered curved parallax hills
      const drawHill = (yFrac, amp, col, factor) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-40, H + 40);
        for (let x = -40; x <= W + 40; x += 28) {
          const wx = (x + camX * factor) / W;
          const y = H * yFrac + Math.sin(wx * 4.2 + factor) * amp + Math.cos(wx * 2.1) * (amp * 0.5);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 40, H + 40);
        ctx.closePath();
        ctx.fill();
      };
      drawHill(isPortrait ? 0.50 : 0.58, 22, isNight ? "#4e341c" : "#809044", 0.2);
      drawHill(isPortrait ? 0.62 : 0.69, 14, isNight ? "#332213" : "#566a2e", 0.45);

      // Foreground ground band
      ctx.fillStyle = isNight ? "#24190f" : "#3d4c21";
      ctx.fillRect(-40, gY - 2, W + 80, H - gY + 60);
      ctx.strokeStyle = isNight ? "#6e5539" : "#98ad63";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-40, gY); ctx.lineTo(W + 40, gY); ctx.stroke();

      // Rhythmic stylized olive-sage "V" grass tufts (exact screenshot touch!)
      const step = isPortrait ? 54 : 68;
      ctx.strokeStyle = isNight ? "#8ea05a" : "#c4d67c";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let gx = -20; gx < W + 40; gx += step) {
        const swayG = Math.sin(t * 2.1 + gx * 0.05) * 4;
        const hG = 34 + (gx % 3) * 9;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx, gY + 2);
        ctx.lineTo(gx - 12 + swayG, gY - hG * 0.85);
        ctx.moveTo(gx, gY + 2);
        ctx.lineTo(gx + 1 + swayG * 1.1, gY - hG);
        ctx.moveTo(gx, gY + 2);
        ctx.lineTo(gx + 13 + swayG, gY - hG * 0.78);
        ctx.stroke();
      }

      // Drifting soft golden fireflies / spores
      for (const f of this.fireflies) {
        const fx = ((f.x * W + Math.sin(t * 0.65 + f.ph) * 28 - camX * 0.3) % (W + 40) + W + 40) % (W + 40) - 20;
        const fy = f.y * H + Math.cos(t * 0.82 + f.ph) * 18;
        ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.8 + f.ph));
        ctx.fillStyle = "#fce7a2";
        ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Sweeping dark curved hero branch with crisp cream underside rim (exact screenshot!)
      if (isNight) {
        const bx0 = -30 - camX * 0.7;
        const by0 = H * (isPortrait ? 0.335 : 0.38);
        const bx1 = W * (isPortrait ? 0.94 : 0.84) - camX * 0.7;
        const by1 = H * (isPortrait ? 0.235 : 0.25);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bx0, by0 - 16);
        ctx.quadraticCurveTo(W * 0.48 - camX * 0.7, by0 - 20, bx1, by1);
        ctx.quadraticCurveTo(W * 0.50 - camX * 0.7, by0 + 18, bx0, by0 + 22);
        ctx.closePath();
        ctx.fillStyle = "#1c130c";
        ctx.fill();
        ctx.strokeStyle = CREAM;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }
      return { gY, branchY: H * (isPortrait ? 0.312 : 0.352) };
    }

    // Other environments in warm flat-2D cream-outlined storybook aesthetic
    const palettes = {
      hanh_lang: { sky: ["#ebe0cb", "#d7c4a5"], floor: "#cbb898", accent: "#c23b32" },
      lop_hoc: { sky: ["#f5ecd8", "#e2d4ba"], floor: "#c99f6e", accent: "#23523e", board: labels.board },
      phong_ngu: { sky: ["#263252", "#435682"], floor: "#78583e", accent: "#3b82f6" },
      cang_tin: { sky: ["#fef1cc", "#f2dc9b"], floor: "#dce3ea", accent: "#d96b27", board: labels.canteen },
      san_truong: { sky: ["#5c9bd6", "#b9dcfa"], floor: "#b8c4d1", accent: "#22a052" },
      trung_tam_thuong_mai: { sky: ["#d4e5f7", "#eef5fc"], floor: "#dce6f0", accent: "#125b55", board: labels.mall },
      duong_pho: { sky: ["#5fa0db", "#f0d3a5"], floor: "#475569", accent: "#e8922c" },
      phong_khach: { sky: ["#f7e8c8", "#e5cea0"], floor: "#ba9368", accent: "#156e67" },
      van_phong: { sky: ["#edf2f7", "#d8e2ed"], floor: "#cbd5e1", accent: "#1e3a5f", board: labels.office },
      quan_ca_phe: { sky: ["#4a321f", "#7d5535"], floor: "#69452a", accent: "#d9a24c", board: "COFFEE HOUSE" },
      cong_vien: { sky: ["#5ca3de", "#c2e4ff"], floor: "#52a85f", accent: "#8c5727" },
      thanh_pho_co: { sky: ["#5e96cf", "#f0d7a8"], floor: "#d9b984", accent: "#2c8276" },
      hanh_tinh: { sky: ["#080d1a", "#172038"], floor: "#1c5e8a", accent: "#38bdf8" },
    };
    const pal = palettes[loc] || palettes.lop_hoc;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.sky[0]);
    bg.addColorStop(1, pal.sky[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Location-specific iconic vector backdrop elements
    if (loc === "hanh_lang") {
      const lw = W / 8;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#c43830" : "#b32e26";
        roundRect(ctx, i * lw + 4, H * 0.24, lw - 8, gY - H * 0.24, 6);
        ctx.fill();
        ctx.strokeStyle = CREAM; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#521411";
        for (let v = 0; v < 3; v++) ctx.fillRect(i * lw + lw * 0.28, H * 0.30 + v * 12, lw * 0.44, 5);
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(i * lw + lw * 0.72, H * 0.50, 7, 26);
      }
    } else if (loc === "lop_hoc" || loc === "cang_tin" || loc === "van_phong" || loc === "trung_tam_thuong_mai" || loc === "quan_ca_phe") {
      const bw = Math.min(W * 0.76, 680);
      const bh = isPortrait ? 130 : 165;
      const bx = (W - bw) / 2, by = H * 0.14;
      ctx.fillStyle = pal.accent;
      roundRect(ctx, bx, by, bw, bh, 14);
      ctx.fill();
      ctx.strokeStyle = CREAM; ctx.lineWidth = 5; ctx.stroke();
      if (pal.board) {
        ctx.fillStyle = CREAM;
        ctx.font = `800 ${Math.round(isPortrait ? 24 : 30)}px ${FONT_STACK}`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const lines = pal.board.split("\n");
        lines.forEach((ln, i) => ctx.fillText(ln, W / 2, by + bh / 2 + (i - (lines.length - 1) / 2) * (isPortrait ? 34 : 42)));
      }
    } else if (loc === "thanh_pho_co") {
      // Fluted golden pillar + teal domes
      const pw = Math.min(W * 0.42, 320);
      ctx.fillStyle = "#ebe0ca";
      ctx.fillRect(W / 2 - pw / 2, 0, pw, gY);
      ctx.strokeStyle = "#c99636"; ctx.lineWidth = 8;
      for (const ry of [H * 0.32, H * 0.38, H * 0.44]) {
        ctx.beginPath(); ctx.moveTo(W / 2 - pw / 2, ry); ctx.lineTo(W / 2 + pw / 2, ry); ctx.stroke();
      }
      ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - pw / 2, 0, pw, gY);
    } else if (loc === "hanh_tinh") {
      // Stars + glowing planet + sword silhouette
      ctx.fillStyle = "#f8fafc";
      for (let i = 0; i < 90; i++) {
        ctx.globalAlpha = 0.4 + (i % 5) * 0.14;
        ctx.beginPath(); ctx.arc((i * 197) % W, (i * 131) % (H * 0.72), (i % 4 === 0 ? 2.2 : 1.2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const px = W / 2, py = H * 1.12, pr = Math.min(W, H) * 0.62;
      ctx.fillStyle = "#1678b5";
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 8; ctx.stroke();
      // Giant vector rune sword
      ctx.save();
      ctx.translate(px, py - pr - 20);
      ctx.fillStyle = "#334155"; ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 5;
      roundRect(ctx, -36, -240, 72, 260, 12); ctx.fill(); ctx.stroke();
      roundRect(ctx, -110, -248, 220, 32, 16); ctx.fill(); ctx.stroke();
      roundRect(ctx, -18, -360, 36, 120, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath(); ctx.arc(0, -378, 26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Floor band
    if (loc !== "hanh_tinh") {
      ctx.fillStyle = pal.floor;
      ctx.fillRect(0, gY, W, H - gY + 20);
      ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, gY); ctx.lineTo(W, gY); ctx.stroke();
    }
    return { gY, branchY: H * 0.35 };
  }

  _drawEyePair(ctx, ex, ey, sep, rX, rY, emotion, blink, lookX) {
    for (const s of [-1, 1]) {
      const cx = ex + s * sep;
      ctx.save();
      ctx.translate(cx, ey);
      if (blink) {
        ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-rX, 2); ctx.quadraticCurveTo(0, 7, rX, 2); ctx.stroke();
      } else {
        const shock = emotion === "ngac_nhien" || emotion === "lo";
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = DARK; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, 0, shock ? rX * 1.18 : rX, shock ? rY * 1.2 : rY, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = DARK;
        ctx.beginPath(); ctx.arc(lookX * 4, 1, shock ? rX * 0.36 : rX * 0.52, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(lookX * 4 - 2.5, -2.5, rX * 0.18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawMouth(ctx, mx, my, emotion, mouthOpen) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.strokeStyle = DARK; ctx.lineWidth = 3; ctx.lineCap = "round";
    if (mouthOpen > 0.12) {
      ctx.fillStyle = "#4d141c";
      ctx.beginPath();
      ctx.ellipse(0, 2, 9 + mouthOpen * 6, 4 + mouthOpen * 9, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (emotion === "cuoi") {
      ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(0, 8, 10, -2); ctx.stroke();
    } else if (emotion === "gian" || emotion === "lo" || emotion === "khoc") {
      ctx.beginPath(); ctx.moveTo(-9, 5); ctx.quadraticCurveTo(0, -4, 9, 5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(0, 5, 9, 0); ctx.stroke();
    }
    ctx.restore();
  }

  _drawMonkeyPuppet(ctx, ch, x, y, facing, pose, emotion, mouthOpen, blink) {
    ctx.save();
    ctx.translate(x, y + pose.bodyY);
    ctx.scale(facing * ch.scale * pose.squashX, ch.scale * pose.squashY);
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    // Animated curly S-spiral tail (exact screenshot signature!)
    const tSway = Math.sin(pose.tailPhase) * 10;
    ctx.save();
    ctx.translate(-26, -12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-56, 4, -84 + tSway, -42, -56 + tSway * 0.6, -72);
    ctx.bezierCurveTo(-36 + tSway * 0.4, -90, -20, -68, -32, -54);
    ctx.strokeStyle = CREAM; ctx.lineWidth = 14; ctx.stroke();
    ctx.strokeStyle = ch.body; ctx.lineWidth = 8.5; ctx.stroke();
    ctx.restore();

    // Perched legs/feet
    for (const [lx, la] of [[-12, pose.legLAng], [12, pose.legRAng]]) {
      ctx.save();
      ctx.translate(lx, -14);
      ctx.rotate(la * 0.25);
      ctx.fillStyle = ch.body; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.5;
      roundRect(ctx, -10, -4, 28, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ch.light;
      ctx.beginPath(); ctx.ellipse(16, 6, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Torso
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(pose.torsoAng);
    ctx.fillStyle = ch.body; ctx.strokeStyle = CREAM; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -34, 30, 42, 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Cream belly oval
    ctx.fillStyle = ch.light;
    ctx.beginPath(); ctx.ellipse(10, -34, 15, 29, 0.1, 0, Math.PI * 2); ctx.fill();

    // Articulated front arm (reaches forward or clasps chest like screenshot!)
    ctx.save();
    ctx.translate(10, -54);
    ctx.rotate(pose.armRAng - 0.65);
    ctx.fillStyle = ch.body; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.5;
    roundRect(ctx, -9, -4, 18, 40, 9); ctx.fill(); ctx.stroke();
    ctx.translate(0, 32);
    ctx.rotate(pose.elbowRAng);
    roundRect(ctx, -8, -4, 16, 30, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.light;
    ctx.beginPath(); ctx.arc(0, 26, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Round Monkey Head
    ctx.save();
    ctx.translate(4, -84);
    ctx.rotate(pose.headAng);
    // Side ear (back & front)
    for (const [ex, ey] of [[-24, -4], [24, -8]]) {
      ctx.fillStyle = ch.body; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(ex, ey, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ch.light;
      ctx.beginPath(); ctx.arc(ex, ey, 7.5, 0, Math.PI * 2); ctx.fill();
    }
    // Head sphere
    ctx.fillStyle = ch.body; ctx.strokeStyle = CREAM; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Cream heart face mask
    ctx.fillStyle = ch.light;
    ctx.beginPath();
    ctx.ellipse(4, -4, 15, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -4, 13, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(11, 10, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Expressive eyes + lip-sync mouth
    this._drawEyePair(ctx, 11, -5, 8.5, 6.2, 7.8, emotion, blink, 0.35);
    this._drawMouth(ctx, 13, 12, emotion, mouthOpen);
    ctx.restore();

    ctx.restore(); // torso
    ctx.restore(); // root
  }

  _drawHumanPuppet(ctx, ch, x, y, facing, pose, emotion, mouthOpen, blink) {
    ctx.save();
    ctx.translate(x, y + pose.bodyY);
    ctx.scale(facing * ch.scale * pose.squashX, ch.scale * pose.squashY);
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    // Subtle shadow ellipse under feet
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2); ctx.fill();

    // Articulated Legs
    for (const [lx, la, ka] of [[-11, pose.legLAng, pose.kneeLAng], [11, pose.legRAng, pose.kneeRAng]]) {
      ctx.save();
      ctx.translate(lx, -78);
      ctx.rotate(la);
      ctx.fillStyle = ch.pants; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.2;
      roundRect(ctx, -11, 0, 22, 42, 6); ctx.fill(); ctx.stroke();
      ctx.translate(0, 38);
      ctx.rotate(ka);
      roundRect(ctx, -10, 0, 20, 38, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ch.shoe;
      roundRect(ctx, -12, 32, 30, 12, 6); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Torso
    ctx.save();
    ctx.translate(0, -78);
    ctx.rotate(pose.torsoAng);

    // Back arm
    ctx.save();
    ctx.translate(-16, -68);
    ctx.rotate(pose.armLAng);
    ctx.fillStyle = ch.sleeve || ch.shirt; ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
    roundRect(ctx, -10, -4, 20, 42, 9); ctx.fill(); ctx.stroke();
    ctx.translate(0, 34); ctx.rotate(pose.elbowLAng);
    roundRect(ctx, -9, -4, 18, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.skin;
    ctx.beginPath(); ctx.arc(0, 30, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Torso body
    ctx.fillStyle = ch.shirt; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.5;
    roundRect(ctx, -26, -80, 52, 82, 12); ctx.fill(); ctx.stroke();
    if (ch.kind === "striped") {
      ctx.fillStyle = ch.stripe;
      for (let sy = -68; sy < -6; sy += 18) ctx.fillRect(-24, sy, 48, 7);
    } else if (ch.kind === "varsity") {
      ctx.fillStyle = "#f0e4cd";
      ctx.fillRect(-24, -52, 48, 6); ctx.fillRect(-24, -38, 48, 6);
    } else if (ch.kind === "elder" && ch.mantle) {
      ctx.fillStyle = ch.mantle;
      roundRect(ctx, -27, -81, 54, 28, 10); ctx.fill(); ctx.stroke();
    } else if (ch.kind === "apron" && ch.apron) {
      ctx.fillStyle = ch.apron;
      roundRect(ctx, -22, -60, 44, 60, 6); ctx.fill(); ctx.stroke();
    }

    // Coiled golden rope slung on hunter's waist (exact screenshot touch!)
    if (ch.hasRope) {
      ctx.save();
      ctx.translate(16, -2);
      ctx.strokeStyle = CREAM; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#cfb46c"; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#947a3f"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Front arm + optional Hunter Net (`vot_bat`)!
    ctx.save();
    ctx.translate(10, -68);
    ctx.rotate(pose.armRAng);
    ctx.fillStyle = ch.sleeve || ch.shirt; ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
    roundRect(ctx, -10, -4, 20, 42, 9); ctx.fill(); ctx.stroke();
    ctx.translate(0, 34); ctx.rotate(pose.elbowRAng);
    roundRect(ctx, -9, -4, 18, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.skin;
    ctx.beginPath(); ctx.arc(0, 30, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (ch.hasNet) {
      // Wooden pole + hoop mesh net rising straight up toward monkey!
      ctx.save();
      ctx.translate(0, 28);
      ctx.rotate(-(pose.armRAng + pose.elbowRAng) - pose.torsoAng);
      ctx.strokeStyle = "#c9a861"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 95); ctx.lineTo(-10, -145); ctx.stroke();
      ctx.strokeStyle = CREAM; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(-12, -172, 34, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(243,234,216,0.55)"; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-42, -172); ctx.quadraticCurveTo(-12, -120, 18, -172);
      ctx.moveTo(-26, -198); ctx.lineTo(-10, -144);
      ctx.moveTo(6, -196); ctx.lineTo(-10, -144);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(0, -108);
    ctx.rotate(pose.headAng);
    ctx.fillStyle = ch.skin; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Hair / Beard / Hats
    if (!ch.nonLa && !ch.beard) {
      ctx.fillStyle = ch.hair;
      ctx.beginPath(); ctx.arc(0, -7, 28, Math.PI * 0.96, Math.PI * 2.04); ctx.fill();
    }
    if (ch.beard) {
      ctx.fillStyle = "#f3f4f6"; ctx.strokeStyle = CREAM; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(4, 18, 20, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (ch.nonLa) {
      // Iconic Vietnamese conical woven hat (nón lá!) matching screenshot
      ctx.fillStyle = "#e6d294"; ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-48, -10);
      ctx.lineTo(0, -52);
      ctx.lineTo(48, -10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(120,90,42,0.35)"; ctx.lineWidth = 1.6;
      for (const ry of [-18, -28, -38]) {
        const w = (ry + 52) * 1.1;
        ctx.beginPath(); ctx.moveTo(-w, ry); ctx.lineTo(w, ry); ctx.stroke();
      }
    } else if (ch.hat) {
      ctx.fillStyle = "#c98a42"; ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -14, 38, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, -22, -40, 44, 26, 8); ctx.fill(); ctx.stroke();
    }

    this._drawEyePair(ctx, 8, -2, 8.5, 5.2, 6.4, emotion, blink, 0.3);
    this._drawMouth(ctx, 8, 13, emotion, mouthOpen);
    ctx.restore(); // head

    ctx.restore(); // torso
    ctx.restore(); // root
  }

  _drawTrapJar2D(ctx, x, y, scale = 1, handMode = "stuck") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Warm terracotta narrow-necked monkey trap jar
    ctx.fillStyle = "#a85632"; ctx.strokeStyle = CREAM; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -68);
    ctx.lineTo(24, -68);
    ctx.lineTo(22, -48);
    ctx.bezierCurveTo(54, -38, 56, 20, 32, 32);
    ctx.lineTo(-32, 32);
    ctx.bezierCurveTo(-56, 20, -54, -38, -22, -48);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Rim lip
    roundRect(ctx, -28, -76, 56, 12, 6); ctx.fill(); ctx.stroke();
    // Golden peanuts/fruit glowing inside bottom
    ctx.fillStyle = "#f2c14e";
    for (const [px, py] of [[-12, 16], [4, 18], [16, 12], [-2, 6]]) {
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
    }
    if (handMode === "stuck") {
      // Visual glow ring showing narrow neck trap!
      ctx.strokeStyle = "rgba(255,95,60,0.75)"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, -56, 26, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  _drawGenericAnimal(ctx, ch, x, y, facing, pose, emotion, mouthOpen, blink) {
    // Reuses clean rounded storybook body with species ears (fox/cat/dog/bird)
    if (ch.species === "monkey") {
      this._drawMonkeyPuppet(ctx, ch, x, y, facing, pose, emotion, mouthOpen, blink);
      return;
    }
    ctx.save();
    ctx.translate(x, y + pose.bodyY);
    ctx.scale(facing * ch.scale, ch.scale);
    ctx.fillStyle = ch.body; ctx.strokeStyle = CREAM; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -34, 28, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.light;
    ctx.beginPath(); ctx.ellipse(8, -32, 14, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(4, -76);
    ctx.fillStyle = ch.body;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    this._drawEyePair(ctx, 8, -2, 8, 5, 6, emotion, blink, 0.3);
    this._drawMouth(ctx, 9, 10, emotion, mouthOpen);
    ctx.restore();
  }

  render(ctx, opts) {
    const { ev, prevEv, u, blend, t, width: W, height: H, lang, roles, lip, isFrozen, isRewind } = opts;
    const isPortrait = H > W;
    const loc = ev.location || "rung_dem";

    // Subtle smooth camera pan/float
    const camX = isFrozen ? 0 : Math.sin(t * 0.45) * 14;
    const camY = isFrozen ? 0 : Math.cos(t * 0.65) * 4;
    const zoom = isFrozen ? 1.0 : 1.0 + (ev.cameraHint === "closeup_speaker" ? 0.08 : 0.02) * u;

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (isFrozen) ctx.filter = "grayscale(100%) contrast(112%)";
    else if (isRewind) ctx.filter = "sepia(35%) hue-rotate(210deg) saturate(140%)";
    else ctx.filter = "none";

    ctx.translate(W / 2, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2 + camY);

    const meta = this._drawSceneBG(ctx, loc, ev.timeOfDay, lang, W, H, t, camX, isPortrait);
    const gY = meta.gY;
    const branchY = meta.branchY;

    const cast = ev.cast && ev.cast.length ? ev.cast : Object.keys(roles || {});
    const actor = ev.activeActor || cast[0] || "";
    const hasMonkey = cast.some((n) => resolveChar2D(n, roles?.[n]?.roleType).species === "monkey");
    const hasHunter = cast.some((n) => resolveChar2D(n, roles?.[n]?.roleType).kind === "hunter");
    const poseHint = ev.inferredPose || "idle";
    const isTrapScene = poseHint === "reach_trap";
    const showJar = isTrapScene || (ev.prop && ev.prop.key === "binh_bay") || ev.autoProp === "binh_bay";

    // Draw trap jar on ground cleanly beside monkey when reaching OR subtly near hunter
    if (isTrapScene) {
      this._drawTrapJar2D(ctx, W * (isPortrait ? 0.45 : 0.46), gY - 28, isPortrait ? 1.08 : 1.15, "stuck");
    } else if (showJar && poseHint !== "let_go") {
      this._drawTrapJar2D(ctx, W * (isPortrait ? 0.45 : 0.46), gY - 22, isPortrait ? 0.82 : 0.90, "free");
    }

    let thoughtPos = null;
    let showSpeedLines = poseHint === "jump_lunge" || poseHint === "run" || poseHint === "let_go";
    const scaleBase = isPortrait ? 1.25 : 1.18;

    cast.forEach((name, idx) => {
      const ch = resolveChar2D(name, roles?.[name]?.roleType || "");
      const isActor = name === actor;
      const isSpeaker = ev.type === "dialogue" && ev.speaker === name;
      let tx = W * (cast.length === 1 ? 0.5 : lerp(0.28, 0.72, idx / Math.max(1, cast.length - 1)));
      let ty = gY;
      let facing = tx < W * 0.5 ? 1 : -1;
      let pName = isActor ? poseHint : isSpeaker ? "talk" : "idle";

      // Iconic composition matching "Không Ai Để Ý" screenshot!
      if (loc === "rung_dem" && hasMonkey && hasHunter) {
        if (ch.species === "monkey") {
          if (isTrapScene && poseHint !== "let_go") {
            tx = W * (isPortrait ? 0.29 : 0.34);
            ty = gY;
            facing = 1;
            pName = "reach_trap";
          } else {
            tx = W * (isPortrait ? 0.34 : 0.36);
            ty = branchY + 12;
            facing = 1;
            pName = poseHint === "let_go" ? "let_go" : "sit";
          }
        } else if (ch.kind === "hunter") {
          tx = W * (isPortrait ? 0.65 : 0.64);
          ty = gY;
          facing = -1;
          pName = isTrapScene ? "walk" : "hold_net";
        }
      } else if (ch.species === "monkey" && loc === "rung_dem") {
        tx = W * 0.38;
        ty = isTrapScene ? gY : branchY + 12;
        facing = 1;
        pName = isTrapScene ? "reach_trap" : poseHint === "let_go" ? "let_go" : "sit";
      }

      const blink = !isFrozen && Math.sin(t * 0.95 + name.length) > 0.97;
      const mOpen = isSpeaker ? (lip?.open || 0) : 0;
      const emo = isActor || isSpeaker ? (ev.emotion || "binh_thuong") : "binh_thuong";

      let pose = get2DPose(pName, t, u, mOpen, isFrozen, ch.species === "monkey");
      if (prevEv && blend < 0.999 && prevEv.sceneIndex === ev.sceneIndex) {
        const prevP = get2DPose(prevEv.inferredPose || "idle", prevEv.t1, 1.0, 0, isFrozen, ch.species === "monkey");
        pose = blend2DPose(prevP, pose, blend, t, isTrapScene ? 0.4 : 0.0);
      }

      // Add a crisp 2D desk/chair under seated students in classrooms
      if (loc === "lop_hoc" && pName === "sit") {
        ctx.save();
        ctx.fillStyle = "#8a5a32"; ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
        roundRect(ctx, tx - 38, gY - 56, 76, 12, 5); ctx.fill(); ctx.stroke();
        ctx.fillRect(tx - 30, gY - 44, 8, 44);
        ctx.fillRect(tx + 22, gY - 44, 8, 44);
        ctx.fillStyle = "#b57d4d";
        roundRect(ctx, tx + 24, gY - 94, 82, 14, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#4b5563";
        ctx.fillRect(tx + 32, gY - 80, 9, 80);
        ctx.fillRect(tx + 88, gY - 80, 9, 80);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scaleBase, scaleBase);
      if (ch.species !== "human") {
        this._drawGenericAnimal(ctx, ch, 0, 0, facing, pose, emo, mOpen, blink);
      } else {
        this._drawHumanPuppet(ctx, ch, 0, 0, facing, pose, emo, mOpen, blink);
      }
      ctx.restore();

      if (ev.type === "thought" && ev.speaker === name) {
        thoughtPos = { x: tx, y: ty - 210 * scaleBase };
      }
    });

    ctx.restore();
    return { thoughtPos, showSpeedLines };
  }
}
