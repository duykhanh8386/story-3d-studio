// Master 3D Story Video Engine v2.0 — Cinema Roblox 3D + 2D-Anime Motion & VFX:
// HDRI RoomEnvironment IBL + 2048px PCF Shadows + EffectComposer (UnrealBloomPass + Focus-Tracked BokehPass)
// + Dynamic OTS/Dutch-Tilt Cinema Camera Director + Squash-and-Stretch / Auto Walk-In
// + 3D Embers/Debris + Radial Anime Speed Lines + Viral Kinetic Pop-In Captions + Multilingual 3D Signs
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { parseScript, buildTimeline } from "./parser.js";
import { ScultaPropFactory } from "./sculta_props.js";
import { createCharacter3D, computePoseState, applyPoseState, applyBlendedPose, poseCharacter } from "./characters3d.js";
import { createToiCharacter3D, computeToiPoseState, applyToiPoseState, applyToiBlendedPose } from "./toi3d_character.js";
import { createToiTrue3DCharacter } from "./toi_true3d_character.js";
import { applyToiTrue3DPose, applyToiTrue3DBlendedPose } from "./toi_motion_rig.js";
import { createToiSSAOAndGradePass, softenEnvironmentForToiPBR } from "./toi_toon_pipeline.js";
import { RoundheadSoft3DAdapter } from "./rh_adapter.js";
import { computeToiCameraShot, resolveToiShotMode } from "./toi_camera_director.js";
import { buildEnvironment3D, applyFreestyleToonEdges } from "./scenes3d.js";
import { buildTabletopPropInsert3D } from "./sets25d_kit.js";
import { Vector2DEngine } from "./vector2d_engine.js";
import { Stickman25DEngine } from "./stickman25d_engine.js";
import { Studio3DExtensions, loadCustomExtensions } from "./custom_extensions.js";

// Exact measured cubic-bezier camera curves from stickman-shorts STYLE_REPORT.md
function makeCubicBezier(x1, y1, x2, y2) {
  const bx = (t) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const by = (t) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  const dbx = (t) => 3 * (1 - t) * (1 - t) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2);
  return (x) => {
    const cx = Math.max(0, Math.min(1, x));
    let t = cx;
    for (let i = 0; i < 6; i++) {
      const dx = bx(t) - cx;
      const d = dbx(t);
      if (Math.abs(dx) < 1e-4 || Math.abs(d) < 1e-5) break;
      t = Math.max(0, Math.min(1, t - dx / d));
    }
    return by(t);
  };
}
const easeGlide25D = makeCubicBezier(0.365, 0.05, 0.61, 0.953);
const easePan25D   = makeCubicBezier(0.405, 0.07, 0.61, 0.956);
const easeZoom25D  = makeCubicBezier(0.30,  0.01, 0.60, 0.93);
const TABLETOP_PROPS_25D = new Set(["ban_do", "kinh_lup", "bat_keo", "to_bao", "hop_dong", "can_buu_pham", "vach_tau"]);

const VISEME_NAMES = ["closed", "aa", "ee", "oh", "fv", "shout", "puff"];
const FONT_STACK = `"Segoe UI", system-ui, "Malgun Gothic", "Yu Gothic", "Meiryo", "Microsoft YaHei", sans-serif`;

const HUD_LABELS = {
  vi: { nextChapter: "CHƯƠNG TIẾP THEO", holding: "⏸ ĐANG NÍN THỞ", rewind: "⏪ TUA NGƯỢC 20s", milestone: "TIẾN TRÌNH LUYỆN NÍN THỞ", thinks: "nghĩ", timeLeft: "HƠI THỞ:", critical: "NGUY CẤP!" },
  en: { nextChapter: "NEXT CHAPTER", holding: "⏸ HOLDING BREATH", rewind: "⏪ REWIND 20s", milestone: "BREATH-HOLD PROGRESS", thinks: "thinks", timeLeft: "TIME LEFT:", critical: "CRITICAL!" },
  ko: { nextChapter: "다음 챕터", holding: "⏸ 숨 참는 중", rewind: "⏪ 20초 되감기", milestone: "숨 참기 훈련 기록", thinks: "생각", timeLeft: "남은 숨:", critical: "위험!" },
  ja: { nextChapter: "次のチャプター", holding: "⏸ 息を止め中", rewind: "⏪ 20秒巻き戻し", milestone: "息止めトレーニング記録", thinks: "心の声", timeLeft: "残り息:", critical: "危険！" },
  zh: { nextChapter: "下一章节", holding: "⏸ 屏息中", rewind: "⏪ 倒回 20 秒", milestone: "屏息训练进度", thinks: "心想", timeLeft: "剩余屏息:", critical: "危急!" },
};

function wrapLines(ctx, text, maxWidth) {
  const s = String(text || "").trim();
  if (!s) return [];
  const hasSpaces = s.includes(" ");
  const units = hasSpaces ? s.split(/\s+/).filter(Boolean) : [...s];
  const sep = hasSpaces ? " " : "";
  const lines = [];
  let cur = "";
  for (const w of units) {
    const test = cur ? cur + sep + w : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 3); }
function easeOutBack(x) {
  const t = clamp(x);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
}
function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function estimatePhonemeMouth(text, u, rmsOpen = 0, viseme = "closed") {
  const s = String(text || "").trim();
  if (!s) return { open: rmsOpen, width: 1.0, viseme };
  const idx = Math.min(s.length - 1, Math.floor(clamp(u) * s.length));
  const ch = s[idx].toLowerCase();
  const prevCh = idx > 0 ? s[idx - 1].toLowerCase() : "";
  const pair = prevCh + ch;
  if ("mbp".includes(ch) && rmsOpen < 0.22) {
    return { open: Math.min(rmsOpen, 0.06), width: 0.92, viseme: "closed" };
  }
  if (pair === "oo" || "oôơòóỏõọồốổỗộờớởỡợuưùúủũụừứửữựㅗㅛㅜㅠ".includes(ch)) {
    return { open: rmsOpen, width: 0.65, viseme: viseme === "closed" ? "oh" : viseme };
  }
  if (pair === "ai" || "iìíỉĩịyỳýỷỹỵeèéẻẽẹêềếểễệaăâàáảãạằắẳẵặầấẩẫậㅏㅐㅑㅒㅔㅖㅣ".includes(ch)) {
    return { open: rmsOpen, width: 1.12, viseme: viseme === "closed" ? "ee" : viseme };
  }
  return { open: rmsOpen, width: 1.0, viseme };
}

function textToViseme(text, u, emotion) {
  const s = String(text || "").trim();
  if (!s) return { open: 0, width: 1.0, viseme: "closed" };
  const idx = Math.min(s.length - 1, Math.floor(clamp(u) * s.length));
  const ch = s[idx].toLowerCase();
  if (" .,!?;:…\"'。、！？".includes(ch)) return { open: 0.04, width: 0.95, viseme: "closed" };
  const wave = 0.48 + 0.52 * Math.abs(Math.sin(u * Math.PI * Math.max(4, (s.split(/\s+/).length || 5) * 1.4)));
  if ("mbp".includes(ch)) return { open: 0.04, width: 0.90, viseme: "closed" };
  if ("aăâàáảãạằắẳẵặầấẩẫậㅏㅐㅑㅒ".includes(ch)) {
    return estimatePhonemeMouth(s, u, wave, emotion === "gian" ? "shout" : "aa");
  }
  if ("oôơòóỏõọồốổỗộờớởỡợuưùúủũụừứửữựㅗㅛㅜㅠ".includes(ch)) {
    return estimatePhonemeMouth(s, u, wave * 0.9, "oh");
  }
  if ("eêiỳýỷỹỵèéẻẽẹềếểễệìíỉĩịyㅔㅖㅣ".includes(ch)) {
    return estimatePhonemeMouth(s, u, wave * 0.85, "ee");
  }
  return estimatePhonemeMouth(s, u, wave * 0.45, "aa");
}

export class Studio3DEngine {
  constructor() {
    this.stageCanvas = null;
    this.ctx = null;
    this.glCanvas = null;
    this.renderer = null;
    this.composer = null;
    this.bloomPass = null;
    this.bokehPass = null;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    this.width = 1280;
    this.height = 720;
    this.styleMode = "stickman_25d"; // "stickman_25d" / "toi_3d" | "roblox_cinema" | "roblox_toon" | "roblox_pbr" | "flat_2d_story"
    this._builtToiMode = false;
    this.primaryHeroName = "";
    this.subtitleStyle = "kinetic"; // "kinetic" | "classic"
    this.showSubtitles = true;
    this.dofEnabled = true;
    this.lang = "vi";
    this.translationData = null;
    this.beatCamOverrides = {};
    this.propFactory = new ScultaPropFactory();
    this.vector2d = new Vector2DEngine();
    this.stickman25d = new Stickman25DEngine();
    this.rhAdapter = new RoundheadSoft3DAdapter();

    this.parsed = null;
    this.timeline = null;
    this.envGroup = null;
    this.envMeta = null;
    this.currentEnvKey = "";
    this.characters = new Map();
    this.props = new Map();
    this.particles = [];
    this.debris = [];
    this.dustMotes = [];
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    // Rich Cinematic Three-Point Studio Lighting + Controlled HDRI IBL (NO washed-out haze!)
    this.hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x6b5344, 0.56);
    this.dirLight = new THREE.DirectionalLight(0xfff0d4, 1.48);
    this.dirLight.position.set(5.5, 9.5, 7.5);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 28;
    this.dirLight.shadow.camera.left = -8.5;
    this.dirLight.shadow.camera.right = 8.5;
    this.dirLight.shadow.camera.top = 8.5;
    this.dirLight.shadow.camera.bottom = -8.5;
    this.dirLight.shadow.bias = -0.0014;
    this.dirLight.shadow.normalBias = 0.048;
    this.dirLight.shadow.radius = 3.6;
    this.rimLight = new THREE.DirectionalLight(0x7cc4ff, 0.58);
    this.rimLight.position.set(-5.5, 5.2, -4.5);
    this.scene.add(this.hemiLight, this.dirLight, this.rimLight);

    // Explosion & ember bloom particles
    const pColors = [0xfef08a, 0xfb923c, 0xef4444, 0xfffbeb, 0x38bdf8];
    for (let i = 0; i < 48; i++) {
      const col = pColors[i % pColors.length];
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.05 + (i % 4) * 0.022, 8, 6),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.0, roughness: 0.2 })
      );
      const ang = (i / 48) * Math.PI * 2 * 3;
      const elev = ((i % 7) - 2.2) * 0.28;
      m.userData = {
        dir: new THREE.Vector3(Math.cos(ang), elev + 0.35, Math.sin(ang)).normalize(),
        speed: 1.5 + (i % 6) * 0.52,
      };
      m.visible = false;
      this.particleGroup.add(m);
      this.particles.push(m);
    }

    // Tumbling 3D action debris shards (Screenshot 3!)
    const debMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.72 });
    const debFireMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.9, roughness: 0.3 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.065 + (i % 3) * 0.025, 0),
        i % 3 === 0 ? debFireMat : debMat
      );
      const ang = (i / 24) * Math.PI * 2;
      m.userData = {
        dir: new THREE.Vector3(Math.cos(ang) * 1.1, 0.25 + (i % 5) * 0.22, Math.sin(ang) * 0.8 + 0.35).normalize(),
        speed: 1.1 + (i % 5) * 0.45,
        spin: 4 + (i % 4) * 2.5,
      };
      m.visible = false;
      this.particleGroup.add(m);
      this.debris.push(m);
    }

    // Ambient floating warm dust motes (Pixar depth!)
    const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), moteMat);
      m.userData = {
        bx: ((i * 1.73) % 8.4) - 4.2,
        by: 0.6 + ((i * 0.91) % 3.4),
        bz: ((i * 1.37) % 5.2) - 2.6,
        ph: i * 0.85,
        noDepthFX: true,
      };
      this.particleGroup.add(m);
      this.dustMotes.push(m);
    }

    // 3D Time-Stasis Floating Field (glass/ice shards, floating gears, suspended papers!)
    this.stasisGroup = new THREE.Group();
    this.stasisGroup.visible = false;
    this.stasisGroup.userData.noDepthFX = true;
    this.stasisGears = [];
    this.stasisShards = [];
    this.stasisPapers = [];
    this._buildStasisField();
    this.scene.add(this.stasisGroup);

    // 3D stationary trash can prop for Roblox-mode slip_trash collision!
    this.slipTrashCan3D = new THREE.Group();
    const tcBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.27, 0.88, 16),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45, metalness: 0.2 })
    );
    tcBody.position.y = 0.44;
    const tcRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.34, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.38 })
    );
    tcRim.position.y = 0.90;
    this.slipTrashLid3D = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.35, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.35 })
    );
    this.slipTrashLid3D.position.y = 0.97;
    this.slipTrashCan3D.add(tcBody, tcRim, this.slipTrashLid3D);
    this.slipTrashCan3D.visible = false;
    this.scene.add(this.slipTrashCan3D);

    // 3D Diegetic System Notification Hologram Panel (Gold / Crimson / Radiant Purple!)
    this._sysPanelCanvas = document.createElement("canvas");
    this._sysPanelCanvas.width = 1024;
    this._sysPanelCanvas.height = 576;
    this._sysPanelTex = new THREE.CanvasTexture(this._sysPanelCanvas);
    this._sysPanelTex.colorSpace = THREE.SRGBColorSpace;
    this._sysPanelLastKey = "";
    this.systemPanel3D = new THREE.Group();
    const spPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.91),
      new THREE.MeshBasicMaterial({ map: this._sysPanelTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    );
    spPlane.userData.noDepthFX = true;
    this._sysPanelLight = new THREE.PointLight(0xfacc15, 0.0, 6.5, 1.5);
    this._sysPanelLight.position.set(0, 0, 0.65);
    this.systemPanel3D.add(spPlane, this._sysPanelLight);
    this.systemPanel3D.visible = false;
    this.systemPanel3D.userData.noDepthFX = true;
    this.scene.add(this.systemPanel3D);

    this.curTime = 0;
  }

  _renderSystemPanel3D(panelData, t, u) {
    if (!panelData) return;
    const theme = panelData.theme || "gold";
    const key = `${theme}|${panelData.title || ""}|${panelData.body || ""}|${panelData.badge || ""}`;
    if (key !== this._sysPanelLastKey) {
      this._sysPanelLastKey = key;
      const ctx = this._sysPanelCanvas.getContext("2d");
      const W = 1024, H = 576;
      ctx.clearRect(0, 0, W, H);
      const pal = theme === "red"
        ? { bg: "rgba(42, 8, 16, 0.92)", border: "#ef4444", glow: "#f87171", badgeBg: "#dc2626", title: "#fca5a5", light: 0xef4444 }
        : theme === "purple"
          ? { bg: "rgba(32, 10, 56, 0.92)", border: "#a855f7", glow: "#d8b4fe", badgeBg: "#7e22ce", title: "#e9d5ff", light: 0xa855f7 }
          : { bg: "rgba(32, 24, 6, 0.92)", border: "#facc15", glow: "#fef08a", badgeBg: "#ca8a04", title: "#fde047", light: 0xfacc15 };
      ctx.save();
      ctx.shadowColor = pal.glow; ctx.shadowBlur = 28;
      ctx.fillStyle = pal.bg;
      roundRectPath(ctx, 28, 28, W - 56, H - 56, 36); ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = pal.border; ctx.stroke();
      ctx.shadowBlur = 0;

      // Top header bar
      ctx.fillStyle = pal.border;
      ctx.globalAlpha = 0.22;
      roundRectPath(ctx, 48, 48, W - 96, 86, 22); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.title;
      ctx.font = `900 38px ${FONT_STACK}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(panelData.title || "HỆ THỐNG", W / 2, 92);

      // Giant multiplier / status badge
      ctx.fillStyle = pal.badgeBg;
      roundRectPath(ctx, W / 2 - 220, 168, 440, 136, 28); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 68px ${FONT_STACK}`;
      ctx.fillText(panelData.badge || "×2", W / 2, 238);

      // Wrapped body copy
      ctx.fillStyle = "#f8fafc";
      ctx.font = `700 38px ${FONT_STACK}`;
      const lines = wrapLines(ctx, panelData.body || "", W - 150);
      lines.slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, W / 2, 372 + idx * 52);
      });
      ctx.restore();
      this._sysPanelTex.needsUpdate = true;
      this._sysPanelLight.color.setHex(pal.light);
    }
    const pop = (u < 0.16 ? lerp(0.72, 1.0, easeOutBack(u / 0.16)) : 1.0) * 0.78;
    this.systemPanel3D.scale.setScalar(pop);
    this._sysPanelLight.intensity = 1.6 + Math.sin(t * 6.0) * 0.35;
  }

  _buildStasisField() {
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.9 });
    const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    const shardEdgeGeo = new THREE.EdgesGeometry(shardGeo);

    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      const wire = new THREE.LineSegments(shardEdgeGeo, edgeMat);
      g.add(mesh, wire);
      const s = 0.65 + (i % 4) * 0.34;
      g.scale.set(s * 0.6, s * 1.65, s * 0.28);
      const px = (((i * 2.13) % 5.4) - 2.7);
      const py = 0.65 + ((i * 0.77) % 1.9);
      const pz = (((i * 1.41) % 2.8) - 1.2);
      g.position.set(px, py, pz);
      g.rotation.set(i * 0.9, i * 1.3, i * 0.6);
      g.userData = { baseRot: [i * 0.9, i * 1.3, i * 0.6], spin: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.5), noDepthFX: true };
      mesh.userData.noDepthFX = true;
      wire.userData.noDepthFX = true;
      this.stasisGroup.add(g);
      this.stasisShards.push(g);
    }

    // 6 Floating 3D Clockwork Gears / Mini Clocks
    const gearMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.85 });
    const ringGeo = new THREE.TorusGeometry(0.16, 0.025, 8, 20);
    const toothGeo = new THREE.BoxGeometry(0.05, 0.08, 0.025);
    for (let i = 0; i < 6; i++) {
      const gear = new THREE.Group();
      gear.add(new THREE.Mesh(ringGeo, gearMat));
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), gearMat);
      gear.add(inner);
      for (let t = 0; t < 8; t++) {
        const a = (t / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(toothGeo, gearMat);
        tooth.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0);
        tooth.rotation.z = a + Math.PI / 2;
        gear.add(tooth);
      }
      const gx = i % 2 === 0 ? -1.9 - (i % 3) * 0.35 : 1.7 + (i % 3) * 0.38;
      const gy = 0.95 + (i % 3) * 0.58;
      const gz = -0.8 + (i % 2) * 1.1;
      gear.position.set(gx, gy, gz);
      gear.scale.setScalar(0.85 + (i % 3) * 0.25);
      gear.userData = { baseZ: i * 0.55, spinDir: i % 2 === 0 ? 1 : -1, noDepthFX: true };
      this.stasisGroup.add(gear);
      this.stasisGears.push(gear);
    }

    // 6 Suspended Floating Paper Sheets with ink lines
    const pc = document.createElement("canvas");
    pc.width = 128; pc.height = 170;
    const pctx = pc.getContext("2d");
    pctx.fillStyle = "#f8fafc";
    pctx.fillRect(0, 0, 128, 170);
    pctx.strokeStyle = "#334155";
    pctx.lineWidth = 5;
    pctx.strokeRect(4, 4, 120, 162);
    pctx.fillStyle = "#64748b";
    for (let y = 26; y < 148; y += 18) pctx.fillRect(18, y, 92, 6);
    const paperTex = new THREE.CanvasTexture(pc);
    paperTex.colorSpace = THREE.SRGBColorSpace;
    const paperMat = new THREE.MeshBasicMaterial({ map: paperTex, side: THREE.DoubleSide });
    const paperGeo = new THREE.PlaneGeometry(0.24, 0.32, 4, 4);
    const ppos = paperGeo.attributes.position;
    for (let vi = 0; vi < ppos.count; vi++) {
      const px = ppos.getX(vi);
      ppos.setZ(vi, Math.sin(px * 12) * 0.025);
    }
    paperGeo.computeVertexNormals();
    for (let i = 0; i < 6; i++) {
      const sheet = new THREE.Mesh(paperGeo, paperMat);
      sheet.position.set(
        (((i * 1.97) % 4.6) - 2.3),
        0.78 + (i % 3) * 0.62,
        -1.35 + (i % 2) * 0.95
      );
      sheet.rotation.set(0.35 + i * 0.4, i * 0.8, 0.25 - i * 0.3);
      sheet.userData = { baseRot: [0.35 + i * 0.4, i * 0.8, 0.25 - i * 0.3], noDepthFX: true };
      this.stasisGroup.add(sheet);
      this.stasisPapers.push(sheet);
    }
  }

  async init(canvas, opts = {}) {
    this.stageCanvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = opts.width || canvas.width || 1280;
    this.height = opts.height || canvas.height || 720;
    canvas.width = this.width;
    canvas.height = this.height;

    this.glCanvas = document.createElement("canvas");
    this.glCanvas.width = this.width;
    this.glCanvas.height = this.height;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.glCanvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    // Controlled HDRI Studio IBL via RoomEnvironment (sculpts rounded bevels WITHOUT bleaching!)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = envTex;
      this.scene.environmentIntensity = 0.28;
      pmrem.dispose();
    } catch (e) {
      console.warn("RoomEnvironment IBL unavailable:", e);
    }

    this._buildComposer();
    await this.propFactory.init(opts.wasmUrl || "/vendor/sculta/sculta.wasm");
    await loadCustomExtensions();
  }

  async reloadExtensions() {
    const ext = await loadCustomExtensions();
    this.currentEnvKey = "";
    if (this.lastScriptText) {
      return await this.loadScript(this.lastScriptText);
    }
    return ext;
  }

  setBeatCameraOverride(beatId, camMode) {
    const key = String(beatId);
    if (!camMode || camMode === "auto") {
      delete this.beatCamOverrides[key];
    } else {
      this.beatCamOverrides[key] = String(camMode);
    }
    this.seek(this.curTime);
  }

  setAllCameraOverrides(mapObj) {
    this.beatCamOverrides = mapObj && typeof mapObj === "object" ? { ...mapObj } : {};
  }

  getBeatCameraOverrides() {
    return { ...this.beatCamOverrides };
  }

  _buildComposer() {
    try {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setSize(this.width, this.height);
      const renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(renderPass);

      // Selective cinematic bloom: ONLY true emissives (rune swords, lamps, fire) glow!
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(this.width, this.height),
        0.22, // strength
        0.42, // radius
        1.05  // threshold > 1.0 so bright walls/skin NEVER bloom!
      );
      this.composer.addPass(this.bloomPass);

      // Subtle focus-tracked Depth of Field (keeps faces sharp, softens distant skyline!)
      this.bokehPass = new BokehPass(this.scene, this.camera, {
        focus: 3.2,
        aperture: 0.000095,
        maxblur: 0.0052,
      });
      this.bokehPass.enabled = this.dofEnabled && this.styleMode === "roblox_cinema";

      // Custom depth+bokeh pass so alphaTest customDepthMaterial on 2.5D puppets writes TRUE cutout silhouettes
      // (default BokehPass overrideMaterial ignores customDepthMaterial and creates a solid rectangular DoF halo!)
      const bp = this.bokehPass;
      bp.render = (renderer, writeBuffer, readBuffer) => {
        const hidden = [];
        const savedMats = [];
        const oldOverride = this.scene.overrideMaterial;
        const oldClearColor = new THREE.Color();
        renderer.getClearColor(oldClearColor);
        const oldClearAlpha = renderer.getClearAlpha();
        const oldAutoClear = renderer.autoClear;
        const prevTarget = renderer.getRenderTarget();

        this.scene.traverse((obj) => {
          if (!obj.visible) return;
          if (obj.userData && obj.userData.noDepthFX) {
            obj.visible = false;
            hidden.push(obj);
            return;
          }
          if (obj.isMesh && obj.material) {
            savedMats.push([obj, obj.material]);
            obj.material = obj.customDepthMaterial || bp.materialDepth;
          }
        });

        try {
          this.scene.overrideMaterial = null;
          renderer.autoClear = false;
          renderer.setClearColor(0xffffff);
          renderer.setClearAlpha(1.0);
          renderer.setRenderTarget(bp.renderTargetDepth);
          renderer.clear();
          renderer.render(this.scene, this.camera);
        } finally {
          for (const [obj, mat] of savedMats) obj.material = mat;
          for (const obj of hidden) obj.visible = true;
          this.scene.overrideMaterial = oldOverride;
        }

        bp.uniforms["tColor"].value = readBuffer.texture;
        bp.uniforms["nearClip"].value = this.camera.near;
        bp.uniforms["farClip"].value = this.camera.far;
        if (bp.renderToScreen) {
          renderer.setRenderTarget(null);
          bp.fsQuad.render(renderer);
        } else {
          renderer.setRenderTarget(writeBuffer);
          renderer.clear();
          bp.fsQuad.render(renderer);
        }
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(oldClearColor, oldClearAlpha);
        renderer.autoClear = oldAutoClear;
      };

      this.composer.addPass(this.bokehPass);

      // TOI Screen-Space Contact AO (SSAO) + Warm Cozy Color Grading Pass (v9.0.0!)
      try {
        this._toiDepthTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
          minFilter: THREE.NearestFilter,
          magFilter: THREE.NearestFilter,
          stencilBuffer: false,
        });
        this._toiDepthTarget.depthTexture = new THREE.DepthTexture(this.width, this.height);
        this._toiDepthTarget.depthTexture.type = THREE.UnsignedIntType;
        this.toiSSAOPass = createToiSSAOAndGradePass(this._toiDepthTarget.depthTexture, this.width, this.height);
        this.toiSSAOPass.enabled = this._isToiMode();
        this.composer.addPass(this.toiSSAOPass);
      } catch (aoErr) {
        console.warn("ToiSSAOAndGradePass fallback:", aoErr);
        this.toiSSAOPass = null;
        this._toiDepthTarget = null;
      }

      const outputPass = new OutputPass();
      this.composer.addPass(outputPass);
    } catch (e) {
      console.warn("EffectComposer fallback to direct render:", e);
      this.composer = null;
      this.bloomPass = null;
      this.bokehPass = null;
    }
  }

  _isToiMode() {
    return this.styleMode === "stickman_25d" || this.styleMode === "paper_cut_25d" || this.styleMode === "clay_stopmo_25d";
  }

  _findPrimaryHeroName() {
    const roles = (this.parsed && this.parsed.roles) || {};
    const names = Object.keys(roles);
    for (const n of names) {
      const r = String(roles[n]?.roleType || "").toLowerCase();
      if (r.includes("nhan vat chinh") || r.includes("main hero") || r.includes("toc vang gai") || r.includes("co bap")) return n;
    }
    for (const n of names) {
      const kn = n.toLowerCase().trim();
      if (["bi", "leo", "nam", "minh", "hero", "main"].includes(kn)) return n;
    }
    return names[0] || "";
  }

  _isNonHumanRole(name) {
    const r = String(this.parsed?.roles?.[name]?.roleType || "").toLowerCase();
    const kn = String(name || "").toLowerCase().trim();
    return /cho|cun|dog|puppy|meo|cat|vit|duck|xe do|xe xanh|xe dua|red car|blue car|thuy quai|quai vat bien|kraken|thuyen|tau nho|boat/.test(`${kn} ${r}`);
  }

  _resolveSubShotCamera(ev, u, baseMode) {
    // Claude-skill continuous multi-camera rule: cut every 2.6s on longer narration/dialogue beats!
    if (this.beatCamOverrides[String(ev.id)] || ev.camOverride) return baseMode;
    if (!ev.dur || ev.dur <= 2.9) return baseMode;
    if (["closeup_panel", "closeup_finger", "park_tree_spy"].includes(baseMode)) return baseMode;
    if (["slip_trash", "bomb_countdown", "bomb_glass", "bomb_explode", "bomb_rewind", "throw_eraser", "eraser_freeze", "eraser_pass", "flowerpot_rescue", "bullet_freeze", "dad_swat_bullet", "robber_ko", "training_montage", "sys_panel_gold", "sys_panel_red", "stadium_self_trip_mud_ducks", "class_bow_90", "stadium_forehead_flick"].includes(ev.choreo || "")) return baseMode;
    if (["hanh_tinh", "hien_nha", "phong_gym", "duong_dua", "nha_tre"].includes(ev.location || "")) return baseMode;

    const seg = Math.floor((clamp(u, 0, 0.999) * ev.dur) / 2.6);
    if (seg <= 0) return baseMode;
    const hasTwo = (ev.cast && ev.cast.length >= 2);
    const cycle = hasTwo
      ? [baseMode, "ots_right", "closeup_emotion", "thirds_left", "low_angle_power", "ots_left"]
      : [baseMode, "closeup_emotion", "thirds_left", "low_angle_power", "high_angle_drama"];
    const picked = cycle[seg % cycle.length];
    return picked === baseMode ? (hasTwo ? "diagonal_two_shot" : "closeup_emotion") : picked;
  }

  _rebuildCharactersSync() {
    if (!this.parsed) return;
    const isToi = this._isToiMode();
    this.characters.forEach((c) => this.scene.remove(c.root));
    this.characters.clear();
    this.primaryHeroName = this._findPrimaryHeroName();

    const neededChars = new Set(Object.keys(this.parsed.roles || {}));
    for (const s of this.parsed.scenes || []) (s.cast || []).forEach((n) => neededChars.add(n));
    for (const cName of neededChars) {
      const roleMeta = (this.parsed.roles && this.parsed.roles[cName]) || {};
      const c = isToi
        ? createToiCharacter3D(cName, roleMeta.roleType || "", cName === this.primaryHeroName)
        : createCharacter3D(cName, roleMeta.roleType || "");
      c.setVisualStyle ? c.setVisualStyle(this.styleMode) : (c.setToonMode && c.setToonMode(this.styleMode === "roblox_toon"));
      c.root.visible = false;
      this.scene.add(c.root);
      this.characters.set(cName, c);
    }
    this._builtToiMode = isToi;
  }

  setStyleMode(mode) {
    // Unify legacy ricks_25d & toi_3d straight into the single TOI 2.5D Stickman material!
    if (mode === "ricks_25d" || mode === "toi_3d") mode = "stickman_25d";
    if (mode === "opus_soft3d" || mode === "roundhead_soft3d") mode = "roundhead_soft3d";
    if (mode === "roundhead_soft3d" || mode === "stickman_25d" || mode === "paper_cut_25d" || mode === "clay_stopmo_25d" || mode === "flat_2d_story" || mode === "roblox_toon" || mode === "roblox_pbr") this.styleMode = mode;
    else this.styleMode = "roblox_cinema";
    const toon = this.styleMode === "roblox_toon";
    const isToi = this._isToiMode();
    if (this.renderer) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = isToi ? 1.02 : 0.92;
    }
    if (this.toiSSAOPass) {
      this.toiSSAOPass.enabled = isToi;
    }
    if (this.parsed && isToi !== this._builtToiMode) {
      this._rebuildCharactersSync();
    } else {
      this.characters.forEach((c) => c.setVisualStyle ? c.setVisualStyle(this.styleMode) : (c.setToonMode && c.setToonMode(toon)));
    }
    if (this.envMeta && this.envMeta.extras) {
      this.envMeta.extras.forEach((e) => {
        e.root.visible = !isToi;
        e.setVisualStyle ? e.setVisualStyle(this.styleMode) : (e.setToonMode && e.setToonMode(toon));
      });
    }
    if (this.envGroup) {
      if (isToi) softenEnvironmentForToiPBR(this.envGroup);
      applyFreestyleToonEdges(this.envGroup, this.styleMode === "roblox_toon");
    }
    if (this.bokehPass) {
      this.bokehPass.enabled = this.dofEnabled && (this.styleMode === "roblox_cinema" || isToi);
    }
    if (this.bloomPass) {
      this.bloomPass.strength = isToi ? 0.14 : this.styleMode === "roblox_cinema" ? 0.22 : this.styleMode === "roblox_pbr" ? 0.14 : 0.06;
    }
    if (this.timeline) this.seek(this.curTime);
  }

  setSubtitleStyle(style) {
    this.subtitleStyle = (style === "classic" || style === "shorts_locked") ? style : "kinetic";
    if (this.timeline) this.seek(this.curTime);
  }

  setShowSubtitles(enabled) {
    this.showSubtitles = Boolean(enabled);
    if (this.timeline) this.seek(this.curTime);
  }

  setLanguage(lang, translationData = null) {
    this.lang = (String(lang || "vi").toLowerCase().slice(0, 2)) || "vi";
    this.translationData = this.lang === "vi" ? null : (translationData || this.translationData);
    this._applyTranslationToTimeline();
    this.currentEnvKey = "";
    if (this.timeline) this.seek(this.curTime);
  }

  _applyTranslationToTimeline() {
    if (!this.timeline) return;
    const trMap = new Map();
    if (this.translationData && Array.isArray(this.translationData.events)) {
      for (const te of this.translationData.events) trMap.set(te.id, te);
    }
    for (const ev of this.timeline.events) {
      const te = trMap.get(ev.id);
      if (te && this.lang !== "vi") {
        ev.displayText = te.text || ev.text;
        ev.displayMilestones = te.milestones || ev.milestones;
        ev.displayEndingParts = te.endingParts || ev.endingParts;
      } else {
        ev.displayText = ev.text;
        ev.displayMilestones = ev.milestones;
        ev.displayEndingParts = ev.endingParts;
      }
    }
  }

  setFormat(width, height) {
    this.width = width;
    this.height = height;
    if (this.stageCanvas) { this.stageCanvas.width = width; this.stageCanvas.height = height; }
    if (this.glCanvas) { this.glCanvas.width = width; this.glCanvas.height = height; }
    if (this.renderer) this.renderer.setSize(width, height, false);
    if (this.composer) this.composer.setSize(width, height);
    if (this.bloomPass) this.bloomPass.setSize(width, height);
    if (this._toiDepthTarget) this._toiDepthTarget.setSize(width, height);
    if (this.toiSSAOPass && this.toiSSAOPass.uniforms.uResolution) {
      this.toiSSAOPass.uniforms.uResolution.value.set(width, height);
    }
    if (this.rhAdapter && this.rhAdapter.stage) {
      this.rhAdapter.resize(width, height);
    }
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.timeline) this.seek(this.curTime);
  }

  async _ensureProp(key) {
    if (this.props.has(key)) return this.props.get(key);
    const customCode = (this.parsed && this.parsed.customModels && this.parsed.customModels[key]) || "";
    const obj = await this.propFactory.getProp(key, customCode);
    obj.visible = false;
    this.scene.add(obj);
    this.props.set(key, obj);
    return obj;
  }

  async _ensureCharacter(name) {
    const roleMeta = (this.parsed && this.parsed.roles && this.parsed.roles[name]) || {};
    const isToi = this._isToiMode();
    if (this.characters.has(name) && this._builtToiMode === isToi) {
      const existing = this.characters.get(name);
      existing.setVisualStyle ? existing.setVisualStyle(this.styleMode) : (existing.setToonMode && existing.setToonMode(this.styleMode === "roblox_toon"));
      return existing;
    }
    const c = isToi
      ? createToiCharacter3D(name, roleMeta.roleType || "", name === this.primaryHeroName)
      : createCharacter3D(name, roleMeta.roleType || "");
    c.setVisualStyle ? c.setVisualStyle(this.styleMode) : (c.setToonMode && c.setToonMode(this.styleMode === "roblox_toon"));
    c.root.visible = false;
    this.scene.add(c.root);
    this.characters.set(name, c);
    return c;
  }

  async loadScript(scriptText, durationsSec = null, lipSyncEnvelopes = null) {
    this.lastScriptText = scriptText;
    this.parsed = parseScript(scriptText);
    this.timeline = buildTimeline(this.parsed, durationsSec, lipSyncEnvelopes);
    this._applyTranslationToTimeline();

    // Reset cached characters when switching completely different cast/roles
    this.characters.forEach((c) => this.scene.remove(c.root));
    this.characters.clear();
    this.primaryHeroName = this._findPrimaryHeroName();
    this._builtToiMode = this._isToiMode();
    if (this.rhAdapter) this.rhAdapter.ensureRoles(this.parsed, this.primaryHeroName);

    const neededChars = new Set(Object.keys(this.parsed.roles || {}));
    for (const s of this.parsed.scenes || []) (s.cast || []).forEach((n) => neededChars.add(n));
    for (const cName of neededChars) await this._ensureCharacter(cName);

    const neededProps = new Set(this.propFactory.getRecipeList().map((r) => r.key));
    for (const b of this.parsed.beats) {
      if (b.prop && b.prop.key && !TABLETOP_PROPS_25D.has(b.prop.key)) neededProps.add(b.prop.key);
    }
    for (const k of Object.keys(this.parsed.customModels || {})) neededProps.add(k);
    for (const pKey of neededProps) await this._ensureProp(pKey);

    this.curTime = 0;
    this.seek(0);
    return this.getTimelineSummary();
  }

  _switchEnvironment(location, timeOfDay) {
    const key = `${location}::${timeOfDay}::${this.lang}`;
    if (key === this.currentEnvKey && this.envGroup) return;
    if (this.envGroup) this.scene.remove(this.envGroup);
    this.envMeta = buildEnvironment3D(location, timeOfDay, this.lang);
    this.envGroup = this.envMeta.root;
    if (this.envMeta.extras) {
      this.envMeta.extras.forEach((e) => {
        e.root.visible = !this._isToiMode();
        e.setVisualStyle ? e.setVisualStyle(this.styleMode) : (e.setToonMode && e.setToonMode(this.styleMode === "roblox_toon"));
      });
    }
    this.scene.add(this.envGroup);
    if (this._isToiMode()) softenEnvironmentForToiPBR(this.envGroup);
    applyFreestyleToonEdges(this.envGroup, this.styleMode === "roblox_toon");
    this.currentEnvKey = key;
    this.scene.background = new THREE.Color(this.envMeta.skyColor);
    const kitFog = this.envMeta.fog;
    if (kitFog && kitFog.color != null) {
      this.scene.fog = new THREE.FogExp2(kitFog.color, kitFog.density || 0.016);
    } else if (location === "hanh_tinh") {
      this.scene.fog = null;
      this.hemiLight.intensity = 0.55;
      this.dirLight.intensity = 1.65;
      this.dirLight.color.setHex(0xdbeafe);
      this.rimLight.color.setHex(0x38bdf8);
      this.rimLight.intensity = 1.35;
    } else if (timeOfDay === "toi") {
      this.scene.fog = null;
      this.hemiLight.intensity = 0.52;
      this.dirLight.intensity = 1.05;
      this.dirLight.color.setHex(0xdbeafe);
      this.rimLight.color.setHex(0xfde68a);
      this.rimLight.intensity = 0.85;
    } else if (timeOfDay === "hoang_hon") {
      this.scene.fog = new THREE.Fog(0xf7a568, 16, 48);
      this.hemiLight.intensity = 0.56;
      this.dirLight.intensity = 1.62;
      this.dirLight.color.setHex(0xffa95c);
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.72;
    } else if (timeOfDay === "chieu") {
      this.scene.fog = location === "thanh_pho_co" ? new THREE.Fog(0xefd0a8, 18, 56) : null;
      this.hemiLight.intensity = 0.58;
      this.dirLight.intensity = 1.55;
      this.dirLight.color.setHex(0xffd2a1);
      this.rimLight.color.setHex(0x7cc4ff);
      this.rimLight.intensity = 0.65;
    } else {
      this.scene.fog = location === "thanh_pho_co" ? new THREE.Fog(0xe8eef5, 18, 58) : null;
      this.hemiLight.intensity = 0.62;
      this.dirLight.intensity = 1.62;
      this.dirLight.color.setHex(0xfff1d6);
      this.rimLight.color.setHex(0x7cc4ff);
      this.rimLight.intensity = 0.62;
    }
  }

  _findEvent(t) {
    const evs = this.timeline.events;
    if (!evs.length) return { ev: null, idx: -1, u: 0 };
    const tc = clamp(t, 0, Math.max(0, this.timeline.totalDuration - 0.001));
    for (let i = 0; i < evs.length; i++) {
      if (tc >= evs[i].t0 && tc < evs[i].t1) {
        return { ev: evs[i], idx: i, u: clamp((tc - evs[i].t0) / Math.max(0.01, evs[i].dur)) };
      }
    }
    const last = evs[evs.length - 1];
    return { ev: last, idx: evs.length - 1, u: 1 };
  }

  _sampleLipSync(ev, u) {
    if (!ev || ev.type !== "dialogue") return { open: 0, width: 1.0, viseme: "closed" };
    const text = ev.displayText || ev.text;
    if (ev.lipSync && ev.lipSync.length > 0) {
      const idx = Math.min(ev.lipSync.length - 1, Math.floor(u * ev.lipSync.length));
      const frame = ev.lipSync[idx];
      if (Array.isArray(frame)) {
        const rms = clamp(frame[0], 0, 1);
        const vName = VISEME_NAMES[frame[1]] || (rms > 0.12 ? "aa" : "closed");
        const finV = ev.emotion === "gian" && rms > 0.55 ? "shout" : vName;
        return estimatePhonemeMouth(text, u, rms, finV);
      }
      const rms = clamp(Number(frame) || 0, 0, 1);
      return estimatePhonemeMouth(text, u, rms, rms > 0.15 ? (ev.emotion === "gian" ? "shout" : "aa") : "closed");
    }
    return textToViseme(text, u, ev.emotion);
  }

  _computeBeatState(ev, u, t) {
    const isFrozen = ev.timeMode === "freeze";
    const isRewind = ev.timeMode === "rewind";
    const lip = this._sampleLipSync(ev, u);
    const lipFor = (who) => (ev.type === "dialogue" && ev.speaker === who ? lip : { open: 0, width: 1.0, viseme: "closed" });
    const hasChar = (n) => this.characters.has(n);
    const groundY = (this.envMeta && this.envMeta.terraceY) || 0;

    const chars = new Map();
    const props = [];
    let camPos = new THREE.Vector3(0, 1.32 + groundY, 3.2);
    let camLook = new THREE.Vector3(0, 1.18 + groundY, -0.4);
    let camRoll = 0;
    let camFov = 35;
    let camTag = "normal";
    let thoughtAnchorName = "";
    let showGlass = false;
    let bombClock = "";
    let particleProg = -1;
    let debrisProg = -1;
    let showSpeedLines = false;
    let slipTrash = null;

    const addChar = (name, x, y, z, rotY, poseOpts) => {
      if (!hasChar(name)) return;
      chars.set(name, { x, y: y + groundY, z, rotY, poseOpts: { t, u, ...poseOpts } });
    };
    const addProp = (key, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
      if (!this.props.has(key)) return;
      props.push({ key, x, y: y + groundY, z, rx, ry, rz, s });
    };

    const ch = ev.choreo || "";

    // COSMIC PLANET ESTABLISHING SHOT (Screenshot 1!)
    if (ev.location === "hanh_tinh") {
      const isPortrait = this.height > this.width;
      camPos.set(Math.sin(t * 0.25) * 0.65, 2.25, isPortrait ? 10.6 : 8.4);
      camLook.set(0.05, 1.65, -1.35);
      camFov = isPortrait ? 52 : 44;
      camTag = "cosmic";
      if (this.envMeta && this.envMeta.planet) {
        this.envMeta.planet.rotation.y = 0.55 + t * 0.04;
      }
      if (this.envMeta && this.envMeta.sword) {
        this.envMeta.sword.position.y = 1.35 + Math.sin(t * 1.4) * 0.05;
      }
      return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName, showGlass, bombClock, particleProg, debrisProg, showSpeedLines };
    }

    // --- v8.0.0 NaruTOI "Sức mạnh ×2 mỗi khi bị coi thường" Grounded 3D Action Director ---
    if (ch && /^(pe_|class_|bedroom_|gate_|living_|park_|hallway_|stadium_|sys_panel_)/.test(ch)) {
      const mud = Boolean(ev.mudFace);
      const duck = Boolean(ev.duckBoxers);
      const aura = Boolean(ev.goldenAura);
      const biBase = { mudFace: mud, duckBoxers: duck, goldenAura: aura };
      const isPortrait = this.height > this.width;
      const dMul = isPortrait ? 1.24 : 1.0;

      const biSpeak = (ev.type === "dialogue" && ev.speaker === "Bi") ? lip : { open: 0, viseme: "closed" };
      const spkLip = (nm) => (ev.type === "dialogue" && ev.speaker === nm) ? lip : { open: 0, viseme: "closed" };
      const spkEmo = (nm, def = "binh_thuong") => (ev.type === "dialogue" && ev.speaker === nm) ? (ev.emotion || def) : def;

      if (ch === "pe_exhausted_jog" || ch === "pe_pushup_collapse" || ch === "pe_mock_laugh" || ch === "pe_ground_sink" || ch === "pe_supersonic_sprint" || ch === "sys_panel_gold") {
        const bx = ch === "pe_exhausted_jog" ? lerp(-2.6, -0.5, u) : ch === "pe_supersonic_sprint" ? lerp(-1.8, 3.6, easeOutCubic(u)) : -0.35;
        const bPose = ch === "pe_pushup_collapse" ? "pushup_collapse" : ch === "pe_ground_sink" ? "ground_press" : ch === "pe_supersonic_sprint" ? "sprint_arrow" : ch === "pe_mock_laugh" ? "kneel_pant" : "jog_heavy";
        addChar("Bi", bx, 0, 0.35, 0.85, { pose: bPose, emotion: ch === "pe_supersonic_sprint" ? "ngac_nhien" : spkEmo("Bi", "lo"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        addChar("Hùng", 1.65, 0, 0.25, -0.9, { pose: ch === "pe_mock_laugh" ? "laugh" : ch === "pe_supersonic_sprint" ? "surprised_back" : "cross_arms", emotion: ch === "pe_mock_laugh" ? "haha" : ch === "pe_supersonic_sprint" ? "soc" : "khinh", mouthOpen: spkLip("Hùng").open, viseme: spkLip("Hùng").viseme });
        addChar("Thầy", -2.85, 0, -0.55, 0.65, { pose: ch === "pe_supersonic_sprint" ? "surprised_back" : "point", emotion: spkEmo("Thầy", ch === "pe_supersonic_sprint" ? "soc" : "lanh"), mouthOpen: spkLip("Thầy").open, viseme: spkLip("Thầy").viseme });
        if (ch === "pe_supersonic_sprint") {
          camPos.set(lerp(-1.2, 2.2, u), 1.28, 4.9 * dMul); camLook.set(bx * 0.6, 1.05, 0.35); showSpeedLines = true;
        } else if (ch === "pe_ground_sink" || ch === "pe_pushup_collapse") {
          camPos.set(-1.1, 0.82, 3.0 * dMul); camLook.set(-0.35, 0.55, 0.35); camFov = 36;
        } else if (ch === "sys_panel_gold" || ev.sysPanel) {
          camPos.set(0.05, 1.48, 3.85 * dMul); camLook.set(0.05, 1.32, 0.35); camFov = 38; camTag = "closeup_panel";
        } else {
          camPos.set(0.2 + (ev.id % 2 === 0 ? -0.9 : 0.8), 1.48, 5.2 * dMul); camLook.set(0.2, 1.08, 0.15);
        }
      } else if (ch === "gate_fake_trip" || ch === "gate_walk") {
        const bx = ch === "gate_fake_trip" ? lerp(-5.2, -3.6, easeOutCubic(Math.min(1, u * 1.4))) : lerp(-5.8, -3.8, u);
        addChar("Bi", bx, 0, 0.35, 0.85, { pose: ch === "gate_fake_trip" ? "fall" : "walk", emotion: spkEmo("Bi", ch === "gate_fake_trip" ? "cuoi" : "binh_thuong"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        addChar("Hùng", -2.15, 0, 0.22, -0.9, { pose: ch === "gate_fake_trip" ? "laugh" : "cross_arms", emotion: ch === "gate_fake_trip" ? "haha" : "khinh", mouthOpen: spkLip("Hùng").open, viseme: spkLip("Hùng").viseme });
        addChar("Linh", -5.9, 0, -0.25, 0.65, { pose: "idle", emotion: spkEmo("Linh", "lo"), mouthOpen: spkLip("Linh").open, viseme: spkLip("Linh").viseme });
        camPos.set(-3.9, 1.45, 4.8 * dMul); camLook.set(-4.1, 0.98, -0.6); camFov = 46;
      } else if (ch === "class_math_board") {
        addChar("Bi", -0.35, 0, -2.55, 0.35, { pose: "write_board", emotion: spkEmo("Bi", "cuoi"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        addChar("Thầy", -2.15, 0, -2.15, 0.9, { pose: "point", emotion: spkEmo("Thầy", "ngac_nhien"), mouthOpen: spkLip("Thầy").open, viseme: spkLip("Thầy").viseme });
        addChar("Linh", 1.55, 0, 1.52, -0.75, { pose: "idle", emotion: spkEmo("Linh", "lo"), mouthOpen: spkLip("Linh").open, viseme: spkLip("Linh").viseme });
        camPos.set(0.35, 1.58, 3.45 * dMul); camLook.set(-0.25, 1.98, -3.8); camFov = 46;
      } else if (ch === "class_desk_slam" || ch === "class_snap_pencil" || ch === "class_noon_sit") {
        // Grounded @engine/kit classroom Z-layering: Bi sits behind center front desk [0, 0.6]!
        addChar("Bi", 0.0, 0, 0.12, 0.42, { pose: ch === "class_snap_pencil" ? "snap_pencil" : "sit", emotion: spkEmo("Bi", ch === "class_snap_pencil" ? "ngac_nhien" : "binh_thuong"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        addChar("Hùng", 0.86, 0, 0.58, -0.88, { pose: ch === "class_desk_slam" ? "desk_slam" : "point", emotion: spkEmo("Hùng", "khinh"), mouthOpen: spkLip("Hùng").open, viseme: spkLip("Hùng").viseme });
        addChar("Linh", 2.05, 0, 0.18, -0.82, { pose: "idle", emotion: spkEmo("Linh", "lo"), mouthOpen: spkLip("Linh").open, viseme: spkLip("Linh").viseme });
        camPos.set(ch === "class_snap_pencil" ? 0.22 : 1.05, 1.44, 3.85 * dMul); camLook.set(0.35, 1.02, 0.35);
      } else if (ch === "class_transfer_intro" || ch === "class_transfer_glare" || ch === "class_bow_90" || ch === "sys_panel_red") {
        addChar("Bi", 0.0, 0, 0.12, 0.72, { pose: ch === "sys_panel_red" ? "flinch_back" : "idle", emotion: spkEmo("Bi", ch === "sys_panel_red" ? "soc" : "lo"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        addChar("Long", ch === "class_bow_90" ? 1.05 : 1.18, 0, 0.55, -0.92, { pose: ch === "class_bow_90" ? "bow_90" : "cross_arms", emotion: spkEmo("Long", "lanh"), mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
        addChar("Thầy", -2.25, 0, 0.12, 0.72, { pose: ch === "class_transfer_intro" ? "point" : "idle", emotion: spkEmo("Thầy", "cuoi"), mouthOpen: spkLip("Thầy").open, viseme: spkLip("Thầy").viseme });
        if (ch === "sys_panel_red") {
          camPos.set(0.15, 1.48, 3.95 * dMul); camLook.set(0.25, 1.28, 0.25); camFov = 42; camTag = "closeup_panel";
        } else {
          camPos.set(0.45, 1.46, 4.35 * dMul); camLook.set(0.25, 1.08, 0.25); camFov = 42;
        }
      } else if (ch === "bedroom_calc_desk" || ch === "bedroom_desk_split" || ch === "bedroom_desk_tape") {
        addChar("Bi", 2.25, 0, -1.65, 0.65, { pose: ch === "bedroom_desk_split" ? "desk_slam" : "sit", emotion: spkEmo("Bi", ch === "bedroom_desk_split" ? "soc" : "nghi"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        camPos.set(0.95, 1.52, 1.85 * dMul); camLook.set(2.95, 0.95, -2.5);
      } else if (ch === "bedroom_rest_bed" || ch === "bedroom_midnight_purple") {
        addChar("Bi", -1.45, 0, -0.85, 0.35, { pose: ch === "bedroom_midnight_purple" ? "hero_rise" : "sit", emotion: spkEmo("Bi", ch === "bedroom_midnight_purple" ? "soc" : "cuoi"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        camPos.set(-0.75, 1.48, 3.45 * dMul); camLook.set(-1.02, 1.32, -0.85); camFov = 42;
        if (ev.sysPanel) camTag = "closeup_panel";
      } else if (ch === "living_jar_handover" || ch === "living_jar_shatter" || ch === "living_door_rip") {
        addChar("Bi", -0.35, 0, 0.35, 0.45, { pose: ch === "living_jar_shatter" ? "crush_jar" : ch === "living_door_rip" ? "flinch_back" : "idle", emotion: spkEmo("Bi", ch === "living_jar_shatter" || ch === "living_door_rip" ? "hoang" : "binh_thuong"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        addChar("Mẹ", 0.95, 0, 0.22, -0.85, { pose: ch === "living_jar_shatter" ? "surprised_back" : "give_item", emotion: spkEmo("Mẹ", ch === "living_jar_shatter" ? "soc" : "cuoi"), mouthOpen: spkLip("Mẹ").open, viseme: spkLip("Mẹ").viseme });
        addChar("Bố", -1.95, 0, 0.15, 0.78, { pose: ch === "living_door_rip" ? "surprised_back" : "idle", emotion: spkEmo("Bố", ch === "living_door_rip" ? "soc" : "binh_thuong"), mouthOpen: spkLip("Bố").open, viseme: spkLip("Bố").viseme });
        camPos.set(-0.6, 1.45, 4.45 * dMul); camLook.set(-0.35, 1.05, 0.05);
      } else if (ch === "park_super_jump" || ch === "park_air_punch" || ch === "park_leaf_control" || ch === "park_tree_spy") {
        const jumpY = ch === "park_super_jump" ? Math.sin(u * Math.PI) * 4.8 : 0;
        addChar("Bi", -0.45, jumpY, 0.25, 0.5, { pose: ch === "park_air_punch" ? "punch" : ch === "park_super_jump" ? "celebrate" : "idle", emotion: spkEmo("Bi", "cuoi"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        if (ch === "park_tree_spy") {
          const spPos = (this.envMeta && this.envMeta.spyPerch) || new THREE.Vector3(2.45, 3.55, -3.7);
          addChar("Long", spPos.x - 0.55, spPos.y, spPos.z + 1.15, -0.7, { pose: "use_phone", emotion: "khinh" });
          camPos.set(0.45, 2.95, 5.8 * dMul); camLook.set(spPos.x - 0.35, spPos.y + 0.85, spPos.z + 0.6); camFov = 46; camTag = "park_tree_spy";
        } else if (ch === "park_super_jump") {
          camPos.set(1.2, 1.65 + jumpY * 0.55, 6.2 * dMul); camLook.set(-0.45, 1.35 + jumpY * 0.72, 0.25);
        } else {
          camPos.set(0.85, 1.38, 4.8 * dMul); camLook.set(-0.25, 1.15, 0.25);
        }
      } else if (ch === "hallway_pull_confront" || ch === "hallway_show_phone" || ch === "hallway_walk_out") {
        addChar("Bi", -0.85, 0, -1.15, 0.88, { pose: ev.sysPanel ? "flinch_back" : "idle", emotion: spkEmo("Bi", "gian"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
        const lx = ch === "hallway_walk_out" ? lerp(0.65, 3.6, u) : 0.75;
        addChar("Long", lx, 0, -1.15, ch === "hallway_walk_out" ? 1.4 : -0.88, { pose: ch === "hallway_show_phone" ? "use_phone" : ch === "hallway_walk_out" ? "walk_out" : "cross_arms", emotion: spkEmo("Long", "khinh"), mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
        camPos.set(-0.1, 1.40, 2.65 * dMul); camLook.set(0.0, 1.18, -1.15);
      } else if (ch.startsWith("stadium_")) {
        // Massive 1,000-student High-School Stadium Showdown!
        if (ch === "stadium_mic_intro" || ch === "stadium_led_video" || ch === "stadium_crowd_praise_drain") {
          addChar("Bi", -1.25, 0, 0.35, 0.75, { pose: ch === "stadium_crowd_praise_drain" ? "kneel_pant" : "idle", emotion: spkEmo("Bi", ch === "stadium_crowd_praise_drain" ? "hoang" : "lo"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Long", 1.15, 0, 0.25, -0.78, { pose: ch === "stadium_led_video" ? "snap_fingers" : "hold_mic", emotion: spkEmo("Long", "cuoi"), mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
          camPos.set(0.0, ch === "stadium_led_video" ? 2.15 : 1.72, 6.2 * dMul);
          camLook.set(0.0, ch === "stadium_led_video" ? 2.85 : 1.35, -1.2);
          camFov = ch === "stadium_led_video" ? 48 : 40;
        } else if (ch === "stadium_crater_dodge") {
          addChar("Bi", lerp(-0.4, -2.1, u), 0, 0.45, 0.85, { pose: "dodge_roll", emotion: "hoang", ...biBase });
          addChar("Long", lerp(1.8, 0.1, easeOutCubic(u)), 0, 0.28, -0.95, { pose: "punch", emotion: "gian", mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
          showSpeedLines = true; debrisProg = easeOutCubic(u);
          camPos.set(0.1, 1.55, 5.4 * dMul); camLook.set(-0.35, 1.05, 0.35);
        } else if (ch === "stadium_sweep_tumble") {
          addChar("Bi", lerp(-0.6, -2.8, easeOutCubic(u)), 0, 0.35, 0.8, { pose: "fall", emotion: spkEmo("Bi", "lo"), ...biBase });
          addChar("Long", 0.95, 0, 0.25, -0.95, { pose: "sweep_kick", emotion: "gian" });
          showSpeedLines = true;
          camPos.set(-0.4, 1.48, 5.6 * dMul); camLook.set(-0.6, 1.0, 0.35);
        } else if (ch === "stadium_kungfu_pose") {
          addChar("Bi", -0.9, 0, 0.35, 0.72, { pose: "kungfu_pose", emotion: spkEmo("Bi", "cuoi"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Long", 1.85, 0, 0.25, -0.85, { pose: "idle", emotion: "ngac_nhien" });
          camPos.set(-0.2, 1.12, 4.4 * dMul); camLook.set(-0.5, 1.18, 0.35);
        } else if (ch === "stadium_self_trip_mud_ducks") {
          const bx = lerp(-0.85, 0.35, easeOutCubic(Math.min(1, u * 1.15)));
          const bp = u < 0.48 ? "faceplant_mud" : "idle";
          addChar("Bi", bx, 0, 0.45, 0.45, { pose: bp, emotion: u < 0.48 ? "lo" : "hoang", ...biBase });
          addChar("Hùng", -1.95, 0, -0.15, 0.78, { pose: "laugh", emotion: "haha", mouthOpen: spkLip("Hùng").open, viseme: spkLip("Hùng").viseme });
          camPos.set(-0.25, 1.38, 5.6 * dMul); camLook.set(-0.1, 0.95, 0.4); camFov = 44;
        } else if (ch === "stadium_crowd_mock_overload" || ch === "stadium_golden_awakening") {
          addChar("Bi", 0.0, 0, 0.45, 0.15, { pose: ch === "stadium_golden_awakening" ? "hero_rise" : "kneel_pant", emotion: ch === "stadium_golden_awakening" ? "nua" : "cuoi", mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Long", 2.15, 0, 0.25, -0.95, { pose: "flinch_back", emotion: "hoang", mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
          if (ch === "stadium_golden_awakening") { particleProg = easeOutCubic(u); showSpeedLines = true; }
          camPos.set(0.0, ch === "stadium_golden_awakening" ? 0.96 : 1.48, 4.6 * dMul); camLook.set(0.0, 1.25, 0.4);
          if (ev.sysPanel) camTag = "closeup_panel";
        } else if (ch === "stadium_one_finger_block") {
          // Exact world-space horizontal fist-meets-index-finger climax!
          addChar("Bi", -0.44, 0, 0.35, 1.28, { pose: "one_finger_block", emotion: spkEmo("Bi", "nua"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Long", 0.58, 0, 0.35, -1.28, { pose: "punch", emotion: "soc", mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
          showSpeedLines = true;
          debrisProg = easeOutCubic(u);
          if (ev.prop && ev.prop.key === "ngon_tay") {
            camPos.set(0.08, 1.05, 2.55 * dMul); camLook.set(0.08, 1.02, 0.35); camFov = 34; camTag = "closeup_finger";
          } else {
            camPos.set(0.08, 1.15, 4.2 * dMul); camLook.set(0.08, 1.08, 0.35);
          }
        } else if (ch === "stadium_forehead_flick") {
          addChar("Bi", -0.58, 0, 0.35, 1.15, { pose: "forehead_flick", emotion: "cuoi", ...biBase });
          addChar("Long", 0.88, 0, 0.35, -1.15, { pose: u > 0.38 ? "ko_flat" : "idle", emotion: "soc" });
          camPos.set(0.15, 1.25, 4.1 * dMul); camLook.set(0.15, 1.02, 0.35);
        } else if (ch === "stadium_fake_bellyache") {
          addChar("Bi", -0.45, 0, 0.45, 0.45, { pose: "fake_belly_roll", emotion: "khoc", mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Long", 1.55, 0, 0.25, -1.2, { pose: "ko_flat", emotion: "ngu" });
          camPos.set(0.0, 1.48, 4.6 * dMul); camLook.set(0.1, 0.72, 0.35);
        } else if (ch === "stadium_linh_kneel") {
          addChar("Bi", -0.45, 0, 0.45, 0.65, { pose: "sit_floor", emotion: spkEmo("Bi", "ngai"), mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Linh", 0.62, 0, 0.45, -0.82, { pose: "kneel_smile", emotion: spkEmo("Linh", "cuoi"), mouthOpen: spkLip("Linh").open, viseme: spkLip("Linh").viseme });
          camPos.set(0.08, 1.08, 3.35 * dMul); camLook.set(0.08, 0.78, 0.45);
        } else {
          // stadium_god_walk
          addChar("Bi", lerp(-1.8, -0.55, u), 0, 0.35, 1.05, { pose: "walk", emotion: "nua", mouthOpen: biSpeak.open, viseme: biSpeak.viseme, ...biBase });
          addChar("Long", 1.15, 0, 0.32, -1.05, { pose: "flinch_back", emotion: "hoang", mouthOpen: spkLip("Long").open, viseme: spkLip("Long").viseme });
          camPos.set(0.0, 1.08, 4.35 * dMul); camLook.set(0.25, 1.18, 0.35);
        }
      }

      // Apply continuous Claude-skill sub-shot cuts on non-macro beats!
      const subCam = this._resolveSubShotCamera(ev, u, camTag);
      if (subCam !== camTag && ev.dur > 2.9 && !["closeup_panel", "closeup_finger", "park_tree_spy"].includes(camTag)) {
        const focusC = chars.get(ev.speaker) || chars.get("Bi") || chars.values().next().value;
        if (focusC) {
          if (subCam === "ots_right") { camPos.set(focusC.x + 1.15, focusC.y + 1.38, focusC.z + 2.8 * dMul); camLook.set(focusC.x, focusC.y + 1.12, focusC.z); camFov = 34; }
          else if (subCam === "ots_left") { camPos.set(focusC.x - 1.15, focusC.y + 1.38, focusC.z + 2.8 * dMul); camLook.set(focusC.x, focusC.y + 1.12, focusC.z); camFov = 34; }
          else if (subCam === "closeup_emotion") { camPos.set(focusC.x + 0.35, focusC.y + 1.24, focusC.z + 2.45 * dMul); camLook.set(focusC.x, focusC.y + 1.16, focusC.z); camFov = 32; }
          else if (subCam === "low_angle_power") { camPos.set(focusC.x - 0.6, focusC.y + 0.72, focusC.z + 3.0 * dMul); camLook.set(focusC.x, focusC.y + 1.28, focusC.z); camRoll = -0.025; }
          camTag = subCam;
        }
      }
      return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName: ev.type === "thought" ? ev.speaker : "", showGlass, bombClock, particleProg, debrisProg, showSpeedLines, slipTrash };
    }

    if (ch === "training_montage" && hasChar("Bi") && ev.location === "phong_ngu") {
      if (u < 0.34) {
        addChar("Bi", -0.1, 0, 0.45, 0.25, { pose: "swim_practice", emotion: "lo" });
        camPos.set(0.55, 2.0, 4.1); camLook.set(-0.1, 1.25, 0.45);
      } else if (u < 0.67) {
        const bp = (u - 0.34) / 0.33;
        addChar("Bi", 0.0, 0, 0.45, 0.32, { pose: "blow_balloon", emotion: "lo", viseme: "puff" });
        addProp("bong_bay", 0.22, 1.36, 0.88, 0, 0, 0, 0.45 + bp * 1.35);
        camPos.set(0.55, 1.72, 2.85); camLook.set(0.05, 1.40, 0.55);
      } else {
        addChar("Bi", 0.2, 0, 0.28, 0.0, { pose: "dunk_face", emotion: "lo", viseme: "puff" });
        camPos.set(1.65, 1.75, 2.55); camLook.set(0.2, 0.92, 0.82);
      }
    } else if ((ch === "throw_eraser" || ch === "eraser_freeze" || ch === "eraser_pass") && hasChar("Bi") && hasChar("Hùng")) {
      addChar("Bi", -1.35, 0, 0.55, 0.85, {
        pose: ch === "throw_eraser" ? "sit" : isFrozen ? "hold_breath" : "sit",
        emotion: isFrozen || ch === "eraser_pass" ? "ngac_nhien" : "binh_thuong",
        viseme: isFrozen ? "puff" : "closed",
      });
      const hLip = lipFor("Hùng");
      addChar("Hùng", 1.72, 0, 0.35, -1.12, {
        pose: ch === "throw_eraser" ? "throw" : isFrozen ? "punch" : "hands_on_hips",
        emotion: "gian", frozen: isFrozen, mouthOpen: hLip.open, viseme: hLip.viseme,
      });
      if (ch === "throw_eraser") {
        const ex = lerp(1.5, -0.78, easeOutCubic(u));
        const ey = lerp(1.42, 1.40, u) + Math.sin(u * Math.PI) * 0.32;
        addProp("cuc_tay", ex, ey, 0.52, u * 5, u * 8, u * 4, 1.8);
        camPos.set(0.2, 1.92, 4.9); camLook.set(0.15, 1.34, 0.45);
        showSpeedLines = u > 0.35 && u < 0.82;
      } else if (ch === "eraser_freeze") {
        addProp("cuc_tay", -0.05, 1.46, 0.72, 0.18, 0.45, -0.15, 1.42);
        camPos.set(0.15, 1.62, 3.95); camLook.set(0.05, 1.38, 0.45);
        camTag = "closeup";
      } else {
        addProp("cuc_tay", lerp(-0.76, -3.2, easeOutCubic(u)), 1.45, 0.52, u * 9, u * 11, u * 6, 1.85);
        camPos.set(-1.25, 1.75, 3.65); camLook.set(-1.35, 1.35, 0.52);
        showSpeedLines = true;
      }
      if (ev.type === "thought" && ev.speaker === "Bi") thoughtAnchorName = "Bi";
    } else if (ch === "exam_walk" && hasChar("Bi")) {
      addChar("Bi", lerp(-2.2, 2.0, Math.sin(u * Math.PI * 0.85)), 0, lerp(0.85, -1.0, u), 0.9, { pose: "walk", emotion: "cuoi" });
      addProp("bai_thi", 0, 0.83, -1.6, -Math.PI / 2, 0, 0.12, 1.45);
      camPos.set(2.9, 2.55, 4.4); camLook.set(0, 1.18, -0.7);
    } else if (ch === "slip_trash") {
      // Full physical 3-meter greased-floor slip & head-first crash into a stationary trash can!
      const cast = ev.cast && ev.cast.length ? ev.cast : [...this.characters.keys()].slice(0, 3);
      const victim = (ev.activeActor && cast.includes(ev.activeActor))
        ? ev.activeActor
        : (cast.find((n) => n.toLowerCase() !== "bi") || cast[0]);
      const others = cast.filter((n) => n !== victim);
      const startX = -0.58;
      const slipStartX = -0.34;
      const impactX = 0.72;
      const restX = 0.56;
      const binWorld = [2.04, 0, 0.24];

      if (others[0]) {
        const lip0 = lipFor(others[0]);
        addChar(others[0], -1.92, 0, 0.24, Math.PI * 0.44, {
          pose: u < 0.28 ? "point" : "idle",
          emotion: u >= 0.46 ? "cuoi" : "binh_thuong",
          mouthOpen: lip0.open,
          viseme: lip0.viseme,
        });
      }
      if (others[1]) {
        addChar(others[1], -2.68, 0, -0.05, Math.PI * 0.36, {
          pose: u >= 0.44 ? "shout" : "idle",
          emotion: "ngac_nhien",
        });
      }
      if (others[2]) {
        addChar(others[2], -3.28, 0, 0.28, Math.PI * 0.34, {
          pose: "idle",
          emotion: "ngac_nhien",
        });
      }

      let vx;
      if (u < 0.16) {
        vx = lerp(startX, slipStartX, u / 0.16);
      } else if (u < 0.46) {
        const k = (u - 0.16) / 0.30;
        vx = lerp(slipStartX, impactX, k * k * 0.45 + k * 0.55);
      } else {
        const k = clamp((u - 0.46) / 0.18);
        vx = lerp(impactX, restX, k * (2 - k));
      }
      const vLip = lipFor(victim);
      addChar(victim, vx, 0, 0.24, Math.PI * 0.46, {
        pose: "slip_trash",
        emotion: u >= 0.46 ? "lo" : "ngac_nhien",
        mouthOpen: vLip.open,
        viseme: vLip.viseme,
      });

      const trackK = clamp(u * 1.45);
      const isPortrait = this.height > this.width;
      const shakeX = u >= 0.46 && u < 0.60 ? Math.sin(u * 165) * 0.08 * (1 - (u - 0.46) / 0.14) : 0;
      const shakeY = u >= 0.46 && u < 0.60 ? Math.cos(u * 190) * 0.05 * (1 - (u - 0.46) / 0.14) : 0;
      camPos.set(lerp(-0.36, -0.10, trackK) + shakeX, 1.32 + shakeY, (isPortrait ? 7.2 : 5.75));
      camLook.set(lerp(-0.28, 0.08, trackK), 0.90, 0.24);
      camFov = isPortrait ? 45 : 41;
      camTag = "slip_trash";
      showSpeedLines = u > 0.14 && u < 0.56;
      if (u >= 0.46) debrisProg = easeOutCubic((u - 0.46) / 0.54);
      slipTrash = { active: true, u, victim, startWorld: [startX, 0, 0.24], binWorld };
    } else if ((ch === "cafeteria_tie" || ch === "cafeteria_fall") && hasChar("Bi") && hasChar("Hùng")) {
      if (ch === "cafeteria_tie") {
        addChar("Bi", -0.7, 0, 0.65, 0.9, { pose: "sit", emotion: "cuoi" });
        addChar("Hùng", 0.55, 0, 0.55, -1.0, { pose: "walk", emotion: "gian", frozen: true });
        addProp("day_giay", 0.55, 0.14, 0.65, 0, 0.4, 0, 2.2);
        addProp("khay_com", 0.85, 1.15, 0.72, 0, 0.2, 0, 1.35);
        camPos.set(0.25, 0.92, 2.35); camLook.set(0.4, 0.28, 0.58);
      } else {
        const hLip = lipFor("Hùng");
        addChar("Bi", -1.6, 0, 0.5, 1.0, { pose: "laugh", emotion: "cuoi" });
        addChar("Hùng", 0.65, 0, 0.55, -0.8, { pose: "fall", emotion: "gian", mouthOpen: hLip.open, viseme: hLip.viseme });
        addProp("khay_com", 1.1 + u * 0.55, lerp(1.4, 0.25, easeOutCubic(u)), 0.75, u * 4, u * 3, u * 2, 1.35);
        camPos.set(0.1, 1.85, 4.6); camLook.set(0.1, 0.85, 0.5);
        debrisProg = easeOutCubic(u);
      }
    } else if (ch === "flowerpot_rescue" && hasChar("Bi") && hasChar("Linh")) {
      const potRescued = ev.text.toLowerCase().includes("bế linh");
      if (potRescued) {
        const bx = lerp(0.1, -1.55, easeOutCubic(u));
        addChar("Bi", bx, 0, 0.35, -0.9, { pose: "carry", emotion: "lo" });
        addChar("Linh", bx - 0.65, 0.12, 0.45, -0.8, { pose: "idle", emotion: "ngac_nhien", frozen: isFrozen });
        addProp("chau_hoa", 0.35, lerp(4.2, 0.12, easeOutCubic(u)), -0.35, u * 2.5, 0.3, u * 1.8, 1.85);
        showSpeedLines = true;
      } else {
        addChar("Linh", 0.15, 0, 0.35, 0.4, { pose: "walk", emotion: "binh_thuong" });
        addChar("Bi", lerp(-2.6, -1.2, u), 0, 0.55, 1.15, { pose: "run", emotion: "ngac_nhien" });
        addProp("chau_hoa", 0.15, lerp(4.9, 1.95, u), 0.35, u * 2, 0.5, u * 1.4, 1.9);
      }
      camPos.set(-0.2, 2.35, 6.4); camLook.set(-0.1, 1.55, -0.5);
    } else if (["bomb_countdown", "bomb_glass", "bomb_explode", "bomb_rewind"].includes(ch) && hasChar("Bi") && hasChar("Bố")) {
      showGlass = ch === "bomb_glass" || ch === "bomb_countdown";
      bombClock = ev.bombClock || "00:03";
      addProp("dong_ho_bom", 0, 0.05, -0.45, 0, 0, 0, 1.95);
      const biLip = lipFor("Bi"), boLip = lipFor("Bố");
      addChar("Bi", -1.45, 0, 0.25, 0.95, { pose: ch === "bomb_explode" ? "shout" : isRewind ? "hold_breath" : "run", emotion: ev.speaker === "Bi" ? ev.emotion : "lo", mouthOpen: biLip.open, viseme: biLip.viseme });
      addChar("Bố", 1.45, 0, 0.15, -0.95, { pose: "sit", emotion: ev.speaker === "Bố" ? ev.emotion : "lo", mouthOpen: boLip.open, viseme: boLip.viseme });
      addProp("cay_choi", 2.05, 0.0, 0.05, 0.2, 0.2, -0.4, 1.15);
      if (ch === "bomb_explode" || ch === "bomb_rewind") {
        particleProg = ch === "bomb_explode" ? easeOutCubic(u) : 1 - easeOutCubic(u);
        debrisProg = particleProg;
        showSpeedLines = ch === "bomb_explode";
        addProp("tia_lua", 0, 0.45, -0.45, t, t * 1.5, 0, 0.7 + particleProg * 3.8);
      }
      camPos.set(0, ch === "bomb_countdown" || ch === "bomb_rewind" ? 1.38 : 2.1, ch === "bomb_countdown" || ch === "bomb_rewind" ? 3.1 : 5.2);
      camLook.set(0, ch === "bomb_countdown" || ch === "bomb_rewind" ? 0.52 : 1.0, -0.35);
      if (ev.type === "thought" && ev.speaker === "Bi") thoughtAnchorName = "Bi";
    } else if ((ch === "bullet_freeze" || ch === "dad_swat_bullet" || ch === "robber_ko") && hasChar("Bi") && hasChar("Bố") && hasChar("Cướp")) {
      addChar("Bi", -1.65, 0, 0.45, 1.05, { pose: "gasp", emotion: "ngac_nhien" });
      addChar("Cướp", 1.95, 0, 0.35, -1.2, { pose: ch === "robber_ko" ? "fall" : "aim", emotion: "gian", maskOn: false, frozen: isFrozen && ch !== "robber_ko" });
      if (ch !== "robber_ko") addProp("sung", 1.25, 1.28, 0.35, 0, Math.PI, 0, 1.4);
      const dadX = ch === "dad_swat_bullet" ? lerp(0.9, 0.25, easeOutCubic(u)) : 0.05;
      addChar("Bố", dadX, 0, 0.15, 0.55, { pose: ch === "dad_swat_bullet" ? (ev.text.includes("cú đấm") ? "punch" : "swat") : "idle", emotion: "cuoi" });
      addProp("cay_choi", dadX - 0.42, 0.05, 0.35, 0.15, 0.3, 0.22, 1.18);
      if (ch === "bullet_freeze" || ch === "dad_swat_bullet") {
        addProp("vien_dan", ch === "bullet_freeze" ? lerp(0.8, -0.5, u) : 0.05, ch === "dad_swat_bullet" ? lerp(1.28, 2.25, easeOutCubic(u)) : 1.28, 0.42, 0, Math.PI, ch === "dad_swat_bullet" ? 0.65 : 0, 3.2);
      }
      if (ch === "dad_swat_bullet") { showSpeedLines = true; debrisProg = easeOutCubic(u); }
      camPos.set(0.1, 1.95, ch === "bullet_freeze" ? 3.2 : 5.3); camLook.set(0.05, 1.28, 0.3);
      if (ev.type === "thought" && ev.speaker === "Bi") thoughtAnchorName = "Bi";
    } else if ((ch === "robber_reveal" || ch === "frozen_fight" || ch === "robbers_tied" || ch === "crowd_applause") && hasChar("Cướp")) {
      if (ch === "robbers_tied" || ch === "crowd_applause") {
        addChar("Cướp", 0.25, 0, -0.8, 0.6, { pose: "tied", emotion: "gian", tied: true, maskOn: false });
        addChar("Bi", -1.1, 0, 0.45, 0.55, { pose: ch === "crowd_applause" ? "clap" : "idle", emotion: "cuoi" });
        addChar("Bố", 1.35, 0, 0.35, -0.65, { pose: "idle", emotion: "cuoi" });
        addChar("Linh", -2.1, 0, 0.65, 0.75, { pose: ch === "crowd_applause" ? "clap" : "run", emotion: "cuoi" });
        if (hasChar("Bố")) addProp("cay_choi", 1.75, 0.05, 0.5, 0, 0.3, -0.15, 1.15);
        camPos.set(0, 2.15, 6.0); camLook.set(0, 1.18, 0);
      } else {
        const biX = ch === "frozen_fight" ? -0.62 + Math.sin(u * Math.PI * 2) * 0.22 : -1.5;
        const robX = ch === "frozen_fight" ? 0.58 - Math.sin(u * Math.PI * 2) * 0.22 : 1.5;
        addChar("Bi", biX, 0, 0.45, 1.1, { pose: ch === "frozen_fight" ? "fight" : "idle", emotion: "lo" });
        addChar("Cướp", robX, 0, 0.35, -1.15, { pose: ch === "frozen_fight" ? "fight" : "idle", emotion: "gian", maskOn: false });
        if (ch === "robber_reveal") addProp("mat_na", robX - 0.15, 1.32, 0.85, 0.15, -0.4, 0, 1.85);
        if (ch === "frozen_fight") showSpeedLines = true;
        camPos.set(ch === "robber_reveal" ? robX - 0.4 : 0, 1.85, ch === "robber_reveal" ? 2.9 : 5.2);
        camLook.set(ch === "robber_reveal" ? robX : 0, 1.4, 0.35);
      }
    } else {
      // GENERIC SCRIPT-DRIVEN CINEMA DIRECTOR (works for ANY script, including Ancient City / Hallway / Custom!)
      const cast = ev.cast && ev.cast.length ? ev.cast : [...this.characters.keys()].slice(0, 3);
      const loc = ev.location;
      const actor = ev.activeActor || cast[0];
      const target = ev.targetActor || cast.find((x) => x !== actor) || "";
      const basePose = ev.inferredPose || "idle";
      const isConfront = basePose === "grab_collar" || basePose === "pinned";
      const isHeroAction = basePose === "jump_lunge" || basePose === "shout" || ev.cameraHint === "hero_low_dutch";

      // Dedicated Sunlit Porch ("hien_nha") staging matching close cinematic reference framing!
      if (loc === "hien_nha") {
        const humans = cast.filter((nm) => {
          const r = (this.parsed?.roles?.[nm]?.roleType || "").toLowerCase();
          const kn = nm.toLowerCase();
          return !(r.includes("cho") || r.includes("cun") || r.includes("dog") || kn === "cun" || kn === "cho" || kn === "dog");
        });
        const pets = cast.filter((nm) => !humans.includes(nm));
        humans.forEach((name, idx) => {
          const isActor = name === actor;
          const x = humans.length === 1 ? 0.0 : idx === 0 ? -0.52 : 0.54;
          const z = -0.45;
          const rotY = idx === 0 ? 0.65 : -0.58;
          const pose = isActor ? basePose : (ev.type === "dialogue" && ev.speaker === name ? "talk" : "idle");
          const emo = isActor || (ev.type === "dialogue" && ev.speaker === name) ? (ev.emotion || "cuoi") : "binh_thuong";
          addChar(name, x, 0, z, rotY, { pose, emotion: emo, mouthOpen: lipFor(name).open, viseme: lipFor(name).viseme });
          if (ev.type === "thought" && ev.speaker === name) thoughtAnchorName = name;
        });
        pets.forEach((name) => {
          addChar(name, 1.28, 0, -1.35, -0.35, { pose: "idle", emotion: "cuoi" });
        });
        const isPortrait = this.height > this.width;
        camPos.set(0.10, 1.16, isPortrait ? 4.35 : 3.65);
        camLook.set(0.04, 1.06, -0.55);
        camFov = 36;
        camTag = "porch_two_shot";
        return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName, showGlass, bombClock, particleProg, debrisProg, showSpeedLines };
      }

      // Dedicated Gym Treadmill ("phong_gym") close cinematic staging!
      if (loc === "phong_gym") {
        const deckY = (this.envMeta && this.envMeta.treadmillDeckY) || 0.22;
        cast.forEach((name, idx) => {
          const isActor = name === actor;
          const x = idx === 0 ? 0.0 : (idx % 2 === 1 ? -1.15 : 1.15);
          const y = idx === 0 ? deckY : 0;
          const z = idx === 0 ? -0.15 : 0.25;
          const pose = isActor ? (basePose === "idle" ? "run_treadmill" : basePose) : "idle";
          const emo = isActor ? (ev.emotion || "cuoi") : "binh_thuong";
          addChar(name, x, y, z, idx === 0 ? 0.35 : -0.45, { pose, emotion: emo, mouthOpen: lipFor(name).open, viseme: lipFor(name).viseme });
        });
        const isPortrait = this.height > this.width;
        camPos.set(1.22, 1.38, isPortrait ? 4.05 : 3.75);
        camLook.set(0.0, 1.24, -0.15);
        camFov = 36;
        camTag = "gym_treadmill";
        return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName, showGlass, bombClock, particleProg, debrisProg, showSpeedLines };
      }

      const isSofaScene = loc === "phong_khach" && this.envMeta && typeof this.envMeta.sofaSeatZ === "number";
      const sceneEvsAll = (this.timeline && this.timeline.events) || [];
      const isSofaAction = (a) => a.action === "use_phone" || a.action === "phone" || a.action === "cradle_baby" || a.action === "sit";
      const hasSofaInScene = isSofaScene && sceneEvsAll.some((se) => se.sceneIndex === ev.sceneIndex && Array.isArray(se.actions) && se.actions.some(isSofaAction));
      const sofaHolderWho = hasSofaInScene
        ? sceneEvsAll
          .filter((se) => se.sceneIndex === ev.sceneIndex && se.id <= ev.id && Array.isArray(se.actions))
          .flatMap((se) => se.actions)
          .filter((a) => a.action === "cradle_baby")
          .map((a) => a.who)
          .pop()
        : null;
      const isBabyName = (nm) => {
        const rt = (this.parsed?.roles?.[nm]?.roleType || "").toLowerCase();
        return /\b(em be|baby|toddler|be bo|be na|be )\b/.test(`${nm.toLowerCase()} ${rt}`);
      };
      const cradledBabyName = (sofaHolderWho && cast.find((nm) => nm !== sofaHolderWho && isBabyName(nm))) || null;
      const zBase = hasSofaInScene ? this.envMeta.sofaSeatZ : (loc === "nha_tre" ? -0.35 : loc === "hanh_lang" ? -1.4 : loc === "thanh_pho_co" ? -1.4 : loc === "lop_hoc" ? 1.52 : 0.25);
      const n = cast.length;
      let hasSofaSeated = false;

      cast.forEach((name, idx) => {
        const isActor = name === actor;
        const isTarget = name === target;
        const halfSpread = (loc === "nha_tre" && n === 2) ? 0.48 : (n === 2 ? 0.62 : Math.min(1.65, (n - 1) * 0.58));
        let x = n === 1 ? 0 : lerp(-halfSpread, halfSpread, idx / Math.max(1, n - 1));
        let z = (loc === "nha_tre" && n === 2) ? zBase : (zBase + (idx % 2 === 0 ? 0.12 : -0.12));
        const charAct = Array.isArray(ev.actions) ? ev.actions.find((a) => a.who === name) : null;
        let pose = (charAct && charAct.action) || "idle";
        let emo = (charAct && charAct.emotion) || "binh_thuong";
        let talkLip = { open: 0, viseme: "closed" };

        if (isHeroAction && isActor) {
          x = 0.0; z = zBase + 0.35; pose = basePose; emo = "ngac_nhien";
          if (ev.type === "dialogue" && ev.speaker === name) talkLip = lip;
        } else if (isConfront && n >= 2 && (isActor || isTarget)) {
          if (isActor) { x = -0.68; z = zBase + 0.08; pose = "grab_collar"; emo = ev.emotion || "gian"; }
          if (isTarget) { x = 0.48; z = zBase - 0.12; pose = "pinned"; emo = "lo"; }
          if (ev.type === "dialogue" && ev.speaker === name) talkLip = lip;
        } else if (isConfront) {
          const sideSign = idx % 2 === 0 ? 1 : -1;
          x = sideSign * (1.8 + Math.floor(idx / 2) * 0.85);
          z = zBase - 0.05;
          pose = "hands_on_hips";
          emo = "cuoi";
        } else if (isActor) {
          pose = (charAct && charAct.action) ? charAct.action : basePose;
          emo = (charAct && charAct.emotion) ? charAct.emotion : (ev.emotion || "binh_thuong");
          if (ev.type === "dialogue" && ev.speaker === name) talkLip = lip;
        } else if (ev.type === "dialogue" && ev.speaker === name) {
          pose = "talk"; emo = ev.emotion || "binh_thuong"; talkLip = lip;
        } else if (isTarget && basePose === "talk") {
          emo = ev.emotion === "gian" ? "lo" : "binh_thuong";
        }

        // Natural human motionTrack locomotion & reaction staging (ANY pasted script!)
        const mt = ev.motionTrack || "";
        const rxPose = ev.targetReactionPose || "";
        if (isTarget && !isActor && rxPose && pose === "idle") {
          pose = rxPose;
          if (rxPose === "flinch_back" || rxPose === "surprised_back") emo = "ngac_nhien";
        }
        if (mt === "approach" && isActor) {
          const tIdx = cast.indexOf(target);
          const targetBase = tIdx >= 0 ? (n === 1 ? 0 : lerp(-halfSpread, halfSpread, tIdx / Math.max(1, n - 1))) : 0.2;
          const fromLeft = x <= targetBase;
          const destX = fromLeft ? targetBase - 0.86 : targetBase + 0.86;
          const startX = fromLeft ? Math.min(x - 0.85, -2.05) : Math.max(x + 0.85, 2.05);
          const travelK = smoothstep(0, 0.76, u);
          x = lerp(startX, destX, travelK);
          pose = travelK < 0.94 ? "walk" : (ev.type === "dialogue" ? "talk" : "point");
        } else if (mt === "rush_in" && isActor) {
          const tIdx = cast.indexOf(target);
          const targetBase = tIdx >= 0 ? (n === 1 ? 0 : lerp(-halfSpread, halfSpread, tIdx / Math.max(1, n - 1))) : 0.0;
          const fromLeft = x <= targetBase;
          x = lerp(fromLeft ? -2.35 : 2.35, fromLeft ? targetBase - 0.82 : targetBase + 0.82, easeOutCubic(Math.min(1, u * 1.15)));
          pose = u < 0.78 ? "run" : "shout";
        } else if (mt === "retreat" && isActor) {
          const dir = x <= 0 ? -1 : 1;
          x += lerp(0, dir * 0.95, smoothstep(0, 0.85, u));
          pose = u < 0.7 ? "dodge" : "flinch_back";
        } else if (mt === "attack_lunge" && (isActor || isTarget)) {
          if (isActor) {
            const dir = x <= 0 ? 1 : -1;
            const k = Math.sin(clamp(u * 1.35) * Math.PI);
            x += dir * 0.55 * k;
            pose = "punch";
            emo = "gian";
          } else if (isTarget && u > 0.28) {
            const dir = x <= 0 ? -1 : 1;
            x += dir * 0.36 * easeOutCubic((u - 0.28) / 0.45);
            pose = "flinch_back";
            emo = "ngac_nhien";
          }
        } else if (mt === "handover" && n >= 2 && (isActor || isTarget)) {
          const dir = x <= 0 ? 1 : -1;
          const stepK = smoothstep(0, 0.45, u);
          x = lerp(x, -dir * 0.48, stepK * 0.75);
          pose = isActor ? "give_item" : "receive_item";
        } else if (mt === "embrace" && n >= 2 && (isActor || isTarget)) {
          const stepK = smoothstep(0, 0.65, u);
          x = lerp(x, isActor ? -0.26 : 0.26, stepK);
          pose = "hug";
          emo = "cuoi";
        } else if (mt === "slip_fall" && isActor) {
          x += lerp(-0.55, 0.62, easeOutCubic(Math.min(1, u * 1.2)));
          pose = "fall";
          emo = "lo";
        } else if (mt === "collapse_down" && isActor) {
          pose = "kneel_pant";
          emo = "lo";
        } else if (mt === "pace_think" && isActor) {
          x += Math.sin(u * Math.PI * 2) * 0.58;
          pose = "walk";
        } else {
          if (basePose === "walk" && isActor) x += lerp(-0.85, 0.85, u);
          if (basePose === "run" && isActor) x += lerp(-1.7, 1.3, u);
        }

        // Position boat out on the dark ocean behind the lighthouse deck!
        const rType = (this.parsed?.roles?.[name]?.roleType || "").toLowerCase();
        if (loc === "hai_dang" && (rType.includes("thuyen") || rType.includes("boat") || name.toLowerCase().includes("thuyen"))) {
          x = 2.65; z = -6.8;
        }
        // Living-room cozy teal sofa seating (exact Ảnh 2 composition + composite Mom cradling baby!)
        let ySeat = 0;
        let extraPoseOpts = {};
        if (hasSofaInScene) {
          const priorAct = sceneEvsAll
            .filter((se) => se.sceneIndex === ev.sceneIndex && se.id <= ev.id && Array.isArray(se.actions))
            .flatMap((se) => se.actions)
            .filter((a) => a.who === name && isSofaAction(a))
            .pop();
          if (priorAct && !["fall", "slip_trash", "run", "walk", "punch", "jump_lunge"].includes(pose)) {
            pose = priorAct.action;
          }
          const isSofaPose = pose === "sit" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby";
          // Hide duplicate standalone baby when Mom cradles them seamlessly in 2D composite puppet!
          if (cradledBabyName && name === cradledBabyName) {
            return;
          }
          if (sofaHolderWho && name === sofaHolderWho && cradledBabyName) {
            const babyLip = lipFor(cradledBabyName);
            const babyEmo = (ev.speaker === cradledBabyName ? ev.emotion : "binh_thuong") || "binh_thuong";
            extraPoseOpts = { cradleBaby: true, babyEmotion: babyEmo, babyMouthOpen: babyLip.open };
          }
          if (isSofaPose) {
            hasSofaSeated = true;
            z = this.envMeta.sofaSeatZ;
            ySeat = this.envMeta.sofaSeatY || 0.0;
            const sofaAdults = cast.filter((nm) => nm !== cradledBabyName);
            const aIdx = sofaAdults.indexOf(name);
            if (sofaAdults.length === 2) x = aIdx === 0 ? -0.88 : 0.86;
            else if (sofaAdults.length >= 3) x = aIdx === 0 ? -1.04 : aIdx === 1 ? 0.0 : 1.04;
          }
        }
        // Keep street actors clear of bottom subtitle band & keep cat darting clearly across foreground
        if (loc === "duong_dua" && (rType.includes("xe ") || name.toLowerCase().includes("xe "))) {
          x = idx === 0 ? -0.45 : 0.45;
          z = idx === 0 ? -1.45 : 0.55;
        }
        // Keep bedroom desk character in clear left-floor space away from the blue tub & nightstand!
        if (loc === "phong_ngu" && basePose === "draw_notebook") {
          x = -1.65; z = -0.35;
        }

        // Natural gaze: face active partner/speaker rather than staring stiffly forward!
        const actorXGuess = n === 1 ? 0 : (cast.indexOf(actor) === 0 ? -0.58 : 0.58);
        const faceTarget = isActor ? (target ? (x < 0 ? 0.82 : -0.82) : 0.12) : (x < actorXGuess ? 0.72 : -0.72);
        const isSofaSeated = hasSofaInScene && (pose === "sit" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby");
        const rotY = (loc === "nha_tre" && n === 2)
          ? (idx === 0 ? 0.08 : -0.08)
          : isSofaSeated ? ((pose === "use_phone" || pose === "phone") ? 0.04 : (pose === "cradle_baby" ? -0.18 : -0.18)) : (isHeroAction && isActor ? 0.08 : (mt === "pace_think" && isActor ? (Math.cos(u * Math.PI * 2) >= 0 ? 0.9 : -0.9) : (n === 1 ? 0.08 : faceTarget)));
        const lookX = (loc === "nha_tre" && n === 2) ? 0 : (isHeroAction && isActor ? 0 : n === 1 ? 0 : (rotY >= 0 ? 0.35 : -0.35));
        addChar(name, x, ySeat, z, rotY, { pose, emotion: emo, mouthOpen: talkLip.open, mouthWidth: talkLip.width ?? 1.0, viseme: talkLip.viseme, frozen: isFrozen && !isActor, lookX, ...extraPoseOpts });
        if (ev.type === "thought" && ev.speaker === name) thoughtAnchorName = name;
      });

      // Daycare Image 1 spatial multi-character staging (adult near rug, toddlers peeking/climbing/at craft table!)
      if (this._isToiMode() && loc === "nha_tre" && chars.size >= 2) {
        const entries = [...chars.entries()];
        const adults = entries.filter(([nm]) => {
          const rt = (this.parsed?.roles?.[nm]?.roleType || "").toLowerCase();
          return !/\b(em be|baby|toddler|be |be$|kid)\b/.test(`${nm.toLowerCase()} ${rt}`);
        });
        const kids = entries.filter(([nm]) => !adults.some(([an]) => an === nm));
        if (adults.length > 0 && kids.length > 0) {
          const a = adults[0][1];
          a.x = 0.82; a.y = 0; a.z = 0.15; a.rotY = -0.18;
          const kidSpots = [
            [-2.35, 0, -0.35, 0.28, "peek_divider"],
            [-0.95, 0, -1.55, 2.85, "climb_steps"],
            [-0.45, 0, -1.45, 2.95, "climb_steps"],
            [2.35, 0, -0.65, -0.45, "walk"],
          ];
          kids.forEach(([, kd], ki) => {
            const sp = kidSpots[ki % kidSpots.length];
            kd.x = sp[0]; kd.y = sp[1]; kd.z = sp[2]; kd.rotY = sp[3];
            if (!["fall", "slip_trash", "cry", "sit_floor"].includes(kd.poseOpts.pose)) {
              kd.poseOpts.pose = sp[4];
            }
          });
        }
      }

      // Unified TOI 2.5D @engine/kit spatial staging whenever set exposes `marks` (v7.0.0!)
      const kitMarks = this._isToiMode() && this.envMeta && this.envMeta.marks;
      if (kitMarks) {
        const markOrder = n === 1
          ? [kitMarks.C || kitMarks.L]
          : n === 2
            ? [kitMarks.L, kitMarks.R]
            : [kitMarks.L, kitMarks.C, kitMarks.R];
        cast.forEach((name, idx) => {
          const mk = markOrder[idx] || { pos: [lerp(-0.85, 0.85, idx / Math.max(1, n - 1)), 0, -0.25], rotY: 0 };
          const [mx, my, mz] = mk.pos;
          const isActor = name === actor;
          const isTarget = name === target;
          const charAct = Array.isArray(ev.actions) ? ev.actions.find((a) => a.who === name) : null;
          let pose = (charAct && charAct.action) || (isActor ? basePose : "idle");
          let emo = (charAct && charAct.emotion) || (isActor || ev.speaker === name ? (ev.emotion || "binh_thuong") : "binh_thuong");
          let motionMode = pose;
          let lookY = 0;
          const lookX = n === 1 ? 0 : (mx < 0 ? 0.36 : -0.36);

          const chObj = this.characters.get(name);
          const arch = chObj?.st?.archetype || "";
          const sceneEvsAll = (this.timeline && this.timeline.events) || [];
          const priorSwiped = loc === "hau_truong" && sceneEvsAll.some(
            (se) => se.sceneIndex === ev.sceneIndex && se.id < ev.id && (se.inferredPose === "swipe_bowl" || /hat bat|gat bat|do keo/i.test(se.text || ""))
          );

          // Never freeze listeners in static `surprised_back` zombie claws!
          if (pose === "surprised_back" || pose === "flinch_back" || (!isActor && isTarget && (ev.targetReactionPose === "surprised_back" || ev.targetReactionPose === "flinch_back"))) {
            motionMode = "startle_pulse";
            pose = "idle";
            if (emo === "binh_thuong") emo = "ngac_nhien";
          }
          if (loc === "hau_truong") {
            if (arch === "chef_toque" && !priorSwiped && pose === "idle" && ev.speaker !== name) {
              motionMode = "pick_candy"; pose = "pick_candy"; lookY = 0.62;
            } else if (pose === "swipe_bowl" || (isActor && /hat bat|gat bat|do keo/i.test(ev.text || ""))) {
              motionMode = "swipe_bowl"; pose = "swipe_bowl"; emo = "gian"; lookY = 0.52;
            } else if (/bat keo|m&m|keo nau|soi/i.test(ev.text || "") && isActor && !priorSwiped && pose !== "point") {
              motionMode = "peer_bowl"; pose = "peer_bowl"; lookY = 0.68;
            } else if (pose === "hold_letter" || (isActor && /hop dong|dieu khoan|rider/i.test(ev.text || ""))) {
              motionMode = "hold_letter"; pose = "hold_letter"; lookY = 0.24;
            }
          } else if (loc === "phong_ban_do" && isActor) {
            if (pose === "inspect_map") { motionMode = "inspect_map"; lookY = 0.60; }
            else if (pose === "write_map" || pose === "pencil_in_hand" || pose === "idle") { motionMode = "write_map"; pose = "write_map"; lookY = 0.58; }
          } else if (loc === "buu_dien" && isActor) {
            motionMode = "weigh_parcel"; pose = "weigh_parcel"; lookY = 0.54;
          }
          if (ev.type === "dialogue" && ev.speaker === name && (motionMode === "idle" || motionMode === "default")) {
            motionMode = "talk";
          }
          const talkLip = ev.type === "dialogue" && ev.speaker === name ? lip : { open: 0, viseme: "closed" };
          addChar(name, mx, my || 0, mz, mk.rotY || 0, {
            pose, motionMode, emotion: emo,
            mouthOpen: talkLip.open, mouthWidth: talkLip.width ?? 1.0, viseme: talkLip.viseme,
            frozen: false, lookX, lookY, sunglassesOff: motionMode === "swipe_bowl" || emo === "gian" || emo === "ngac_nhien",
          });
          if (ev.type === "thought" && ev.speaker === name) thoughtAnchorName = name;
        });

        const anchors = this.envMeta.anchors || {};
        const propKey2 = (ev.prop && typeof ev.prop === "object") ? (ev.prop.key || "") : "";
        const priorSwiped2 = loc === "hau_truong" && ((this.timeline && this.timeline.events) || []).some(
          (se) => se.sceneIndex === ev.sceneIndex && se.id < ev.id && (se.inferredPose === "swipe_bowl" || /hat bat|gat bat|do keo/i.test(se.text || ""))
        );
        const isSwipeNow2 = loc === "hau_truong" && (ev.inferredPose === "swipe_bowl" || /hat bat|gat bat|do keo/i.test(ev.text || ""));
        let anchorKey = "";
        if (isSwipeNow2) {
          // Always show David swinging & sweeping the bowl off the table first, THEN cut to carpet spill!
          anchorKey = u >= 0.68 && anchors.carpet_floor ? "carpet_floor" : (anchors.two_shot ? "two_shot" : "establish");
        } else if (propKey2 && this.envMeta.propAnchors && this.envMeta.propAnchors[propKey2]) {
          anchorKey = this.envMeta.propAnchors[propKey2];
          if (loc === "hau_truong" && propKey2 === "bat_keo" && priorSwiped2) {
            anchorKey = "carpet_floor";
          }
        } else if (ev.cameraHint === "wide" || ev.cameraHint === "establish_crane") {
          anchorKey = "establish";
        } else if (n === 1) {
          anchorKey = anchors.two_shot ? "two_shot" : "establish";
        } else if (ev.speaker && ev.speaker === cast[0] && anchors.left) {
          anchorKey = "left";
        } else if (ev.speaker && ev.speaker === cast[1] && anchors.right) {
          anchorKey = "right";
        } else {
          anchorKey = anchors.two_shot ? "two_shot" : "establish";
        }
        const anc = anchors[anchorKey] || anchors.establish || anchors.two_shot;
        if (anc) {
          const isPortrait = this.height > this.width;
          const distScale = isPortrait ? 1.24 : 1.0;
          camPos.set(anc.pos[0], anc.pos[1], anc.pos[2] * (anchorKey === "macro_bowl" || anchorKey === "rider_page" || anchorKey === "map_write" || anchorKey === "map_magnifier" || anchorKey === "weigh_close" || anchorKey === "hull_mark" || anchorKey === "dispatch_bill" ? 1.0 : distScale));
          camLook.set(anc.look[0], anc.look[1], anc.look[2]);
          camFov = anc.fov || 38;
          camTag = anchorKey;
        }
        return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName, showGlass, bombClock, particleProg, debrisProg, showSpeedLines: false };
      }

      // Run hot-loaded Antigravity multi-agent choreography (`choreos2d`) if matched or pinned to this beat!
      const titleNorm = String(this.parsed?.title || "").toLowerCase();
      const customChoreo = Studio3DExtensions.findChoreoForBeat(ev, titleNorm);
      let choreoCamOverride = "";
      if (customChoreo && typeof customChoreo.stage === "function") {
        const stageApi = {
          u, t, cast, actor, target, lerp, clamp, easeOutCubic,
          setChar: (who, cx, cz, crotY = 0.5, cpose = "idle", cemo = "binh_thuong") => {
            if (!who || !hasChar(who)) return;
            const cLip = lipFor(who);
            chars.set(who, {
              x: Number(cx) || 0,
              y: groundY,
              z: Number(cz) || 0,
              rotY: Number(crotY) || 0,
              poseOpts: { t, u, pose: cpose, emotion: cemo, mouthOpen: cLip.open, viseme: cLip.viseme, frozen: false, lookX: crotY >= 0 ? 0.3 : -0.3 },
            });
          },
          camHint: (m) => { if (m) choreoCamOverride = String(m); },
          shake: (amp) => {
            const a = clamp(Number(amp) || 0, 0, 0.25);
            camPos.x += Math.sin(t * 48) * a;
            camPos.y += Math.cos(t * 53) * a * 0.6;
          },
        };
        try {
          customChoreo.stage(stageApi);
        } catch (err) {
          console.warn("[Studio3DExtensions] choreo2d stage error:", customChoreo.key, err);
        }
      }

      const propKey = (ev.prop && ev.prop.key) || ev.autoProp || "";
      const stickmanInlineProps = new Set(["vali", "ban_ve_thap", "hop_banh_dong", "banh_sinh_nhat", "nen_tat", "que_diem", "den_hai_dang", "canh_dieu", "tien_do", "dien_thoai"]);
      if (propKey && this.props.has(propKey) && !(this._isToiMode() && (stickmanInlineProps.has(propKey) || TABLETOP_PROPS_25D.has(propKey)))) {
        if (ev.prop && ev.prop.key) {
          addProp(propKey, 0, 1.35, 0.85, 0.18, t * 0.6, 0, propKey === "kiem" ? 1.55 : 2.15);
          camPos.set(0.3, 1.55 + groundY, 2.9); camLook.set(0, 1.32 + groundY, 0.8);
          camTag = "closeup";
          return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName, showGlass, bombClock, particleProg, debrisProg, showSpeedLines };
        }
        const aData = chars.get(actor);
        if (aData) {
          const px = aData.x + (aData.x < 0 ? 0.48 : -0.48);
          if (propKey === "kiem") {
            addProp("kiem", px + 0.15, 1.48, aData.z + 0.25, -0.35, 0.2, -0.28, 1.45);
          } else {
            addProp(propKey, px, propKey === "cay_choi" ? 0.05 : 1.18, aData.z + 0.36, 0, 0.3, 0, propKey === "dien_thoai" ? 1.5 : 1.1);
          }
        }
      }

      const doorActors = (this._isToiMode() && this.envMeta && this.envMeta.doorActors) || [];
      const doorBeatTxt = String(ev.text || "").toLowerCase();
      const isDoorActionBeat = doorActors.length > 0 && (/dong cua|mo cua|close the door|open the door|đóng cửa|mở cửa/.test(doorBeatTxt) || ev.inferredPose === "close_door" || ev.inferredPose === "open_door");
      if (isDoorActionBeat) {
        const dr = doorActors[0];
        const doorActorName = (ev.actions && ev.actions[0]?.who) || actor || cast[0];
        const aD = chars.get(doorActorName);
        if (aD) {
          // Obstacle-free 3D L-path: step forward off sofa -> clear right armrest -> walk to green 2-porthole door!
          const startX = aD.x, startZ = aD.z;
          const p1x = startX, p1z = -1.10;
          const p2x = 2.05, p2z = -1.25;
          const p3x = dr.doorwayPos.x, p3z = dr.doorwayPos.z + 0.12;
          if (u < 0.22) {
            const k = smoothstep(0, 0.22, u);
            aD.x = lerp(startX, p1x, k); aD.z = lerp(startZ, p1z, k); aD.rotY = 0;
            aD.poseOpts.pose = "walk";
          } else if (u < 0.48) {
            const k = smoothstep(0.22, 0.48, u);
            aD.x = lerp(p1x, p2x, k); aD.z = lerp(p1z, p2z, k); aD.rotY = Math.PI * 0.5;
            aD.poseOpts.pose = "walk";
          } else if (u < 0.78) {
            const k = smoothstep(0.48, 0.78, u);
            aD.x = lerp(p2x, p3x, k); aD.z = lerp(p2z, p3z, k); aD.rotY = Math.PI;
            aD.poseOpts.pose = "walk";
          } else {
            aD.x = p3x; aD.z = p3z; aD.rotY = Math.PI;
            aD.poseOpts.pose = /mo cua|open the door|mở cửa/.test(doorBeatTxt) ? "open_door" : "close_door";
          }
          aD.y = 0;
        }
      }

      const aPos = chars.get(actor);
      const tPos = chars.get(target);
      const isPortrait = this.height > this.width;
      const distMult = isPortrait ? 1.24 : 1.0;

      // 12-Angle Cinematic Camera Director + TOI 3.5s Max Static Shot Rule
      const userCam = this.beatCamOverrides[String(ev.id)] || "";
      const rawCamMode = userCam || ev.camOverride || choreoCamOverride || (customChoreo && customChoreo.cameraHint) || ev.cameraHint || "";
      const camMode = (this._isToiMode() && !userCam && !ev.camOverride) ? resolveToiShotMode(ev, u, rawCamMode, cast.length >= 2) : rawCamMode;
      const isToiIndoor = this._isToiMode() && ["nha_tre", "phong_ngu", "phong_khach", "lop_hoc", "hanh_lang", "cang_tin", "van_phong", "quan_ca_phe", "trung_tam_thuong_mai"].includes(loc);
      if (isDoorActionBeat && this._isToiMode()) {
        const dr = doorActors[0];
        const doorActorName = (ev.actions && ev.actions[0]?.who) || actor || cast[0];
        const doorActorPos = chars.get(doorActorName) || aPos;
        if (u < 0.72) {
          // Track walking character smoothly across the room around the sofa toward the door!
          const tk = smoothstep(0, 0.72, u);
          camPos.set(lerp(-1.55, 0.35, tk), 1.52 + groundY, lerp(3.45, 2.25, tk) * distMult);
          camLook.set(doorActorPos ? doorActorPos.x : 0.8, 0.96 + groundY, doorActorPos ? doorActorPos.z : -1.5);
          camFov = 40;
          camTag = "door_walk";
        } else {
          const shot = computeToiCameraShot({ shotMode: "close_door", ev, u, t, actorPos: doorActorPos, targetPos: tPos, loc, isPortrait, zone: this.envMeta?.cameraZones, doorPos: dr.doorwayPos });
          camPos.copy(shot.pos); camLook.copy(shot.look); camFov = shot.fov; camRoll = shot.roll; camTag = "close_door";
        }
      } else if (camMode === "flycam_pullback") {
        if (this._isToiMode()) {
          const shot = computeToiCameraShot({ shotMode: "flycam_pullback", ev, u, t, actorPos: aPos, targetPos: tPos, loc, isPortrait, zone: this.envMeta?.cameraZones });
          camPos.copy(shot.pos); camLook.copy(shot.look); camFov = shot.fov; camRoll = shot.roll; camTag = "flycam_pullback";
        } else {
          const pk = easeOutCubic(u);
          camPos.set(lerp(0.85, 2.85, pk), lerp(1.65, 4.65, pk) + groundY, lerp(3.8, 8.8, pk) * distMult);
          camLook.set(0.0, lerp(1.12, 0.85, pk) + groundY, zBase - 0.5);
          camFov = lerp(36, 48, pk);
          camTag = "flycam_pullback";
        }
      } else if (camMode === "top_down") {
        camPos.set(0.3, 10.6 + groundY, 0.4);
        camLook.set(0.3, groundY, -0.4);
        camFov = 46;
        camTag = "top_down";
      } else if (camMode === "closeup_hand" && aPos) {
        camPos.set(aPos.x + 0.32, 1.05 + groundY, aPos.z + 1.95 * (isPortrait ? 1.02 : 1.0));
        camLook.set(aPos.x + 0.12, 0.94 + groundY, aPos.z);
        camFov = 32;
        camTag = "closeup_hand";
      } else if (camMode === "tiny_in_doorway" || (loc === "toa_thap" && camMode !== "closeup_speaker" && camMode !== "closeup_emotion" && camMode !== "closeup_hand")) {
        if (aPos) { aPos.x = 0; aPos.z = -1.45; }
        camPos.set(0, 1.85 + groundY, 10.8 * (isPortrait ? 1.38 : 1.0));
        camLook.set(0, 2.75 + groundY, -2.6);
        camFov = 48;
        camTag = "tiny_in_doorway";
      } else if (loc === "duong_dua") {
        camPos.set(-1.2, 2.8 + groundY, 7.2 * distMult);
        camLook.set(0.4, 0.6 + groundY, -0.4);
        camTag = "race_side";
      } else if (hasSofaSeated && ["", "establish_crane", "wide", "wide_establish", "diagonal_two_shot", "medium_close", "sofa_two_shot"].includes(camMode)) {
        // Authentic cozy teal sofa framing matching toi_survey_1 #05 & composite Mom+Bo frame!
        const push = easeOutCubic(u) * 0.14;
        camPos.set(-0.42 + push * 0.18, 1.16 + groundY, (zBase + 3.35 - push * 0.28) * distMult);
        camLook.set(-0.02, 0.96 + groundY, -1.95);
        camFov = 35;
        camTag = "sofa_two_shot";
      } else if (loc === "nha_tre" && camMode !== "top_down" && camMode !== "flycam_pullback") {
        // Exact Image 1 Daycare Puppet-Theater 3/4 wide framing (stage + purple dividers + blinds + target rug!)
        if (camMode === "closeup_emotion" || camMode === "closeup_speaker" || camMode === "ots_left" || camMode === "ots_right" || camMode === "ots_confront") {
          camPos.set(0.35, 1.24 + groundY, (zBase + 3.25) * distMult);
          camLook.set(0.65, 1.04 + groundY, 0.10);
          camFov = 36;
          camTag = "closeup_emotion";
        } else {
          // Pull slightly back & wider to reveal wood rafters, glowing paper lanterns, left sheep mural & full target rug!
          camPos.set(-0.36, 1.62 + groundY, 5.18 * distMult);
          camLook.set(-0.12, 1.24 + groundY, -1.65);
          camFov = 42;
          camTag = "wide";
        }
      } else if (camMode === "establish_crane") {
        const craneK = easeOutCubic(u);
        camPos.set(lerp(-2.25, -1.35, craneK), lerp(2.55, 1.48, craneK) + groundY, lerp(5.45, 4.35, craneK) * distMult);
        camLook.set(0.18, lerp(1.02, 1.15, craneK) + groundY, zBase - 0.35);
        camFov = 39;
        camTag = "establish_crane";
      } else if (camMode === "diagonal_two_shot") {
        camPos.set(-1.55, 1.32 + groundY, (zBase + 3.65) * distMult);
        camLook.set(0.22, 1.15 + groundY, zBase - 0.15);
        camFov = 35;
        camTag = "diagonal_two_shot";
      } else if (camMode === "thirds_left" && aPos) {
        camPos.set(aPos.x + 1.28, 1.28 + groundY, (aPos.z + 3.25) * distMult);
        camLook.set(aPos.x + 0.38, 1.16 + groundY, aPos.z);
        camFov = 34;
        camTag = "thirds_left";
      } else if (camMode === "thirds_right" && aPos) {
        camPos.set(aPos.x - 1.28, 1.28 + groundY, (aPos.z + 3.25) * distMult);
        camLook.set(aPos.x - 0.38, 1.16 + groundY, aPos.z);
        camFov = 34;
        camTag = "thirds_right";
      } else if (camMode === "ots_left" || (camMode === "ots_confront" && aPos && aPos.x <= 0)) {
        // True 3D Over-the-Shoulder (50mm ≈ 36° FOV): listener blurred foreground shoulder, speaker tack-sharp!
        const focus = aPos || tPos;
        const fg = (aPos && tPos && aPos !== tPos) ? tPos : null;
        const fx = focus ? focus.x : 0.3;
        const fz = focus ? focus.z : zBase;
        if (fg && focus) {
          const side = fg.x <= focus.x ? -1 : 1;
          camPos.set(fg.x + side * 0.96, 1.24 + groundY, (fg.z + 2.85) * distMult);
          camLook.set(lerp(fg.x, focus.x, 0.68), 1.06 + groundY, focus.z);
        } else {
          const dir = camMode === "ots_left" ? -1 : 1;
          camPos.set(fx + dir * 1.35, 1.26 + groundY, (fz + 3.15) * distMult);
          camLook.set(fx - dir * 0.08, 1.08 + groundY, fz);
        }
        camFov = 38;
        camTag = "ots_left";
      } else if (camMode === "ots_right" || camMode === "ots_confront") {
        const focus = aPos || tPos;
        const fg = (aPos && tPos && aPos !== tPos) ? tPos : null;
        const fx = focus ? focus.x : -0.3;
        const fz = focus ? focus.z : zBase;
        if (fg && focus) {
          const side = fg.x <= focus.x ? -1 : 1;
          camPos.set(fg.x + side * 0.96, 1.24 + groundY, (fg.z + 2.85) * distMult);
          camLook.set(lerp(fg.x, focus.x, 0.68), 1.06 + groundY, focus.z);
        } else {
          const dir = camMode === "ots_left" ? -1 : 1;
          camPos.set(fx + dir * 1.35, 1.26 + groundY, (fz + 3.15) * distMult);
          camLook.set(fx - dir * 0.08, 1.08 + groundY, fz);
        }
        camFov = 38;
        camTag = "ots_right";
      } else if (camMode === "low_angle_power") {
        const tx = aPos ? aPos.x : 0;
        const tz = aPos ? aPos.z : zBase;
        camPos.set(tx - 0.65, 0.72 + groundY, (tz + 3.05) * distMult);
        camLook.set(tx, 1.36 + groundY, tz);
        camRoll = -0.025;
        camFov = 38;
        camTag = "low_angle_power";
      } else if (camMode === "high_angle_drama") {
        const tx = aPos ? aPos.x : 0;
        const tz = aPos ? aPos.z : zBase;
        camPos.set(tx + 1.15, 2.95 + groundY, (tz + 3.55) * distMult);
        camLook.set(tx, 0.78 + groundY, tz);
        camFov = 41;
        camTag = "high_angle_drama";
      } else if (camMode === "dutch_tension" || (isHeroAction && aPos)) {
        const tx = aPos && tPos ? (aPos.x * 0.6 + tPos.x * 0.4) : (aPos ? aPos.x : 0);
        const tz = aPos ? aPos.z : zBase;
        camPos.set(tx - 0.56, 1.10 + groundY, (tz + 3.45) * distMult);
        camLook.set(tx, 1.16 + groundY, tz);
        camRoll = -0.056;
        camFov = 38;
        camTag = "dutch_tension";
        if (isHeroAction) {
          particleProg = easeOutCubic(Math.min(1, u * 1.35));
          debrisProg = easeOutCubic(Math.min(1, u * 1.4));
          showSpeedLines = true;
        }
      } else if (camMode === "action_track") {
        const tx = aPos ? aPos.x : 0;
        camPos.set(lerp(-0.85, 0.55, u) + tx * 0.25, 1.34 + groundY, (zBase + 4.45) * distMult);
        camLook.set(tx * 0.45, 1.04 + groundY, zBase);
        camFov = 39;
        camTag = "action_track";
      } else if (camMode === "closeup_emotion" || camMode === "closeup_speaker") {
        // Telephoto closeup with dolly push-in, shallow DoF & clean headroom for hair + badges!
        const tx = aPos ? aPos.x : 0;
        const tz = aPos ? aPos.z : zBase;
        if (n === 1) {
          // Exact Ảnh 2 chest-and-abs hero portrait framing (full shoulders, tank, abs & thumbs-up!)
          camPos.set(tx + 0.14, 1.16 + groundY, (tz + 2.75 - easeOutCubic(u) * 0.12) * distMult);
          camLook.set(tx + 0.04, 1.02 + groundY, tz);
          camFov = 32;
        } else {
          const side = tx < 0 ? 0.56 : -0.56;
          camPos.set(tx + side, 1.34 + groundY, (tz + 3.25 - easeOutCubic(u) * 0.20) * distMult);
          camLook.set(tx, 1.24 + groundY, tz);
          camFov = 31;
        }
        camTag = "closeup_emotion";
      } else if (loc === "thanh_pho_co" && n >= 2) {
        camPos.set(-0.85, 1.36 + groundY, zBase + 3.25 * distMult);
        camLook.set(0.0, 1.18 + groundY, zBase - 0.25);
        camFov = 36;
        camTag = "city_two_shot";
      } else if (isConfront) {
        camPos.set(-0.65, 1.24 + groundY, zBase + 3.45 * distMult);
        camLook.set(0.0, 1.14 + groundY, zBase);
        camFov = 35;
        camTag = "confront";
      } else if (camMode === "wide" || camMode === "wide_establish") {
        camPos.set(isToiIndoor ? -1.85 : 0, 1.48 + groundY, zBase + 4.65 * distMult);
        camLook.set(isToiIndoor ? 0.25 : 0, 1.14 + groundY, zBase - (isToiIndoor ? 0.45 : 0));
        camFov = 40;
        camTag = "wide";
      } else {
        // Strict TOI 3/4 default room framing (NEVER flat orthogonal front wall!)
        const tx = aPos ? aPos.x : 0;
        const sideSign = (ev.sceneIndex % 2 === 0) ? -1 : 1;
        camPos.set(isToiIndoor ? (sideSign * 1.45 + tx * 0.25) : 0, isToiIndoor ? 1.38 + groundY : 1.22 + groundY, zBase + (isToiIndoor ? 3.85 : 3.45) * distMult);
        camLook.set(isToiIndoor ? (sideSign * -0.18 + tx * 0.4) : 0, 1.16 + groundY, zBase - (isToiIndoor ? 0.42 : 0));
        camFov = isToiIndoor ? 37 : 36;
        camTag = "medium_close";
      }
      // Extra headroom when glowing overhead numbers float above characters' hair!
      if (ev.overheadNumbers && Object.keys(ev.overheadNumbers).length > 0 && camTag !== "top_down" && camTag !== "cosmic") {
        camPos.z += 0.24;
        camLook.y += 0.08;
      }
    }

    return { camPos, camLook, camRoll, camFov, camTag, chars, props, thoughtAnchorName, showGlass, bombClock, particleProg, debrisProg, showSpeedLines, slipTrash };
  }

  _hideAllDynamic() {
    this.characters.forEach((c) => { c.root.visible = false; });
    this.props.forEach((p) => { p.visible = false; });
    this.particles.forEach((m) => { m.visible = false; });
    this.debris.forEach((m) => { m.visible = false; });
    if (this.envMeta && this.envMeta.glassBox) this.envMeta.glassBox.visible = false;
    if (this.slipTrashCan3D) this.slipTrashCan3D.visible = false;
    if (this.systemPanel3D) {
      this.systemPanel3D.visible = false;
      if (this._sysPanelLight) this._sysPanelLight.intensity = 0;
    }
  }

  seek(tSeconds) {
    if (!this.timeline || !this.renderer) return;
    this.curTime = clamp(tSeconds, 0, this.timeline.totalDuration);
    const { ev, idx, u } = this._findEvent(this.curTime);
    if (!ev) return;

    const isFrozen = ev.timeMode === "freeze";
    const isRewind = ev.timeMode === "rewind";
    const labels = HUD_LABELS[this.lang] || HUD_LABELS.vi;
    const ctx = this.ctx;

    // --- PURE-CODE 2D FLAT VECTOR STORYBOOK MODE ("Không Ai Để Ý"!) ---
    if (this.styleMode === "flat_2d_story") {
      const prevEv = idx > 0 ? this.timeline.events[idx - 1] : null;
      const canBlend = prevEv && prevEv.sceneIndex === ev.sceneIndex && prevEv.type !== "chapter" && ev.type !== "chapter" && ev.type !== "ending";
      const blend = canBlend ? smoothstep(0, 0.45, this.curTime - ev.t0) : 1.0;
      const lip = this._sampleLipSync(ev, u);
      const res2d = this.vector2d.render(ctx, {
        ev, prevEv, u, blend, t: this.curTime,
        width: this.width, height: this.height,
        lang: this.lang, roles: this.parsed?.roles || {},
        lip, isFrozen, isRewind,
      });

      ctx.save();
      if (res2d.showSpeedLines && !isFrozen) this._drawSpeedLines(ctx, this.curTime);
      if (ev.shockwave && u < 0.55) {
        const p = easeOutCubic(u / 0.55);
        ctx.strokeStyle = `rgba(252, 227, 151, ${(1 - p) * 0.85})`;
        ctx.lineWidth = Math.max(2, (1 - p) * 16);
        ctx.beginPath(); ctx.arc(this.width / 2, this.height / 2, p * this.width * 0.65, 0, Math.PI * 2); ctx.stroke();
      }
      if (ev.flashWhite && u < 0.65) {
        const alpha = u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.4;
        ctx.fillStyle = `rgba(255, 248, 220, ${clamp(alpha) * 0.9})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      const dispText = ev.displayText || ev.text;
      const dispMs = ev.displayMilestones || ev.milestones;
      const dispEnd = ev.displayEndingParts || ev.endingParts || [dispText];
      if (ev.type === "chapter") this._drawChapterCard(ctx, dispText, u, labels);
      else if (ev.type === "ending") this._drawEndingCard(ctx, dispEnd, u);
      else {
        if (ev.breathHud) {
          const hudText = isRewind ? labels.rewind : isFrozen && ev.breathHud.includes("NÍN THỞ") ? labels.holding : ev.breathHud;
          this._drawBadge(ctx, hudText, 24, 22, isRewind ? "rgba(109,40,217,0.88)" : isFrozen ? "rgba(14,116,144,0.88)" : "rgba(15,23,42,0.82)", "#f8fafc");
        }
        if (ev.scoreBadge) this._drawBadge(ctx, `★ ${ev.scoreBadge}`, this.width - 180, 22, "rgba(220,38,38,0.92)", "#fef08a");
        if (dispMs && dispMs.length) this._drawMilestones(ctx, dispMs, u, labels, ev.tableMeta);
        if (ev.type === "thought") this._drawThoughtBubble(ctx, dispText, res2d.thoughtPos);
        if (this.showSubtitles) {
          if (this.subtitleStyle === "shorts_locked") this._drawShortsLockedSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
          else if (this.subtitleStyle === "kinetic") this._drawKineticSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
          else this._drawSubtitle(ctx, ev, dispText, isFrozen, isRewind, labels);
        }
      }
      ctx.restore();
      return;
    }

    // --- EXACT ROUNDHEAD-SOFT3D-STORIES ENGINE (Opus 5.6 Skill: 32-tap AO + 40-tap Bokeh + Depth-Tested 2D Puppets!) ---
    if (this.styleMode === "roundhead_soft3d" && this.rhAdapter) {
      this.rhAdapter.resize(this.width, this.height);
      this.rhAdapter.renderBeat(ev, idx, u, this.curTime, this.timeline, this.parsed, this.primaryHeroName);
      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.drawImage(this.rhAdapter.getRhCanvas(), 0, 0, this.width, this.height);
      const dispText = ev.displayText || ev.text;
      if (this.showSubtitles && ev.type !== "chapter" && ev.type !== "ending") {
        if (this.subtitleStyle === "shorts_locked") this._drawShortsLockedSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
        else if (this.subtitleStyle === "kinetic") this._drawKineticSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
        else this._drawSubtitle(ctx, ev, dispText, isFrozen, isRewind, labels);
      }
      ctx.restore();
      return;
    }

    this._switchEnvironment(ev.location, ev.timeOfDay);
    this._hideAllDynamic();

    // Animate wall clock
    const clock = this.envMeta && this.envMeta.clock;
    if (clock) {
      const rate = isFrozen ? 0 : isRewind ? -4.5 : 1.0;
      const phase = isFrozen ? 1.2 : this.curTime * rate * 0.35;
      clock.minHand.rotation.z = -phase;
      clock.hourHand.rotation.z = -phase / 12;
    }

    // Ambient warm sunlit dust motes (disabled in ALL unified TOI 2.5D modes for crisp clean frames!)
    const isKitSet = Boolean(this._isToiMode() && this.envMeta && this.envMeta.marks);
    this.dustMotes.forEach((m) => {
      m.visible = !this._isToiMode() && ev.location !== "hanh_tinh";
      const d = m.userData;
      const mt = isFrozen ? 1.0 : this.curTime;
      m.position.set(
        d.bx + Math.sin(mt * 0.42 + d.ph) * 0.35,
        d.by + Math.cos(mt * 0.35 + d.ph) * 0.22,
        d.bz + Math.sin(mt * 0.28 + d.ph * 1.3) * 0.25
      );
    });

    // Background crowd extras + stasis aura
    if (this.envMeta && this.envMeta.extras) {
      this.envMeta.extras.forEach((ex, i) => {
        ex.root.visible = !this._isToiMode();
        if (this._isToiMode()) return;
        poseCharacter(ex, {
          pose: i === 2 && ev.location === "hanh_lang" ? "hands_on_hips" : ev.location === "lop_hoc" ? "sit" : "idle",
          emotion: i === 0 ? "ngac_nhien" : i === 2 ? "cuoi" : "lo",
          t: this.curTime,
          frozen: isFrozen,
        });
        if (ex.setStasisAura) ex.setStasisAura({ frozen: isFrozen, heroActive: false });
      });
    }

    // Toggle bedroom water basin ONLY when scene genuinely trains with water basin!
    if (this.envMeta && this.envMeta.basinGroup) {
      this.envMeta.basinGroup.visible = Boolean(
        ev.choreo === "training_montage" ||
        ev.inferredPose === "dunk_face" ||
        /chau nuoc|ngam mat/i.test(ev.text || "")
      );
    }

    // Update wall-mounted / treadmill digital "$" counter if environment exposes it!
    if (this.envMeta && this.envMeta.updateWallCounter) {
      const cntTxt = ev.counterHud ? `${ev.counterHud}` : "000 $";
      this.envMeta.updateWallCounter(cntTxt.includes("$") ? cntTxt : `${cntTxt} $`);
    }

    // Stateless @engine/kit environment & animated prop updates (A4!)
    const evPropKey = (ev.prop && typeof ev.prop === "object") ? (ev.prop.key || "") : (typeof ev.prop === "string" ? ev.prop : "");
    const evPropRaw = (ev.prop && typeof ev.prop === "object") ? (ev.prop.raw || "") : (ev.propRaw || "");
    if (this.envMeta && typeof this.envMeta.updateState === "function") {
      this.envMeta.updateState({
        t: isFrozen ? 1.0 : this.curTime,
        u,
        ev,
        idx,
        events: this.timeline.events,
        propKey: evPropKey,
        isFrozen,
      });
    } else {
      if (this.envMeta && this.envMeta.updateEnv) {
        this.envMeta.updateEnv(isFrozen ? 1.0 : this.curTime);
      }
      if (this.envMeta && this.envMeta.updateSpill) {
        const isSpillBeat = ev.inferredPose === "swipe_bowl"
          || evPropKey === "bat_keo"
          || /bat keo|hat bat|do keo|brown m&m|m&m nau|gat bat/i.test(`${ev.text || ""} ${evPropRaw}`);
        this.envMeta.updateSpill(isSpillBeat ? clamp((u - 0.14) / 0.55) : 0);
      }
    }

    // In-set 3D macro anchors replace disconnected tabletop slabs whenever envMeta provides propAnchors!
    const hasInSetMacro = Boolean(this.envMeta && this.envMeta.propAnchors && evPropKey && this.envMeta.propAnchors[evPropKey]);
    const isSwipeAndProp = ev.inferredPose === "swipe_bowl" && evPropKey === "bat_keo";
    const wantTabletop = !hasInSetMacro && this._isToiMode() && Boolean(evPropKey && TABLETOP_PROPS_25D.has(evPropKey)) && (!isSwipeAndProp || u >= 0.62);
    if (wantTabletop) {
      const insertKey = `${evPropKey}|${evPropRaw}`;
      if (!this._tabletopInsert || this._tabletopInsertKey !== insertKey) {
        if (this._tabletopInsert) this.scene.remove(this._tabletopInsert.group);
        this._tabletopInsert = buildTabletopPropInsert3D(evPropKey, evPropRaw);
        this._tabletopInsertKey = insertKey;
        this.scene.add(this._tabletopInsert.group);
      }
      this._tabletopInsert.group.visible = true;
      if (this.envGroup) this.envGroup.visible = false;
      if (this._tabletopInsert.updateFn) this._tabletopInsert.updateFn(isSwipeAndProp ? clamp((u - 0.62) / 0.38) * 0.65 + 0.35 : u);
    } else {
      if (this._tabletopInsert) this._tabletopInsert.group.visible = false;
      if (this.envGroup) this.envGroup.visible = true;
    }

    // Selective time-freeze lighting (cool icy rim vs vibrant normal room!)
    if (ev.location !== "hanh_tinh") {
      if (ev.autoProp === "nen_tat") {
        // Candle just blown out: dim room softly while keeping warm facial rim light!
        this.hemiLight.intensity = 0.24;
        this.dirLight.color.setHex(0x94a3b8);
        this.dirLight.intensity = 0.42;
        this.rimLight.color.setHex(0xfde68a);
        this.rimLight.intensity = 0.95;
      } else if (isFrozen) {
        this.dirLight.color.setHex(0xdbeafe);
        this.dirLight.intensity = 1.38;
        this.rimLight.color.setHex(0x38bdf8);
        this.rimLight.intensity = 1.15;
      } else if (ev.timeOfDay === "toi") {
        this.dirLight.color.setHex(0xdbeafe);
        this.dirLight.intensity = 1.05;
        this.rimLight.color.setHex(0xfde68a);
        this.rimLight.intensity = 0.85;
      } else if (ev.timeOfDay === "hoang_hon") {
        this.dirLight.color.setHex(0xffa95c);
        this.dirLight.intensity = 1.62;
        this.rimLight.color.setHex(0x93c5fd);
        this.rimLight.intensity = 0.72;
      } else if (ev.timeOfDay === "chieu") {
        this.dirLight.color.setHex(0xffd2a1);
        this.dirLight.intensity = 1.55;
        this.rimLight.color.setHex(0x7cc4ff);
        this.rimLight.intensity = 0.65;
      } else if (this._isToiMode() && ev.location === "nha_tre") {
        // Soft warm rose-amber TOI Nursery lighting (Exact Ảnh 1 bounce mood!)
        this.dirLight.color.setHex(0xffe8d6);
        this.dirLight.intensity = 1.46;
        this.dirLight.position.set(4.5, 7.2, 5.2);
        this.hemiLight.color.setHex(0xf8dde4);
        this.hemiLight.groundColor.setHex(0xd4a38a);
        this.hemiLight.intensity = 0.90;
        this.rimLight.color.setHex(0xffe4d6);
        this.rimLight.intensity = 0.52;
      } else if (this._isToiMode()) {
        // TOI v10.0.0 Soft-Lit Matte PBR Cozy GI Lighting (matches Image 1 & irlvsHaVVl4!)
        this.dirLight.color.setHex(0xffebd2);
        this.dirLight.intensity = 1.46;
        this.dirLight.position.set(5.4, 7.8, 4.8);
        this.hemiLight.color.setHex(0xfff4ec);
        this.hemiLight.groundColor.setHex(0xc9afb2);
        this.hemiLight.intensity = 0.88;
        this.rimLight.color.setHex(0xffe9d4);
        this.rimLight.intensity = 0.42;
      } else {
        this.dirLight.color.setHex(0xfff1d6);
        this.dirLight.intensity = 1.62;
        this.rimLight.color.setHex(0x7cc4ff);
        this.rimLight.intensity = 0.62;
      }
    }

    // 3D Time-Stasis Floating Field (glass shards, gears, suspended paper sheets)
    const showStasis = (isFrozen || isRewind) && ev.location !== "hanh_tinh";
    this.stasisGroup.visible = showStasis;
    if (showStasis) {
      const groundOff = (this.envMeta && this.envMeta.terraceY) || 0;
      this.stasisGroup.position.y = groundOff;
      if (isRewind) {
        this.stasisGears.forEach((g) => { g.rotation.z = g.userData.baseZ - this.curTime * 4.5 * g.userData.spinDir; });
        this.stasisShards.forEach((s) => { s.rotation.set(s.userData.baseRot[0] - this.curTime * 2.2 * s.userData.spin, s.userData.baseRot[1] - this.curTime * 1.4, s.userData.baseRot[2]); });
      } else {
        this.stasisGears.forEach((g) => { g.rotation.z = g.userData.baseZ; });
        this.stasisShards.forEach((s) => { s.rotation.set(...s.userData.baseRot); });
      }
    }

    // Dynamic lighthouse oil-lamp ignition & sweeping searchlight beam!
    if (this.envMeta && this.envMeta.updateLampLit) {
      let isLit = false;
      let power = 0;
      if (ev.inferredPose === "light_match" || ev.autoProp === "que_diem") {
        if (u >= 0.52) { isLit = true; power = smoothstep(0.52, 0.78, u); }
      } else if (ev.location === "hai_dang") {
        // Stay lit on beats after light_match in same scene!
        const litPrior = this.timeline.events.slice(0, idx).some((pe) => pe.location === "hai_dang" && (pe.inferredPose === "light_match" || pe.autoProp === "que_diem"));
        if (litPrior || ev.autoProp === "den_hai_dang") { isLit = true; power = 1.0; }
      }
      this.envMeta.updateLampLit(isLit, power);
    }

    // Compute beat state + staggered lead-and-follow blend within same scene
    const curState = this._computeBeatState(ev, u, this.curTime);
    const prevEv = idx > 0 ? this.timeline.events[idx - 1] : null;
    const canBlend = prevEv && prevEv.sceneIndex === ev.sceneIndex && prevEv.type !== "chapter" && ev.type !== "chapter" && ev.type !== "ending";
    const localT = this.curTime - ev.t0;
    const blend = canBlend ? smoothstep(0, 0.48, localT) : 1.0;
    const prevState = canBlend && blend < 0.999 ? this._computeBeatState(prevEv, 1.0, prevEv.t1) : null;

    // Apply characters with automatic stepping walk-in + selective stasis aura (supports both TOI 3D & Roblox 3D!)
    let heroHoloPos = null;
    curState.chars.forEach((data, name) => {
      const c = this.characters.get(name);
      if (!c) return;
      if (this._isToiMode() && this._isNonHumanRole(name)) {
        // Non-human creatures/vehicles keep crisp 2D sprite pass in stickman25d hudOnly overlay!
        c.root.visible = false;
        return;
      }
      if (wantTabletop) {
        c.root.visible = false;
        return;
      }
      c.root.visible = true;
      const charFrozen = Boolean(data.poseOpts.frozen);
      const charHeroActive = isFrozen && !charFrozen;
      if (c.setStasisAura) c.setStasisAura({ frozen: charFrozen, heroActive: charHeroActive });

      const rawAgeSc = (ev.charAges && typeof ev.charAges[name] === "number") ? ev.charAges[name] : 1.0;
      const ageSc = (c.isToi3D && c.st && c.st.isChild) ? 1.0 : rawAgeSc;
      c.root.scale.setScalar(ageSc);

      // Strict narrator no-mouth-flap rule across unified TOI 2.5D!
      const isDirectSpeaker = Boolean(ev.type === "dialogue" && ev.speaker === name);
      const isHeroRole = (name === this.primaryHeroName || name === "Bi");
      const posePayload = {
        ...data.poseOpts,
        isSpeakingDirect: isDirectSpeaker,
        duckBoxers: isHeroRole && Boolean(data.poseOpts.duckBoxers || ev.duckBoxers),
        mudFace: isHeroRole && Boolean(data.poseOpts.mudFace || ev.mudFace),
        goldenAura: isHeroRole && Boolean(data.poseOpts.goldenAura || ev.goldenAura),
      };
      if (c.isToi3D && !isDirectSpeaker) posePayload.mouthOpen = 0;

      const pData = prevState && prevState.chars.get(name);
      if (pData && blend < 0.999) {
        const dx = data.x - pData.x;
        const dz = data.z - pData.z;
        const moveDist = Math.hypot(dx, dz);
        c.root.position.set(lerp(pData.x, data.x, blend), lerp(pData.y, data.y, blend), lerp(pData.z, data.z, blend));
        c.root.rotation.set(0, lerpAngle(pData.rotY, data.rotY, blend), 0);
        if (c.isTrue3D) {
          const sA = computeToiPoseState(c, pData.poseOpts);
          const sB = computeToiPoseState(c, posePayload);
          applyToiTrue3DBlendedPose(c, sA, sB, blend, { ...posePayload, moveSpeed: moveDist / 0.48 });
        } else if (c.isToi3D) {
          const sA = computeToiPoseState(c, pData.poseOpts);
          const sB = computeToiPoseState(c, posePayload);
          applyToiBlendedPose(c, sA, sB, blend, { ...posePayload, moveSpeed: moveDist / 0.48 });
        } else {
          const sA = computePoseState(c, pData.poseOpts);
          const sB = computePoseState(c, posePayload);
          applyBlendedPose(c, sA, sB, blend, { ...posePayload, moveSpeed: moveDist / 0.48 });
        }
      } else {
        c.root.position.set(data.x, data.y, data.z);
        c.root.rotation.set(0, data.rotY, 0);
        if (c.isTrue3D) {
          const sB = computeToiPoseState(c, posePayload);
          applyToiTrue3DPose(c, { ...sB, ...posePayload });
        } else if (c.isToi3D) {
          const sB = computeToiPoseState(c, posePayload);
          applyToiPoseState(c, sB, posePayload);
        } else {
          const sB = computePoseState(c, posePayload);
          applyPoseState(c, sB, posePayload);
        }
      }
    });

    // Apply props (smoothly interpolated when shared!)
    for (const pr of curState.props) {
      const obj = this.props.get(pr.key);
      if (!obj) continue;
      obj.visible = true;
      const prevPr = prevState && prevState.props.find((x) => x.key === pr.key);
      if (prevPr && blend < 0.999) {
        obj.position.set(lerp(prevPr.x, pr.x, blend), lerp(prevPr.y, pr.y, blend), lerp(prevPr.z, pr.z, blend));
        obj.rotation.set(lerp(prevPr.rx, pr.rx, blend), lerp(prevPr.ry, pr.ry, blend), lerp(prevPr.rz, pr.rz, blend));
        obj.scale.setScalar(lerp(prevPr.s, pr.s, blend));
      } else {
        obj.position.set(pr.x, pr.y, pr.z);
        obj.rotation.set(pr.rx, pr.ry, pr.rz);
        obj.scale.setScalar(pr.s);
      }
      if (pr.key === "dong_ho_bom") {
        this.propFactory.updateBombClock(obj, curState.bombClock || "00:03", isRewind);
      }
    }

    if (this.envMeta && this.envMeta.glassBox) this.envMeta.glassBox.visible = curState.showGlass;

    // Update 3D Diegetic System Notification Hologram Panel (Gold / Red / Purple!)
    if (this.systemPanel3D) {
      if (ev.sysPanel) {
        this.systemPanel3D.visible = true;
        this._renderSystemPanel3D(ev.sysPanel, this.curTime, u);
        const biChar = curState.chars.get("Bi") || curState.chars.values().next().value;
        const px = biChar ? biChar.x + 0.42 : 0.35;
        const py = biChar ? biChar.y + 1.56 + Math.sin(this.curTime * 2.8) * 0.04 : 1.52;
        const pz = biChar ? biChar.z + 0.58 : 0.85;
        this.systemPanel3D.position.set(px, py, pz);
        this.systemPanel3D.rotation.y = -0.14;
      } else {
        this.systemPanel3D.visible = false;
        this._sysPanelLight.intensity = 0;
      }
    }

    if (this.slipTrashCan3D) {
      const stInfo = curState.slipTrash;
      this.slipTrashCan3D.visible = Boolean(stInfo && stInfo.active);
      if (this.slipTrashCan3D.visible && stInfo) {
        const bw = stInfo.binWorld;
        const gOff = (this.envMeta && this.envMeta.terraceY) || 0;
        const hit = stInfo.u >= 0.46;
        const post = hit ? clamp((stInfo.u - 0.46) / 0.54) : 0;
        this.slipTrashCan3D.position.set(bw[0] + post * 0.16, bw[1] + gOff, bw[2]);
        this.slipTrashCan3D.rotation.z = hit ? -(0.32 * Math.exp(-post * 2.5) * Math.sin(post * 18) + 0.18 * Math.min(1, post * 3)) : 0;
        if (this.slipTrashLid3D) {
          const fly = hit ? Math.min(1, post * 1.8) : 0;
          this.slipTrashLid3D.position.set(fly * 0.45, 0.97 + Math.sin(fly * Math.PI) * 0.95, 0);
          this.slipTrashLid3D.rotation.z = -fly * 2.2;
        }
      }
    }

    const pOriginY = ((this.envMeta && this.envMeta.terraceY) || 0) + 0.85;
    if (curState.particleProg >= 0) {
      this.particles.forEach((m) => {
        m.visible = true;
        const d = m.userData.dir;
        const dist = curState.particleProg * m.userData.speed * 1.85;
        m.position.set(d.x * dist, pOriginY + Math.abs(d.y) * dist, -0.35 + d.z * dist);
      });
    }
    if (curState.debrisProg >= 0) {
      this.debris.forEach((m) => {
        m.visible = true;
        const d = m.userData.dir;
        const dist = curState.debrisProg * m.userData.speed * 1.9;
        m.position.set(d.x * dist, pOriginY + d.y * dist - curState.debrisProg * curState.debrisProg * 0.45, -0.15 + d.z * dist);
        m.rotation.set(this.curTime * d.spin, this.curTime * d.spin * 0.7, 0);
      });
    }

    // Apply per-beat cinematic push-in with measured stickman-shorts cubic-bezier curves + 1D sway
    const isClay = this.styleMode === "clay_stopmo_25d";
    const isRicks = Boolean(this._isToiMode() && this.envMeta && this.envMeta.marks);
    const qT = isClay ? Math.floor(this.curTime * 12) / 12 : this.curTime;
    const qU = isClay ? Math.floor(u * 12) / 12 : u;
    const noise1 = (tVal, s = 1.0) => (Math.sin(tVal * 1.13 + s) * 0.55 + Math.sin(tVal * 2.37 + s * 2.1) * 0.30 + Math.sin(tVal * 4.19 + s * 0.7) * 0.15);
    const applyCamMotion = (pos, targetEv, targetU, targetT) => {
      const out = pos.clone();
      if (targetEv.timeMode !== "freeze" && targetEv.cameraHint !== "closeup_prop" && targetEv.location !== "hanh_tinh") {
        if (isRicks) {
          const g = easeGlide25D(targetU);
          const z = easeZoom25D(targetU);
          const p = easePan25D(targetU);
          out.x += (p - 0.5) * 0.14 + noise1(targetT * 0.55, 1.3) * 0.022;
          out.y += noise1(targetT * 0.48, 3.7) * 0.014;
          out.z -= lerp(g, z, 0.45) * 0.22;
        } else {
          out.x += Math.sin(targetT * 0.48) * 0.055 + Math.sin(targetT * 1.15) * 0.02 + (targetU - 0.5) * 0.06;
          out.y += Math.cos(targetT * 0.92) * 0.02;
          out.z -= easeOutCubic(targetU) * 0.16;
        }
        // TOI rungTay micro-float from youtube-machine phim.js
        if (this._isToiMode()) {
          out.x += Math.sin(targetT * 1.65) * 0.006;
          out.y += Math.sin(targetT * 2.2 + 1.1) * 0.004;
        }
      }
      if (targetEv.impact) {
        out.z *= 0.90;
        out.x += Math.sin(targetU * 42) * 0.035 * (1 - targetU);
      }
      // Exponential impact shake on shock emotions or shockwave beat
      if (this._isToiMode() && (["soc", "het", "hoang"].includes(targetEv.emotion || "") || targetEv.shockwave)) {
        const shk = Math.exp(-targetU * 7.5) * 0.045;
        out.x += Math.sin(targetT * 52) * shk;
        out.y += Math.cos(targetT * 61) * shk * 0.7;
      }
      return out;
    };

    const sameShotBlend = prevState && blend < 0.999 && prevState.camTag === curState.camTag;
    const qBlend = isClay ? Math.floor(blend * 12) / 12 : blend;
    const curCam = applyCamMotion(curState.camPos, ev, qU, qT);
    const camPos = sameShotBlend
      ? applyCamMotion(prevState.camPos, prevEv, 1.0, prevEv.t1).lerp(curCam, qBlend)
      : curCam;
    const camLook = sameShotBlend
      ? prevState.camLook.clone().lerp(curState.camLook, qBlend)
      : curState.camLook.clone();
    const camRoll = sameShotBlend ? lerp(prevState.camRoll, curState.camRoll, qBlend) : curState.camRoll;
    const camFov = sameShotBlend ? lerp(prevState.camFov, curState.camFov, qBlend) : curState.camFov;

    if (wantTabletop) {
      this.camera.position.set(0, 1.85 + Math.sin(this.curTime * 0.5) * 0.03, 1.75 - easeZoom25D(u) * 0.22);
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(0, 0.08, 0);
    } else {
      if (Math.abs(this.camera.fov - camFov) > 0.05) {
        this.camera.fov = camFov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.copy(camPos);
      this.camera.lookAt(camLook);
      if (Math.abs(camRoll) > 0.0005) this.camera.rotateZ(camRoll);
    }

    // --- TOI 2.5D/3D STYLIZED TOON MODE: Real 3D Outlined Characters + Speaker-Tracked DoF + Projected 2D HUD ---
    if (this._isToiMode()) {
      // Smart Camera Occlusion Guard (s.che from youtube-machine phim.js)
      const isTightCam = ["closeup_emotion", "closeup_speaker", "ots_left", "ots_right", "thirds_left", "thirds_right"].includes(curState.camTag);
      if (isTightCam) {
        const actorName = ev.activeActor || ev.speaker || "";
        const targetName = ev.targetActor || "";
        const aObj = actorName && this.characters.get(actorName);
        if (aObj && aObj.root.visible) {
          const aPos3 = new THREE.Vector3();
          aObj.root.getWorldPosition(aPos3);
          const ray = new THREE.Vector3().subVectors(aPos3, camPos);
          const dist = ray.length();
          if (dist > 0.6) {
            const dir = ray.clone().divideScalar(dist);
            const bPos = new THREE.Vector3();
            this.characters.forEach((chObj, nm) => {
              if (!chObj.root.visible || nm === actorName || nm === targetName) return;
              chObj.root.getWorldPosition(bPos);
              const toB = bPos.sub(camPos);
              const proj = toB.dot(dir);
              if (proj > 0.15 && proj < dist - 0.25) {
                const perp = Math.sqrt(Math.max(0, toB.lengthSq() - proj * proj));
                if (perp < 0.42) chObj.root.visible = false;
              }
            });
          }
        }
      }
      const hiddenTop = [];
      if (curState.camTag === "top_down" && this.envGroup) {
        this.envGroup.traverse((o) => {
          if (o.visible && o.userData && o.userData.noTopDown) { o.visible = false; hiddenTop.push(o); }
        });
      }
      // Update camera-relative 5-angle TOI vector turnaround planes BEFORE matrix update!
      this.characters.forEach((chObj) => {
        if (chObj.root.visible && chObj.updateViewForCamera) {
          chObj.updateViewForCamera(this.camera, {
            timeOfDay: ev.timeOfDay,
            location: ev.location,
            isFrozen,
          });
        }
      });

      // Update world matrices once so speaker DoF distance & 3D head projections are razor accurate!
      this.scene.updateMatrixWorld(true);
      this.camera.updateMatrixWorld(true);

      let focusDist = Math.max(1.2, camPos.distanceTo(camLook));
      const focusName = (ev.type === "dialogue" && ev.speaker && this.characters.has(ev.speaker))
        ? ev.speaker
        : (ev.activeActor && this.characters.has(ev.activeActor) ? ev.activeActor : "");
      if (focusName && this.characters.get(focusName).root.visible) {
        const fp = new THREE.Vector3();
        this.characters.get(focusName).headGroup.getWorldPosition(fp);
        focusDist = Math.max(1.0, camPos.distanceTo(fp));
      }
      if (this.bokehPass && this.bokehPass.uniforms && this.bokehPass.uniforms.focus) {
        this.bokehPass.uniforms.focus.value = focusDist;
        const isTightShot = curState.camTag === "closeup_emotion" || curState.camTag === "closeup" || curState.camTag === "ots_left" || curState.camTag === "ots_right" || curState.camTag === "sofa_two_shot";
        const isWideShot = curState.camTag === "establish_crane" || curState.camTag === "flycam_pullback" || curState.camTag === "wide" || curState.camTag === "tiny_in_doorway";
        if (this.bokehPass.uniforms.aperture) {
          this.bokehPass.uniforms.aperture.value = curState.camTag === "sofa_two_shot" ? 0.00016 : (isTightShot ? 0.00028 : isWideShot ? 0.000035 : 0.000085);
        }
        if (this.bokehPass.uniforms.maxblur) {
          this.bokehPass.uniforms.maxblur.value = curState.camTag === "sofa_two_shot" ? 0.0075 : (isTightShot ? 0.0095 : isWideShot ? 0.0035 : 0.0055);
        }
        this.bokehPass.enabled = this.dofEnabled && ev.location !== "hanh_tinh";
      }
      // Capture crisp hardware DepthTexture for TOI Screen-Space Contact AO pass!
      if (this.toiSSAOPass && this._toiDepthTarget) {
        this.toiSSAOPass.enabled = ev.location !== "hanh_tinh";
        this.toiSSAOPass.uniforms.uCameraNear.value = this.camera.near;
        this.toiSSAOPass.uniforms.uCameraFar.value = this.camera.far;
        const prevRT = this.renderer.getRenderTarget();
        this.renderer.setRenderTarget(this._toiDepthTarget);
        this.renderer.clear();
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(prevRT);
      }
      if (this.composer) this.composer.render();
      else this.renderer.render(this.scene, this.camera);
      for (const o of hiddenTop) o.visible = true;

      // Exact screen-space anchor right above each visible 3D character's hair for badges/numbers/thought bubbles
      const headAnchorMap = {};
      curState.chars.forEach((_d, nm) => {
        const chObj = this.characters.get(nm);
        if (!chObj || !chObj.root.visible || !chObj.headGroup) return;
        const wp = new THREE.Vector3();
        chObj.headGroup.getWorldPosition(wp);
        wp.y += 0.56 * (chObj.root.scale.y || 1);
        wp.project(this.camera);
        if (wp.z > -1 && wp.z < 1) {
          headAnchorMap[nm] = {
            x: (wp.x * 0.5 + 0.5) * this.width,
            y: (-wp.y * 0.5 + 0.5) * this.height,
          };
        }
      });

      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.filter = isRewind ? "sepia(22%) hue-rotate(210deg) saturate(135%)" : "contrast(104%) saturate(106%)";
      ctx.drawImage(this.glCanvas, 0, 0, this.width, this.height);
      ctx.filter = "none";

      // Soft warm/rose-plum corner vignette framing the TOI 3D scene (exact Ảnh 1 soft atmospheric framing!)
      const vig = ctx.createRadialGradient(this.width / 2, this.height / 2, this.height * 0.34, this.width / 2, this.height / 2, this.width * 0.74);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, isFrozen ? "rgba(14,116,144,0.34)" : isRewind ? "rgba(38,14,72,0.38)" : (isRicks ? "rgba(41,27,36,0.22)" : "rgba(90,56,74,0.22)"));
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);

      // Deterministic beat transitions (dissolveCut 7f, whipGlide 6f smear, actionCut on impact / L005 sign-to-sign!)
      if (isRicks && prevEv && prevEv.location !== ev.location && !this._inTransitionRender) {
        const transDur = 0.22;
        if (localT < transDur) {
          const signSet = new Set(["phong_ban_do", "hau_truong", "buu_dien", "ngan_hang_co", "nghi_vien"]);
          const bothSigned = signSet.has(prevEv.location) && signSet.has(ev.location);
          const isImpact = Boolean(ev.impact || ev.shockwave);
          const mode = isImpact ? "actionCut" : (bothSigned ? "whipGlide" : "dissolveCut");
          if (mode === "dissolveCut") {
            const pAlpha = (1 - clamp(localT / transDur)) * 0.52;
            if (this._lastFrameCanvas && pAlpha > 0.02) {
              ctx.save();
              ctx.globalAlpha = pAlpha;
              ctx.drawImage(this._lastFrameCanvas, 0, 0, this.width, this.height);
              ctx.restore();
            }
          } else if (mode === "whipGlide") {
            const wu = 1 - clamp(localT / transDur);
            ctx.save();
            ctx.globalAlpha = 0.34 * wu;
            const shift = (ev.sceneIndex % 2 === 0 ? 1 : -1) * wu * this.width * 0.08;
            for (let s = -4; s <= 4; s++) {
              ctx.drawImage(this.glCanvas, shift + s * 6 * wu, 0, this.width, this.height);
            }
            ctx.restore();
          }
        }
      }
      if (isRicks && !this._inTransitionRender) {
        if (!this._lastFrameCanvas) {
          this._lastFrameCanvas = document.createElement("canvas");
          this._lastFrameCanvas.width = 640; this._lastFrameCanvas.height = 360;
        }
        const lx = this._lastFrameCanvas.getContext("2d");
        lx.clearRect(0, 0, 640, 360);
        lx.drawImage(this.glCanvas, 0, 0, 640, 360);
      }

      if (curState.showSpeedLines && !isFrozen && !isRicks) this._drawSpeedLines(ctx, this.curTime);

      const lip = this._sampleLipSync(ev, u);
      // In ricks_25d, NEVER invoke stickman25d.renderOverlay — zero 2D HUD circles, speed arcs, or fake 2D tables over 3D!
        // Never splatter legacy unpinned 2D sticker overlays over native v8.0.0 3D choreographies!
        const isNativeX2 = /^(pe_|class_|bedroom_|gate_|living_|park_|hallway_|stadium_|sys_panel_)/.test(ev.choreo || "");
        const smRes = (isRicks || isNativeX2) ? { thoughtPos: null } : this.stickman25d.renderOverlay(ctx, {
        ev, u, t: this.curTime, width: this.width, height: this.height,
        roles: this.parsed?.roles || {}, charsMap: curState.chars,
        lip, camera: this.camera, isFrozen, isRewind, camTag: curState.camTag,
        slipTrash: curState.slipTrash,
        title: this.parsed?.title || "",
        lang: this.lang,
        hudOnly: true,
        headAnchorMap,
      });

      const dispText = ev.displayText || ev.text;
      const dispMs = ev.displayMilestones || ev.milestones;
      const dispEnd = ev.displayEndingParts || ev.endingParts || [dispText];
      if (ev.type === "chapter") this._drawChapterCard(ctx, dispText, u, labels);
      else if (ev.type === "ending") this._drawEndingCard(ctx, dispEnd, u);
      else if (ev.type !== "silent") {
        if (ev.scoreBadge) this._drawBadge(ctx, `★ ${ev.scoreBadge}`, this.width - 180, 22, "rgba(220,38,38,0.92)", "#fef08a");
        if (dispMs && dispMs.length) this._drawMilestones(ctx, dispMs, u, labels, ev.tableMeta);
        if (ev.type === "thought" && !(dispMs && dispMs.length)) this._drawThoughtBubble(ctx, dispText, smRes.thoughtPos);
        if (this.showSubtitles) {
          if (this.subtitleStyle === "shorts_locked") this._drawShortsLockedSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
          else if (this.subtitleStyle === "kinetic") this._drawKineticSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
          else this._drawSubtitle(ctx, ev, dispText, isFrozen, isRewind, labels);
        }
      }
      ctx.restore();
      return;
    }

    // Track exact focus distance to subject for crisp BokehPass DoF!
    if (this.bokehPass && this.bokehPass.uniforms && this.bokehPass.uniforms.focus) {
      this.bokehPass.uniforms.focus.value = Math.max(1.2, camPos.distanceTo(camLook));
      this.bokehPass.enabled = this.dofEnabled && this.styleMode === "roblox_cinema" && ev.location !== "hanh_tinh";
    }

    if (this.composer && this.styleMode !== "roblox_toon") {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    let thoughtPos = null;
    if (curState.thoughtAnchorName && this.characters.has(curState.thoughtAnchorName)) {
      const wp = new THREE.Vector3();
      this.characters.get(curState.thoughtAnchorName).headGroup.getWorldPosition(wp);
      wp.y += 0.66;
      wp.project(this.camera);
      thoughtPos = {
        x: (wp.x * 0.5 + 0.5) * this.width,
        y: (-wp.y * 0.5 + 0.5) * this.height,
      };
    }

    // Project active unfrozen hero head for diegetic Breath-Hold Hologram Timer HUD
    if (isFrozen && ev.type !== "chapter" && ev.type !== "ending") {
      let heroName = "";
      if (curState.chars.has("Bi") && !curState.chars.get("Bi").poseOpts.frozen) heroName = "Bi";
      else {
        for (const [nm, d] of curState.chars.entries()) {
          if (!d.poseOpts.frozen) { heroName = nm; break; }
        }
      }
      if (heroName && this.characters.has(heroName)) {
        const hp = new THREE.Vector3();
        this.characters.get(heroName).headGroup.getWorldPosition(hp);
        hp.y += 0.34;
        hp.project(this.camera);
        if (hp.z > -1 && hp.z < 1) {
          heroHoloPos = {
            x: (hp.x * 0.5 + 0.5) * this.width,
            y: (-hp.y * 0.5 + 0.5) * this.height,
          };
        }
      }
    }

    // --- 2D COMPOSITE: SPEED LINES, STASIS VIGNETTE, HOLO TIMER & KINETIC CAPTIONS ---
    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);
    if (isRewind) ctx.filter = "sepia(22%) hue-rotate(210deg) saturate(140%) contrast(108%)";
    else ctx.filter = "contrast(106%) saturate(112%)";
    ctx.drawImage(this.glCanvas, 0, 0, this.width, this.height);
    ctx.filter = "none";

    // Subtle filmic or icy-cyan stasis border vignette (NO flat full-screen gray!)
    const vig = ctx.createRadialGradient(this.width / 2, this.height / 2, this.height * 0.34, this.width / 2, this.height / 2, this.width * 0.74);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, isFrozen ? "rgba(14,116,144,0.38)" : isRewind ? "rgba(38,14,72,0.44)" : "rgba(0,0,0,0.20)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle crisp corner anime frost rays during time-freeze
    if (isFrozen) {
      this._drawStasisCornerLines(ctx, this.curTime);
    }

    // 2D Anime radial speed lines on explosive action beats!
    if (curState.showSpeedLines && !isFrozen) {
      this._drawSpeedLines(ctx, this.curTime);
    }

    if (ev.shockwave && u < 0.55) {
      const p = easeOutCubic(u / 0.55);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - p) * 0.85})`;
      ctx.lineWidth = Math.max(2, (1 - p) * 18);
      ctx.beginPath();
      ctx.arc(this.width / 2, this.height / 2, p * this.width * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ev.flashWhite && u < 0.65) {
      const alpha = u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.4;
      ctx.fillStyle = `rgba(255, 248, 220, ${clamp(alpha) * 0.92})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    const dispText = ev.displayText || ev.text;
    const dispMs = ev.displayMilestones || ev.milestones;
    const dispEnd = ev.displayEndingParts || ev.endingParts || [dispText];

    if (ev.type === "chapter") this._drawChapterCard(ctx, dispText, u, labels);
    else if (ev.type === "ending") this._drawEndingCard(ctx, dispEnd, u);
    else if (ev.type !== "silent") {
      // Render glowing overhead numbers in Roblox 3D modes too!
      if (ev.overheadNumbers && Object.keys(ev.overheadNumbers).length > 0) {
        for (const [nm, ohVal] of Object.entries(ev.overheadNumbers)) {
          if (ohVal === undefined || ohVal === "" || !curState.chars.has(nm) || !this.characters.has(nm)) continue;
          const hp = new THREE.Vector3();
          this.characters.get(nm).headGroup.getWorldPosition(hp);
          hp.y += 0.56;
          hp.project(this.camera);
          if (hp.z > -1 && hp.z < 1) {
            const ohPrev = ev.prevOverheadNumbers ? ev.prevOverheadNumbers[nm] : ohVal;
            this.stickman25d._drawOverheadNumber(
              ctx, ohVal, ohPrev, u, this.curTime,
              (hp.x * 0.5 + 0.5) * this.width,
              (-hp.y * 0.5 + 0.5) * this.height,
              Math.max(0.75, this.width / 1280),
              {
                lang: this.lang,
                theme: (ev.overheadThemes && ev.overheadThemes[nm]) || "",
                focus: Boolean(ev.prop && ev.prop.key === "overhead_number_focus"),
              }
            );
          }
        }
      }
      if (isFrozen && heroHoloPos) {
        this._drawBreathHoloHUD(ctx, heroHoloPos, u, this.curTime, labels);
      }
      if (ev.breathHud) {
        const hudText = isRewind ? labels.rewind : isFrozen && ev.breathHud.includes("NÍN THỞ") ? labels.holding : ev.breathHud;
        this._drawBadge(ctx, hudText, 24, 22, isRewind ? "rgba(109,40,217,0.88)" : isFrozen ? "rgba(14,116,144,0.88)" : "rgba(15,23,42,0.82)", "#f8fafc");
      }
      if (ev.scoreBadge) this._drawBadge(ctx, `★ ${ev.scoreBadge}`, this.width - 180, 22, "rgba(220,38,38,0.92)", "#fef08a");
      if (dispMs && dispMs.length) this._drawMilestones(ctx, dispMs, u, labels);
      if (ev.type === "thought") this._drawThoughtBubble(ctx, dispText, thoughtPos);
      if (this.showSubtitles) {
        if (this.subtitleStyle === "kinetic") this._drawKineticSubtitle(ctx, ev, dispText, u, isFrozen, isRewind);
        else this._drawSubtitle(ctx, ev, dispText, isFrozen, isRewind, labels);
      }
    }
    ctx.restore();
  }

  _drawStasisCornerLines(ctx, t) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    const outer = Math.hypot(cx, cy) * 1.06;
    const inner = Math.min(this.width, this.height) * 0.44;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 24; i++) {
      if (i === 0 || i === 12) continue;
      const ang = (i / 24) * Math.PI * 2;
      const r0 = inner + ((i * 29) % 48);
      ctx.strokeStyle = i % 2 === 0 ? "rgba(186,230,253,0.34)" : "rgba(255,255,255,0.24)";
      ctx.lineWidth = i % 3 === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBreathHoloHUD(ctx, heroPos, u, t, labels) {
    const s = Math.max(0.68, Math.min(1.15, this.width / 1280));
    const secsLeft = Math.max(1, Math.round(lerp(18, 1, clamp(u * 1.08))));
    const timeStr = `0:${String(secsLeft).padStart(2, "0")}`;
    const isCrit = secsLeft <= 4;
    const pulse = isCrit ? 0.72 + 0.28 * Math.abs(Math.sin(t * 10)) : 1.0;

    const pw = Math.round(188 * s);
    const ph = Math.round(86 * s);
    // Float cleanly ABOVE and beside hero head so puffed cheeks & eyes stay 100% clear!
    const placeRight = heroPos.x < this.width * 0.52;
    const px = clamp(heroPos.x + (placeRight ? 62 * s : -pw - 62 * s), 20, this.width - pw - 20);
    const py = clamp(heroPos.y - ph - 32 * s, 26 * s, this.height * 0.34);

    ctx.save();
    // Glowing pointer arrow from panel to hero's head
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.9 * pulse})`;
    ctx.fillStyle = `rgba(239, 68, 68, ${0.95 * pulse})`;
    ctx.lineWidth = 4 * s;
    const startX = placeRight ? px - 4 * s : px + pw + 4 * s;
    const startY = py + ph * 0.58;
    const endX = heroPos.x + (placeRight ? 18 * s : -18 * s);
    const endY = heroPos.y + 12 * s;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo((startX + endX) / 2, startY + 12 * s, endX, endY);
    ctx.stroke();
    const ang = Math.atan2(endY - startY, endX - (startX + endX) / 2);
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - Math.cos(ang - 0.48) * 14 * s, endY - Math.sin(ang - 0.48) * 14 * s);
    ctx.lineTo(endX - Math.cos(ang + 0.48) * 14 * s, endY - Math.sin(ang + 0.48) * 14 * s);
    ctx.closePath();
    ctx.fill();

    // Neon crimson holographic panel
    ctx.shadowColor = "rgba(239, 68, 68, 0.85)";
    ctx.shadowBlur = 18 * s;
    ctx.fillStyle = "rgba(42, 8, 16, 0.84)";
    roundRectPath(ctx, px, py, pw, ph, 14 * s);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 82, 82, ${pulse})`;
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Simple crisp vector lung icon
    const lx = px + 28 * s;
    const ly = py + 44 * s;
    ctx.fillStyle = `rgba(255, 110, 110, ${0.9 * pulse})`;
    ctx.beginPath(); ctx.ellipse(lx - 9 * s, ly + 3 * s, 8 * s, 14 * s, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(lx + 9 * s, ly + 3 * s, 8 * s, 14 * s, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fecaca";
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(lx, ly - 16 * s); ctx.lineTo(lx, ly - 4 * s); ctx.stroke();

    // Localized header + 7-segment monospace digital countdown
    ctx.fillStyle = "#fca5a5";
    ctx.font = `800 ${Math.round(13 * s)}px ${FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(labels.timeLeft || "TIME LEFT:", px + 54 * s, py + 11 * s);

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = 10 * s;
    ctx.font = `900 ${Math.round(38 * s)}px "Consolas", "Courier New", monospace`;
    ctx.fillText(timeStr, px + 54 * s, py + 28 * s);
    ctx.shadowBlur = 0;

    // Pulsing CRITICAL! tag when < 4s
    if (isCrit) {
      const tw = Math.round(108 * s);
      const th = Math.round(22 * s);
      const tx = px + pw - tw - 6 * s;
      const ty = py + ph + 8 * s;
      ctx.fillStyle = `rgba(220, 38, 38, ${0.92 * pulse})`;
      roundRectPath(ctx, tx, ty, tw, th, 8 * s);
      ctx.fill();
      ctx.strokeStyle = "#fef2f2";
      ctx.lineWidth = 1.8 * s;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.round(12 * s)}px ${FONT_STACK}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labels.critical || "CRITICAL!", tx + tw / 2, ty + th / 2 + 1);
    }
    ctx.restore();
  }

  _drawSpeedLines(ctx, t) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    const outer = Math.hypot(cx, cy) * 1.05;
    const innerBase = Math.min(this.width, this.height) * 0.34;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineCap = "round";
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2 + Math.sin(t * 9 + i) * 0.04;
      const r0 = innerBase + ((i * 37 + Math.floor(t * 24) * 19) % 70);
      ctx.lineWidth = (i % 4 === 0) ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }

  // LOCKED 1-3 WORD STORY SHORTS CAPTIONS (STYLE_REPORT.md: x=0.502 W, y=0.705 H, 20ms early lead-in!)
  _drawShortsLockedSubtitle(ctx, ev, dispText, u, isFrozen, isRewind) {
    const raw = String(dispText || "").replace(/\s+/g, " ").trim();
    if (!raw) return;
    const words = raw.split(/\s+/).filter(Boolean);
    if (!words.length) return;
    const chunks = [];
    for (let i = 0; i < words.length; ) {
      const rem = words.length - i;
      const take = rem === 4 ? 2 : (rem >= 3 && (words[i].length + (words[i + 1]?.length || 0)) <= 10 ? 3 : Math.min(2, rem));
      chunks.push(words.slice(i, i + take).join(" "));
      i += take;
    }
    // 20ms early lead-in bias
    const leadU = clamp(u + 0.02 / Math.max(0.4, ev.dur || 2.0));
    const ci = Math.min(chunks.length - 1, Math.floor(leadU * chunks.length));
    const localU = clamp(leadU * chunks.length - ci);
    const pop = localU < 0.14 ? lerp(0.88, 1.0, easeOutBack(localU / 0.14)) : 1.0;

    const isPortrait = this.height > this.width;
    const baseFs = Math.round((this.width / (isPortrait ? 720 : 1280)) * (isPortrait ? 58 : 54));
    const cx = this.width * 0.502;
    const cy = this.height * 0.705; // STRICTLY locked inside 0.69–0.72 H safe band!

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.font = `900 ${baseFs}px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;

    const label = chunks[ci].replace(/^["']|["']$/g, "");
    const strokeW = Math.max(8, Math.round(baseFs * 0.22));
    ctx.shadowColor = "rgba(0,0,0,0.62)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.strokeStyle = "#291B24";
    ctx.lineWidth = strokeW;
    ctx.strokeText(label, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = isRewind ? "#E9D5FF" : isFrozen ? "#A5F3FC" : (ev.impact ? "#FCD34D" : "#FFFFFF");
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  // VIRAL REELS KINETIC POP-IN CAPTIONS (Screenshots 1, 2, 3!)
  _drawKineticSubtitle(ctx, ev, dispText, u, isFrozen, isRewind) {
    const raw = String(dispText || "").replace(/\s+/g, " ").trim();
    if (!raw) return;

    // Preserve *highlighted* word tokens from original text if language is VI
    const hiWords = new Set();
    if (this.lang === "vi" && Array.isArray(ev.spans)) {
      for (const sp of ev.spans) {
        if (sp.hi) {
          sp.text.split(/\s+/).forEach((w) => {
            const cleaned = w.replace(/[.,!?;:"'()]/g, "").toLowerCase();
            if (cleaned) hiWords.add(cleaned);
          });
        }
      }
    }

    // Split into short punchy Reels chunks (3-5 words, or 9-12 CJK chars)
    const hasSpaces = raw.includes(" ");
    const chunks = [];
    if (hasSpaces) {
      const words = raw.split(/\s+/);
      const chunkSize = this.height > this.width ? 3 : 5;
      for (let i = 0; i < words.length; i += chunkSize) {
        chunks.push(words.slice(i, i + chunkSize));
      }
    } else {
      const step = this.height > this.width ? 8 : 12;
      for (let i = 0; i < raw.length; i += step) {
        chunks.push([raw.slice(i, i + step)]);
      }
    }
    if (!chunks.length) return;

    const cIdx = Math.min(chunks.length - 1, Math.floor(clamp(u) * chunks.length));
    const localU = clamp(u * chunks.length - cIdx);
    const popScale = localU < 0.22 ? lerp(0.76, 1.0, easeOutBack(localU / 0.22)) : 1.0;
    const words = chunks[cIdx];

    const isPortrait = this.height > this.width;
    const baseFs = Math.round((this.width / (isPortrait ? 720 : 1280)) * (isPortrait ? 52 : 54));
    const y = isPortrait ? (this.styleMode === "flat_2d_story" ? this.height * 0.81 : this.height * 0.75) : this.height * 0.85;

    ctx.save();
    ctx.translate(this.width / 2, y);
    ctx.scale(popScale, popScale);
    ctx.font = `900 ${baseFs}px ${FONT_STACK}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;

    const upperWords = words.map((w) => (this.lang === "vi" || this.lang === "en") ? w.toUpperCase() : w);
    const sep = hasSpaces ? " " : "";
    const fullLine = upperWords.join(sep);
    const totalW = ctx.measureText(fullLine).width;
    let x = -totalW / 2;

    const strokeW = Math.max(8, Math.round(baseFs * 0.22));
    const activeWordIdx = Math.min(words.length - 1, Math.floor(localU * words.length));

    upperWords.forEach((uw, i) => {
      const origClean = words[i].replace(/[.,!?;:"'()]/g, "").toLowerCase();
      const isMarked = hiWords.has(origClean);
      const isHighlight = isMarked || ev.impact || (words.length >= 2 && i === activeWordIdx && (ev.emotion === "gian" || ev.emotion === "ngac_nhien"));
      const fill = isHighlight
        ? (isRewind ? "#c4b5fd" : isFrozen ? "#67e8f9" : "#ff4d2e")
        : "#ffffff";

      // Soft dark drop shadow for crisp lift over bright scenes
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.68)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = strokeW;
      ctx.strokeText(uw, x, 0);
      ctx.restore();

      ctx.fillStyle = fill;
      ctx.fillText(uw, x, 0);
      x += ctx.measureText(uw + sep).width;
    });
    ctx.restore();
  }

  _drawBadge(ctx, label, x, y, bg, fg) {
    const scale = this.width / 1280;
    const fs = Math.round(20 * Math.max(0.75, scale));
    ctx.font = `800 ${fs}px ${FONT_STACK}`;
    const padX = Math.round(16 * scale), padY = Math.round(8 * scale);
    const w = ctx.measureText(label).width + padX * 2, h = fs + padY * 2;
    ctx.fillStyle = bg;
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.32)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = fg; ctx.textBaseline = "middle"; ctx.textAlign = "left";
    ctx.fillText(label, x + padX, y + h / 2 + 1);
  }

  _drawMilestones(ctx, items, u, labels, tableMeta = null) {
    const w = Math.min(this.width * 0.78, 760);
    const fs = Math.round((this.width / 1280) * 23);
    const rowH = fs * 2.05;
    const h = items.length * rowH + (tableMeta && tableMeta.note ? 82 : 56);
    const x = (this.width - w) / 2, y = this.height * 0.11;
    ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    roundRectPath(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = tableMeta ? "#facc15" : "#38bdf8"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = tableMeta ? "#fde047" : "#38bdf8";
    ctx.font = `800 ${Math.round(fs * 0.85)}px ${FONT_STACK}`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    const hdr = (tableMeta && tableMeta.title) ? tableMeta.title : labels.milestone;
    ctx.fillText(hdr, x + 24, y + 14);
    if (tableMeta && tableMeta.note) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 ${Math.round(fs * 0.68)}px ${FONT_STACK}`;
      ctx.fillText(tableMeta.note, x + 24, y + 40);
    }
    const baseRowY = y + (tableMeta && tableMeta.note ? 68 : 48);
    items.forEach((it, idx) => {
      const reveal = easeOutCubic((u - idx * 0.14) / 0.24);
      if (reveal <= 0) return;
      ctx.globalAlpha = reveal;
      const ry = baseRowY + idx * rowH;
      ctx.fillStyle = it.hi ? "#ff4d2e" : "#fbbf24"; ctx.font = `800 ${fs}px ${FONT_STACK}`;
      ctx.fillText(`● ${it.label}:`, x + 24, ry);
      const lx = x + 42 + ctx.measureText(`● ${it.label}:`).width;
      ctx.fillStyle = it.hi ? "#fef08a" : "#f8fafc"; ctx.font = `600 ${fs}px ${FONT_STACK}`;
      ctx.fillText(it.value, lx, ry);
      ctx.globalAlpha = 1;
    });
  }

  _drawThoughtBubble(ctx, text, anchor) {
    const fs = Math.round((this.width / 1280) * 21);
    ctx.font = `italic 700 ${fs}px ${FONT_STACK}`;
    const maxW = Math.min(this.width * 0.44, 420);
    const lines = wrapLines(ctx, text, maxW);
    const padX = 18, padY = 12, lh = fs * 1.28;
    const bw = Math.min(maxW + padX * 2, Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2);
    const bh = lines.length * lh + padY * 2;
    const ax = anchor ? clamp(anchor.x, bw / 2 + 18, this.width - bw / 2 - 18) : this.width * 0.34;
    const ay = anchor ? clamp(anchor.y - bh - 18, 22, this.height * 0.45) : 72;
    ctx.fillStyle = "rgba(248, 250, 252, 0.96)";
    roundRectPath(ctx, ax - bw / 2, ay, bw, bh, 22); ctx.fill();
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(ax - 12, ay + bh + 10, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(ax - 22, ay + bh + 22, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0f172a"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    lines.forEach((ln, i) => ctx.fillText(ln, ax, ay + padY + i * lh));
  }

  _drawSubtitle(ctx, ev, dispText, isFrozen, isRewind, labels) {
    const scale = Math.min(this.width / 1280, 1.25);
    const fs = Math.round((this.height > this.width ? 34 : 30) * Math.max(0.75, scale));
    const maxW = this.width * 0.84;
    ctx.font = `800 ${fs}px ${FONT_STACK}`;
    const speakerPrefix = ev.type === "dialogue" ? `${ev.speaker}: ` : ev.type === "thought" ? `${ev.speaker} (${labels.thinks}): ` : "";
    const fullText = speakerPrefix + dispText;
    const lines = wrapLines(ctx, fullText, maxW);
    const lh = fs * 1.32, padX = 24, padY = 14;
    const boxW = Math.min(this.width * 0.92, Math.max(240, Math.max(...lines.map((l) => ctx.measureText(l).width)) + padX * 2));
    const boxH = lines.length * lh + padY * 2;
    const bx = (this.width - boxW) / 2, by = this.height - boxH - (this.height > this.width ? 56 : 24);
    ctx.fillStyle = isRewind ? "rgba(38, 12, 72, 0.78)" : isFrozen ? "rgba(12, 34, 54, 0.78)" : "rgba(12, 16, 26, 0.72)";
    roundRectPath(ctx, bx, by, boxW, boxH, 16); ctx.fill();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    lines.forEach((ln, i) => {
      const ly = by + padY + i * lh;
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,0.88)"; ctx.strokeText(ln, this.width / 2, ly);
      ctx.fillStyle = ev.type === "thought" ? "#bae6fd" : ev.impact ? "#fde047" : "#f8fafc";
      ctx.fillText(ln, this.width / 2, ly);
    });
  }

  _drawChapterCard() {
    // Intentionally disabled (v2.7.1): keep video seamless with zero in-video PHẦN/chapter screens.
  }

  _drawEndingCard(ctx, parts, u) {
    const a = clamp(u / 0.2);
    ctx.fillStyle = `rgba(10, 14, 26, ${0.90 * a})`;
    ctx.fillRect(0, 0, this.width, this.height);
    const s = this.width / 1280;
    ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    parts.forEach((pt, idx) => {
      const isLast = idx === parts.length - 1 && parts.length > 1;
      const fs = Math.round((isLast ? 28 : 40) * Math.max(0.68, s));
      ctx.font = `${isLast ? "700" : "900"} ${fs}px ${FONT_STACK}`;
      ctx.fillStyle = isLast ? "#fbbf24" : "#f8fafc";
      const lines = wrapLines(ctx, pt, this.width * 0.82);
      const baseY = this.height * (0.34 + idx * 0.16);
      lines.forEach((ln, li) => ctx.fillText(ln, this.width / 2, baseY + li * (fs * 1.25)));
    });
    ctx.globalAlpha = 1;
  }

  getTimelineSummary() {
    if (!this.timeline) return null;
    return {
      title: this.parsed.title,
      music: this.parsed.music,
      roles: this.parsed.roles,
      chapters: this.parsed.chapters,
      scenes: this.parsed.scenes,
      social: this.parsed.social,
      spokenCount: this.timeline.events.filter((e) => e.type !== "chapter").length,
      totalDuration: this.timeline.totalDuration,
      events: this.timeline.events.map((e) => ({
        id: e.id, type: e.type, speaker: e.speaker, text: e.text, displayText: e.displayText || e.text,
        emotion: e.emotion, t0: e.t0, t1: e.t1, dur: e.dur, timeMode: e.timeMode,
        choreo: e.choreo, location: e.location, locationRaw: e.locationRaw,
        milestones: e.milestones, endingParts: e.endingParts,
        counterHud: e.counterHud, counterNum: e.counterNum, prevCounterNum: e.prevCounterNum,
        statusHud: e.statusHud, charAges: e.charAges, camOverride: e.camOverride, silentDur: e.silentDur,
        overheadNumbers: e.overheadNumbers, overheadThemes: e.overheadThemes, overheadSwap: e.overheadSwap,
      })),
      sfxEvents: this.timeline.sfxEvents,
      propStats: this.propFactory.getStats(),
      recipeList: this.propFactory.getRecipeList(),
      missingVisuals: this.parsed?.missingVisuals || { scenes: [], props: [], actions: [], totalCount: 0 },
      customExtensions: Studio3DExtensions.getCatalogSummary(),
    };
  }

  grabFrameBase64(quality = 0.90) {
    return this.stageCanvas.toDataURL("image/jpeg", quality);
  }
}
