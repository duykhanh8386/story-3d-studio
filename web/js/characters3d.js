// Stylized 3D Basic Articulated Characters with Facial Expressions, Lip-Sync & Role Props
import * as THREE from "three";

const PRESETS = {
  bi: { shirt: 0x2563eb, pants: 0x1f2937, skin: 0xf4c9a8, hair: 0x1a1d24, height: 1.0, width: 0.94, hairStyle: "short" },
  hung: { shirt: 0xdc2626, pants: 0x111827, skin: 0xe8b590, hair: 0x171412, height: 1.08, width: 1.12, hairStyle: "spiky" },
  linh: { shirt: 0xec4899, pants: 0x312e81, skin: 0xf9d8c0, hair: 0x241918, height: 0.96, width: 0.88, hairStyle: "long", skirt: true },
  bo: { shirt: 0x4b5563, pants: 0x1f2937, skin: 0xe0b08a, hair: 0x2e2e33, height: 1.05, width: 1.04, hairStyle: "short", apron: true, mustache: true },
  cuop: { shirt: 0x14171f, pants: 0x0b0d12, skin: 0xdcb08e, hair: 0x141414, height: 1.06, width: 1.08, hairStyle: "short", mask: true },
};

const PALETTES = [0x0ea5e9, 0x10b981, 0xf59e0b, 0x8b5cf6, 0x14b8a6, 0xf97316];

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
  if (PRESETS[k]) return PRESETS[k];
  if (r.includes("dau gau") || r.includes("bully")) return PRESETS.hung;
  if (r.includes("ban nu") || r.includes("gai")) return PRESETS.linh;
  if (r.includes("bo") || r.includes("cha") || r.includes("chu")) return PRESETS.bo;
  if (r.includes("cuop") || r.includes("trom")) return PRESETS.cuop;
  let hash = 0;
  for (let i = 0; i < k.length; i++) hash = (hash * 31 + k.charCodeAt(i)) | 0;
  const col = PALETTES[Math.abs(hash) % PALETTES.length];
  return { shirt: col, pants: 0x1e293b, skin: 0xf1c7a5, hair: 0x201c1a, height: 1.0, width: 1.0, hairStyle: "short" };
}

export function createCharacter3D(name, roleType = "") {
  const st = resolveStyle(name, roleType);
  const root = new THREE.Group();
  root.name = `char_${name}`;

  const skinMat = new THREE.MeshStandardMaterial({ color: st.skin, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: st.shirt, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: st.pants, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: st.hair, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const browMat = new THREE.MeshBasicMaterial({ color: st.hair });

  const body = new THREE.Group();
  body.scale.set(st.width, st.height, st.width);
  root.add(body);

  // Pelvis / hip pivot
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.78;
  body.add(pelvis);

  // Legs
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.125, 0, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.46, 6, 12), pantsMat);
    leg.position.y = -0.25;
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.11, 0.27), shoeMat);
    shoe.position.set(0, -0.64, 0.05);
    shoe.castShadow = true;
    hip.add(leg, shoe);
    pelvis.add(hip);
    return hip;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  if (st.skirt) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.28, 16), pantsMat);
    skirt.position.y = -0.05;
    skirt.castShadow = true;
    pelvis.add(skirt);
  }

  // Torso
  const torso = new THREE.Group();
  torso.position.y = -0.02;
  pelvis.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.30, 8, 16), shirtMat);
  chest.scale.set(1.08, 1.0, 0.78);
  chest.position.y = 0.28;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Optional Dad apron
  if (st.apron) {
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    const apronFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.03), apronMat);
    apronFront.position.set(0, 0.14, 0.175);
    apronFront.castShadow = true;
    torso.add(apronFront);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.04, 0.36), apronMat);
    strap.position.set(0, 0.18, 0.01);
    torso.add(strap);
  }

  // Arms
  const makeArm = (sx) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.265, 0.44, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.38, 6, 10), shirtMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), skinMat);
    hand.position.y = -0.47;
    hand.castShadow = true;
    shoulder.add(upper, hand);
    torso.add(shoulder);
    return { shoulder, hand };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Neck + Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.58;
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 10), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), skinMat);
  head.position.y = 0.25;
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Hair (raised slightly so full eyes & eyebrows always read cleanly)
  if (st.hairStyle === "long") {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.262, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
    cap.position.y = 0.305;
    cap.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.22), hairMat);
    back.position.set(0, 0.11, -0.14);
    back.castShadow = true;
    headGroup.add(cap, back);
  } else if (st.hairStyle === "spiky") {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.258, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.40), hairMat);
    cap.position.y = 0.31;
    headGroup.add(cap);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), hairMat);
      spike.position.set(i * 0.075, 0.52, 0.03 - Math.abs(i) * 0.02);
      spike.rotation.z = -i * 0.25;
      spike.rotation.x = 0.2;
      headGroup.add(spike);
    }
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.258, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
    cap.position.set(0, 0.31, -0.02);
    cap.castShadow = true;
    headGroup.add(cap);
  }

  // Face features
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
  eyeL.position.set(-0.088, 0.27, 0.228);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
  eyeR.position.set(0.088, 0.27, 0.228);

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), browMat);
  browL.position.set(-0.088, 0.34, 0.228);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), browMat);
  browR.position.set(0.088, 0.34, 0.228);

  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.065, 4, 8), new THREE.MeshBasicMaterial({ color: 0x7c1d23 }));
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, 0.165, 0.232);

  headGroup.add(eyeL, eyeR, browL, browR, mouth);

  if (st.mustache) {
    const mu = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.025), hairMat);
    mu.position.set(0, 0.20, 0.238);
    headGroup.add(mu);
  }

  // Robber removable ski mask
  let maskMesh = null;
  if (st.mask) {
    maskMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.268, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0x0f1116, roughness: 0.9 })
    );
    maskMesh.position.y = 0.255;
    // White glowing eye slits so face reads strongly even in dark scenes
    const slitL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.028, 0.02), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    slitL.position.set(-0.085, 0.015, 0.255);
    const slitR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.028, 0.02), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    slitR.position.set(0.085, 0.015, 0.255);
    maskMesh.add(slitL, slitR);
    headGroup.add(maskMesh);
  }

  // Rope coil shown when robbers are tied
  const ropeGroup = new THREE.Group();
  ropeGroup.visible = false;
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.028, 8, 20), ropeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08 + i * 0.14;
    ropeGroup.add(ring);
  }
  torso.add(ropeGroup);

  // Subtle floating name tag texture sprite on shadowless ground ring
  const shadowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.26, 0.34, 24),
    new THREE.MeshBasicMaterial({ color: st.shirt, side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
  );
  shadowRing.rotation.x = -Math.PI / 2;
  shadowRing.position.y = 0.015;
  root.add(shadowRing);

  return {
    name,
    root,
    pelvis,
    torso,
    headGroup,
    armL: armL.shoulder,
    armR: armR.shoulder,
    handL: armL.hand,
    handR: armR.hand,
    legL,
    legR,
    eyeL,
    eyeR,
    browL,
    browR,
    mouth,
    maskMesh,
    ropeGroup,
    style: st,
  };
}

export function poseCharacter(c, opts = {}) {
  const {
    pose = "idle",
    emotion = "binh_thuong",
    t = 0,
    mouthOpen = 0,
    frozen = false,
    maskOn = true,
    tied = false,
  } = opts;

  const animT = frozen ? 0 : t;
  const breath = Math.sin(animT * 2.4) * 0.015;

  // Reset defaults
  c.pelvis.position.set(0, 0.78 + breath, 0);
  c.pelvis.rotation.set(0, 0, 0);
  c.torso.rotation.set(0, 0, 0);
  c.headGroup.rotation.set(0, 0, 0);
  c.armL.rotation.set(0, 0, 0.14);
  c.armR.rotation.set(0, 0, -0.14);
  c.legL.rotation.set(0, 0, 0);
  c.legR.rotation.set(0, 0, 0);
  if (c.maskMesh) c.maskMesh.visible = maskOn;
  c.ropeGroup.visible = tied;

  if (pose === "sit") {
    c.pelvis.position.y = 0.48 + breath * 0.5;
    c.legL.rotation.x = -1.35;
    c.legR.rotation.x = -1.35;
    c.armL.rotation.x = -0.65;
    c.armR.rotation.x = -0.65;
  } else if (pose === "walk") {
    const s = Math.sin(animT * 7.5);
    c.pelvis.position.y = 0.78 + Math.abs(s) * 0.04;
    c.legL.rotation.x = s * 0.55;
    c.legR.rotation.x = -s * 0.55;
    c.armL.rotation.x = -s * 0.5;
    c.armR.rotation.x = s * 0.5;
  } else if (pose === "run") {
    const s = Math.sin(animT * 12.5);
    c.pelvis.position.y = 0.79 + Math.abs(s) * 0.08;
    c.torso.rotation.x = 0.28;
    c.legL.rotation.x = s * 0.92;
    c.legR.rotation.x = -s * 0.92;
    c.armL.rotation.x = -s * 0.95;
    c.armR.rotation.x = s * 0.95;
  } else if (pose === "throw") {
    c.torso.rotation.y = -0.45;
    c.armR.rotation.set(-2.1, 0, -0.4);
    c.armL.rotation.set(-0.5, 0, 0.55);
  } else if (pose === "gasp") {
    c.torso.rotation.x = -0.14;
    c.armL.rotation.set(-1.35, 0, 0.7);
    c.armR.rotation.set(-1.35, 0, -0.7);
  } else if (pose === "hold_breath") {
    c.torso.rotation.x = -0.05;
    c.armL.rotation.set(-0.9, 0.4, 0.35);
    c.armR.rotation.set(-0.9, -0.4, -0.35);
  } else if (pose === "fall") {
    c.pelvis.position.y = 0.25;
    c.pelvis.rotation.x = -1.42;
    c.armL.rotation.set(-2.4, 0, 0.6);
    c.armR.rotation.set(-2.2, 0, -0.5);
    c.legL.rotation.x = 0.4;
    c.legR.rotation.x = -0.3;
  } else if (pose === "aim") {
    c.armR.rotation.set(-1.55, 0.05, -0.05);
    c.armL.rotation.set(-1.35, -0.35, 0.2);
  } else if (pose === "punch") {
    c.torso.rotation.y = 0.45;
    c.armR.rotation.set(-1.55, 0, 0);
    c.armL.rotation.set(-0.6, 0, 0.45);
  } else if (pose === "swat") {
    c.torso.rotation.y = -0.35;
    c.armR.rotation.set(-1.45, -0.55, -0.55);
    c.armL.rotation.set(-0.35, 0, 0.45);
  } else if (pose === "fight") {
    const s = Math.sin(animT * 10);
    c.torso.rotation.y = s * 0.4;
    c.armR.rotation.set(-1.4 + s * 0.55, 0, -0.15);
    c.armL.rotation.set(-1.3 - s * 0.55, 0, 0.15);
    c.legL.rotation.x = 0.25;
    c.legR.rotation.x = -0.25;
  } else if (pose === "carry") {
    c.armL.rotation.set(-1.1, 0.25, 0.2);
    c.armR.rotation.set(-1.1, -0.25, -0.2);
  } else if (pose === "clap") {
    const s = Math.abs(Math.sin(animT * 11));
    c.armL.rotation.set(-1.15, 0.45 - s * 0.35, 0.1);
    c.armR.rotation.set(-1.15, -0.45 + s * 0.35, -0.1);
  } else if (pose === "shout") {
    c.armL.rotation.set(-2.3, 0, 0.5);
    c.armR.rotation.set(-2.3, 0, -0.5);
    c.headGroup.rotation.x = -0.18;
  } else if (pose === "tied") {
    c.pelvis.position.y = 0.32;
    c.pelvis.rotation.x = -1.15;
    c.pelvis.rotation.z = 0.45;
    c.armL.rotation.set(0.3, 0, 0.05);
    c.armR.rotation.set(0.3, 0, -0.05);
  } else if (pose === "cry") {
    c.headGroup.rotation.x = 0.25;
    c.armL.rotation.set(-1.95, 0.3, 0.2);
    c.armR.rotation.set(-1.95, -0.3, -0.2);
  }

  // Facial expressions
  const blink = !frozen && Math.sin(animT * 0.9) > 0.975 ? 0.15 : 1;
  c.eyeL.scale.y = blink;
  c.eyeR.scale.y = blink;

  if (emotion === "gian") {
    c.browL.rotation.z = -0.38;
    c.browR.rotation.z = 0.38;
    c.browL.position.y = 0.32;
    c.browR.position.y = 0.32;
  } else if (emotion === "ngac_nhien") {
    c.browL.rotation.z = 0.12;
    c.browR.rotation.z = -0.12;
    c.browL.position.y = 0.375;
    c.browR.position.y = 0.375;
  } else if (emotion === "lo" || emotion === "khoc") {
    c.browL.rotation.z = 0.28;
    c.browR.rotation.z = -0.28;
    c.browL.position.y = 0.35;
    c.browR.position.y = 0.35;
  } else if (emotion === "cuoi") {
    c.browL.rotation.z = 0.08;
    c.browR.rotation.z = -0.08;
    c.browL.position.y = 0.355;
    c.browR.position.y = 0.355;
  } else {
    c.browL.rotation.z = 0;
    c.browR.rotation.z = 0;
    c.browL.position.y = 0.34;
    c.browR.position.y = 0.34;
  }

  // Lip-sync mouth scaling
  const mOpen = Math.max(0, Math.min(1, mouthOpen));
  const smileBoost = emotion === "cuoi" ? 1.25 : 1.0;
  c.mouth.scale.set(1 + mOpen * 1.35 + (emotion === "ngac_nhien" ? 0.55 : 0), smileBoost, 1);
}
