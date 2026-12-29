// Sculta WASM (pure-Rust 3D CAD/CSG kernel) -> GLB -> Three.js 3D Prop Factory
// Compiles crisp 3D props on demand via WebAssembly with safe procedural fallbacks.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadSculta } from "../vendor/sculta/edge.mjs";

export const SCULTA_RECIPES = {
  cuc_tay: {
    label: "Cục tẩy học sinh",
    code: `
body = box(0.32, 0.16, 0.085) | bevel("all", 0.014) | mat("rubber", color=(0.97, 0.96, 0.94), roughness=0.75)
sleeve = box(0.145, 0.172, 0.095) | move(-0.085, 0, 0) | bevel("all", 0.01) | mat("blue_sleeve", color=(0.14, 0.42, 0.85), roughness=0.45)
stripe = box(0.025, 0.174, 0.097) | move(0.0, 0, 0) | mat("stripe", color=(0.92, 0.28, 0.22), roughness=0.4)
`,
  },
  day_giay: {
    label: "Đôi giày & dây giày buộc",
    code: `
sole_l = box(0.32, 0.14, 0.06) | move(0, -0.11, 0) | bevel("all", 0.015) | mat("sole", color=(0.94, 0.94, 0.96), roughness=0.6)
shoe_l = box(0.28, 0.12, 0.11) | move(-0.01, -0.11, 0.075) | bevel("all", 0.02) | mat("upper", color=(0.16, 0.22, 0.34), roughness=0.5)
sole_r = box(0.32, 0.14, 0.06) | move(0, 0.11, 0) | bevel("all", 0.015) | mat("sole", color=(0.94, 0.94, 0.96), roughness=0.6)
shoe_r = box(0.28, 0.12, 0.11) | move(-0.01, 0.11, 0.075) | bevel("all", 0.02) | mat("upper", color=(0.16, 0.22, 0.34), roughness=0.5)
knot = box(0.08, 0.22, 0.05) | move(0.02, 0, 0.15) | bevel("all", 0.015) | mat("lace", color=(0.98, 0.92, 0.72), roughness=0.8)
`,
  },
  mat_na: {
    label: "Mặt nạ tên cướp",
    code: `
shell = box(0.34, 0.14, 0.42) | bevel("all", 0.04) | cut(box(0.09, 0.22, 0.055), at=[(-0.075, 0, 0.07), (0.075, 0, 0.07)]) | cut(box(0.11, 0.22, 0.035), at=[(0, 0, -0.1)]) | mat("mask", color=(0.11, 0.12, 0.15), roughness=0.85)
trim = box(0.36, 0.05, 0.04) | move(0, 0.05, 0.07) | mat("accent", color=(0.82, 0.18, 0.16), roughness=0.45)
`,
  },
  cay_choi: {
    label: "Cây chổi lau nhà của Bố",
    code: `
handle = cyl(0.022, 1.35) | move(0, 0, 0.675) | mat("wood", color=(0.68, 0.46, 0.24), roughness=0.55)
collar = cyl(0.042, 0.08) | move(0, 0, 0.06) | mat("metal", color=(0.58, 0.62, 0.68), metallic=0.8, roughness=0.3)
head = box(0.36, 0.14, 0.10) | move(0, 0, 0.0) | bevel("all", 0.02) | mat("mop", color=(0.88, 0.84, 0.74), roughness=0.95)
`,
  },
  dong_ho_bom: {
    label: "Đồng hồ bom hẹn giờ",
    code: `
c1 = cyl(0.065, 0.46) | move(0, -0.075, 0.065) | rot(0, 90, 0) | mat("red_cyl", color=(0.82, 0.14, 0.12), roughness=0.4)
c2 = cyl(0.065, 0.46) | move(0, 0.075, 0.065) | rot(0, 90, 0) | mat("red_cyl", color=(0.82, 0.14, 0.12), roughness=0.4)
c3 = cyl(0.065, 0.46) | move(0, 0.0, 0.175) | rot(0, 90, 0) | mat("red_cyl", color=(0.76, 0.12, 0.10), roughness=0.4)
strap_l = box(0.04, 0.29, 0.26) | move(-0.14, 0, 0.12) | mat("tape", color=(0.12, 0.13, 0.15), roughness=0.6)
strap_r = box(0.04, 0.29, 0.26) | move(0.14, 0, 0.12) | mat("tape", color=(0.12, 0.13, 0.15), roughness=0.6)
timer_box = box(0.24, 0.18, 0.11) | move(0, 0, 0.28) | bevel("all", 0.015) | mat("casing", color=(0.16, 0.18, 0.22), metallic=0.5, roughness=0.35)
`,
  },
  chau_hoa: {
    label: "Chậu hoa đất nung",
    code: `
pot = cyl(0.16, 0.28) | move(0, 0, 0.14) | mat("clay", color=(0.76, 0.36, 0.22), roughness=0.75)
rim = cyl(0.19, 0.055) | move(0, 0, 0.27) | mat("clay_rim", color=(0.82, 0.40, 0.25), roughness=0.7)
soil = cyl(0.165, 0.03) | move(0, 0, 0.28) | mat("soil", color=(0.24, 0.16, 0.11), roughness=0.95)
bush = sphere(0.18, segs=16) | move(0, 0, 0.44) | mat("leaf", color=(0.18, 0.62, 0.28), roughness=0.75)
flower = sphere(0.06, segs=12) | move(0.09, 0.07, 0.56) | mat("bloom", color=(0.98, 0.32, 0.42), roughness=0.5)
`,
  },
  sung: {
    label: "Khẩu súng đạo cụ",
    code: `
slide = box(0.32, 0.052, 0.075) | move(0.06, 0, 0.14) | bevel("all", 0.008) | mat("gunmetal", color=(0.18, 0.20, 0.24), metallic=0.85, roughness=0.3)
grip = box(0.075, 0.048, 0.16) | move(-0.07, 0, 0.05) | bevel("all", 0.008) | mat("grip", color=(0.12, 0.12, 0.14), roughness=0.7)
barrel = cyl(0.018, 0.10) | move(0.24, 0, 0.145) | rot(0, 90, 0) | mat("barrel", color=(0.35, 0.38, 0.42), metallic=0.9, roughness=0.25)
`,
  },
  vien_dan: {
    label: "Viên đạn đóng băng",
    code: `
casing = cyl(0.022, 0.075) | rot(0, 90, 0) | mat("brass", color=(0.88, 0.68, 0.26), metallic=0.92, roughness=0.22)
tip = sphere(0.023, segs=16) | move(0.042, 0, 0) | mat("copper", color=(0.85, 0.44, 0.22), metallic=0.9, roughness=0.2)
`,
  },
  khay_com: {
    label: "Khay cơm căng tin",
    code: `
tray = box(0.46, 0.32, 0.03) | bevel("all", 0.01) | mat("steel", color=(0.76, 0.80, 0.84), metallic=0.75, roughness=0.3)
bowl = cyl(0.085, 0.085) | move(-0.1, 0, 0.055) | mat("bowl", color=(0.95, 0.94, 0.92), roughness=0.35)
soup = cyl(0.075, 0.02) | move(-0.1, 0, 0.09) | mat("soup", color=(0.92, 0.62, 0.22), roughness=0.2)
rice = sphere(0.075, segs=14) | move(0.11, 0, 0.04) | mat("rice", color=(0.98, 0.97, 0.95), roughness=0.8)
`,
  },
  tia_lua: {
    label: "Lõi tia lửa vụ nổ",
    code: `
core = sphere(0.18, segs=12) | mat("core", color=(1.0, 0.72, 0.16), roughness=0.2)
ring = cyl(0.32, 0.04) | mat("flare", color=(1.0, 0.38, 0.12), roughness=0.25)
`,
  },
  bai_thi: {
    label: "Bài thi 10 điểm",
    code: `
paper = box(0.28, 0.38, 0.012) | mat("paper", color=(0.99, 0.98, 0.95), roughness=0.8)
stamp = box(0.09, 0.06, 0.016) | move(0.07, 0.12, 0.004) | mat("red_mark", color=(0.92, 0.18, 0.16), roughness=0.45)
`,
  },
  bong_bay: {
    label: "Bóng bay luyện phổi",
    code: `
body = sphere(0.18, segs=18) | move(0, 0, 0.18) | mat("balloon", color=(0.94, 0.28, 0.38), roughness=0.25)
knot = cyl(0.025, 0.04) | move(0, 0, 0.0) | mat("knot", color=(0.82, 0.18, 0.28), roughness=0.4)
`,
  },
  dien_thoai: {
    label: "Điện thoại thông minh",
    code: `
chassis = box(0.12, 0.018, 0.24) | bevel("all", 0.008) | mat("phone", color=(0.11, 0.13, 0.18), metallic=0.7, roughness=0.25)
screen = box(0.105, 0.006, 0.215) | move(0, 0.01, 0) | mat("screen", color=(0.22, 0.72, 0.96), roughness=0.1)
`,
  },
  kiem: {
    label: "Thần khí kiếm cổ đại",
    code: `
blade = box(0.13, 0.028, 0.88) | move(0, 0, 0.58) | bevel("all", 0.01) | mat("blade_steel", color=(0.24, 0.36, 0.52), metallic=0.85, roughness=0.22)
rune = box(0.032, 0.034, 0.72) | move(0, 0, 0.55) | mat("rune_glow", color=(0.28, 0.88, 1.0), roughness=0.12)
guard = box(0.36, 0.065, 0.085) | move(0, 0, 0.12) | bevel("all", 0.022) | mat("guard_metal", color=(0.48, 0.54, 0.62), metallic=0.8, roughness=0.3)
grip = cyl(0.034, 0.28) | move(0, 0, -0.05) | mat("grip_leather", color=(0.22, 0.15, 0.12), roughness=0.78)
pommel = sphere(0.055, segs=14) | move(0, 0, -0.21) | mat("pommel_glow", color=(0.55, 0.92, 1.0), roughness=0.15)
`,
  },
};

export class ScultaPropFactory {
  constructor() {
    this.engine = null;
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.stats = [];
    this.ready = false;
  }

  async init(wasmUrl = "/vendor/sculta/sculta.wasm") {
    if (this.ready) return;
    try {
      const resp = await fetch(wasmUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${wasmUrl}`);
      const bytes = await resp.arrayBuffer();
      this.engine = await loadSculta(bytes);
      this.ready = true;
    } catch (err) {
      console.warn("Sculta WASM init failed, using procedural fallback:", err);
      this.engine = null;
      this.ready = true;
    }
  }

  async getProp(key, customCode = "") {
    const cacheKey = customCode ? `${key}::custom` : key;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey).clone(true);
    }
    const recipe = customCode || (SCULTA_RECIPES[key] && SCULTA_RECIPES[key].code) || "";
    let group = null;
    let loadedVia = "fallback";
    let buildMs = 0;
    let triCount = 0;

    if (this.engine && recipe) {
      const t0 = performance.now();
      let session = null;
      try {
        session = this.engine.createSession();
        session.eval(recipe, { strict: false });
        const glbBytes = session.exportSceneBytes("glb");
        const buf = glbBytes.buffer.slice(glbBytes.byteOffset, glbBytes.byteOffset + glbBytes.byteLength);
        const gltf = await new Promise((resolve, reject) => {
          this.loader.parse(buf, "", resolve, reject);
        });
        group = gltf.scene;
        // Convert Z-up (Sculta CAD) to Y-up (Three.js)
        group.rotation.x = -Math.PI / 2;
        group.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const idx = obj.geometry.index;
            const pos = obj.geometry.attributes.position;
            triCount += idx ? idx.count / 3 : pos ? pos.count / 3 : 0;
          }
        });
        const wrapper = new THREE.Group();
        wrapper.add(group);
        group = wrapper;
        loadedVia = "sculta-wasm";
        buildMs = Number((performance.now() - t0).toFixed(1));
      } catch (err) {
        console.warn(`Sculta prop '${key}' fallback:`, err?.message || err);
      } finally {
        try { session && session.free(); } catch (_) {}
      }
    }

    if (!group) {
      group = this._proceduralFallback(key);
    }

    this.cache.set(cacheKey, group);
    this.stats.push({ key, loadedVia, buildMs, triCount: Math.round(triCount) });
    return group;
  }

  ensureBombScreen(group) {
    if (!group || (group.userData && group.userData.bombCanvas)) return;
    const screenCanvas = document.createElement("canvas");
    screenCanvas.width = 256;
    screenCanvas.height = 96;
    const tex = new THREE.CanvasTexture(screenCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const screenMat = new THREE.MeshBasicMaterial({ map: tex });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.085), screenMat);
    screenMesh.position.set(0, 0.348, 0.0);
    screenMesh.rotation.x = -Math.PI / 2;
    group.add(screenMesh);
    group.userData.bombCanvas = screenCanvas;
    group.userData.bombTex = tex;
    this.updateBombClock(group, "00:03");
  }

  updateBombClock(group, text = "00:03", rewind = false) {
    this.ensureBombScreen(group);
    const c = group && group.userData && group.userData.bombCanvas;
    const tex = group && group.userData && group.userData.bombTex;
    if (!c || !tex) return;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#12060a";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = rewind ? "#a78bfa" : "#ff3344";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
    ctx.fillStyle = rewind ? "#c4b5fd" : "#ff3b3b";
    ctx.font = "bold 62px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, c.width / 2, c.height / 2 + 2);
    tex.needsUpdate = true;
  }

  _proceduralFallback(key) {
    const g = new THREE.Group();
    if (key === "cuc_tay") {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.16), new THREE.MeshStandardMaterial({ color: 0xf7f5f0 }));
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.17), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
      m2.position.x = -0.085;
      g.add(m1, m2);
    } else if (key === "cay_choi") {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0xad753d }));
      h.position.y = 0.675;
      const mop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.14), new THREE.MeshStandardMaterial({ color: 0xe3dac2 }));
      g.add(h, mop);
    } else if (key === "chau_hoa") {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xc25c38 }));
      pot.position.y = 0.14;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshStandardMaterial({ color: 0x2e9e47 }));
      leaf.position.y = 0.42;
      g.add(pot, leaf);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      g.add(box);
    }
    return g;
  }

  getStats() {
    return [...this.stats];
  }

  getRecipeList() {
    return Object.entries(SCULTA_RECIPES).map(([key, v]) => ({ key, label: v.label, code: v.code.trim() }));
  }
}
