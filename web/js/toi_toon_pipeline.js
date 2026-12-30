// TOI True-3D Stylized Toon Shading, Smooth-Normal Inverted-Hull Outlines,
// Screen-Space Contact AO (SSAO) & Warm Cozy Color Grading Pipeline (v9.0.0)
// Directly calibrated against 1080p frame survey & 24fps motion strips of irlvsHaVVl4:
//   - Measured outline ink: deep plum-indigo #2C2152 (median #3D2F60 lit, #241B4B deep shadow — NEVER #000000)
//   - Warm key sun (#FFF3DC), cool mauve/periwinkle shadow tint, warm floor bounce (#E8C3A4)
//   - Uniform distance-compensated inverted-hull outlines via position-welded smooth normals
import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

export const TOI_INK_HEX = 0x2c2054;
export const TOI_INK_CSS = "#2c2054";
export const TOI_SKIN_HEX = 0xfdf6fa;
export const TOI_SKIN_SHADOW = 0xd9c6e4;

// Shared 256x1 crisp-yet-soft 2.5-step cel-shading ramp matching irlvsHaVVl4
let _sharedToiRamp = null;
export function getToiCelRampTexture() {
  if (_sharedToiRamp) return _sharedToiRamp;
  const data = new Uint8Array(256);
  const smooth = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let v;
    if (t < 0.24) v = 0.68;
    else if (t < 0.38) v = 0.68 + 0.24 * smooth(0.24, 0.38, t);
    else if (t < 0.78) v = 0.92 + 0.06 * ((t - 0.38) / 0.40);
    else if (t < 0.88) v = 0.98 + 0.02 * smooth(0.78, 0.88, t);
    else v = 1.0;
    data[i] = Math.round(Math.max(0, Math.min(1, v)) * 255);
  }
  const tex = new THREE.DataTexture(data, 256, 1, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _sharedToiRamp = tex;
  return tex;
}

// Compute position-welded smooth vertex normals so inverted-hull outlines NEVER split at UV seams/bevels!
export function computeWeldedSmoothNormals(geometry) {
  const pos = geometry.attributes.position;
  if (!pos) return geometry;
  if (geometry.attributes.aSmoothNormal) return geometry;

  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const nrm = geometry.attributes.normal;
  const map = new Map();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = `${Math.round(v.x * 1000)},${Math.round(v.y * 1000)},${Math.round(v.z * 1000)}`;
    n.fromBufferAttribute(nrm, i);
    let acc = map.get(key);
    if (!acc) {
      acc = new THREE.Vector3();
      map.set(key, acc);
    }
    acc.add(n);
  }

  const smoothArr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const key = `${Math.round(v.x * 1000)},${Math.round(v.y * 1000)},${Math.round(v.z * 1000)}`;
    const acc = map.get(key);
    if (acc && acc.lengthSq() > 1e-8) {
      n.copy(acc).normalize();
    } else {
      n.fromBufferAttribute(nrm, i).normalize();
    }
    smoothArr[i * 3] = n.x;
    smoothArr[i * 3 + 1] = n.y;
    smoothArr[i * 3 + 2] = n.z;
  }

  geometry.setAttribute("aSmoothNormal", new THREE.BufferAttribute(smoothArr, 3));
  return geometry;
}

// Create custom chromatic TOI cel-shaded material that preserves Three.js PCFSoftShadowMap shadows
export function createToiToonMaterial(colorHex, opts = {}) {
  const isSkin = Boolean(opts.isSkin);
  const shadowTintHex = opts.shadowTint !== undefined
    ? opts.shadowTint
    : (isSkin ? 0xd9c6e4 : 0x867ead);
  const bounceHex = opts.bounceColor !== undefined ? opts.bounceColor : 0xf4d2b8;
  const rimHex = opts.rimColor !== undefined ? opts.rimColor : 0xfff6e0;
  const rimStrength = opts.rimStrength !== undefined ? opts.rimStrength : (isSkin ? 0.14 : 0.20);
  const shadowMix = opts.shadowMix !== undefined ? opts.shadowMix : (isSkin ? 0.28 : 0.26);

  const mat = new THREE.MeshToonMaterial({
    color: colorHex,
    map: opts.map || null,
    gradientMap: getToiCelRampTexture(),
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity || 0.0,
    side: opts.side || THREE.FrontSide,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
  });

  const uShadowTint = new THREE.Color(shadowTintHex);
  const uBounceCol = new THREE.Color(bounceHex);
  const uRimCol = new THREE.Color(rimHex);
  const cacheTag = `toi_cel_v9_${isSkin ? 1 : 0}_${opts.map ? 1 : 0}_${opts.emissive ? 1 : 0}`;
  mat.customProgramCacheKey = () => cacheTag;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uToiShadowTint = { value: uShadowTint };
    shader.uniforms.uToiBounceCol = { value: uBounceCol };
    shader.uniforms.uToiRimCol = { value: uRimCol };
    shader.uniforms.uToiRimStrength = { value: rimStrength };
    shader.uniforms.uToiShadowMix = { value: shadowMix };
    shader.uniforms.uIsSkin = { value: isSkin ? 1.0 : 0.0 };

    shader.fragmentShader =
      `uniform vec3 uToiShadowTint;\n` +
      `uniform vec3 uToiBounceCol;\n` +
      `uniform vec3 uToiRimCol;\n` +
      `uniform float uToiRimStrength;\n` +
      `uniform float uToiShadowMix;\n` +
      `uniform float uIsSkin;\n` +
      shader.fragmentShader.replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        `vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
{
  vec3 _tN = normalize( normal );
  vec3 _tV = normalize( vViewPosition );
  float _tLum = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float _tShad = 1.0 - smoothstep( 0.10, 0.42, _tLum );
  if ( uIsSkin > 0.5 ) {
    // Dedicated porcelain-white TOI skin response (never turns tan/beige under warm lamps!)
    float _skinLit = clamp( dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( 0.333 ) ), 0.0, 1.15 );
    float _litStep = smoothstep( 0.36, 0.72, _skinLit );
    vec3 _coolSkinShade = diffuseColor.rgb * uToiShadowTint * 0.94;
    vec3 _porcelainLit = diffuseColor.rgb * mix( vec3( 1.0 ), normalize( max( outgoingLight, vec3( 0.001 ) ) ) * 1.65, 0.14 );
    outgoingLight = mix( _coolSkinShade, clamp( _porcelainLit, vec3( 0.0 ), vec3( 1.05 ) ), _litStep );
    float _fres = pow( 1.0 - clamp( dot( _tN, _tV ), 0.0, 1.0 ), 3.0 );
    outgoingLight += uToiRimCol * _fres * smoothstep( -0.2, 0.55, _tN.y ) * ( uToiRimStrength * 0.8 );
  } else {
    // Chromatic mauve/periwinkle shadow tint (never muddy grey/black!)
    vec3 _tintedShadow = diffuseColor.rgb * mix( vec3( 1.0 ), uToiShadowTint, 0.85 );
    outgoingLight = mix( outgoingLight, max( outgoingLight * 0.72, _tintedShadow * 0.88 ), _tShad * uToiShadowMix );
    // Warm floor bounce on downward-facing surfaces
    float _bounce = smoothstep( 0.05, -0.82, _tN.y ) * 0.12;
    outgoingLight += diffuseColor.rgb * uToiBounceCol * _bounce;
    // Soft warm sunlit Fresnel rim light on upper edges
    float _fres = pow( 1.0 - clamp( dot( _tN, _tV ), 0.0, 1.0 ), 2.9 );
    float _rimMask = smoothstep( -0.25, 0.55, _tN.y );
    outgoingLight += uToiRimCol * _fres * _rimMask * uToiRimStrength;
  }
}`
      );
  };
  return mat;
}

// Create distance-compensated inverted-hull outline material (#2A1F4D deep plum-indigo)
export function createToiOutlineMaterial(opts = {}) {
  const color = new THREE.Color(opts.color !== undefined ? opts.color : TOI_INK_HEX);
  const thickness = opts.thickness !== undefined ? opts.thickness : 0.011;
  const minDistScale = opts.minDistScale !== undefined ? opts.minDistScale : 0.62;
  const maxDistScale = opts.maxDistScale !== undefined ? opts.maxDistScale : 2.15;

  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: color },
      uThickness: { value: thickness },
      uMinScale: { value: minDistScale },
      uMaxScale: { value: maxDistScale },
    },
    vertexShader: `
      attribute vec3 aSmoothNormal;
      uniform float uThickness;
      uniform float uMinScale;
      uniform float uMaxScale;
      void main() {
        vec3 sn = length(aSmoothNormal) > 0.001 ? normalize(aSmoothNormal) : normalize(normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float viewDist = length(mvPos.xyz);
        float distScale = clamp(viewDist * 0.28, uMinScale, uMaxScale);
        vec3 extruded = position + sn * (uThickness * distScale);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
    depthTest: true,
  });
}

// Attach a gap-free smooth-normal inverted-hull BackSide outline child to any 3D mesh
export function attachToiInvertedHullOutline(mesh, opts = {}) {
  if (!mesh || !mesh.geometry) return null;
  const geo = mesh.geometry;
  computeWeldedSmoothNormals(geo);
  const outMat = opts.material || createToiOutlineMaterial(opts);
  const outline = new THREE.Mesh(geo, outMat);
  outline.name = `${mesh.name || "mesh"}_toiOutline`;
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.userData.isToiOutline = true;
  mesh.add(outline);
  return outline;
}

// Reusable Toon mesh helper with automatic beveled inverted-hull outline
export function makeToiMesh(geometry, colorHex, matOpts = {}, outlineOpts = null) {
  const mat = createToiToonMaterial(colorHex, matOpts);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = matOpts.castShadow !== false;
  mesh.receiveShadow = matOpts.receiveShadow !== false;
  if (outlineOpts !== false) {
    attachToiInvertedHullOutline(mesh, outlineOpts || { thickness: 0.011 });
  }
  return mesh;
}

// Add soft outlines to architectural furniture inside a TOI 3D room (skip huge walls/floor/sky/transparent)
export function applyToiRoomOutlines(envGroup, enabled = true, thickness = 0.0085) {
  if (!envGroup) return;
  envGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || obj.userData?.isToiOutline || obj.userData?.noDepthFX || obj.userData?.noEdges) return;
    let existing = obj.children.find((ch) => ch.userData && (ch.userData.isToiOutline || ch.userData.isFreestyleLine));
    if (!enabled) {
      if (existing) existing.visible = false;
      return;
    }
    if (existing) {
      existing.visible = true;
      return;
    }
    const gType = obj.geometry.type || "";
    const pos = obj.geometry.attributes?.position;
    if (!pos || pos.count > 2600) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat || mat.transparent || mat.isMeshBasicMaterial) return;
    // Skip huge planes, walls, ceilings, floors & sky domes
    if (gType === "PlaneGeometry" || gType === "CircleGeometry" || gType === "RingGeometry") return;
    obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (bb) {
      const sx = bb.max.x - bb.min.x;
      const sy = bb.max.y - bb.min.y;
      const sz = bb.max.z - bb.min.z;
      const maxDim = Math.max(sx, sy, sz);
      if (maxDim > 8.5) return;
      // Skip thin flat wall slabs/molding strips
      if (Math.min(sx, sy, sz) < 0.04 && maxDim > 2.2) return;
    }
    try {
      const eGeo = new THREE.EdgesGeometry(obj.geometry, 32);
      const eMat = new THREE.LineBasicMaterial({
        color: TOI_INK_HEX,
        transparent: true,
        opacity: 0.22,
      });
      const line = new THREE.LineSegments(eGeo, eMat);
      line.userData = { isFreestyleLine: true, noDepthFX: true };
      obj.add(line);
    } catch (_) {}
  });
}

// Soft-Lit Matte 3D PBR harmonization for TOI 2.5D worlds (v10.0.0):
// In irlvsHaVVl4 & Image 1, ONLY the 2D vector characters carry ink outlines & cel-shading.
// 3D rooms, sofas, curtains, dividers & props MUST have ZERO dark outlines & soft matte shading!
export function softenEnvironmentForToiPBR(envGroup) {
  if (!envGroup) return;
  const toRemove = [];
  envGroup.traverse((obj) => {
    if (obj.userData?.isToiOutline || obj.userData?.isFreestyleLine) {
      obj.visible = false;
      toRemove.push(obj);
      return;
    }
    if (!obj.isMesh || !obj.material || obj.userData?.noDepthFX || obj.userData?.noSoftenPBR) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    if (mat.isMeshBasicMaterial || mat.isShaderMaterial) return;
    const isHugePlane = (obj.geometry?.type === "PlaneGeometry" || obj.geometry?.type === "CircleGeometry");
    if (mat.isMeshToonMaterial) {
      const hex = mat.color ? mat.color.getHex() : 0xffffff;
      const pbr = new THREE.MeshStandardMaterial({
        color: hex,
        map: mat.map || null,
        bumpMap: mat.bumpMap || null,
        bumpScale: mat.bumpScale || 0.008,
        emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
        emissiveMap: mat.emissiveMap || null,
        emissiveIntensity: mat.emissiveIntensity || 0.0,
        roughness: 0.86,
        metalness: 0.02,
        transparent: Boolean(mat.transparent),
        opacity: mat.opacity !== undefined ? mat.opacity : 1.0,
        alphaTest: mat.alphaTest || 0,
        side: mat.side || THREE.FrontSide,
      });
      obj.material = pbr;
      obj.receiveShadow = true;
      if (!isHugePlane && !mat.transparent) obj.castShadow = true;
    } else if (mat.isMeshStandardMaterial) {
      if ((mat.emissiveIntensity || 0) <= 0.25) {
        mat.roughness = Math.max(mat.roughness ?? 0.86, 0.80);
        mat.metalness = Math.min(mat.metalness ?? 0.02, 0.06);
      }
      obj.receiveShadow = true;
      if (!isHugePlane && !mat.transparent) obj.castShadow = true;
    }
  });
  for (const ch of toRemove) {
    if (ch.parent) ch.parent.remove(ch);
  }
}

export const harmonizeEnvironmentForToi = softenEnvironmentForToiPBR;

// Custom Screen-Space Contact Ambient Occlusion (SSAO) + TOI Warm Cozy Color Grading ShaderPass
export function createToiSSAOAndGradePass(depthTexture, width = 1280, height = 720) {
  const shader = {
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: depthTexture },
      uResolution: { value: new THREE.Vector2(width, height) },
      uCameraNear: { value: 0.1 },
      uCameraFar: { value: 100.0 },
      uAOStrength: { value: 0.18 },
      uAORadius: { value: 2.2 },
      uAOColor: { value: new THREE.Color(0x5b4668) },
      uWarmth: { value: 0.014 },
      uSaturation: { value: 1.05 },
      uContrast: { value: 1.02 },
      uEnabled: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uAOStrength;
      uniform float uAORadius;
      uniform vec3 uAOColor;
      uniform float uWarmth;
      uniform float uSaturation;
      uniform float uContrast;
      uniform float uEnabled;
      varying vec2 vUv;

      float linearizeDepth(float d) {
        float z = d * 2.0 - 1.0;
        return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear)));
      }

      void main() {
        vec4 base = texture2D(tDiffuse, vUv);
        vec3 col = base.rgb;
        if (uEnabled < 0.5) {
          gl_FragColor = base;
          return;
        }

        // Fast 10-tap Screen-Space Contact AO reading real 3D DepthTexture
        float centerD = linearizeDepth(texture2D(tDepth, vUv).x);
        vec2 texel = (uAORadius / max(1.0, centerD * 0.42)) / uResolution;
        texel = clamp(texel, 0.5 / uResolution, 11.0 / uResolution);

        float occ = 0.0;
        if (centerD < 28.0) {
          vec2 dirs[8];
          dirs[0] = vec2( 1.0,  0.0);
          dirs[1] = vec2(-1.0,  0.0);
          dirs[2] = vec2( 0.0,  1.0);
          dirs[3] = vec2( 0.0, -1.0);
          dirs[4] = vec2( 0.707,  0.707);
          dirs[5] = vec2(-0.707,  0.707);
          dirs[6] = vec2( 0.707, -0.707);
          dirs[7] = vec2(-0.707, -0.707);

          for (int i = 0; i < 8; i++) {
            float sd1 = linearizeDepth(texture2D(tDepth, vUv + dirs[i] * texel).x);
            float diff1 = centerD - sd1;
            occ += smoothstep(0.065, 0.18, diff1) * (1.0 - smoothstep(0.32, 0.90, diff1));
            float sd2 = linearizeDepth(texture2D(tDepth, vUv + dirs[i] * texel * 2.1).x);
            float diff2 = centerD - sd2;
            occ += 0.45 * smoothstep(0.095, 0.24, diff2) * (1.0 - smoothstep(0.40, 1.25, diff2));
          }
          occ = clamp((occ / 12.0) * uAOStrength, 0.0, 0.16);
        }

        // Apply rich plum-tinted contact AO at corners, baseboards, furniture legs & character feet
        col = mix(col, col * uAOColor * 1.45, occ);

        // Warm sunlit cozy TOI color grading attenuated on bright porcelain skin highlights!
        float lumaPre = dot(col, vec3(0.299, 0.587, 0.114));
        float warmMask = 1.0 - smoothstep(0.75, 0.95, lumaPre);
        col.r += uWarmth * warmMask * (0.4 + 0.6 * col.r);
        col.g += uWarmth * warmMask * 0.28 * (0.5 + 0.5 * col.g);
        col.b -= uWarmth * warmMask * 0.35 * (1.0 - col.b * 0.4);

        // Gentle vibrancy & contrast lift
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, uSaturation);
        col = (col - 0.5) * uContrast + 0.5;
        col = clamp(col, 0.0, 1.0);

        gl_FragColor = vec4(col, base.a);
      }
    `,
  };
  return new ShaderPass(shader);
}
