// Master 3D Story Video Engine: Three.js WebGL2 + Sculta WASM Props + 2D Cinematic HUD Composite
import * as THREE from "three";
import { parseScript, buildTimeline } from "./parser.js";
import { ScultaPropFactory } from "./sculta_props.js";
import { createCharacter3D, poseCharacter } from "./characters3d.js";
import { buildEnvironment3D } from "./scenes3d.js";

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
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

function clamp(v, a = 0, b = 1) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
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

export class Studio3DEngine {
  constructor() {
    this.stageCanvas = null;
    this.ctx = null;
    this.glCanvas = null;
    this.renderer = null;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    this.width = 1280;
    this.height = 720;
    this.propFactory = new ScultaPropFactory();

    this.parsed = null;
    this.timeline = null;
    this.envGroup = null;
    this.envMeta = null;
    this.currentEnvKey = "";
    this.characters = new Map();
    this.props = new Map();
    this.particles = [];
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.95);
    this.dirLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    this.dirLight.position.set(5, 9, 6);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 30;
    this.dirLight.shadow.camera.left = -10;
    this.dirLight.shadow.camera.right = 10;
    this.dirLight.shadow.camera.top = 10;
    this.dirLight.shadow.camera.bottom = -10;
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    this.rimLight.position.set(-5, 4, -5);
    this.scene.add(this.hemiLight, this.dirLight, this.rimLight);

    // Explosion/rewind particle spheres
    const pMatBase = [0xfef08a, 0xfb923c, 0xef4444, 0xf8fafc, 0xc4b5fd];
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.055 + (i % 4) * 0.025, 8, 6),
        new THREE.MeshBasicMaterial({ color: pMatBase[i % pMatBase.length] })
      );
      const ang = (i / 42) * Math.PI * 2 * 3;
      const elev = ((i % 7) - 2.5) * 0.25;
      m.userData = {
        dir: new THREE.Vector3(Math.cos(ang), elev + 0.35, Math.sin(ang)).normalize(),
        speed: 1.6 + (i % 6) * 0.55,
      };
      m.visible = false;
      this.particleGroup.add(m);
      this.particles.push(m);
    }

    this.curTime = 0;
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
    this.renderer.toneMappingExposure = 1.05;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    await this.propFactory.init(opts.wasmUrl || "/vendor/sculta/sculta.wasm");
  }

  setFormat(width, height) {
    this.width = width;
    this.height = height;
    if (this.stageCanvas) {
      this.stageCanvas.width = width;
      this.stageCanvas.height = height;
    }
    if (this.glCanvas) {
      this.glCanvas.width = width;
      this.glCanvas.height = height;
    }
    if (this.renderer) {
      this.renderer.setSize(width, height, false);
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
    if (this.characters.has(name)) return this.characters.get(name);
    const roleMeta = (this.parsed && this.parsed.roles && this.parsed.roles[name]) || {};
    const c = createCharacter3D(name, roleMeta.roleType || "");
    c.root.visible = false;
    this.scene.add(c.root);
    this.characters.set(name, c);
    return c;
  }

  async loadScript(scriptText, durationsSec = null, lipSyncEnvelopes = null) {
    this.parsed = parseScript(scriptText);
    this.timeline = buildTimeline(this.parsed, durationsSec, lipSyncEnvelopes);

    // Pre-create characters & compile all Sculta WASM 3D props needed for this script
    const neededChars = new Set(["Bi", "Hùng", "Linh", "Bố", "Cướp"]);
    Object.keys(this.parsed.roles).forEach((k) => neededChars.add(k));
    for (const cName of neededChars) {
      await this._ensureCharacter(cName);
    }

    const neededProps = new Set([
      "cuc_tay",
      "day_giay",
      "mat_na",
      "cay_choi",
      "dong_ho_bom",
      "chau_hoa",
      "sung",
      "vien_dan",
      "khay_com",
      "tia_lua",
      "bai_thi",
    ]);
    for (const b of this.parsed.beats) {
      if (b.prop && b.prop.key) neededProps.add(b.prop.key);
    }
    for (const k of Object.keys(this.parsed.customModels || {})) {
      neededProps.add(k);
    }
    for (const pKey of neededProps) {
      await this._ensureProp(pKey);
    }

    this.curTime = 0;
    this.seek(0);
    return this.getTimelineSummary();
  }

  _switchEnvironment(location, timeOfDay) {
    const key = `${location}::${timeOfDay}`;
    if (key === this.currentEnvKey && this.envGroup) return;
    if (this.envGroup) this.scene.remove(this.envGroup);
    this.envMeta = buildEnvironment3D(location, timeOfDay);
    this.envGroup = this.envMeta.root;
    this.scene.add(this.envGroup);
    this.currentEnvKey = key;
    this.scene.background = new THREE.Color(this.envMeta.skyColor);
    this.scene.fog = new THREE.Fog(this.envMeta.skyColor, 18, 42);

    if (timeOfDay === "toi") {
      this.hemiLight.intensity = 0.45;
      this.dirLight.intensity = 0.75;
      this.dirLight.color.setHex(0xbfdbfe);
      this.rimLight.color.setHex(0xfde047);
      this.rimLight.intensity = 0.85;
    } else if (timeOfDay === "chieu") {
      this.hemiLight.intensity = 0.8;
      this.dirLight.intensity = 1.65;
      this.dirLight.color.setHex(0xfdba74);
      this.rimLight.color.setHex(0x60a5fa);
      this.rimLight.intensity = 0.65;
    } else {
      this.hemiLight.intensity = 1.0;
      this.dirLight.intensity = 1.9;
      this.dirLight.color.setHex(0xfff7ed);
      this.rimLight.color.setHex(0x38bdf8);
      this.rimLight.intensity = 0.55;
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

  _sampleLipSync(ev, u, t) {
    if (!ev || ev.type === "chapter" || ev.type === "ending" || ev.type === "narrate" || ev.type === "thought") {
      return 0;
    }
    if (ev.lipSync && ev.lipSync.length > 0) {
      const idx = Math.min(ev.lipSync.length - 1, Math.floor(u * ev.lipSync.length));
      return clamp(ev.lipSync[idx], 0, 1);
    }
    return 0.25 + 0.55 * Math.abs(Math.sin(t * 14));
  }

  _hideAllDynamic() {
    this.characters.forEach((c) => { c.root.visible = false; });
    this.props.forEach((p) => { p.visible = false; });
    this.particles.forEach((m) => { m.visible = false; });
    if (this.envMeta && this.envMeta.glassBox) this.envMeta.glassBox.visible = false;
  }

  _placeChar(name, x, y, z, rotY, poseOpts) {
    const c = this.characters.get(name);
    if (!c) return null;
    c.root.visible = true;
    c.root.position.set(x, y, z);
    c.root.rotation.set(0, rotY, 0);
    poseCharacter(c, poseOpts);
    return c;
  }

  _placeProp(key, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    const p = this.props.get(key);
    if (!p) return null;
    p.visible = true;
    p.position.set(x, y, z);
    p.rotation.set(rx, ry, rz);
    p.scale.setScalar(s);
    return p;
  }

  _animateClock(ev, t) {
    const clock = this.envMeta && this.envMeta.clock;
    if (!clock) return;
    const rate = ev.timeMode === "freeze" ? 0 : ev.timeMode === "rewind" ? -4.5 : 1.0;
    const phase = ev.timeMode === "freeze" ? 1.2 : t * rate * 0.35;
    clock.minHand.rotation.z = -phase;
    clock.hourHand.rotation.z = -phase / 12;
  }

  seek(tSeconds) {
    if (!this.timeline || !this.renderer) return;
    this.curTime = clamp(tSeconds, 0, this.timeline.totalDuration);
    const { ev, u } = this._findEvent(this.curTime);
    if (!ev) return;

    const isFrozen = ev.timeMode === "freeze";
    const isRewind = ev.timeMode === "rewind";
    this._switchEnvironment(ev.location, ev.timeOfDay);
    this._hideAllDynamic();
    this._animateClock(ev, this.curTime);

    // Subtle floating balloons in bedroom
    if (this.envMeta && this.envMeta.balloons) {
      this.envMeta.balloons.forEach((b, i) => {
        b.position.y = 1.9 + (i % 2) * 0.35 + (isFrozen ? 0 : Math.sin(this.curTime * 1.8 + i) * 0.12);
      });
    }

    const mouth = this._sampleLipSync(ev, u, this.curTime);
    const isTalking = (who) => (ev.type === "dialogue" && ev.speaker === who ? mouth : 0);

    // Default camera target
    let camPos = new THREE.Vector3(0, 2.35, 6.4);
    let camLook = new THREE.Vector3(0, 1.35, -0.3);
    let thoughtAnchor = null;

    // --- SCENE-BY-SCENE 3D CHOREOGRAPHY ---
    const loc = ev.location;
    const ch = ev.choreo || "";

    if (loc === "lop_hoc") {
      if (ch === "exam_walk") {
        const bx = lerp(-2.4, 2.2, Math.sin(u * Math.PI * 0.85));
        const bz = lerp(0.8, -1.2, u);
        this._placeChar("Bi", bx, 0, bz, Math.PI * 0.3, { pose: "walk", emotion: "cuoi", t: this.curTime, mouthOpen: isTalking("Bi") });
        this._placeProp("bai_thi", 0, 0.83, -1.6, -Math.PI / 2, 0, 0.15, 1.35);
        camPos.set(3.2, 2.9, 4.4);
        camLook.set(0, 1.15, -0.8);
      } else {
        // Classic Bi & Hùng eraser throw / time-freeze sequence
        const bi = this._placeChar("Bi", -1.45, 0, 0.55, 1.1, {
          pose: ch === "throw_eraser" ? "sit" : isFrozen ? "gasp" : "sit",
          emotion: isFrozen || ch === "eraser_pass" ? "ngac_nhien" : ev.speaker === "Bi" ? ev.emotion : "binh_thuong",
          t: this.curTime,
          mouthOpen: isTalking("Bi"),
        });
        this._placeChar("Hùng", 1.85, 0, 0.35, -1.25, {
          pose: ch === "throw_eraser" ? "throw" : "idle",
          emotion: ev.speaker === "Hùng" ? ev.emotion : "gian",
          t: this.curTime,
          frozen: isFrozen,
          mouthOpen: isTalking("Hùng"),
        });

        // 3D Sculta Eraser flying -> STOPPING 1cm from Bi's nose -> flying past ear!
        if (ch === "throw_eraser") {
          const ex = lerp(1.5, -0.85, easeOutCubic(u));
          const ey = lerp(1.45, 1.48, u) + Math.sin(u * Math.PI) * 0.32;
          this._placeProp("cuc_tay", ex, ey, 0.45, u * 5, u * 8, u * 4, 1.9);
          camPos.set(0.2, 2.1, 5.2);
          camLook.set(0.15, 1.35, 0.45);
        } else if (ch === "eraser_freeze" || (ev.prop && ev.prop.key === "cuc_tay")) {
          // Dramatic side-angle close-up: clearly see Bi's face AND the floating Sculta eraser 1cm away!
          this._placeProp("cuc_tay", -0.82, 1.32, 0.58, 0.22, 0.35, -0.18, 1.65);
          camPos.set(-0.55, 1.55, 3.05);
          camLook.set(-1.12, 1.32, 0.55);
        } else if (ch === "eraser_pass") {
          const ex = lerp(-0.96, -3.2, easeOutCubic(u));
          this._placeProp("cuc_tay", ex, 1.48, 0.55, u * 9, u * 11, u * 6, 1.9);
          camPos.set(-1.3, 1.9, 3.6);
          camLook.set(-1.4, 1.35, 0.5);
        } else if (isFrozen) {
          this._placeProp("cuc_tay", -0.96, 1.44, 0.62, 0.25, 0.55, -0.22, 2.0);
          camPos.set(-0.4, 2.0, 4.3);
          camLook.set(-0.4, 1.4, 0.5);
        } else {
          camPos.set(0.2, 2.35, 5.8);
          camLook.set(0.15, 1.3, 0.35);
        }
        if (ev.type === "thought" && ev.speaker === "Bi" && bi) thoughtAnchor = bi.headGroup;
      }
    } else if (loc === "phong_ngu") {
      const bi = this._placeChar("Bi", 0.2, 0, 0.55, 0.2, {
        pose: ch === "training" ? "run" : ch === "training_done" ? "shout" : "sit",
        emotion: ch === "training_done" ? "cuoi" : "lo",
        t: this.curTime,
        mouthOpen: isTalking("Bi"),
      });
      camPos.set(0.4, 2.2, 4.9);
      camLook.set(0.1, 1.3, -0.3);
      if (ev.type === "thought" && bi) thoughtAnchor = bi.headGroup;
    } else if (loc === "cang_tin") {
      if (ch === "cafeteria_tie") {
        this._placeChar("Bi", -0.65, 0, 0.65, 0.9, { pose: "sit", emotion: "cuoi", t: this.curTime });
        this._placeChar("Hùng", 0.55, 0, 0.55, -1.1, { pose: "walk", emotion: "gian", t: this.curTime, frozen: true });
        this._placeProp("day_giay", 0.55, 0.12, 0.62, 0, 0.4, 0, 2.2);
        this._placeProp("khay_com", 0.85, 1.15, 0.72, 0, 0.2, 0, 1.35);
        camPos.set(0.25, 0.95, 2.45);
        camLook.set(0.42, 0.28, 0.58);
      } else if (ch === "cafeteria_fall") {
        this._placeChar("Bi", -1.65, 0, 0.5, 1.0, { pose: "idle", emotion: "cuoi", t: this.curTime });
        this._placeChar("Hùng", 0.65, 0, 0.55, -0.8, { pose: "fall", emotion: "gian", t: this.curTime, mouthOpen: isTalking("Hùng") });
        const fy = lerp(1.4, 0.25, easeOutCubic(u));
        this._placeProp("khay_com", 1.1 + u * 0.6, fy, 0.75, u * 4, u * 3, u * 2, 1.35);
        camPos.set(0.1, 1.9, 4.7);
        camLook.set(0.1, 0.85, 0.5);
      } else {
        this._placeChar("Bi", -1.15, 0, 0.5, 1.1, { pose: "idle", emotion: "lo", t: this.curTime });
        this._placeChar("Hùng", lerp(1.8, 0.75, u), 0, 0.5, -1.2, { pose: "walk", emotion: "cuoi", t: this.curTime, mouthOpen: isTalking("Hùng") });
        this._placeProp("khay_com", -0.85, 1.08, 0.72, 0, 0, 0, 1.25);
        camPos.set(0, 2.1, 5.2);
        camLook.set(0, 1.25, 0.4);
      }
    } else if (loc === "san_truong") {
      const potRescued = ch === "flowerpot_rescue" && ev.text.toLowerCase().includes("bế linh");
      if (potRescued) {
        const bx = lerp(0.1, -1.55, easeOutCubic(u));
        this._placeChar("Bi", bx, 0, 0.35, -0.9, { pose: "carry", emotion: "lo", t: this.curTime });
        this._placeChar("Linh", bx - 0.55, 0.15, 0.45, -0.8, { pose: "idle", emotion: "ngac_nhien", t: this.curTime, frozen: isFrozen });
        this._placeProp("chau_hoa", 0.35, lerp(4.2, 0.12, easeOutCubic(u)), -0.35, u * 2.5, 0.3, u * 1.8, 1.85);
      } else if (ch === "flowerpot_rescue") {
        this._placeChar("Linh", 0.15, 0, 0.35, 0.4, { pose: "walk", emotion: "binh_thuong", t: this.curTime });
        this._placeChar("Bi", -2.2, 0, 0.55, 1.2, { pose: "run", emotion: "ngac_nhien", t: this.curTime });
        this._placeProp("chau_hoa", 0.15, lerp(4.9, 1.9, u), 0.35, u * 2, 0.5, u * 1.4, 1.9);
      } else {
        this._placeChar("Bi", -0.85, 0, 0.4, 0.9, { pose: "idle", emotion: ev.speaker === "Bi" ? ev.emotion : "cuoi", t: this.curTime, mouthOpen: isTalking("Bi") });
        this._placeChar("Linh", 0.75, 0, 0.4, -0.9, { pose: "idle", emotion: ev.speaker === "Linh" ? ev.emotion : "ngac_nhien", t: this.curTime, mouthOpen: isTalking("Linh") });
      }
      camPos.set(-0.2, 2.5, 6.8);
      camLook.set(-0.1, 1.7, -0.5);
    } else if (loc === "trung_tam_thuong_mai") {
      // Bomb climax & Time-rewind!
      if (ch === "bomb_countdown" || ch === "bomb_glass" || ch === "bomb_explode" || ch === "bomb_rewind") {
        const showGlass = ch === "bomb_glass" || ch === "bomb_countdown";
        if (this.envMeta && this.envMeta.glassBox) this.envMeta.glassBox.visible = showGlass;
        const bomb = this._placeProp("dong_ho_bom", 0, 0.05, -0.45, 0, 0, 0, 1.9);
        if (bomb) {
          this.propFactory.updateBombClock(bomb, ev.bombClock || "00:03", isRewind);
        }
        const bi = this._placeChar("Bi", -1.45, 0, 0.25, 0.95, {
          pose: ch === "bomb_explode" ? "shout" : isRewind ? "hold_breath" : "run",
          emotion: ev.speaker === "Bi" ? ev.emotion : "lo",
          t: this.curTime,
          mouthOpen: isTalking("Bi"),
        });
        this._placeChar("Bố", 1.45, 0, 0.15, -0.95, {
          pose: "sit",
          emotion: ev.speaker === "Bố" ? ev.emotion : "lo",
          t: this.curTime,
          mouthOpen: isTalking("Bố"),
        });
        this._placeProp("cay_choi", 2.05, 0.0, 0.05, 0.2, 0.2, -0.4, 1.15);

        if (ch === "bomb_explode" || ch === "bomb_rewind") {
          const prog = ch === "bomb_explode" ? easeOutCubic(u) : 1 - easeOutCubic(u);
          this._placeProp("tia_lua", 0, 0.45, -0.45, this.curTime, this.curTime * 1.5, 0, 0.7 + prog * 3.8);
          this.particles.forEach((m) => {
            m.visible = true;
            const d = m.userData.dir;
            const dist = prog * m.userData.speed * 1.85;
            m.position.set(d.x * dist, 0.55 + Math.abs(d.y) * dist, -0.45 + d.z * dist);
          });
        }

        if (ch === "bomb_countdown" || ch === "bomb_rewind") {
          camPos.set(0, 1.35, 2.95);
          camLook.set(0, 0.45, -0.45);
        } else {
          camPos.set(0, 2.15, 5.2);
          camLook.set(0, 1.0, -0.3);
        }
        if (ev.type === "thought" && bi) thoughtAnchor = bi.headGroup;
      } else if (ch === "robbers_tied" || ch === "crowd_applause") {
        this._placeChar("Cướp", 0.25, 0, -1.0, 0.6, { pose: "tied", emotion: "gian", tied: true, maskOn: false });
        this._placeChar("Bi", -1.1, 0, 0.45, 0.55, { pose: ch === "crowd_applause" ? "clap" : "idle", emotion: "cuoi", t: this.curTime, mouthOpen: isTalking("Bi") });
        this._placeChar("Bố", 1.35, 0, 0.35, -0.65, { pose: "idle", emotion: "cuoi", t: this.curTime, mouthOpen: isTalking("Bố") });
        this._placeChar("Linh", -2.15, 0, 0.7, 0.75, { pose: ch === "crowd_applause" ? "clap" : "run", emotion: "cuoi", t: this.curTime, mouthOpen: isTalking("Linh") });
        this._placeProp("cay_choi", 1.65, 0.0, 0.55, 0, 0.3, -0.15, 1.1);
        camPos.set(0, 2.25, 6.2);
        camLook.set(0, 1.15, 0);
      } else if (ch === "bullet_freeze" || ch === "dad_swat_bullet" || ch === "robber_ko" || ev.cast.includes("Bố")) {
        const dadHere = ch === "dad_swat_bullet" || ch === "robber_ko" || ev.speaker === "Bố" || ev.text.toLowerCase().includes("bố");
        this._placeChar("Bi", -1.65, 0, 0.45, 1.1, { pose: "gasp", emotion: "ngac_nhien", t: this.curTime, mouthOpen: isTalking("Bi") });
        this._placeChar("Cướp", 1.95, 0, 0.35, -1.25, {
          pose: ch === "robber_ko" ? "fall" : "aim",
          emotion: "gian",
          maskOn: false,
          frozen: isFrozen && ch !== "robber_ko",
          mouthOpen: isTalking("Cướp"),
        });
        if (ch !== "robber_ko") {
          this._placeProp("sung", 1.35, 1.25, 0.35, 0, Math.PI, 0, 1.35);
        }
        if (dadHere) {
          const dadX = ch === "dad_swat_bullet" ? lerp(0.95, 0.25, easeOutCubic(u)) : 0.05;
          this._placeChar("Bố", dadX, 0, 0.15, 0.55, {
            pose: ch === "dad_swat_bullet" ? (ev.text.includes("cú đấm") ? "punch" : "swat") : "idle",
            emotion: ev.speaker === "Bố" ? ev.emotion : "cuoi",
            t: this.curTime,
            mouthOpen: isTalking("Bố"),
          });
          this._placeProp("cay_choi", dadX - 0.38, 0.05, 0.32, 0.15, 0.3, 0.22, 1.18);
        }
        // Floating bullet!
        if (ch === "bullet_freeze" || ch === "dad_swat_bullet") {
          const bx = ch === "bullet_freeze" ? lerp(0.9, -0.5, u) : 0.05;
          const by = ch === "dad_swat_bullet" ? lerp(1.26, 2.2, easeOutCubic(u)) : 1.26;
          this._placeProp("vien_dan", bx, by, 0.42, 0, Math.PI, ch === "dad_swat_bullet" ? 0.65 : 0, 3.2);
          if (ch === "bullet_freeze") {
            camPos.set(-0.25, 1.48, 2.75);
            camLook.set(-0.35, 1.28, 0.42);
          } else {
            camPos.set(0.2, 2.05, 5.2);
            camLook.set(0.2, 1.25, 0.25);
          }
        } else {
          camPos.set(0.05, 2.15, 5.6);
          camLook.set(0, 1.25, 0.25);
        }
        if (ev.type === "thought" && ev.speaker === "Bi") {
          thoughtAnchor = this.characters.get("Bi").headGroup;
        }
      } else {
        // Mall robbery, reveal mask, silent frozen fight
        const biX = ch === "frozen_fight" ? -0.65 + Math.sin(u * Math.PI * 2) * 0.25 : -1.55;
        const robX = ch === "frozen_fight" ? 0.55 - Math.sin(u * Math.PI * 2) * 0.25 : 1.75;
        const maskOn = !(ch === "robber_reveal" || ch === "frozen_fight" || ch === "robber_shoot");
        const bi = this._placeChar("Bi", biX, 0, 0.45, 1.15, {
          pose: ch === "frozen_fight" ? "fight" : isFrozen ? "run" : "idle",
          emotion: ev.speaker === "Bi" ? ev.emotion : "lo",
          t: this.curTime,
          mouthOpen: isTalking("Bi"),
        });
        const rob = this._placeChar("Cướp", robX, 0, 0.35, -1.2, {
          pose: ch === "frozen_fight" ? "fight" : ch === "robber_shoot" || ch === "gun_aim_freeze" ? "aim" : "idle",
          emotion: "gian",
          maskOn,
          frozen: false,
          mouthOpen: isTalking("Cướp"),
        });
        if (!ev.cast.includes("Linh") ? false : true) {
          this._placeChar("Linh", -2.55, 0, -0.35, 0.9, { pose: "gasp", emotion: "lo", frozen: isFrozen });
        }
        if (ch === "robber_reveal") {
          this._placeProp("mat_na", robX - 0.15, 1.32, 0.85, 0.15, -0.4, 0, 1.85);
          camPos.set(robX - 0.35, 1.82, 2.75);
          camLook.set(robX, 1.55, 0.35);
        } else if (ch === "gun_aim_freeze" || ch === "robber_shoot") {
          this._placeProp("sung", robX - 0.55, 1.25, 0.38, 0, Math.PI, 0, 1.35);
          camPos.set(0.15, 1.95, 4.9);
          camLook.set(0.15, 1.25, 0.35);
        } else {
          camPos.set(0, 2.2, 5.8);
          camLook.set(0, 1.25, 0.25);
        }
        if (ev.type === "thought" && ev.speaker === "Bi" && bi) thoughtAnchor = bi.headGroup;
        if (ch === "robber_reveal" && !thoughtAnchor && rob && ev.type === "thought") thoughtAnchor = rob.headGroup;
      }
    }

    // Subtle cinematic camera dolly push during beat
    const drift = (u - 0.5) * 0.28;
    if (ev.cameraHint === "closeup_prop" || ev.cameraHint === "closeup_bullet") {
      camPos.z -= drift * 0.6;
    } else if (!isFrozen) {
      camPos.x += drift * 0.6;
      camPos.z -= u * 0.25;
    }
    if (ev.impact) {
      camPos.z *= 0.84;
      camPos.x += Math.sin(u * 40) * 0.04 * (1 - u);
    }

    this.camera.position.copy(camPos);
    this.camera.lookAt(camLook);

    // Render WebGL2 3D scene
    this.renderer.render(this.scene, this.camera);

    // Project thought bubble anchor into 2D screen coordinates
    let thoughtPos = null;
    if (thoughtAnchor) {
      const wp = new THREE.Vector3();
      thoughtAnchor.getWorldPosition(wp);
      wp.y += 0.58;
      wp.project(this.camera);
      thoughtPos = {
        x: (wp.x * 0.5 + 0.5) * this.width,
        y: (-wp.y * 0.5 + 0.5) * this.height,
      };
    }

    // --- 2D COMPOSITE & CINEMATIC FX / SUBTITLES ---
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);

    if (isFrozen) {
      ctx.filter = "grayscale(100%) contrast(116%) brightness(98%)";
    } else if (isRewind) {
      ctx.filter = "sepia(32%) hue-rotate(215deg) saturate(155%) contrast(112%)";
    } else {
      ctx.filter = "none";
    }
    ctx.drawImage(this.glCanvas, 0, 0, this.width, this.height);
    ctx.filter = "none";

    // Vignette
    const vig = ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.height * 0.28,
      this.width / 2, this.height / 2, this.width * 0.72
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, isFrozen ? "rgba(5,12,24,0.58)" : isRewind ? "rgba(38,14,72,0.52)" : "rgba(0,0,0,0.34)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    // Shockwave ring on freeze transition
    if (ev.shockwave && u < 0.55) {
      const p = easeOutCubic(u / 0.55);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - p) * 0.85})`;
      ctx.lineWidth = Math.max(2, (1 - p) * 18);
      ctx.beginPath();
      ctx.arc(this.width / 2, this.height / 2, p * this.width * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Blinding explosion flash
    if (ev.flashWhite && u < 0.65) {
      const alpha = u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.4;
      ctx.fillStyle = `rgba(255, 248, 220, ${clamp(alpha) * 0.92})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Chapter Title Card overlay
    if (ev.type === "chapter") {
      this._drawChapterCard(ctx, ev.text, u);
    } else if (ev.type === "ending") {
      this._drawEndingCard(ctx, ev.endingParts || [ev.text], u);
    } else {
      // Top-left breath / status HUD
      if (ev.breathHud) {
        this._drawBadge(
          ctx,
          ev.breathHud,
          28,
          26,
          isRewind ? "rgba(109,40,217,0.88)" : isFrozen ? "rgba(14,116,144,0.88)" : "rgba(15,23,42,0.82)",
          "#f8fafc"
        );
      }
      if (ev.scoreBadge) {
        this._drawBadge(ctx, `★ ${ev.scoreBadge}`, this.width - 190, 26, "rgba(220,38,38,0.92)", "#fef08a");
      }
      if (ev.milestones && ev.milestones.length) {
        this._drawMilestones(ctx, ev.milestones, u);
      }
      if (ev.type === "thought") {
        this._drawThoughtBubble(ctx, ev.speaker, ev.text, thoughtPos);
      }
      // Subtitles
      this._drawSubtitle(ctx, ev, isFrozen, isRewind);
    }

    ctx.restore();
  }

  _drawBadge(ctx, label, x, y, bg, fg) {
    const scale = this.width / 1280;
    const fs = Math.round(22 * Math.max(0.75, scale));
    ctx.font = `800 ${fs}px "Segoe UI", system-ui, sans-serif`;
    const padX = Math.round(18 * scale);
    const padY = Math.round(10 * scale);
    const w = ctx.measureText(label).width + padX * 2;
    const h = fs + padY * 2;
    ctx.fillStyle = bg;
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(label, x + padX, y + h / 2 + 1);
  }

  _drawMilestones(ctx, items, u) {
    const w = Math.min(this.width * 0.78, 720);
    const fs = Math.round((this.width / 1280) * 26);
    const rowH = fs * 2.15;
    const h = items.length * rowH + 62;
    const x = (this.width - w) / 2;
    const y = this.height * 0.14;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRectPath(ctx, x, y, w, h, 20);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.font = `800 ${Math.round(fs * 0.82)}px "Segoe UI", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("TIẾN TRÌNH LUYỆN NÍN THỞ", x + 28, y + 18);

    items.forEach((it, idx) => {
      const reveal = easeOutCubic((u - idx * 0.18) / 0.28);
      if (reveal <= 0) return;
      ctx.globalAlpha = reveal;
      const ry = y + 54 + idx * rowH;
      ctx.fillStyle = "#fbbf24";
      ctx.font = `800 ${fs}px "Segoe UI", sans-serif`;
      ctx.fillText(`● ${it.label}:`, x + 28, ry);
      const lx = x + 48 + ctx.measureText(`● ${it.label}:`).width;
      ctx.fillStyle = "#f8fafc";
      ctx.font = `600 ${fs}px "Segoe UI", sans-serif`;
      ctx.fillText(it.value, lx, ry);
      ctx.globalAlpha = 1;
    });
  }

  _drawThoughtBubble(ctx, speaker, text, anchor) {
    const scale = this.width / 1280;
    const fs = Math.round(24 * Math.max(0.75, scale));
    ctx.font = `700 ${fs}px "Segoe UI", sans-serif`;
    const maxW = Math.min(460 * scale, this.width * 0.56);
    const lines = wrapLines(ctx, text, maxW);
    const lh = fs * 1.32;
    const bw = Math.min(this.width - 40, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 44);
    const bh = lines.length * lh + 32;
    const cx = anchor ? clamp(anchor.x, bw / 2 + 24, this.width - bw / 2 - 24) : this.width / 2;
    const cy = anchor ? clamp(anchor.y - bh / 2 - 12, bh / 2 + 50, this.height * 0.55) : this.height * 0.24;

    ctx.fillStyle = "rgba(255,255,255,0.94)";
    roundRectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 24);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((ln, idx) => {
      const ly = cy + (idx - (lines.length - 1) / 2) * lh;
      ctx.fillText(ln, cx, ly);
    });
  }

  _drawChapterCard(ctx, title, u) {
    const fade = u < 0.18 ? u / 0.18 : u > 0.82 ? (1 - u) / 0.18 : 1;
    ctx.fillStyle = `rgba(7, 10, 20, ${0.86 * clamp(fade)})`;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = clamp(fade);
    const scale = this.width / 1280;
    ctx.fillStyle = "#fbbf24";
    ctx.font = `800 ${Math.round(24 * scale)}px "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CHƯƠNG TIẾP THEO", this.width / 2, this.height / 2 - 48 * scale);

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(58 * scale)}px "Segoe UI", sans-serif`;
    const lines = wrapLines(ctx, title, this.width * 0.82);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, this.width / 2, this.height / 2 + 12 * scale + idx * 66 * scale);
    });
    ctx.globalAlpha = 1;
  }

  _drawEndingCard(ctx, parts, u) {
    const fade = clamp(u / 0.2);
    ctx.fillStyle = `rgba(9, 12, 24, ${0.9 * fade})`;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = fade;
    const scale = this.width / 1280;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    parts.forEach((p, idx) => {
      const isLast = idx === parts.length - 1;
      const fs = Math.round((isLast ? 30 : 44) * scale);
      ctx.font = `${isLast ? 600 : 900} ${fs}px "Segoe UI", sans-serif`;
      ctx.fillStyle = isLast ? "#fbbf24" : "#f8fafc";
      const lines = wrapLines(ctx, p, this.width * 0.82);
      const yBase = this.height * 0.36 + idx * 82 * scale;
      lines.forEach((ln, li) => ctx.fillText(ln, this.width / 2, yBase + li * fs * 1.25));
    });
    ctx.globalAlpha = 1;
  }

  _drawSubtitle(ctx, ev, isFrozen, isRewind) {
    const scale = Math.max(0.72, this.width / 1280);
    const fs = Math.round((this.width > this.height ? 34 : 40) * scale);
    ctx.font = `800 ${fs}px "Segoe UI", system-ui, sans-serif`;
    const maxW = this.width * 0.86;
    const speakerPrefix = ev.type === "dialogue" ? `${ev.speaker}: ` : ev.type === "thought" ? `(${ev.speaker} nghĩ) ` : "";
    const fullText = speakerPrefix + ev.text;
    const lines = wrapLines(ctx, fullText, maxW);
    const lh = fs * 1.28;
    const boxH = lines.length * lh + 26 * scale;
    const boxW = Math.min(this.width * 0.92, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 52 * scale);
    const bx = (this.width - boxW) / 2;
    const by = this.height - boxH - Math.round(36 * scale);

    ctx.fillStyle = isRewind ? "rgba(46,16,101,0.82)" : isFrozen ? "rgba(8,47,73,0.82)" : "rgba(10,14,26,0.78)";
    roundRectPath(ctx, bx, by, boxW, boxH, 18 * scale);
    ctx.fill();

    // Build highlight set
    const hiWords = new Set();
    for (const sp of ev.spans || []) {
      if (sp.hi) {
        sp.text.toLowerCase().split(/\s+/).filter(Boolean).forEach((w) => hiWords.add(w.replace(/[.,!?…:;"]/g, "")));
      }
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    lines.forEach((ln, li) => {
      const y = by + 13 * scale + (li + 0.5) * lh;
      const lineW = ctx.measureText(ln).width;
      let x = this.width / 2 - lineW / 2;
      const tokens = ln.split(" ");
      for (const tok of tokens) {
        const clean = tok.toLowerCase().replace(/[.,!?…:;":()]/g, "");
        const isHi = hiWords.has(clean) && clean.length > 0;
        const isSpk = li === 0 && speakerPrefix && tok.endsWith(":");
        ctx.fillStyle = isSpk ? "#38bdf8" : isHi ? "#fbbf24" : "#ffffff";
        ctx.fillText(tok, x, y);
        x += ctx.measureText(tok + " ").width;
      }
    });
  }

  grabFrameBase64(quality = 0.9) {
    return this.stageCanvas.toDataURL("image/jpeg", quality);
  }

  getTimelineSummary() {
    if (!this.timeline) return null;
    return {
      title: this.timeline.title,
      music: this.timeline.music,
      totalDuration: this.timeline.totalDuration,
      eventCount: this.timeline.events.length,
      spokenCount: this.timeline.spokenCount,
      scenes: this.timeline.scenes,
      chapters: this.timeline.chapters,
      roles: this.timeline.roles,
      social: this.timeline.social,
      events: this.timeline.events.map((e) => ({
        id: e.id,
        type: e.type,
        speaker: e.speaker,
        text: e.text,
        t0: e.t0,
        t1: e.t1,
        dur: e.dur,
        location: e.location,
        locationRaw: e.locationRaw,
        timeMode: e.timeMode,
        choreo: e.choreo,
        chapter: e.chapter,
      })),
      sfxEvents: this.timeline.sfxEvents,
      propStats: this.propFactory.getStats(),
      recipeList: this.propFactory.getRecipeList(),
    };
  }
}
