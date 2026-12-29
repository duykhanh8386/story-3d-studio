// Pure-Code 2D Flat Vector Art & Explainer Motion Graphics Engine (v2.3.0)
// Aesthetic: Minimalist 2D Flat Vector Art (Kurzgesagt / TED-Ed / "Không Ai Để Ý")
// - Seamless 2-bone analytic 2D IK limbs (ZERO boxed joint seams!)
// - Crisp two-tone flat cel shading on characters, animals, hats, props & architecture
// - Motion graphics layer: iris scene wipes, rotating dashed focus callout rings, parallax hills
// - 100% deterministic code-driven animation (ZERO generative AI video matrices!)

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
function easeOutBack(x) {
  const t = clamp(x);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// Fast hex shade helpers for crisp flat two-tone cel shading!
function shadeHex(hex, delta) {
  const c = String(hex || "#7b5438").replace("#", "");
  if (c.length !== 6) return hex;
  const r = clamp(parseInt(c.slice(0, 2), 16) + delta, 0, 255) | 0;
  const g = clamp(parseInt(c.slice(2, 4), 16) + delta, 0, 255) | 0;
  const b = clamp(parseInt(c.slice(4, 6), 16) + delta, 0, 255) | 0;
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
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

// Analytic 2-bone 2D IK solver (ZERO NaN, smooth elbow/knee bending!)
function solveIK2D(ax, ay, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - ax;
  const dy = ty - ay;
  const maxD = Math.max(0.001, l1 + l2 - 0.5);
  const minD = Math.max(0.001, Math.abs(l1 - l2) + 0.5);
  const rawD = Math.hypot(dx, dy) || 0.001;
  const d = clamp(rawD, minD, maxD);
  const ex = ax + (dx / rawD) * d;
  const ey = ay + (dy / rawD) * d;
  const baseAng = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const angA = Math.acos(cosA);
  const jAng = baseAng + bendDir * angA;
  return {
    jx: ax + Math.cos(jAng) * l1,
    jy: ay + Math.sin(jAng) * l1,
    ex,
    ey,
  };
}

// Seamless curved vector limb (single continuous stroke -> NO boxed joint seams!)
function drawSmoothLimb(ctx, ax, ay, jx, jy, ex, ey, thickness, fillCol, rimCol, rimW = 2.6) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (rimCol && rimW > 0) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(jx, jy, ex, ey);
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = thickness + rimW * 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(jx, jy, ex, ey);
  ctx.strokeStyle = fillCol;
  ctx.lineWidth = thickness;
  ctx.stroke();
  ctx.restore();
}

function drawCalloutRing(ctx, cx, cy, r, t, color = "#fce397") {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 1 + Math.sin(t * 5.2) * 0.08;
  ctx.scale(pulse, pulse);
  ctx.rotate(t * 0.85);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.setLineDash([12, 9]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Subtle outer ping ring
  const ping = (t * 0.9) % 1;
  ctx.globalAlpha = (1 - ping) * 0.45;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * (1.05 + ping * 0.55), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function resolveChar2D(name, roleType = "") {
  const k = stripKey(name);
  const r = stripKey(roleType);
  if (r.includes("khi") || r.includes("vuon") || r.includes("monkey") || k.includes("khi") || k.includes("wukong")) {
    return { species: "monkey", body: "#8c5c38", light: "#f0dfc4", skin: "#f4e3c8", scale: 0.95 };
  }
  if (r.includes("cao") || r.includes("fox") || k.includes("cao")) {
    return { species: "fox", body: "#d46a2c", light: "#f8ecd7", skin: "#f8ecd7", scale: 0.92 };
  }
  if (r.includes("meo") || r.includes("cat") || k.includes("meo")) {
    return { species: "cat", body: "#d99f4e", light: "#fbf2df", skin: "#fbf2df", scale: 0.88 };
  }
  if (r.includes("cho") || r.includes("dog") || k.includes("cho")) {
    return { species: "dog", body: "#9c6f44", light: "#efe0c4", skin: "#efe0c4", scale: 0.92 };
  }
  if (r.includes("chim") || r.includes("bird") || k.includes("chim")) {
    return { species: "bird", body: "#328ab8", light: "#e5f3fa", skin: "#f6b73c", scale: 0.74 };
  }
  if (r.includes("tho san") || r.includes("nong dan") || r.includes("ngu dan") || r.includes("hunter") || k.includes("tho san") || k.includes("bac ba")) {
    return { species: "human", kind: "hunter", shirt: "#845738", sleeve: "#845738", trim: "#5b3b24", pants: "#24201e", shoe: "#f3ead8", skin: "#f5d3b8", hair: "#2b211a", nonLa: true, hasNet: true, hasRope: true, scale: 1.0 };
  }
  if (r.includes("ong lao") || r.includes("phu thuy") || r.includes("lao") || k.includes("lao")) {
    return { species: "human", kind: "elder", shirt: "#efe5d2", mantle: "#1e7a50", sleeve: "#efe5d2", pants: "#6b4728", shoe: "#4a3019", skin: "#edc3a0", hair: "#f3f4f6", beard: true, staff: true, scale: 1.0 };
  }
  if (r.includes("thieu nien") || r.includes("tham hiem") || k.includes("ti")) {
    return { species: "human", kind: "striped", shirt: "#3e9b52", stripe: "#dcf5c6", sleeve: "#3e9b52", pants: "#7a5230", shoe: "#593a1e", skin: "#f5cca8", hair: "#4f311b", hat: true, scale: 0.92 };
  }
  if (r.includes("hiep si") || r.includes("chien binh") || r.includes("anh hung") || k.includes("kael")) {
    return { species: "human", kind: "hero", shirt: "#d69c56", mantle: "#2a854d", sleeve: "#d69c56", pants: "#593a20", shoe: "#73461f", skin: "#f4caa8", hair: "#52321b", hat: true, cape: "#2a854d", scale: 1.02 };
  }
  if (r.includes("dau gau") || k === "hung" || k === "khoi") {
    return { species: "human", kind: "varsity", shirt: "#9e233b", sleeve: "#f3e7d0", pants: "#22242b", shoe: "#a61c2e", skin: "#efc2a0", hair: "#4a2c1a", scale: 1.06 };
  }
  if (r.includes("ban nu") || r.includes("nu") || k === "linh") {
    return { species: "human", kind: "cardigan", shirt: "#e04f86", inner: "#f8fafc", sleeve: "#e04f86", pants: "#312e73", skirt: true, shoe: "#be185d", skin: "#f9dac4", hair: "#33201c", ponytail: true, scale: 0.94 };
  }
  if (r.includes("bo") || k === "bo") {
    return { species: "human", kind: "apron", shirt: "#64748b", sleeve: "#64748b", apron: "#1e6e48", pants: "#22262e", shoe: "#382c25", skin: "#e3b38b", hair: "#334155", mustache: true, scale: 1.04 };
  }
  if (r.includes("cuop") || k === "cuop") {
    return { species: "human", kind: "tactical", shirt: "#282e38", sleeve: "#282e38", pants: "#171a20", shoe: "#121316", skin: "#dab08e", hair: "#151515", mask: true, scale: 1.04 };
  }
  if (k === "bi" || k === "minh") {
    return { species: "human", kind: "hoodie", shirt: "#2b6ed6", sleeve: "#2b6ed6", trim: "#1b4a96", pants: "#252f42", shoe: "#f3ead8", skin: "#f5cba8", hair: "#201a29", scale: 0.96 };
  }
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  const cols = ["#2e78bf", "#cc6b35", "#6d48b0", "#228f72", "#bf3b53", "#845738"];
  const col = cols[Math.abs(h) % cols.length];
  return {
    species: "human",
    kind: "hoodie",
    shirt: col,
    sleeve: col,
    trim: shadeHex(col, -36),
    pants: "#23252c",
    shoe: "#f3ead8",
    skin: "#f3c9a6",
    hair: ["#261c15", "#4a2c1a", "#2b2b2f"][Math.abs(h >> 2) % 3],
    scale: 0.98,
  };
}

// High-level IK hand/foot targets & body kinematics for smooth explainer animation
function getRigState(pose, t, u, mouthOpen, frozen) {
  const animT = frozen ? 0 : t;
  const breath = frozen ? 0 : Math.sin(animT * 2.5) * 2.8;
  const sway = frozen ? 0 : Math.sin(animT * 1.45) * 0.032;
  const st = {
    bodyY: breath,
    torsoAng: sway,
    headAng: frozen ? 0 : Math.sin(animT * 1.2) * 0.055,
    handL: [-22, -32],
    handR: [24, -30],
    footL: [-11, 0],
    footR: [11, 0],
    tailPhase: animT * 2.1,
    squashX: 1 - breath * 0.008,
    squashY: 1 + breath * 0.008,
  };

  if (pose === "sit") {
    st.bodyY = 18 + breath * 0.4;
    st.torsoAng = 0.03 + sway * 0.5;
    st.handL = [18, -56];
    st.handR = [30, -58];
    st.footL = [22, -4];
    st.footR = [30, -4];
  } else if (pose === "hold_net") {
    st.torsoAng = -0.03 + sway * 0.4;
    st.headAng = -0.18 + Math.sin(animT * 1.3) * 0.035;
    st.handR = [38, -110 + Math.sin(animT * 2.0) * 3];
    st.handL = [30, -90 + Math.sin(animT * 2.0) * 2];
  } else if (pose === "reach_trap") {
    const tug = frozen ? 0 : Math.sin(animT * 9.0) * 7;
    st.bodyY = 12 + Math.abs(tug) * 0.6;
    st.torsoAng = 0.34 + tug * 0.01;
    st.headAng = 0.14 + tug * 0.01;
    st.handR = [56 + tug, -38];
    st.handL = [38 - tug * 0.3, -44];
    st.squashX = 1.04; st.squashY = 0.96;
  } else if (pose === "let_go") {
    const arc = Math.sin(clamp(u) * Math.PI);
    const pop = easeOutBack(clamp(u * 2.4));
    st.bodyY = -arc * 52;
    st.torsoAng = -0.14 * pop;
    st.handL = [-28, -138 * pop];
    st.handR = [32, -142 * pop];
    st.footL = [-16, -12];
    st.footR = [18, -6];
    st.squashX = 0.92; st.squashY = 1.10;
  } else if (pose === "talk") {
    const en = frozen ? 0 : 0.65 + mouthOpen * 0.85;
    st.torsoAng = Math.sin(animT * 5.0) * 0.04 * en;
    st.headAng = Math.sin(animT * 4.2) * 0.075 * en;
    st.handR = [44 + Math.cos(animT * 6.0) * 14 * en, -94 + Math.sin(animT * 5.4) * 18 * en];
    st.handL = [-18 - Math.sin(animT * 4.8) * 10 * en, -62 + Math.cos(animT * 4.2) * 10 * en];
  } else if (pose === "walk") {
    const s = Math.sin(animT * 8.0);
    st.bodyY = -Math.abs(s) * 8;
    st.torsoAng = 0.06 + s * 0.03;
    st.footL = [s * 26, Math.min(0, -s * 12)];
    st.footR = [-s * 26, Math.min(0, s * 12)];
    st.handL = [-s * 24, -42];
    st.handR = [s * 24, -42];
  } else if (pose === "run") {
    const s = Math.sin(animT * 13.0);
    st.bodyY = -Math.abs(s) * 14;
    st.torsoAng = 0.22;
    st.footL = [s * 34, Math.min(0, -s * 20)];
    st.footR = [-s * 34, Math.min(0, s * 20)];
    st.handL = [-s * 32, -64];
    st.handR = [s * 32, -64];
  } else if (pose === "point") {
    st.handR = [62, -108];
    st.handL = [-18, -58];
  } else if (pose === "grab_collar") {
    const sh = frozen ? 0 : Math.sin(animT * 8.5) * 4;
    st.torsoAng = 0.14;
    st.handR = [56 + sh, -112];
    st.handL = [-24, -56];
  } else if (pose === "pinned") {
    const tr = frozen ? 0 : Math.sin(animT * 9.5) * 2.5;
    st.torsoAng = -0.10;
    st.handL = [-20 + tr, -88];
    st.handR = [20 - tr, -88];
  } else if (pose === "jump_lunge" || pose === "shout") {
    const pop = easeOutBack(clamp(u * 2.5));
    st.bodyY = pose === "jump_lunge" ? -Math.sin(clamp(u) * Math.PI) * 48 : 0;
    st.handL = [-34, -148 * pop];
    st.handR = [36, -152 * pop];
    st.squashX = 0.93; st.squashY = 1.09;
  } else if (pose === "hands_on_hips") {
    st.handL = [-22, -74];
    st.handR = [22, -74];
  } else if (pose === "gasp" || pose === "hold_breath") {
    st.handL = [-14, -110];
    st.handR = [14, -110];
    st.torsoAng = -0.07;
  }
  return st;
}

function blendRig(a, b, k, t, moveSpeed) {
  const bBody = k * k * (3 - 2 * k);
  const bHead = easeOutBack(clamp(k * 1.5));
  const bLimb = easeOutBack(clamp((k - 0.08) / 0.92));
  const out = {
    bodyY: lerp(a.bodyY, b.bodyY, bBody),
    torsoAng: lerp(a.torsoAng, b.torsoAng, bBody),
    headAng: lerp(a.headAng, b.headAng, bHead),
    handL: [lerp(a.handL[0], b.handL[0], bLimb), lerp(a.handL[1], b.handL[1], bLimb)],
    handR: [lerp(a.handR[0], b.handR[0], bLimb), lerp(a.handR[1], b.handR[1], bLimb)],
    footL: [lerp(a.footL[0], b.footL[0], bBody), lerp(a.footL[1], b.footL[1], bBody)],
    footR: [lerp(a.footR[0], b.footR[0], bBody), lerp(a.footR[1], b.footR[1], bBody)],
    tailPhase: b.tailPhase,
    squashX: lerp(a.squashX, b.squashX, bBody),
    squashY: lerp(a.squashY, b.squashY, bBody),
  };
  if (moveSpeed > 0.12 && k < 0.95) {
    const env = Math.sin(k * Math.PI) * Math.min(1, moveSpeed);
    const s = Math.sin(t * 13.0);
    out.bodyY -= Math.abs(s) * 8 * env;
    out.footL[0] += s * 20 * env;
    out.footR[0] -= s * 20 * env;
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
    this._moonCanvas = null;
  }

  _isDarkScene(loc) {
    return loc === "rung_dem" || loc === "phong_ngu" || loc === "quan_ca_phe" || loc === "hanh_tinh";
  }

  _drawSceneBG(ctx, loc, lang, W, H, t, camX, isPortrait) {
    const labels = SCENE_LABELS_2D[lang] || SCENE_LABELS_2D.vi;
    const gY = isPortrait ? H * 0.72 : H * 0.80;

    if (loc === "rung_dem" || loc === "lang_que") {
      const isNight = loc === "rung_dem";
      const rim = "#f3ead8";
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (isNight) {
        sky.addColorStop(0.0, "#19110a");
        sky.addColorStop(0.32, "#3f2b17");
        sky.addColorStop(0.62, "#6c4825");
        sky.addColorStop(0.84, "#3e2a16");
        sky.addColorStop(1.0, "#1c130b");
      } else {
        sky.addColorStop(0.0, "#3b76b0");
        sky.addColorStop(0.45, "#df9c4f");
        sky.addColorStop(0.76, "#f5d38e");
        sky.addColorStop(1.0, "#4d612a");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Soft focal glow + flawless crescent moon (offscreen destination-out!)
      const mx = W * (isPortrait ? 0.69 : 0.74) - camX * 0.08;
      const my = H * (isPortrait ? 0.34 : 0.30);
      const mr = Math.min(W, H) * (isPortrait ? 0.145 : 0.155);
      const glow = ctx.createRadialGradient(mx, my, mr * 0.25, mx, my, mr * 2.5);
      glow.addColorStop(0, isNight ? "rgba(252, 227, 151, 0.34)" : "rgba(255, 240, 178, 0.48)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      if (isNight) {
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
        ctx.beginPath(); ctx.arc(mx, my, mr * 0.88, 0, Math.PI * 2); ctx.fill();
      }

      // Minimalist flat geometric tree silhouettes
      ctx.fillStyle = isNight ? "#332213" : "#5c7036";
      for (const [bx, by, br] of [[0.14, 0.47, 0.12], [0.28, 0.46, 0.10], [0.90, 0.44, 0.13]]) {
        const tx = W * bx - camX * 0.16;
        const ty = H * by;
        ctx.beginPath();
        ctx.arc(tx, ty, Math.min(W, H) * br, 0, Math.PI * 2);
        ctx.arc(tx - 26, ty + 18, Math.min(W, H) * br * 0.72, 0, Math.PI * 2);
        ctx.arc(tx + 30, ty + 14, Math.min(W, H) * br * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layered curved parallax hills
      const drawHill = (yFrac, amp, col, factor) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-40, H + 40);
        for (let x = -40; x <= W + 40; x += 28) {
          const wx = (x + camX * factor) / W;
          ctx.lineTo(x, H * yFrac + Math.sin(wx * 4.2 + factor) * amp + Math.cos(wx * 2.1) * (amp * 0.45));
        }
        ctx.lineTo(W + 40, H + 40);
        ctx.closePath();
        ctx.fill();
      };
      drawHill(isPortrait ? 0.50 : 0.58, 22, isNight ? "#4b321b" : "#7e9246", 0.2);
      drawHill(isPortrait ? 0.62 : 0.69, 14, isNight ? "#302012" : "#51662b", 0.45);

      // Clean ground strip
      ctx.fillStyle = isNight ? "#22170e" : "#3b4a20";
      ctx.fillRect(-40, gY - 2, W + 80, H - gY + 60);
      ctx.strokeStyle = isNight ? "#6e5539" : "#9bb062";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-40, gY); ctx.lineTo(W + 40, gY); ctx.stroke();

      // Rhythmic flat olive-sage V grass tufts
      const step = isPortrait ? 54 : 68;
      ctx.strokeStyle = isNight ? "#8fa25b" : "#c6d97c";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let gx = -20; gx < W + 40; gx += step) {
        const sw = Math.sin(t * 2.1 + gx * 0.05) * 3.5;
        const hG = 32 + (gx % 3) * 9;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(gx, gY + 2); ctx.lineTo(gx - 11 + sw, gY - hG * 0.85);
        ctx.moveTo(gx, gY + 2); ctx.lineTo(gx + 1 + sw * 1.1, gY - hG);
        ctx.moveTo(gx, gY + 2); ctx.lineTo(gx + 12 + sw, gY - hG * 0.78);
        ctx.stroke();
      }

      // Subtle glowing fireflies
      for (const f of this.fireflies) {
        const fx = ((f.x * W + Math.sin(t * 0.65 + f.ph) * 26 - camX * 0.3) % (W + 40) + W + 40) % (W + 40) - 20;
        const fy = f.y * H + Math.cos(t * 0.82 + f.ph) * 16;
        ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.8 + f.ph));
        ctx.fillStyle = "#fce7a2";
        ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Sleek tapered sweeping branch with crisp cream rim highlight
      if (isNight) {
        const bx0 = -30 - camX * 0.7;
        const by0 = H * (isPortrait ? 0.335 : 0.38);
        const bx1 = W * (isPortrait ? 0.94 : 0.84) - camX * 0.7;
        const by1 = H * (isPortrait ? 0.235 : 0.25);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bx0, by0 - 15);
        ctx.quadraticCurveTo(W * 0.48 - camX * 0.7, by0 - 18, bx1, by1);
        ctx.quadraticCurveTo(W * 0.50 - camX * 0.7, by0 + 18, bx0, by0 + 21);
        ctx.closePath();
        ctx.fillStyle = "#1c130c";
        ctx.fill();
        ctx.strokeStyle = rim;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }
      return { gY, branchY: H * (isPortrait ? 0.312 : 0.352), dark: true };
    }

    // Minimalist Flat-Vector Architecture for all other 13 locations!
    const palettes = {
      hanh_lang: { sky: ["#f5ecda", "#e3d3b6"], floor: "#d1bf9f", accent: "#c93b32" },
      lop_hoc: { sky: ["#f7f0e0", "#e9dec6"], floor: "#cf9f68", accent: "#1f543e", board: labels.board },
      phong_ngu: { sky: ["#1f2c4a", "#364b75"], floor: "#6e5038", accent: "#3b82f6" },
      cang_tin: { sky: ["#fef4d4", "#f5e1a4"], floor: "#dce3ea", accent: "#d96b27", board: labels.canteen },
      san_truong: { sky: ["#5ca3e0", "#c2e2fc"], floor: "#bac6d4", accent: "#22a052" },
      trung_tam_thuong_mai: { sky: ["#d4e5f7", "#eef5fc"], floor: "#dce6f0", accent: "#125b55", board: labels.mall },
      duong_pho: { sky: ["#5fa0db", "#f0d3a5"], floor: "#475569", accent: "#e8922c" },
      phong_khach: { sky: ["#f7e8c8", "#e5cea0"], floor: "#ba9368", accent: "#156e67" },
      van_phong: { sky: ["#edf2f7", "#d8e2ed"], floor: "#cbd5e1", accent: "#1e3a5f", board: labels.office },
      quan_ca_phe: { sky: ["#3e291a", "#6b472b"], floor: "#5a3b22", accent: "#d9a24c", board: "COFFEE HOUSE" },
      cong_vien: { sky: ["#5ca3de", "#c2e4ff"], floor: "#4ea85d", accent: "#8c5727" },
      thanh_pho_co: { sky: ["#5b95cf", "#f2d8aa"], floor: "#dbb982", accent: "#288074" },
      hanh_tinh: { sky: ["#070b18", "#16213e"], floor: "#1c5e8a", accent: "#38bdf8" },
    };
    const pal = palettes[loc] || palettes.lop_hoc;
    const isDark = this._isDarkScene(loc);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.sky[0]);
    bg.addColorStop(1, pal.sky[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    if (loc === "hanh_lang") {
      const lw = W / 8;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#c93b32" : "#b83129";
        roundRect(ctx, i * lw + 5, H * 0.22, lw - 10, gY - H * 0.22, 8);
        ctx.fill();
        // Flat two-tone side bevel highlight
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(i * lw + 8, H * 0.24, (lw - 10) * 0.26, gY - H * 0.26);
        ctx.fillStyle = "#5c1411";
        for (let v = 0; v < 3; v++) roundRect(ctx, i * lw + lw * 0.28, H * 0.29 + v * 14, lw * 0.44, 6, 3), ctx.fill();
        ctx.fillStyle = "#f1f5f9";
        roundRect(ctx, i * lw + lw * 0.72, H * 0.49, 8, 28, 3); ctx.fill();
      }
      // Subtle floor tile strips
      ctx.strokeStyle = "rgba(30,24,18,0.08)"; ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(i * (W / 9), gY); ctx.lineTo(i * (W / 9) - 35, H); ctx.stroke(); }
    } else if (loc === "lop_hoc" || loc === "cang_tin" || loc === "van_phong" || loc === "trung_tam_thuong_mai" || loc === "quan_ca_phe") {
      if (loc === "lop_hoc") {
        // Minimalist sunlit wall window + geometric clock
        ctx.fillStyle = "#bae6fd";
        roundRect(ctx, W * 0.05, H * 0.16, W * 0.13, H * 0.30, 12); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(W * 0.05 + 10, H * 0.16, W * 0.04, H * 0.30);
        // Flat vector clock
        const cx = W * 0.87, cy = H * 0.22, cr = 34;
        ctx.fillStyle = "#fffdf5"; ctx.strokeStyle = "#2b303a"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 16); ctx.stroke();
        ctx.strokeStyle = "#e11d48";
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t * 0.5) * 20, cy + Math.sin(t * 0.5) * 20); ctx.stroke();
      }
      const bw = Math.min(W * 0.62, 660);
      const bh = isPortrait ? 132 : 168;
      const bx = (W - bw) / 2, by = H * 0.13;
      // Flat board drop shadow + wooden frame + two-tone green surface
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      roundRect(ctx, bx - 6, by + 8, bw + 18, bh + 18, 18); ctx.fill();
      ctx.fillStyle = "#7a5230";
      roundRect(ctx, bx - 9, by - 9, bw + 18, bh + 18, 16); ctx.fill();
      ctx.fillStyle = pal.accent;
      roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw * 0.52, by); ctx.lineTo(bx + bw * 0.25, by + bh); ctx.lineTo(bx, by + bh); ctx.closePath(); ctx.fill();
      if (pal.board) {
        ctx.fillStyle = "#f8f4ea";
        ctx.font = `800 ${Math.round(isPortrait ? 24 : 30)}px ${FONT_STACK}`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const lines = pal.board.split("\n");
        lines.forEach((ln, i) => ctx.fillText(ln, W / 2, by + bh / 2 + (i - (lines.length - 1) / 2) * (isPortrait ? 34 : 42)));
      }
    } else if (loc === "thanh_pho_co") {
      // Distant minimalist domes + fluted golden pillar
      ctx.fillStyle = "#d9a76a";
      for (const [tx, tw, th] of [[0.14, 110, 260], [0.86, 120, 290]]) {
        ctx.fillRect(W * tx - tw / 2, gY - th, tw, th);
        ctx.fillStyle = "#2b8a7d";
        ctx.beginPath(); ctx.arc(W * tx, gY - th, tw * 0.42, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#d9a76a";
      }
      const pw = Math.min(W * 0.40, 300);
      ctx.fillStyle = "#efe5d2";
      ctx.fillRect(W / 2 - pw / 2, 0, pw, gY);
      ctx.fillStyle = "#dfd0b4";
      ctx.fillRect(W / 2 + pw * 0.14, 0, pw * 0.36, gY);
      ctx.fillStyle = "#d9a236";
      for (const ry of [H * 0.31, H * 0.36, H * 0.41]) ctx.fillRect(W / 2 - pw / 2 - 8, ry, pw + 16, 10);
    } else if (loc === "hanh_tinh") {
      // Minimalist Kurzgesagt-style cosmic planet & glowing cyan rune sword!
      ctx.fillStyle = "#bae6fd";
      for (let i = 0; i < 85; i++) {
        ctx.globalAlpha = 0.35 + (i % 5) * 0.15;
        const sr = (i % 7 === 0) ? 2.8 : (i % 3 === 0 ? 1.8 : 1.0);
        ctx.beginPath(); ctx.arc((i * 197) % W, (i * 131) % (H * 0.72), sr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const px = W / 2, py = H * 1.10, pr = Math.min(W, H) * 0.62;
      // Glowing atmospheric halo rings
      ctx.fillStyle = "rgba(56,189,248,0.16)";
      ctx.beginPath(); ctx.arc(px, py, pr + 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      // Flat green continent arcs
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath(); ctx.ellipse(px - pr * 0.28, py - pr * 0.80, pr * 0.34, pr * 0.16, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + pr * 0.32, py - pr * 0.76, pr * 0.30, pr * 0.15, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Swirling cloud disc
      ctx.fillStyle = "rgba(248,250,252,0.82)";
      ctx.beginPath(); ctx.ellipse(px, py - pr + 8, 128, 22, 0, 0, Math.PI * 2); ctx.fill();
      // Sleek two-tone flat vector glowing sword
      ctx.save();
      ctx.translate(px, py - pr + 10);
      ctx.fillStyle = "#334155";
      roundRect(ctx, -38, -250, 76, 260, 12); ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, -246, 38, 254);
      ctx.fillStyle = "#7dd3fc";
      ctx.fillRect(-10, -238, 6, 232);
      ctx.fillRect(4, -238, 6, 232);
      // Curved minimalist crossguard
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 22; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(-56, -242, 42, Math.PI * 0.85, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(56, -242, 42, -Math.PI * 0.9, Math.PI * 0.15); ctx.stroke();
      ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(-56, -242, 42, Math.PI * 0.9, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(56, -242, 42, -Math.PI * 0.85, Math.PI * 0.1); ctx.stroke();
      // Hilt & glowing pommel
      ctx.fillStyle = "#2b211a";
      roundRect(ctx, -16, -370, 32, 122, 10); ctx.fill();
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath(); ctx.arc(0, -390, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath(); ctx.arc(-6, -396, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (loc !== "hanh_tinh") {
      ctx.fillStyle = pal.floor;
      ctx.fillRect(-20, gY, W + 40, H - gY + 40);
      ctx.fillStyle = shadeHex(pal.floor, -18);
      ctx.fillRect(-20, gY, W + 40, 8);
    }
    return { gY, branchY: H * 0.35, dark: isDark };
  }

  _drawEyes(ctx, ex, ey, sep, rX, rY, emotion, blink, lookX, darkBg) {
    const ink = darkBg ? "#1a120c" : "#1e2430";
    for (const s of [-1, 1]) {
      const cx = ex + s * sep;
      ctx.save();
      ctx.translate(cx, ey);
      if (blink) {
        ctx.strokeStyle = ink; ctx.lineWidth = 3.2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-rX, 1); ctx.quadraticCurveTo(0, 6, rX, 1); ctx.stroke();
      } else {
        const shock = emotion === "ngac_nhien" || emotion === "lo";
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(0, 0, shock ? rX * 1.18 : rX, shock ? rY * 1.2 : rY, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(lookX * 3.5, 1, shock ? rX * 0.35 : rX * 0.50, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(lookX * 3.5 - 2, -2, rX * 0.17, 0, Math.PI * 2); ctx.fill();
        // Expressive flat brow
        if (emotion === "gian" || emotion === "lo") {
          ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.lineCap = "round";
          ctx.beginPath();
          const ang = emotion === "gian" ? s * -3.5 : s * 3;
          ctx.moveTo(-rX, -rY - 5 - ang);
          ctx.lineTo(rX, -rY - 5 + ang);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  _drawMouth(ctx, mx, my, emotion, mouthOpen) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.strokeStyle = "#241914"; ctx.lineWidth = 2.8; ctx.lineCap = "round";
    if (mouthOpen > 0.12) {
      ctx.fillStyle = "#52161e";
      ctx.beginPath(); ctx.ellipse(0, 2, 8 + mouthOpen * 6, 3.5 + mouthOpen * 8, 0, 0, Math.PI * 2); ctx.fill();
    } else if (emotion === "cuoi") {
      ctx.beginPath(); ctx.moveTo(-9, -1); ctx.quadraticCurveTo(0, 8, 9, -1); ctx.stroke();
    } else if (emotion === "gian" || emotion === "lo" || emotion === "khoc") {
      ctx.beginPath(); ctx.moveTo(-8, 5); ctx.quadraticCurveTo(0, -4, 8, 5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, 5, 8, 0); ctx.stroke();
    }
    ctx.restore();
  }

  _drawTrapJar2D(ctx, x, y, scale, t, callout) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath(); ctx.ellipse(0, 34, 42, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Flat two-tone terracotta jar
    ctx.beginPath();
    ctx.moveTo(-22, -66); ctx.lineTo(22, -66); ctx.lineTo(20, -46);
    ctx.bezierCurveTo(54, -36, 56, 20, 30, 32);
    ctx.lineTo(-30, 32);
    ctx.bezierCurveTo(-56, 20, -54, -36, -20, -46);
    ctx.closePath();
    ctx.fillStyle = "#b55d35"; ctx.fill();
    // Flat right cel shadow clipped cleanly inside jar silhouette
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#8a4222";
    ctx.fillRect(4, -76, 62, 120);
    // Golden peanuts inside jar
    ctx.fillStyle = "#f2c14e";
    for (const [px, py] of [[-12, 17], [3, 20], [16, 14], [-3, 7]]) {
      ctx.beginPath(); ctx.arc(px, py, 7.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Crisp rim outline
    ctx.strokeStyle = "#f3ead8"; ctx.lineWidth = 3.2; ctx.stroke();
    // Jar lip collar
    roundRect(ctx, -27, -75, 54, 12, 6);
    ctx.fillStyle = "#c96a3f"; ctx.fill();
    ctx.strokeStyle = "#f3ead8"; ctx.lineWidth = 2.6; ctx.stroke();

    if (callout) {
      drawCalloutRing(ctx, 0, -58, 30, t, "#ff6844");
    }
    ctx.restore();
  }

  _drawMonkeyPuppet(ctx, ch, x, y, facing, rig, emotion, mouthOpen, blink, isTrap) {
    const rim = "#f3ead8";
    ctx.save();
    ctx.translate(x, y + rig.bodyY);
    ctx.scale(facing * ch.scale * rig.squashX, ch.scale * rig.squashY);

    // Fluid continuous S-spiral tail (spring swayed!)
    const tSway = Math.sin(rig.tailPhase) * 9;
    ctx.save();
    ctx.translate(-22, -16);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-58, 6, -86 + tSway, -44, -56 + tSway * 0.6, -74);
    ctx.bezierCurveTo(-36 + tSway * 0.4, -92, -20, -68, -33, -54);
    ctx.lineCap = "round";
    ctx.strokeStyle = rim; ctx.lineWidth = 13.5; ctx.stroke();
    ctx.strokeStyle = ch.body; ctx.lineWidth = 8.5; ctx.stroke();
    ctx.restore();

    // Seamless perched legs via smooth curved path
    drawSmoothLimb(ctx, -8, -14, 12, -18, 22, -4, 15, shadeHex(ch.body, -16), rim, 2.4);
    drawSmoothLimb(ctx, 6, -14, 22, -16, 26, -3, 15, ch.body, rim, 2.4);

    // Two-tone flat pear torso
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(rig.torsoAng);
    ctx.beginPath(); ctx.ellipse(0, -34, 28, 40, 0.12, 0, Math.PI * 2);
    ctx.fillStyle = ch.body; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = shadeHex(ch.body, -20);
    ctx.fillRect(-34, -80, 26, 94);
    ctx.fillStyle = ch.light;
    ctx.beginPath(); ctx.ellipse(11, -34, 14, 28, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rim; ctx.lineWidth = 3.0; ctx.stroke();

    // Seamless 2-bone IK front arm (reaches right into jar neck on trap scene!)
    const tx = isTrap ? 74 : 28;
    const ty = isTrap ? -12 : -28;
    const ik = solveIK2D(8, -54, tx, ty, 30, 28, 1);
    drawSmoothLimb(ctx, 8, -54, ik.jx, ik.jy, ik.ex, ik.ey, 14, ch.body, rim, 2.5);
    ctx.fillStyle = ch.light; ctx.strokeStyle = rim; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(ik.ex, ik.ey, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Round flat-shaded head
    ctx.save();
    ctx.translate(4, -82);
    ctx.rotate(rig.headAng);
    for (const [ex, ey] of [[-24, -4], [24, -8]]) {
      ctx.fillStyle = ch.body; ctx.strokeStyle = rim; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(ex, ey, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ch.light; ctx.beginPath(); ctx.arc(ex, ey, 6.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 33, 0, Math.PI * 2);
    ctx.fillStyle = ch.body; ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 3.2; ctx.stroke();
    // Cream heart face mask
    ctx.fillStyle = ch.light;
    ctx.beginPath();
    ctx.ellipse(4, -4, 15, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -4, 13, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(11, 10, 21, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    this._drawEyes(ctx, 11, -5, 8.2, 6.0, 7.6, emotion, blink, 0.35, true);
    this._drawMouth(ctx, 13, 12, emotion, mouthOpen);
    ctx.restore();
    ctx.restore();
    ctx.restore();
  }

  _drawHumanPuppet(ctx, ch, x, y, facing, rig, emotion, mouthOpen, blink, darkBg) {
    const rim = darkBg ? "#f3ead8" : "#241d19";
    const rimW = darkBg ? 2.5 : 1.4;
    ctx.save();
    ctx.translate(x, y + rig.bodyY);
    ctx.scale(facing * ch.scale * rig.squashX, ch.scale * rig.squashY);

    // Subtle ground contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2); ctx.fill();

    // Seamless 2-bone IK Legs (back leg darker for clear flat depth!)
    const legL = solveIK2D(-9, -76, rig.footL[0], rig.footL[1], 40, 38, -1);
    drawSmoothLimb(ctx, -9, -76, legL.jx, legL.jy, legL.ex, legL.ey, 18, shadeHex(ch.pants, -18), rim, rimW);
    ctx.fillStyle = ch.shoe;
    roundRect(ctx, legL.ex - 10, legL.ey - 5, 26, 12, 6); ctx.fill();

    const legR = solveIK2D(9, -76, rig.footR[0], rig.footR[1], 40, 38, -1);
    drawSmoothLimb(ctx, 9, -76, legR.jx, legR.jy, legR.ex, legR.ey, 18, ch.pants, rim, rimW);
    ctx.fillStyle = ch.shoe;
    roundRect(ctx, legR.ex - 10, legR.ey - 5, 26, 12, 6); ctx.fill();

    // Torso pivot
    ctx.save();
    ctx.translate(0, -76);
    ctx.rotate(rig.torsoAng);

    // Back arm (seamless IK)
    const armL = solveIK2D(-10, -64, rig.handL[0], rig.handL[1] + 76, 36, 34, -1);
    drawSmoothLimb(ctx, -10, -64, armL.jx, armL.jy, armL.ex, armL.ey, 15, shadeHex(ch.sleeve || ch.shirt, -22), rim, rimW);
    ctx.fillStyle = ch.skin; ctx.beginPath(); ctx.arc(armL.ex, armL.ey, 8, 0, Math.PI * 2); ctx.fill();

    // Two-tone flat capsule torso
    roundRect(ctx, -25, -78, 50, 82, 18);
    ctx.fillStyle = ch.shirt; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = shadeHex(ch.shirt, -22);
    ctx.fillRect(-28, -80, 22, 88);
    if (ch.kind === "striped") {
      ctx.fillStyle = ch.stripe;
      for (let sy = -66; sy < -4; sy += 17) ctx.fillRect(-26, sy, 52, 6.5);
    } else if (ch.kind === "varsity") {
      ctx.fillStyle = "#f0e4cd";
      ctx.fillRect(-26, -50, 52, 6); ctx.fillRect(-26, -36, 52, 6);
    } else if (ch.kind === "elder" && ch.mantle) {
      ctx.fillStyle = ch.mantle; ctx.fillRect(-26, -80, 52, 26);
    } else if (ch.kind === "apron" && ch.apron) {
      ctx.fillStyle = ch.apron; ctx.fillRect(-22, -56, 44, 62);
    }
    ctx.restore();
    roundRect(ctx, -25, -78, 50, 82, 18);
    ctx.strokeStyle = rim; ctx.lineWidth = rimW + 0.6; ctx.stroke();

    // Coiled golden rope slung on hunter's waist
    if (ch.hasRope) {
      ctx.save();
      ctx.translate(16, -2);
      ctx.strokeStyle = "#f3ead8"; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#d1b366"; ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Front arm (seamless IK) + Hunter pole net locked cleanly onto hand IK!
    const armR = solveIK2D(8, -64, rig.handR[0], rig.handR[1] + 76, 36, 34, 1);
    if (ch.hasNet) {
      ctx.save();
      ctx.translate(armR.ex, armR.ey);
      ctx.rotate(-rig.torsoAng);
      ctx.strokeStyle = "#c9a861"; ctx.lineWidth = 6.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 108); ctx.lineTo(-4, -148); ctx.stroke();
      ctx.strokeStyle = "#f3ead8"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.ellipse(-5, -176, 33, 29, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(243,234,216,0.52)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-34, -176); ctx.quadraticCurveTo(-5, -124, 24, -176);
      ctx.moveTo(-20, -200); ctx.lineTo(-5, -148);
      ctx.moveTo(10, -198); ctx.lineTo(-5, -148);
      ctx.stroke();
      ctx.restore();
    }
    drawSmoothLimb(ctx, 8, -64, armR.jx, armR.jy, armR.ex, armR.ey, 15, ch.sleeve || ch.shirt, rim, rimW);
    ctx.fillStyle = ch.skin; ctx.beginPath(); ctx.arc(armR.ex, armR.ey, 8, 0, Math.PI * 2); ctx.fill();

    // Minimalist two-tone flat vector Head
    ctx.save();
    ctx.translate(0, -106);
    ctx.rotate(rig.headAng);
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fillStyle = ch.skin; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = shadeHex(ch.skin, -16);
    ctx.fillRect(-30, -30, 22, 62);
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.strokeStyle = rim; ctx.lineWidth = rimW + 0.6; ctx.stroke();

    if (!ch.nonLa && !ch.beard) {
      ctx.fillStyle = ch.hair;
      ctx.beginPath(); ctx.arc(0, -7, 27, Math.PI * 0.96, Math.PI * 2.04); ctx.fill();
    }
    if (ch.beard) {
      ctx.fillStyle = "#f3f4f6";
      ctx.beginPath(); ctx.ellipse(4, 18, 19, 17, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (ch.nonLa) {
      // Flat two-tone woven conical nón lá (rebuild triangle path after clip!)
      const traceCone = () => {
        ctx.beginPath();
        ctx.moveTo(-48, -10); ctx.lineTo(0, -52); ctx.lineTo(48, -10); ctx.closePath();
      };
      traceCone();
      ctx.fillStyle = "#e9d494"; ctx.fill();
      ctx.save();
      traceCone(); ctx.clip();
      ctx.fillStyle = "#d1b86d";
      ctx.beginPath(); ctx.moveTo(-48, -10); ctx.lineTo(0, -52); ctx.lineTo(0, -10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(120,90,42,0.28)"; ctx.lineWidth = 1.6;
      for (const ry of [-18, -28, -38]) { ctx.beginPath(); ctx.moveTo(-50, ry); ctx.lineTo(50, ry); ctx.stroke(); }
      ctx.restore();
      traceCone();
      ctx.strokeStyle = rim; ctx.lineWidth = 2.4; ctx.stroke();
    } else if (ch.hat) {
      ctx.fillStyle = "#c98a42";
      ctx.beginPath(); ctx.ellipse(0, -14, 38, 8, 0, 0, Math.PI * 2); ctx.fill();
      roundRect(ctx, -21, -39, 42, 25, 8); ctx.fill();
    }

    this._drawEyes(ctx, 8, -2, 8.2, 5.0, 6.2, emotion, blink, 0.3, darkBg);
    this._drawMouth(ctx, 8, 13, emotion, mouthOpen);
    ctx.restore(); // head
    ctx.restore(); // torso
    ctx.restore(); // root
  }

  _drawGenericAnimal(ctx, ch, x, y, facing, rig, emotion, mouthOpen, blink, isTrap) {
    if (ch.species === "monkey") {
      this._drawMonkeyPuppet(ctx, ch, x, y, facing, rig, emotion, mouthOpen, blink, isTrap);
      return;
    }
    const rim = "#f3ead8";
    ctx.save();
    ctx.translate(x, y + rig.bodyY);
    ctx.scale(facing * ch.scale, ch.scale);
    ctx.fillStyle = ch.body; ctx.strokeStyle = rim; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.ellipse(0, -34, 28, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.light;
    ctx.beginPath(); ctx.ellipse(8, -32, 14, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(4, -76);
    ctx.fillStyle = ch.body;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    this._drawEyes(ctx, 8, -2, 8, 5, 6, emotion, blink, 0.3, true);
    this._drawMouth(ctx, 9, 10, emotion, mouthOpen);
    ctx.restore();
  }

  render(ctx, opts) {
    const { ev, prevEv, u, blend, t, width: W, height: H, lang, roles, lip, isFrozen, isRewind } = opts;
    const isPortrait = H > W;
    const loc = ev.location || "rung_dem";

    const camX = isFrozen ? 0 : Math.sin(t * 0.45) * 14;
    const camY = isFrozen ? 0 : Math.cos(t * 0.65) * 4;
    const zoom = isFrozen ? 1.0 : 1.0 + (ev.cameraHint === "closeup_speaker" ? 0.08 : 0.025) * u;

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (isFrozen) ctx.filter = "grayscale(100%) contrast(112%)";
    else if (isRewind) ctx.filter = "sepia(35%) hue-rotate(210deg) saturate(140%)";
    else ctx.filter = "none";

    // Smooth geometric iris scene transition on new scenes!
    const sceneJustChanged = prevEv && prevEv.sceneIndex !== ev.sceneIndex && (t - ev.t0) < 0.34;
    if (sceneJustChanged) {
      const p = clamp((t - ev.t0) / 0.34);
      const maxR = Math.hypot(W, H) * 0.72;
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, maxR * (0.2 + 0.8 * easeOutBack(p)), 0, Math.PI * 2);
      ctx.clip();
    }

    ctx.translate(W / 2, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2 + camY);

    const meta = this._drawSceneBG(ctx, loc, lang, W, H, t, camX, isPortrait);
    const { gY, branchY, dark: darkBg } = meta;

    // Cosmic planet shot showcases the glowing sword & Earth cleanly (Kurzgesagt poster style!)
    if (loc === "hanh_tinh") {
      if (sceneJustChanged) ctx.restore();
      ctx.restore();
      return { thoughtPos: null, showSpeedLines: false };
    }

    const cast = ev.cast && ev.cast.length ? ev.cast : Object.keys(roles || {});
    const actor = ev.activeActor || cast[0] || "";
    const hasMonkey = cast.some((n) => resolveChar2D(n, roles?.[n]?.roleType).species === "monkey");
    const hasHunter = cast.some((n) => resolveChar2D(n, roles?.[n]?.roleType).kind === "hunter");
    const poseHint = ev.inferredPose || "idle";
    const isTrapScene = poseHint === "reach_trap";
    const showJar = isTrapScene || (ev.prop && ev.prop.key === "binh_bay") || ev.autoProp === "binh_bay";

    if (isTrapScene) {
      this._drawTrapJar2D(ctx, W * (isPortrait ? 0.46 : 0.46), gY - 30, isPortrait ? 1.12 : 1.18, t, true);
    } else if (showJar && poseHint !== "let_go") {
      this._drawTrapJar2D(ctx, W * (isPortrait ? 0.44 : 0.46), gY - 22, isPortrait ? 0.85 : 0.92, t, false);
    }

    let thoughtPos = null;
    const showSpeedLines = poseHint === "jump_lunge" || poseHint === "run" || poseHint === "let_go";
    const scaleBase = isPortrait ? 1.24 : 1.18;

    cast.forEach((name, idx) => {
      const ch = resolveChar2D(name, roles?.[name]?.roleType || "");
      const isActor = name === actor;
      const isSpeaker = ev.type === "dialogue" && ev.speaker === name;
      let tx = W * (cast.length === 1 ? 0.5 : lerp(0.28, 0.72, idx / Math.max(1, cast.length - 1)));
      let ty = gY;
      let facing = tx < W * 0.5 ? 1 : -1;
      let pName = isActor ? poseHint : isSpeaker ? "talk" : "idle";

      if (loc === "rung_dem" && hasMonkey && hasHunter) {
        if (ch.species === "monkey") {
          if (isTrapScene) {
            tx = W * (isPortrait ? 0.28 : 0.34);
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

      const blink = !isFrozen && Math.sin(t * 0.95 + name.length) > 0.972;
      const mOpen = isSpeaker ? (lip?.open || 0) : 0;
      const emo = isActor || isSpeaker ? (ev.emotion || "binh_thuong") : "binh_thuong";

      let rig = getRigState(pName, t, u, mOpen, isFrozen);
      if (prevEv && blend < 0.999 && prevEv.sceneIndex === ev.sceneIndex) {
        const prevR = getRigState(prevEv.inferredPose || "idle", prevEv.t1, 1.0, 0, isFrozen);
        rig = blendRig(prevR, rig, blend, t, isTrapScene ? 0.45 : 0.0);
      }

      // Crisp two-tone minimalist school desk & chair for seated students
      if (loc === "lop_hoc" && pName === "sit") {
        ctx.save();
        ctx.fillStyle = "#8a5a32";
        roundRect(ctx, tx - 38, gY - 58, 76, 12, 5); ctx.fill();
        ctx.fillStyle = "#5c3b20";
        ctx.fillRect(tx - 30, gY - 46, 8, 46);
        ctx.fillRect(tx + 22, gY - 46, 8, 46);
        ctx.fillStyle = "#b87f4f";
        roundRect(ctx, tx + 26, gY - 96, 84, 14, 5); ctx.fill();
        ctx.fillStyle = "#916139";
        ctx.fillRect(tx + 26, gY - 87, 84, 5);
        ctx.fillStyle = "#4b5563";
        ctx.fillRect(tx + 34, gY - 82, 9, 82);
        ctx.fillRect(tx + 90, gY - 82, 9, 82);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(scaleBase, scaleBase);
      if (ch.species !== "human") {
        this._drawGenericAnimal(ctx, ch, 0, 0, facing, rig, emo, mOpen, blink, isTrapScene);
      } else {
        this._drawHumanPuppet(ctx, ch, 0, 0, facing, rig, emo, mOpen, blink, darkBg);
      }
      ctx.restore();

      if (ev.type === "thought" && ev.speaker === name) {
        thoughtPos = { x: tx, y: ty - 210 * scaleBase };
      }
    });

    if (sceneJustChanged) ctx.restore();
    ctx.restore();
    return { thoughtPos, showSpeedLines };
  }
}
