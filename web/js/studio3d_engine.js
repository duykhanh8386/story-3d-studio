// Master 3D Story Video Engine v1.1:
// Authentic Roblox R15 + Toggleable Toon Outlines + 7-Viseme Lip-Sync + Generic Script Director
import * as THREE from "three";
import { parseScript, buildTimeline } from "./parser.js";
import { ScultaPropFactory } from "./sculta_props.js";
import { createCharacter3D, poseCharacter } from "./characters3d.js";
import { buildEnvironment3D } from "./scenes3d.js";

const VISEME_NAMES = ["closed", "aa", "ee", "oh", "fv", "shout", "puff"];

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

function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 3); }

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

// Compute syllable-accurate viseme from Vietnamese/English text for live preview
function textToViseme(text, u, emotion) {
  const s = String(text || "").trim();
  if (!s) return { open: 0, viseme: "closed" };
  const idx = Math.min(s.length - 1, Math.floor(clamp(u) * s.length));
  const ch = s[idx].toLowerCase();
  if (" .,!?;:…\"'".includes(ch)) return { open: 0.04, viseme: "closed" };
  const wave = 0.45 + 0.55 * Math.abs(Math.sin(u * Math.PI * Math.max(4, s.split(/\s+/).length * 1.4)));
  if ("aăâàáảãạằắẳẵặầấẩẫậ".includes(ch)) {
    return { open: wave, viseme: emotion === "gian" ? "shout" : "aa" };
  }
  if ("oôơòóỏõọồốổỗộờớởỡợuưùúủũụừứửữự".includes(ch)) {
    return { open: wave * 0.9, viseme: "oh" };
  }
  if ("eêiỳýỷỹỵèéẻẽẹềếểễệìíỉĩịy".includes(ch)) {
    return { open: wave * 0.85, viseme: "ee" };
  }
  return { open: wave * 0.4, viseme: "fv" };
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
    this.styleMode = "roblox_pbr"; // "roblox_pbr" | "roblox_toon"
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

    // Bright crisp Roblox Studio lighting
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x64748b, 1.25);
    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    this.dirLight.position.set(5, 10, 7);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 30;
    this.dirLight.shadow.camera.left = -10;
    this.dirLight.shadow.camera.right = 10;
    this.dirLight.shadow.camera.top = 10;
    this.dirLight.shadow.camera.bottom = -10;
    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.72);
    this.rimLight.position.set(-5, 5, -4);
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
    this.renderer.toneMappingExposure = 1.12;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    await this.propFactory.init(opts.wasmUrl || "/vendor/sculta/sculta.wasm");
  }

  setStyleMode(mode) {
    this.styleMode = mode === "roblox_toon" ? "roblox_toon" : "roblox_pbr";
    const toon = this.styleMode === "roblox_toon";
    this.characters.forEach((c) => c.setToonMode && c.setToonMode(toon));
    if (this.envMeta && this.envMeta.extras) {
      this.envMeta.extras.forEach((e) => e.setToonMode && e.setToonMode(toon));
    }
    if (this.timeline) this.seek(this.curTime);
  }

  setFormat(width, height) {
    this.width = width;
    this.height = height;
    if (this.stageCanvas) { this.stageCanvas.width = width; this.stageCanvas.height = height; }
    if (this.glCanvas) { this.glCanvas.width = width; this.glCanvas.height = height; }
    if (this.renderer) this.renderer.setSize(width, height, false);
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
    if (this.characters.has(name)) {
      const existing = this.characters.get(name);
      existing.setToonMode && existing.setToonMode(this.styleMode === "roblox_toon");
      return existing;
    }
    const c = createCharacter3D(name, roleMeta.roleType || "");
    c.setToonMode && c.setToonMode(this.styleMode === "roblox_toon");
    c.root.visible = false;
    this.scene.add(c.root);
    this.characters.set(name, c);
    return c;
  }

  async loadScript(scriptText, durationsSec = null, lipSyncEnvelopes = null) {
    this.parsed = parseScript(scriptText);
    this.timeline = buildTimeline(this.parsed, durationsSec, lipSyncEnvelopes);

    // Ensure every character declared in ANY script exists (plus sample defaults lazily when needed)
    const neededChars = new Set(Object.keys(this.parsed.roles || {}));
    for (const s of this.parsed.scenes || []) (s.cast || []).forEach((n) => neededChars.add(n));
    for (const cName of neededChars) await this._ensureCharacter(cName);

    const neededProps = new Set(this.propFactory.getRecipeList().map((r) => r.key));
    for (const b of this.parsed.beats) {
      if (b.prop && b.prop.key) neededProps.add(b.prop.key);
    }
    for (const k of Object.keys(this.parsed.customModels || {})) neededProps.add(k);
    for (const pKey of neededProps) await this._ensureProp(pKey);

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
    if (this.envMeta.extras) {
      this.envMeta.extras.forEach((e) => e.setToonMode && e.setToonMode(this.styleMode === "roblox_toon"));
    }
    this.scene.add(this.envGroup);
    this.currentEnvKey = key;
    this.scene.background = new THREE.Color(this.envMeta.skyColor);
    this.scene.fog = new THREE.Fog(this.envMeta.skyColor, 20, 48);

    // Always keep characters & faces clearly lit — cozy twilight for "toi", NEVER pitch black!
    if (timeOfDay === "toi") {
      this.hemiLight.intensity = 0.92;
      this.dirLight.intensity = 1.15;
      this.dirLight.color.setHex(0xe0e7ff);
      this.rimLight.color.setHex(0xfde68a);
      this.rimLight.intensity = 0.95;
    } else if (timeOfDay === "chieu") {
      this.hemiLight.intensity = 1.12;
      this.dirLight.intensity = 1.85;
      this.dirLight.color.setHex(0xfed7aa);
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.72;
    } else {
      this.hemiLight.intensity = 1.28;
      this.dirLight.intensity = 1.95;
      this.dirLight.color.setHex(0xfffbeb);
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.70;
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
    if (!ev || ev.type === "chapter" || ev.type === "ending") {
      return { open: 0, viseme: "closed" };
    }
    if (ev.type !== "dialogue") return { open: 0, viseme: "closed" };
    if (ev.lipSync && ev.lipSync.length > 0) {
      const idx = Math.min(ev.lipSync.length - 1, Math.floor(u * ev.lipSync.length));
      const frame = ev.lipSync[idx];
      if (Array.isArray(frame)) {
        const rms = clamp(frame[0], 0, 1);
        const vName = VISEME_NAMES[frame[1]] || (rms > 0.12 ? "aa" : "closed");
        return { open: rms, viseme: ev.emotion === "gian" && rms > 0.55 ? "shout" : vName };
      }
      const rms = clamp(Number(frame) || 0, 0, 1);
      return { open: rms, viseme: rms > 0.15 ? (ev.emotion === "gian" ? "shout" : "aa") : "closed" };
    }
    return textToViseme(ev.text, u, ev.emotion);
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

  // Generic multi-character staging director — works for ANY new user script!
  _stageGenericBeat(ev, u, lip, isFrozen) {
    const cast = ev.cast && ev.cast.length ? ev.cast : [...this.characters.keys()].slice(0, 3);
    const loc = ev.location;
    const actor = ev.activeActor || cast[0];
    const target = ev.targetActor || cast.find((x) => x !== actor) || "";
    const basePose = ev.inferredPose || "idle";
    const isConfront = basePose === "grab_collar" || basePose === "pinned";

    const camPos = new THREE.Vector3(0, 2.05, 5.4);
    const camLook = new THREE.Vector3(0, 1.38, -0.4);
    let thoughtAnchor = null;
    const placed = new Map();

    // Base Z anchor (near lockers in hallway!)
    const zBase = loc === "hanh_lang" ? -1.45 : loc === "lop_hoc" ? 0.5 : 0.25;
    const n = cast.length;

    cast.forEach((name, idx) => {
      const isActor = name === actor;
      const isTarget = name === target;
      let x = n === 1 ? 0 : lerp(-1.25 * Math.min(2.2, (n - 1) * 0.85), 1.25 * Math.min(2.2, (n - 1) * 0.85), idx / Math.max(1, n - 1));
      let z = zBase + (idx % 2 === 0 ? 0.15 : -0.15);
      let pose = "idle";
      let emo = "binh_thuong";
      let talkLip = { open: 0, viseme: "closed" };

      if (isConfront && n >= 2 && (isActor || isTarget)) {
        // Dramatic hallway bully confrontation framing (clean separation, talking mouth active!)
        if (isActor) { x = -0.68; z = zBase + 0.08; pose = "grab_collar"; emo = ev.emotion || "gian"; }
        if (isTarget) { x = 0.48; z = zBase - 0.12; pose = "pinned"; emo = "lo"; }
        if (ev.type === "dialogue" && ev.speaker === name) talkLip = lip;
      } else if (isConfront) {
        // Push bystander cast cleanly out to the sides so nobody overlaps Minh or Khôi!
        const sideSign = idx % 2 === 0 ? 1 : -1;
        x = sideSign * (1.75 + Math.floor(idx / 2) * 0.85);
        z = zBase - 0.05;
        pose = "hands_on_hips";
        emo = "cuoi";
      } else {
        if (isActor) {
          pose = basePose;
          emo = ev.emotion || "binh_thuong";
          if (ev.type === "dialogue" && ev.speaker === name) talkLip = lip;
        } else if (ev.type === "dialogue" && ev.speaker === name) {
          pose = "talk";
          emo = ev.emotion || "binh_thuong";
          talkLip = lip;
        } else if (isTarget && basePose === "talk") {
          emo = ev.emotion === "gian" ? "lo" : "binh_thuong";
        }
      }

      if (basePose === "walk" && isActor) {
        x += lerp(-0.9, 0.9, u);
      }
      if (basePose === "run" && isActor) {
        x += lerp(-1.8, 1.4, u);
      }

      const rotY = n === 1 ? 0.12 : x < 0 ? 0.82 : -0.82;
      const lookX = n === 1 ? 0 : x < 0 ? 0.35 : -0.35;
      const c = this._placeChar(name, x, 0, z, rotY, {
        pose,
        emotion: emo,
        t: this.curTime,
        u,
        mouthOpen: talkLip.open,
        viseme: talkLip.viseme,
        frozen: isFrozen && !isActor,
        lookX,
      });
      if (c) placed.set(name, { c, x, z });
      if (ev.type === "thought" && ev.speaker === name && c) thoughtAnchor = c.headGroup;
    });

    // Display prop from CẬN: or auto-detected noun!
    const propKey = (ev.prop && ev.prop.key) || ev.autoProp || "";
    if (propKey && this.props.has(propKey)) {
      const aInfo = placed.get(actor);
      if (ev.prop && ev.prop.key) {
        this._placeProp(propKey, 0, 1.35, 0.85, 0.18, this.curTime * 0.6, 0, 2.15);
        camPos.set(0.3, 1.55, 2.9);
        camLook.set(0, 1.32, 0.8);
        return { camPos, camLook, thoughtAnchor };
      } else if (aInfo) {
        const px = aInfo.x + (aInfo.x < 0 ? 0.42 : -0.42);
        this._placeProp(propKey, px, propKey === "cay_choi" ? 0.05 : 1.18, aInfo.z + 0.36, 0, 0.3, 0, propKey === "dien_thoai" ? 1.5 : 1.1);
      }
    }

    // Dynamic camera angle rotation
    const aPos = placed.get(actor);
    if (ev.cameraHint === "closeup_speaker" && aPos) {
      camPos.set(aPos.x + (aPos.x < 0 ? 0.95 : -0.95), 1.66, aPos.z + 2.05);
      camLook.set(aPos.x, 1.48, aPos.z);
    } else if (isConfront) {
      camPos.set(0.0, 1.68, zBase + 3.65);
      camLook.set(0.0, 1.42, zBase);
    } else if (ev.cameraHint === "ots_confront" && aPos) {
      camPos.set(aPos.x + (aPos.x < 0 ? -1.4 : 1.4), 1.72, aPos.z + 2.65);
      camLook.set(0, 1.42, zBase);
    } else {
      camPos.set(0, 1.98, zBase + 4.95);
      camLook.set(0, 1.38, zBase);
    }

    return { camPos, camLook, thoughtAnchor };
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

    const lip = this._sampleLipSync(ev, u);
    const lipFor = (who) => (ev.type === "dialogue" && ev.speaker === who ? lip : { open: 0, viseme: "closed" });

    let camPos = new THREE.Vector3(0, 2.05, 5.4);
    let camLook = new THREE.Vector3(0, 1.38, -0.4);
    let thoughtAnchor = null;

    const ch = ev.choreo || "";
    const hasChar = (n) => this.characters.has(n);

    // --- SIGNATURE MULTI-OBJECT SET-PIECES (when matching choreography & cast exist) ---
    if (ch === "training_montage" && hasChar("Bi") && ev.location === "phong_ngu") {
      // 3-phase literal montage: swimming -> inflating balloon -> dunking face in water basin!
      if (u < 0.34) {
        this._placeChar("Bi", -0.1, 0, 0.45, 0.25, { pose: "swim_practice", emotion: "lo", t: this.curTime, u });
        camPos.set(0.5, 2.0, 4.1);
        camLook.set(-0.1, 1.25, 0.45);
      } else if (u < 0.67) {
        const bp = (u - 0.34) / 0.33;
        this._placeChar("Bi", 0.0, 0, 0.45, 0.32, { pose: "blow_balloon", emotion: "lo", viseme: "puff", t: this.curTime, u });
        this._placeProp("bong_bay", 0.22, 1.36, 0.88, 0, 0, 0, 0.45 + bp * 1.35);
        camPos.set(0.55, 1.72, 2.85);
        camLook.set(0.05, 1.40, 0.55);
      } else {
        this._placeChar("Bi", 0.2, 0, 0.28, 0.0, { pose: "dunk_face", emotion: "lo", viseme: "puff", t: this.curTime, u });
        camPos.set(1.65, 1.75, 2.55);
        camLook.set(0.2, 0.92, 0.82);
      }
    } else if ((ch === "throw_eraser" || ch === "eraser_freeze" || ch === "eraser_pass") && hasChar("Bi") && hasChar("Hùng")) {
      const bi = this._placeChar("Bi", -1.4, 0, 0.55, 1.05, {
        pose: ch === "throw_eraser" ? "sit" : isFrozen ? "gasp" : "sit",
        emotion: isFrozen || ch === "eraser_pass" ? "ngac_nhien" : "binh_thuong",
        t: this.curTime,
        u,
      });
      const hLip = lipFor("Hùng");
      this._placeChar("Hùng", 1.85, 0, 0.35, -1.2, {
        pose: ch === "throw_eraser" ? "throw" : "hands_on_hips",
        emotion: "gian",
        t: this.curTime,
        u,
        frozen: isFrozen,
        mouthOpen: hLip.open,
        viseme: hLip.viseme,
      });
      if (ch === "throw_eraser") {
        const ex = lerp(1.5, -0.78, easeOutCubic(u));
        const ey = lerp(1.42, 1.40, u) + Math.sin(u * Math.PI) * 0.3;
        this._placeProp("cuc_tay", ex, ey, 0.52, u * 5, u * 8, u * 4, 1.8);
        camPos.set(0.2, 1.95, 5.0);
        camLook.set(0.15, 1.32, 0.45);
      } else if (ch === "eraser_freeze") {
        this._placeProp("cuc_tay", -0.76, 1.36, 0.58, 0.18, 0.45, -0.15, 1.75);
        camPos.set(-0.35, 1.56, 2.95);
        camLook.set(-1.12, 1.36, 0.55);
      } else {
        const ex = lerp(-0.76, -3.2, easeOutCubic(u));
        this._placeProp("cuc_tay", ex, 1.45, 0.52, u * 9, u * 11, u * 6, 1.85);
        camPos.set(-1.25, 1.75, 3.65);
        camLook.set(-1.35, 1.35, 0.52);
      }
      if (ev.type === "thought" && ev.speaker === "Bi" && bi) thoughtAnchor = bi.headGroup;
    } else if (ch === "exam_walk" && hasChar("Bi")) {
      const bx = lerp(-2.2, 2.0, Math.sin(u * Math.PI * 0.85));
      const bz = lerp(0.85, -1.0, u);
      this._placeChar("Bi", bx, 0, bz, 0.9, { pose: "walk", emotion: "cuoi", t: this.curTime, u });
      this._placeProp("bai_thi", 0, 0.83, -1.6, -Math.PI / 2, 0, 0.12, 1.45);
      camPos.set(2.9, 2.55, 4.4);
      camLook.set(0, 1.18, -0.7);
    } else if ((ch === "cafeteria_tie" || ch === "cafeteria_fall") && hasChar("Bi") && hasChar("Hùng")) {
      if (ch === "cafeteria_tie") {
        this._placeChar("Bi", -0.7, 0, 0.65, 0.9, { pose: "sit", emotion: "cuoi", t: this.curTime });
        this._placeChar("Hùng", 0.55, 0, 0.55, -1.0, { pose: "walk", emotion: "gian", frozen: true });
        this._placeProp("day_giay", 0.55, 0.14, 0.65, 0, 0.4, 0, 2.2);
        this._placeProp("khay_com", 0.85, 1.15, 0.72, 0, 0.2, 0, 1.35);
        camPos.set(0.25, 0.92, 2.35);
        camLook.set(0.4, 0.28, 0.58);
      } else {
        const hLip = lipFor("Hùng");
        this._placeChar("Bi", -1.6, 0, 0.5, 1.0, { pose: "laugh", emotion: "cuoi", t: this.curTime });
        this._placeChar("Hùng", 0.65, 0, 0.55, -0.8, { pose: "fall", emotion: "gian", mouthOpen: hLip.open, viseme: hLip.viseme });
        this._placeProp("khay_com", 1.1 + u * 0.55, lerp(1.4, 0.25, easeOutCubic(u)), 0.75, u * 4, u * 3, u * 2, 1.35);
        camPos.set(0.1, 1.85, 4.6);
        camLook.set(0.1, 0.85, 0.5);
      }
    } else if (ch === "flowerpot_rescue" && hasChar("Bi") && hasChar("Linh")) {
      const potRescued = ev.text.toLowerCase().includes("bế linh");
      if (potRescued) {
        const bx = lerp(0.1, -1.55, easeOutCubic(u));
        this._placeChar("Bi", bx, 0, 0.35, -0.9, { pose: "carry", emotion: "lo", t: this.curTime });
        this._placeChar("Linh", bx - 0.65, 0.12, 0.45, -0.8, { pose: "idle", emotion: "ngac_nhien", frozen: isFrozen });
        this._placeProp("chau_hoa", 0.35, lerp(4.2, 0.12, easeOutCubic(u)), -0.35, u * 2.5, 0.3, u * 1.8, 1.85);
      } else {
        this._placeChar("Linh", 0.15, 0, 0.35, 0.4, { pose: "walk", emotion: "binh_thuong", t: this.curTime });
        this._placeChar("Bi", -2.2, 0, 0.55, 1.15, { pose: "run", emotion: "ngac_nhien", t: this.curTime });
        this._placeProp("chau_hoa", 0.15, lerp(4.9, 1.95, u), 0.35, u * 2, 0.5, u * 1.4, 1.9);
      }
      camPos.set(-0.2, 2.35, 6.4);
      camLook.set(-0.1, 1.55, -0.5);
    } else if (["bomb_countdown", "bomb_glass", "bomb_explode", "bomb_rewind"].includes(ch) && hasChar("Bi") && hasChar("Bố")) {
      if (this.envMeta && this.envMeta.glassBox) this.envMeta.glassBox.visible = ch === "bomb_glass" || ch === "bomb_countdown";
      const bomb = this._placeProp("dong_ho_bom", 0, 0.05, -0.45, 0, 0, 0, 1.95);
      if (bomb) this.propFactory.updateBombClock(bomb, ev.bombClock || "00:03", isRewind);
      const biLip = lipFor("Bi");
      const boLip = lipFor("Bố");
      const bi = this._placeChar("Bi", -1.45, 0, 0.25, 0.95, {
        pose: ch === "bomb_explode" ? "shout" : isRewind ? "hold_breath" : "run",
        emotion: ev.speaker === "Bi" ? ev.emotion : "lo",
        t: this.curTime, mouthOpen: biLip.open, viseme: biLip.viseme,
      });
      this._placeChar("Bố", 1.45, 0, 0.15, -0.95, {
        pose: "sit", emotion: ev.speaker === "Bố" ? ev.emotion : "lo",
        t: this.curTime, mouthOpen: boLip.open, viseme: boLip.viseme,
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
      camPos.set(0, ch === "bomb_countdown" || ch === "bomb_rewind" ? 1.38 : 2.1, ch === "bomb_countdown" || ch === "bomb_rewind" ? 3.1 : 5.2);
      camLook.set(0, ch === "bomb_countdown" || ch === "bomb_rewind" ? 0.52 : 1.0, -0.35);
      if (ev.type === "thought" && bi) thoughtAnchor = bi.headGroup;
    } else if ((ch === "bullet_freeze" || ch === "dad_swat_bullet" || ch === "robber_ko") && hasChar("Bi") && hasChar("Bố") && hasChar("Cướp")) {
      const bi = this._placeChar("Bi", -1.65, 0, 0.45, 1.05, { pose: "gasp", emotion: "ngac_nhien", t: this.curTime });
      this._placeChar("Cướp", 1.95, 0, 0.35, -1.2, { pose: ch === "robber_ko" ? "fall" : "aim", emotion: "gian", maskOn: false, frozen: isFrozen && ch !== "robber_ko" });
      if (ch !== "robber_ko") this._placeProp("sung", 1.25, 1.28, 0.35, 0, Math.PI, 0, 1.4);
      const dadX = ch === "dad_swat_bullet" ? lerp(0.9, 0.25, easeOutCubic(u)) : 0.05;
      this._placeChar("Bố", dadX, 0, 0.15, 0.55, { pose: ch === "dad_swat_bullet" ? (ev.text.includes("cú đấm") ? "punch" : "swat") : "idle", emotion: "cuoi", t: this.curTime });
      this._placeProp("cay_choi", dadX - 0.42, 0.05, 0.35, 0.15, 0.3, 0.22, 1.18);
      if (ch === "bullet_freeze" || ch === "dad_swat_bullet") {
        this._placeProp("vien_dan", ch === "bullet_freeze" ? lerp(0.8, -0.5, u) : 0.05, ch === "dad_swat_bullet" ? lerp(1.28, 2.25, easeOutCubic(u)) : 1.28, 0.42, 0, Math.PI, ch === "dad_swat_bullet" ? 0.65 : 0, 3.2);
      }
      camPos.set(0.1, 1.95, ch === "bullet_freeze" ? 3.2 : 5.3);
      camLook.set(0.05, 1.28, 0.3);
      if (ev.type === "thought" && bi) thoughtAnchor = bi.headGroup;
    } else if ((ch === "robber_reveal" || ch === "frozen_fight" || ch === "robbers_tied" || ch === "crowd_applause") && hasChar("Cướp")) {
      if (ch === "robbers_tied" || ch === "crowd_applause") {
        this._placeChar("Cướp", 0.25, 0, -0.8, 0.6, { pose: "tied", emotion: "gian", tied: true, maskOn: false });
        if (hasChar("Bi")) this._placeChar("Bi", -1.1, 0, 0.45, 0.55, { pose: ch === "crowd_applause" ? "clap" : "idle", emotion: "cuoi", t: this.curTime });
        if (hasChar("Bố")) this._placeChar("Bố", 1.35, 0, 0.35, -0.65, { pose: "idle", emotion: "cuoi", t: this.curTime });
        if (hasChar("Linh")) this._placeChar("Linh", -2.1, 0, 0.65, 0.75, { pose: ch === "crowd_applause" ? "clap" : "run", emotion: "cuoi", t: this.curTime });
        if (hasChar("Bố")) this._placeProp("cay_choi", 1.75, 0.05, 0.5, 0, 0.3, -0.15, 1.15);
        camPos.set(0, 2.15, 6.0);
        camLook.set(0, 1.18, 0);
      } else {
        const biX = ch === "frozen_fight" ? -0.62 + Math.sin(u * Math.PI * 2) * 0.22 : -1.5;
        const robX = ch === "frozen_fight" ? 0.58 - Math.sin(u * Math.PI * 2) * 0.22 : 1.5;
        if (hasChar("Bi")) this._placeChar("Bi", biX, 0, 0.45, 1.1, { pose: ch === "frozen_fight" ? "fight" : "idle", emotion: "lo", t: this.curTime });
        this._placeChar("Cướp", robX, 0, 0.35, -1.15, { pose: ch === "frozen_fight" ? "fight" : "idle", emotion: "gian", maskOn: false, t: this.curTime });
        if (ch === "robber_reveal") this._placeProp("mat_na", robX - 0.15, 1.32, 0.85, 0.15, -0.4, 0, 1.85);
        camPos.set(ch === "robber_reveal" ? robX - 0.4 : 0, 1.85, ch === "robber_reveal" ? 2.9 : 5.2);
        camLook.set(ch === "robber_reveal" ? robX : 0, 1.4, 0.35);
      }
    } else {
      // GENERIC SCRIPT-DRIVEN STAGING (handles ANY new script & ANY location!)
      const res = this._stageGenericBeat(ev, u, lip, isFrozen);
      camPos = res.camPos;
      camLook = res.camLook;
      thoughtAnchor = res.thoughtAnchor;
    }

    // Subtle cinematic camera dolly
    const drift = (u - 0.5) * 0.22;
    if (!isFrozen && ev.cameraHint !== "closeup_prop") {
      camPos.x += drift * 0.5;
    }
    if (ev.impact) {
      camPos.z *= 0.86;
      camPos.x += Math.sin(u * 38) * 0.03 * (1 - u);
    }

    this.camera.position.copy(camPos);
    this.camera.lookAt(camLook);
    this.renderer.render(this.scene, this.camera);

    let thoughtPos = null;
    if (thoughtAnchor) {
      const wp = new THREE.Vector3();
      thoughtAnchor.getWorldPosition(wp);
      wp.y += 0.62;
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
    if (isFrozen) ctx.filter = "grayscale(100%) contrast(116%) brightness(100%)";
    else if (isRewind) ctx.filter = "sepia(30%) hue-rotate(215deg) saturate(150%) contrast(112%)";
    else ctx.filter = "none";
    ctx.drawImage(this.glCanvas, 0, 0, this.width, this.height);
    ctx.filter = "none";

    // Soft vignette
    const vig = ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.height * 0.34,
      this.width / 2, this.height / 2, this.width * 0.74
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, isFrozen ? "rgba(5,12,24,0.52)" : isRewind ? "rgba(38,14,72,0.48)" : "rgba(0,0,0,0.20)");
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

    if (ev.flashWhite && u < 0.65) {
      const alpha = u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.4;
      ctx.fillStyle = `rgba(255, 248, 220, ${clamp(alpha) * 0.92})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (ev.type === "chapter") this._drawChapterCard(ctx, ev.text, u);
    else if (ev.type === "ending") this._drawEndingCard(ctx, ev.endingParts || [ev.text], u);
    else {
      if (ev.breathHud) {
        this._drawBadge(ctx, ev.breathHud, 24, 22, isRewind ? "rgba(109,40,217,0.88)" : isFrozen ? "rgba(14,116,144,0.88)" : "rgba(15,23,42,0.82)", "#f8fafc");
      }
      if (ev.scoreBadge) {
        this._drawBadge(ctx, `★ ${ev.scoreBadge}`, this.width - 180, 22, "rgba(220,38,38,0.92)", "#fef08a");
      }
      if (ev.milestones && ev.milestones.length) this._drawMilestones(ctx, ev.milestones, u);
      if (ev.type === "thought") this._drawThoughtBubble(ctx, ev.speaker, ev.text, thoughtPos);
      this._drawSubtitle(ctx, ev, isFrozen, isRewind);
    }
    ctx.restore();
  }

  _drawBadge(ctx, label, x, y, bg, fg) {
    const scale = this.width / 1280;
    const fs = Math.round(20 * Math.max(0.75, scale));
    ctx.font = `800 ${fs}px "Segoe UI", system-ui, sans-serif`;
    const padX = Math.round(16 * scale);
    const padY = Math.round(8 * scale);
    const w = ctx.measureText(label).width + padX * 2;
    const h = fs + padY * 2;
    ctx.fillStyle = bg;
    roundRectPath(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(label, x + padX, y + h / 2 + 1);
  }

  _drawMilestones(ctx, items, u) {
    const w = Math.min(this.width * 0.74, 680);
    const fs = Math.round((this.width / 1280) * 24);
    const rowH = fs * 2.1;
    const h = items.length * rowH + 56;
    const x = (this.width - w) / 2;
    const y = this.height * 0.12;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.font = `800 ${Math.round(fs * 0.8)}px "Segoe UI", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("TIẾN TRÌNH LUYỆN NÍN THỞ", x + 24, y + 16);
    items.forEach((it, idx) => {
      const reveal = easeOutCubic((u - idx * 0.18) / 0.28);
      if (reveal <= 0) return;
      ctx.globalAlpha = reveal;
      const ry = y + 50 + idx * rowH;
      ctx.fillStyle = "#fbbf24";
      ctx.font = `800 ${fs}px "Segoe UI", sans-serif`;
      ctx.fillText(`● ${it.label}:`, x + 24, ry);
      const lx = x + 42 + ctx.measureText(`● ${it.label}:`).width;
      ctx.fillStyle = "#f8fafc";
      ctx.font = `600 ${fs}px "Segoe UI", sans-serif`;
      ctx.fillText(it.value, lx, ry);
      ctx.globalAlpha = 1;
    });
  }

  _drawThoughtBubble(ctx, speaker, text, anchor) {
    const scale = this.width / 1280;
    const fs = Math.round(22 * Math.max(0.75, scale));
    ctx.font = `700 ${fs}px "Segoe UI", sans-serif`;
    const maxW = Math.min(440 * scale, this.width * 0.54);
    const lines = wrapLines(ctx, text, maxW);
    const lh = fs * 1.3;
    const bw = Math.min(this.width - 40, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 40);
    const bh = lines.length * lh + 28;
    const cx = anchor ? clamp(anchor.x, bw / 2 + 24, this.width - bw / 2 - 24) : this.width / 2;
    const cy = anchor ? clamp(anchor.y - bh / 2 - 12, bh / 2 + 44, this.height * 0.52) : this.height * 0.22;
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    roundRectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 22);
    ctx.fill();
    ctx.strokeStyle = "#1b1442";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#1b1442";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((ln, idx) => ctx.fillText(ln, cx, cy + (idx - (lines.length - 1) / 2) * lh));
  }

  _drawChapterCard(ctx, title, u) {
    const fade = u < 0.18 ? u / 0.18 : u > 0.82 ? (1 - u) / 0.18 : 1;
    ctx.fillStyle = `rgba(11, 16, 32, ${0.84 * clamp(fade)})`;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = clamp(fade);
    const scale = this.width / 1280;
    ctx.fillStyle = "#fbbf24";
    ctx.font = `800 ${Math.round(22 * scale)}px "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CHƯƠNG TIẾP THEO", this.width / 2, this.height / 2 - 44 * scale);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(54 * scale)}px "Segoe UI", sans-serif`;
    const lines = wrapLines(ctx, title, this.width * 0.82);
    lines.forEach((ln, idx) => ctx.fillText(ln, this.width / 2, this.height / 2 + 12 * scale + idx * 62 * scale));
    ctx.globalAlpha = 1;
  }

  _drawEndingCard(ctx, parts, u) {
    const fade = clamp(u / 0.2);
    ctx.fillStyle = `rgba(11, 16, 32, ${0.88 * fade})`;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = fade;
    const scale = this.width / 1280;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    parts.forEach((p, idx) => {
      const isLast = idx === parts.length - 1;
      const fs = Math.round((isLast ? 28 : 42) * scale);
      ctx.font = `${isLast ? 600 : 900} ${fs}px "Segoe UI", sans-serif`;
      ctx.fillStyle = isLast ? "#fbbf24" : "#f8fafc";
      const lines = wrapLines(ctx, p, this.width * 0.82);
      const yBase = this.height * 0.36 + idx * 80 * scale;
      lines.forEach((ln, li) => ctx.fillText(ln, this.width / 2, yBase + li * fs * 1.25));
    });
    ctx.globalAlpha = 1;
  }

  _drawSubtitle(ctx, ev, isFrozen, isRewind) {
    const scale = Math.max(0.72, this.width / 1280);
    const fs = Math.round((this.width > this.height ? 29 : 36) * scale);
    ctx.font = `800 ${fs}px "Segoe UI", system-ui, sans-serif`;
    const maxW = this.width * 0.86;
    const speakerPrefix = ev.type === "dialogue" ? `${ev.speaker}: ` : ev.type === "thought" ? `(${ev.speaker} nghĩ) ` : "";
    const fullText = speakerPrefix + ev.text;
    const lines = wrapLines(ctx, fullText, maxW);
    const lh = fs * 1.26;
    const boxH = lines.length * lh + 20 * scale;
    const boxW = Math.min(this.width * 0.90, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 44 * scale);
    const bx = (this.width - boxW) / 2;
    const by = this.height - boxH - Math.round(22 * scale);

    ctx.fillStyle = isRewind ? "rgba(46,16,101,0.82)" : isFrozen ? "rgba(8,47,73,0.82)" : "rgba(10,14,26,0.76)";
    roundRectPath(ctx, bx, by, boxW, boxH, 16 * scale);
    ctx.fill();

    const hiWords = new Set();
    for (const sp of ev.spans || []) {
      if (sp.hi) sp.text.toLowerCase().split(/\s+/).filter(Boolean).forEach((w) => hiWords.add(w.replace(/[.,!?…:;"]/g, "")));
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    lines.forEach((ln, li) => {
      const y = by + 10 * scale + (li + 0.5) * lh;
      const lineW = ctx.measureText(ln).width;
      let x = this.width / 2 - lineW / 2;
      for (const tok of ln.split(" ")) {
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
        id: e.id, type: e.type, speaker: e.speaker, text: e.text,
        t0: e.t0, t1: e.t1, dur: e.dur, location: e.location,
        locationRaw: e.locationRaw, timeMode: e.timeMode, choreo: e.choreo,
        chapter: e.chapter, inferredPose: e.inferredPose,
      })),
      sfxEvents: this.timeline.sfxEvents,
      propStats: this.propFactory.getStats(),
      recipeList: this.propFactory.getRecipeList(),
      styleMode: this.styleMode,
    };
  }
}
