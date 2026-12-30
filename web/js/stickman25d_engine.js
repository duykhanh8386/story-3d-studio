// Pure-Code 2.5D Storytime White-Head Stickman Engine (v2.5.0)
// Aesthetic: Sunlit 3D Architectural Worlds + Crisp 2D Indigo-Outlined White-Head Stickman Characters
// Reference: "What If You Earned $1 for Every STEP You Took?" (PLCLZe3Wdm4) + Porch/Hallway Storytime GFX
// - Stepped 15fps ("on-twos") snappy animation clock inside smooth 30fps 3D camera world
// - Tapered 2-bone IK sleeves & trousers with two-tone shadows, creases & ribbed cuffs
// - 6 frame-switched 4-finger white cartoon hand sprites (splay_open, pinch_hold, relaxed_side, fist_clench, point_finger, cup_reach)
// - 8-frame cartoon mouth visemes & expressive big eyes
// - Cute 2D Puppy holding looped red leash, hand-held "$" cash & props, unflipped overhead tags & rolling "$" HUD!
import * as THREE from "three";
import { Studio3DExtensions } from "./custom_extensions.js";

const INK = "#1d1259"; // Signature deep royal indigo outline ink
const FONT_STACK = `"Segoe UI", system-ui, "Malgun Gothic", "Yu Gothic", "Meiryo", "Microsoft YaHei", sans-serif`;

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

// Analytic 2-bone 2D IK solver for smooth tapered cloth sleeves & trousers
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
  const jAng = baseAng + bendDir * Math.acos(cosA);
  return { jx: ax + Math.cos(jAng) * l1, jy: ay + Math.sin(jAng) * l1, ex, ey };
}

const SIDE_ARCHETYPE_RE = /cho|cun|dog|puppy|meo|cat|vit|duck|xe do|xe xanh|xe dua|red car|blue car|thuy quai|quai vat bien|kraken|thuyen|tau nho|boat|ao vang|toc xoan|curly|dau gau|bully|ao tim|ao xanh la|ban nu|tai nghe|headphone|me\b|ba\b|grandma|co giao|bo\b|cha\b|cuop|trom|trum|mafia|giam doc|ceo|tong tai|vest|hai tac|cuop bien|pirate|thuy thu|sailor|bac si|khoa hoc|doctor|canh sat|bao ve|police/;
const HERO_EXPLICIT_RE = /nhan vat chinh|main hero|\bmain\b|co bap|toc vang gai|ao ba lo|spiky|muscle|muscular/;
const HERO_NAME_KEYS = new Set(["bi", "leo", "nam", "minh", "hero", "main"]);

function isHeroRole(name, roleMeta = {}) {
  const k = stripKey(name);
  const r = stripKey(roleMeta.roleType || "");
  const combo = `${k} ${r}`;
  if (HERO_EXPLICIT_RE.test(combo)) return true;
  if (SIDE_ARCHETYPE_RE.test(combo)) return false;
  return HERO_NAME_KEYS.has(k) || r.includes("dau trang") || r.includes("stickman") || r.includes("ban nam") || r.includes("ao xanh");
}

function findPrimaryHeroName(roles = {}, charsMap = null) {
  const names = [...new Set([...Object.keys(roles || {}), ...(charsMap ? [...charsMap.keys()] : [])])];
  for (const nm of names) {
    const meta = (roles && roles[nm]) || {};
    const combo = `${stripKey(nm)} ${stripKey(meta.roleType || "")}`;
    if (HERO_EXPLICIT_RE.test(combo)) return nm;
  }
  for (const nm of names) {
    if (isHeroRole(nm, (roles && roles[nm]) || {})) return nm;
  }
  for (const nm of names) {
    const meta = (roles && roles[nm]) || {};
    const combo = `${stripKey(nm)} ${stripKey(meta.roleType || "")}`;
    if (!SIDE_ARCHETYPE_RE.test(combo)) return nm;
  }
  return "";
}

function resolveStickmanStyle(name, roleMeta = {}, isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleMeta.roleType || "");
  const tag = String(roleMeta.tag || "").trim();
  const combo = `${k} ${r}`;

  // Non-human species & vehicles (JZeno ToonKit + TOI ensembles!)
  if (r.includes("cho") || r.includes("cun") || r.includes("dog") || r.includes("puppy") || k === "cun" || k === "cho" || k === "dog" || k === "milu") {
    return { species: "puppy", tag, scale: 0.92 };
  }
  if (r.includes("meo") || r.includes("cat") || k === "meo" || k === "cat") {
    return { species: "cat", tag, scale: 0.90 };
  }
  if (r.includes("vit") || r.includes("duck") || k.includes("vit") || k.includes("duck")) {
    return { species: "ducks", tag, scale: 0.95 };
  }
  if (combo.includes("xe do") || combo.includes("red car")) {
    return { species: "race_car", carColor: "#ef4444", carDark: "#991b1b", stripe: "#fef08a", num: "7", tag, scale: 1.0 };
  }
  if (combo.includes("xe xanh") || combo.includes("blue car") || combo.includes("xe dua")) {
    return { species: "race_car", carColor: "#2563eb", carDark: "#1e3a8a", stripe: "#f8fafc", num: "3", tag, scale: 1.0 };
  }
  if (combo.includes("thuy quai") || combo.includes("quai vat bien") || combo.includes("kraken") || combo.includes("sea monster")) {
    return { species: "sea_monster", tag, scale: 1.15 };
  }
  if (combo.includes("thuyen") || combo.includes("tau nho") || combo.includes("boat")) {
    return { species: "boat", tag, scale: 1.0 };
  }

  const wantsHoodie = combo.includes("hoodie") || combo.includes("ao khoac");
  const isMuscularHero = !wantsHoodie && (
    HERO_EXPLICIT_RE.test(combo)
    || isPrimaryHero
    || (!SIDE_ARCHETYPE_RE.test(combo) && (r.includes("dau trang") || r.includes("stickman") || r.includes("ao xanh") || r.includes("ban nam") || HERO_NAME_KEYS.has(k)))
  );

  // Composable TOI & ToonKit accessories (never hide spiky blonde hero hair under a hat unless explicitly asked!)
  let hat = "";
  if (!isMuscularHero || combo.includes("doi mu")) {
    if (combo.includes("mu len do") || combo.includes("mu len") || combo.includes("beanie")) hat = "red_beanie";
    else if (combo.includes("vuong mien") || combo.includes("vua") || combo.includes("ty phu") || combo.includes("lv100")) hat = "crown";
    else if (combo.includes("hai tac") || combo.includes("cuop bien") || combo.includes("pirate")) hat = "pirate_hat";
    else if (combo.includes("thuy thu") || combo.includes("sailor")) hat = "sailor_cap";
    else if (combo.includes("tot nghiep") || combo.includes("cu nhan") || combo.includes("grad")) hat = "grad_cap";
  }

  const headphones = combo.includes("tai nghe") || combo.includes("headphone");
  const sunglasses = combo.includes("kinh ram") || combo.includes("mafia") || combo.includes("trum") || combo.includes("ve si") || combo.includes("sunglass");

  let baseStyle;
  if (isMuscularHero) {
    // Signature Protagonist: Spiky Anime Golden-Blonde Hair + White Muscular Body + Royal-Blue Cyan-Trimmed Muscle Tank + Navy Trousers
    baseStyle = {
      species: "human", kind: "muscular_tank",
      hairStyle: "spiky_blonde_hero",
      hair: "#ffd43b", hairDark: "#e59a1a", hairHi: "#fff5a6",
      shirt: "#0068f0", shirtDark: "#0044b3", shirtHi: "#2e8eff",
      trimCyan: "#38d9f5", trimWhite: "#ffffff",
      pants: "#13192e", pantsHi: "#1f2947", pantsSeam: "#2a375e",
      shoe: "#ffffff", shoeAcc: "#1d1259",
      noBlush: true,
      scale: 1.02,
    };
  } else if (combo.includes("trum") || combo.includes("mafia") || combo.includes("giam doc") || combo.includes("ceo") || combo.includes("tong tai") || combo.includes("vest") || combo.includes("giau")) {
    baseStyle = {
      species: "human", kind: "suit_tie",
      hairStyle: "dark_swept", hair: "#1e1b2e", hairHi: "#3d375c",
      shirt: "#1f2937", shirtDark: "#111827", shirtHi: "#374151",
      tie: "#dc2626", cord: "#f8fafc", pants: "#0f172a", pantsHi: "#1e293b", shoe: "#0f172a", shoeAcc: "#94a3b8",
      scale: 1.05,
    };
  } else if (combo.includes("hai tac") || combo.includes("cuop bien") || combo.includes("pirate")) {
    baseStyle = {
      species: "human", kind: "pirate_coat",
      hairStyle: "bald_stickman", hair: "#27272a", hairHi: "#52525b",
      shirt: "#991b1b", shirtDark: "#7f1d1d", shirtHi: "#dc2626",
      cord: "#fbbf24", pants: "#1c1917", pantsHi: "#44403c", shoe: "#292524", shoeAcc: "#fbbf24",
      eyepatch: true, scale: 1.04,
    };
  } else if (combo.includes("thuy thu") || combo.includes("sailor")) {
    baseStyle = {
      species: "human", kind: "sailor_shirt",
      hairStyle: "bald_stickman", hair: "#27272a", hairHi: "#52525b",
      shirt: "#f8fafc", shirtDark: "#cbd5e1", shirtHi: "#ffffff",
      cord: "#1d4ed8", pants: "#1e3a8a", pantsHi: "#2563eb", shoe: "#1e293b", shoeAcc: "#f8fafc",
      scale: 0.99,
    };
  } else if (combo.includes("bac si") || combo.includes("khoa hoc") || combo.includes("doctor")) {
    baseStyle = {
      species: "human", kind: "doctor_coat",
      hairStyle: "dad_short", hair: "#334155", hairHi: "#64748b",
      shirt: "#f8fafc", shirtDark: "#dbeafe", shirtHi: "#ffffff",
      inner: "#0ea5e9", cord: "#0ea5e9", pants: "#1e293b", pantsHi: "#334155", shoe: "#f8fafc", shoeAcc: "#0ea5e9",
      scale: 1.02,
    };
  } else if (combo.includes("canh sat") || combo.includes("bao ve") || combo.includes("police")) {
    baseStyle = {
      species: "human", kind: "police_uniform",
      hairStyle: "dad_short", hair: "#1e293b", hairHi: "#475569",
      shirt: "#1d4ed8", shirtDark: "#1e3a8a", shirtHi: "#3b82f6",
      cord: "#fbbf24", pants: "#0f172a", pantsHi: "#1e293b", shoe: "#0f172a", shoeAcc: "#64748b",
      scale: 1.04,
    };
  } else if (combo.includes("me") || combo.includes("ba") || combo.includes("grandma") || combo.includes("co giao") || k === "me" || k === "mom") {
    const isGrandma = combo.includes("ba") || combo.includes("grandma");
    baseStyle = {
      species: "human", kind: "mom_cardigan",
      hairStyle: isGrandma ? "mom_bun" : "long_girl",
      hair: isGrandma ? "#94a3b8" : "#3d2522", hairHi: isGrandma ? "#cbd5e1" : "#64413c",
      shirt: "#f472b6", shirtDark: "#db2777", shirtHi: "#f9a8d4",
      inner: "#fef3c7", cord: "#fde68a", pants: "#334155", pantsHi: "#475569", shoe: "#9d174d", shoeAcc: "#fbcfe8",
      scale: 0.96,
    };
  } else if (r.includes("ao vang") || r.includes("toc xoan") || r.includes("curly") || k === "max" || k === "tom" || k === "ban") {
    baseStyle = {
      species: "human", kind: "zip_hoodie",
      hairStyle: "curly_puffs", hair: "#252236", hairHi: "#49436b",
      shirt: "#f2a61d", shirtDark: "#cc850c", shirtHi: "#ffc64b",
      cord: "#ffffff", pants: "#161b2e", pantsHi: "#283254", shoe: "#f8fafc", shoeAcc: "#f2a61d",
      scale: 0.99,
    };
  } else if (r.includes("dau gau") || r.includes("bully") || k === "hung" || k === "khoi") {
    baseStyle = {
      species: "human", kind: "varsity",
      hairStyle: "varsity_parted", hair: "#4a2c24", hairHi: "#6d453a",
      shirt: "#8c2428", shirtDark: "#69191c", shirtHi: "#b03237",
      sleeve: "#f3e6ce", sleeveDark: "#dfd0b6",
      cord: "#f3e6ce", pants: "#1e202b", pantsHi: "#32354a", stripe: "#f3e6ce", shoe: "#991b1b", shoeAcc: "#f3e6ce",
      scale: 1.07,
    };
  } else if (r.includes("ao tim") || k === "tuan") {
    baseStyle = {
      species: "human", kind: "open_jacket",
      hairStyle: "dark_swept", hair: "#1f182e", hairHi: "#3b3052",
      shirt: "#6c3fa8", shirtDark: "#4e2d7a", shirtHi: "#8b5cf6",
      inner: "#f8fafc", cord: "#f8fafc", pants: "#1c1f2e", pantsHi: "#2f344d", shoe: "#6c3fa8", shoeAcc: "#f8fafc",
      scale: 1.0,
    };
  } else if (r.includes("ao xanh la") || k === "an") {
    baseStyle = {
      species: "human", kind: "raglan",
      hairStyle: "blonde_crop", hair: "#d4a24c", hairHi: "#efd07d",
      shirt: "#f8fafc", shirtDark: "#e2e8f0", shirtHi: "#ffffff",
      sleeve: "#1b9e4b", sleeveDark: "#147a3a",
      cord: "#1b9e4b", pants: "#2b3445", pantsHi: "#425069", shoe: "#1b9e4b", shoeAcc: "#f8fafc",
      scale: 0.98,
    };
  } else if (r.includes("ban nu") || r.includes("nu") || r.includes("gai") || k === "linh" || headphones) {
    baseStyle = {
      species: "human", kind: "zip_hoodie",
      hairStyle: "long_girl", hair: "#3d2522", hairHi: "#64413c",
      shirt: headphones ? "#14b8a6" : "#ec4899", shirtDark: headphones ? "#0d9488" : "#be185d", shirtHi: headphones ? "#5eead4" : "#f472b6",
      cord: "#ffffff", pants: "#272347", pantsHi: "#3f3a6e", shoe: headphones ? "#0f766e" : "#db2777", shoeAcc: "#f8fafc",
      scale: 0.94,
    };
  } else if (r.includes("bo") || r.includes("cha") || k === "bo") {
    baseStyle = {
      species: "human", kind: "apron",
      hairStyle: "dad_short", hair: "#334155", hairHi: "#556882",
      shirt: "#64748b", shirtDark: "#475569", shirtHi: "#94a3b8",
      apron: "#15803d", cord: "#f8fafc", pants: "#1f2937", pantsHi: "#374151", shoe: "#382c25", shoeAcc: "#f8fafc",
      mustache: true, scale: 1.05,
    };
  } else if (r.includes("cuop") || r.includes("trom") || k === "cuop") {
    baseStyle = {
      species: "human", kind: "pullover_hoodie",
      hairStyle: "bald_stickman", hair: "#141418", hairHi: "#27272f",
      shirt: "#272d3d", shirtDark: "#181c26", shirtHi: "#3b4359",
      cord: "#94a3b8", pants: "#11131a", pantsHi: "#222634", shoe: "#18181b", shoeAcc: "#94a3b8",
      mask: true, scale: 1.04,
    };
  } else if (r.includes("dau trang") || r.includes("stickman") || r.includes("ao xanh") || r.includes("ban nam") || k === "bi" || k === "minh" || k === "leo" || k === "nam") {
    baseStyle = {
      species: "human", kind: "pullover_hoodie",
      hairStyle: "bald_stickman", hair: "#211b29", hairHi: "#443a54",
      shirt: "#0077ff", shirtDark: "#0055cc", shirtHi: "#2e97ff",
      cord: "#38bdf8", pants: "#161b2e", pantsHi: "#283254", shoe: "#f8fafc", shoeAcc: "#0077ff",
      scale: 0.99,
    };
  } else {
    let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
    const presets = [
      { kind: "pullover_hoodie", hairStyle: "bald_stickman", shirt: "#0077ff", shirtDark: "#0055cc", shirtHi: "#2e97ff", cord: "#38bdf8" },
      { kind: "zip_hoodie", hairStyle: "curly_puffs", shirt: "#f2a61d", shirtDark: "#cc850c", shirtHi: "#ffc64b", cord: "#ffffff" },
      { kind: "open_jacket", hairStyle: "dark_swept", shirt: "#6c3fa8", shirtDark: "#4e2d7a", shirtHi: "#8b5cf6", inner: "#f8fafc", cord: "#f8fafc" },
      { kind: "pullover_hoodie", hairStyle: "short_wave", shirt: "#0d9488", shirtDark: "#0f766e", shirtHi: "#2dd4bf", cord: "#ccfbf1" },
    ];
    const base = presets[Math.abs(h) % presets.length];
    baseStyle = {
      species: "human",
      ...base,
      hair: "#252236", hairHi: "#49436b",
      pants: "#161b2e", pantsHi: "#283254", shoe: "#f8fafc", shoeAcc: base.shirt,
      scale: 0.98,
    };
  }

  return {
    ...baseStyle,
    tag,
    hat,
    headphones,
    sunglasses,
    ageScale: typeof roleMeta.ageScale === "number" ? roleMeta.ageScale : 1.0,
  };
}

// Single unified closed-Bezier muscular bare white arm (zero snowball/circle seams!)
function drawMuscularArm2D(ctx, sx, sy, jx, jy, ex, ey, isBackArm = false) {
  const baseCol = isBackArm ? "#f3f0fb" : "#ffffff";
  const shadeCol = isBackArm ? "#c0b7e0" : "#d5cfeb";

  // Segment perpendicular normals
  const ux = jx - sx, uy = jy - sy;
  const uLen = Math.hypot(ux, uy) || 1;
  const unx = -uy / uLen, uny = ux / uLen;

  const fx = ex - jx, fy = ey - jy;
  const fLen = Math.hypot(fx, fy) || 1;
  const fnx = -fy / fLen, fny = fx / fLen;

  // Ensure outward side matches consistently around the elbow bend
  const midU = { x: (sx + jx) * 0.5, y: (sy + jy) * 0.5 };
  const midF = { x: (jx + ex) * 0.5, y: (jy + ey) * 0.5 };
  const cross = ux * fy - uy * fx;
  const sideFlip = Math.abs(cross) < 40 ? 1 : (cross >= 0 ? 1 : -1);
  // Subtle straight-arm width when relaxed so arms never balloon out
  const isStraight = Math.abs(cross) < 220;

  const rSh = isStraight ? 14.5 : 17.0;
  const rBi = isStraight ? 15.2 : 18.0;
  const rEl = isStraight ? 11.8 : 13.0;
  const rFo = isStraight ? 13.2 : 15.0;
  const rWr = 9.8;

  // Outer (A) & inner (B) boundary control points along ONE continuous closed path
  const pShOut = [sx + unx * sideFlip * -rSh, sy + uny * sideFlip * -rSh];
  const pBiOut = [midU.x + unx * sideFlip * -rBi * 1.15, midU.y + uny * sideFlip * -rBi * 1.15];
  const pElOut = [jx + (unx + fnx) * 0.5 * sideFlip * -rEl * 1.18, jy + (uny + fny) * 0.5 * sideFlip * -rEl * 1.18];
  const pFoOut = [midF.x + fnx * sideFlip * -rFo * 1.12, midF.y + fny * sideFlip * -rFo * 1.12];
  const pWrOut = [ex + fnx * sideFlip * -rWr, ey + fny * sideFlip * -rWr];

  const pWrIn = [ex + fnx * sideFlip * rWr, ey + fny * sideFlip * rWr];
  const pFoIn = [midF.x + fnx * sideFlip * rFo * 0.88, midF.y + fny * sideFlip * rFo * 0.88];
  const pElIn = [jx + (unx + fnx) * 0.5 * sideFlip * rEl * 0.72, jy + (uny + fny) * 0.5 * sideFlip * rEl * 0.72];
  const pBiIn = [midU.x + unx * sideFlip * rBi * 0.88, midU.y + uny * sideFlip * rBi * 0.88];
  const pShIn = [sx + unx * sideFlip * rSh * 0.85, sy + uny * sideFlip * rSh * 0.85];

  const sCapX = sx - (ux / uLen) * 14.5;
  const sCapY = sy - (uy / uLen) * 14.5;

  const traceUnifiedArm = () => {
    ctx.beginPath();
    ctx.moveTo(pShIn[0], pShIn[1]);
    ctx.quadraticCurveTo(pBiIn[0], pBiIn[1], pElIn[0], pElIn[1]);
    ctx.quadraticCurveTo(pFoIn[0], pFoIn[1], pWrIn[0], pWrIn[1]);
    ctx.lineTo(pWrOut[0], pWrOut[1]);
    ctx.quadraticCurveTo(pFoOut[0], pFoOut[1], pElOut[0], pElOut[1]);
    ctx.quadraticCurveTo(pBiOut[0], pBiOut[1], pShOut[0], pShOut[1]);
    ctx.quadraticCurveTo(sCapX, sCapY, pShIn[0], pShIn[1]);
    ctx.closePath();
  };

  ctx.save();
  traceUnifiedArm();
  ctx.fillStyle = baseCol;
  ctx.fill();

  // Soft cel-shaded lavender underside along lower arm & deltoid curve
  ctx.save();
  ctx.clip();
  ctx.fillStyle = shadeCol;
  ctx.beginPath();
  ctx.moveTo(pShIn[0] + unx * sideFlip * 2, pShIn[1] + uny * sideFlip * 2);
  ctx.quadraticCurveTo(midU.x, midU.y, pElIn[0] + unx * sideFlip * 2, pElIn[1] + uny * sideFlip * 2);
  ctx.quadraticCurveTo(midF.x, midF.y, pWrIn[0] + fnx * sideFlip * 2, pWrIn[1] + fny * sideFlip * 2);
  ctx.lineTo(pWrIn[0] + fnx * sideFlip * 26, pWrIn[1] + fny * sideFlip * 26);
  ctx.lineTo(pElIn[0] + unx * sideFlip * 26, pElIn[1] + uny * sideFlip * 26);
  ctx.lineTo(pShIn[0] + unx * sideFlip * 26, pShIn[1] + uny * sideFlip * 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Single unified outer indigo ink contour — ZERO internal circle seams!
  traceUnifiedArm();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 3 subtle open-ended comic muscle contour arcs
  ctx.strokeStyle = "rgba(29,18,89,0.52)";
  ctx.lineWidth = 2.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  // Partial deltoid separation curve
  ctx.moveTo(sx + unx * sideFlip * -rSh * 0.42 + (ux / uLen) * 14, sy + uny * sideFlip * -rSh * 0.42 + (uy / uLen) * 14);
  ctx.quadraticCurveTo(sx + (ux / uLen) * 18, sy + (uy / uLen) * 18, sx + unx * sideFlip * rSh * 0.48 + (ux / uLen) * 10, sy + uny * sideFlip * rSh * 0.48 + (uy / uLen) * 10);
  // Short bicep peak tick
  ctx.moveTo(midU.x + unx * sideFlip * -rBi * 0.25, midU.y + uny * sideFlip * -rBi * 0.25);
  ctx.quadraticCurveTo(midU.x, midU.y, lerp(midU.x, jx, 0.55) + unx * sideFlip * rEl * 0.15, lerp(midU.y, jy, 0.55) + uny * sideFlip * rEl * 0.15);
  // Subtle forearm ridge
  ctx.moveTo(lerp(jx, midF.x, 0.35), lerp(jy, midF.y, 0.35));
  ctx.lineTo(lerp(midF.x, ex, 0.32), lerp(midF.y, ey, 0.32));
  ctx.stroke();
  ctx.restore();
}

// Compact chibi white neck/clavicles + V-tapered royal-blue muscle tank top (cyan+white piping & tasteful 6-pack!)
function drawMuscularTorso2D(ctx, st) {
  // 1. Compact chibi white neck & clavicles tucked right beneath the big round head
  ctx.save();
  const traceNeck = () => {
    ctx.beginPath();
    ctx.moveTo(-36, -80);
    ctx.quadraticCurveTo(-20, -90, -14, -99);
    ctx.lineTo(14, -99);
    ctx.quadraticCurveTo(20, -90, 36, -80);
    ctx.lineTo(32, -52);
    ctx.lineTo(-32, -52);
    ctx.closePath();
  };
  traceNeck();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#d5cfeb";
  ctx.fillRect(-38, -101, 20, 48);
  ctx.fillRect(-16, -100, 32, 12);
  ctx.restore();
  traceNeck();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.0;
  ctx.lineJoin = "round";
  ctx.stroke();
  // Subtle clavicle & tendon ticks
  ctx.strokeStyle = "rgba(29,18,89,0.58)";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-9, -95); ctx.lineTo(-4, -82);
  ctx.moveTo(9, -95); ctx.lineTo(4, -82);
  ctx.moveTo(-24, -77); ctx.quadraticCurveTo(-11, -74, -3, -79);
  ctx.moveTo(24, -77); ctx.quadraticCurveTo(11, -74, 3, -79);
  ctx.stroke();
  ctx.restore();

  // 2. Compact V-tapered Royal Blue Muscle Tank Top (y = -84 .. +5)
  const traceTank = () => {
    ctx.beginPath();
    ctx.moveTo(-33, -84); // left strap outer
    ctx.lineTo(-20, -84); // left strap inner
    ctx.quadraticCurveTo(0, -61, 20, -84); // athletic U-scoop neckline
    ctx.lineTo(33, -84); // right strap outer
    ctx.quadraticCurveTo(30, -56, 39, -49); // curved right armhole
    ctx.lineTo(28, 4); // V-taper waist right
    ctx.quadraticCurveTo(0, 8, -28, 4); // fitted hem curve
    ctx.lineTo(-39, -49); // V-taper chest left
    ctx.quadraticCurveTo(-30, -56, -33, -84); // curved left armhole
    ctx.closePath();
  };

  ctx.save();
  traceTank();
  const tg = ctx.createLinearGradient(-39, -84, 39, 8);
  tg.addColorStop(0, st.shirtHi || "#2e8eff");
  tg.addColorStop(0.55, st.shirt || "#0068f0");
  tg.addColorStop(1, st.shirtDark || "#0044b3");
  ctx.fillStyle = tg;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Crisp double athletic piping (Cyan #42def7 outer + White inner)
  const drawTrimPath = (drawFn) => {
    ctx.lineCap = "round";
    ctx.strokeStyle = st.trimCyan || "#42def7";
    ctx.lineWidth = 10.5;
    drawFn();
    ctx.stroke();
    ctx.strokeStyle = st.trimWhite || "#ffffff";
    ctx.lineWidth = 4.0;
    drawFn();
    ctx.stroke();
  };
  drawTrimPath(() => {
    ctx.beginPath();
    ctx.moveTo(-20, -85);
    ctx.quadraticCurveTo(0, -61, 20, -85);
  });
  drawTrimPath(() => {
    ctx.beginPath();
    ctx.moveTo(-33, -85);
    ctx.quadraticCurveTo(-30, -56, -40, -48);
  });
  drawTrimPath(() => {
    ctx.beginPath();
    ctx.moveTo(33, -85);
    ctx.quadraticCurveTo(30, -56, 40, -48);
  });

  // Softly shaded pectoral plates
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#0049b8";
    ctx.beginPath();
    ctx.moveTo(side * 2, -42);
    ctx.quadraticCurveTo(side * 19, -39, side * 28, -50);
    ctx.lineTo(side * 26, -41);
    ctx.quadraticCurveTo(side * 16, -34, side * 2, -38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(92,182,255,0.40)";
    ctx.beginPath();
    ctx.ellipse(side * 13, -51, 10.5, 6.8, side * -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft cel-shaded 3x2 abdominal tone blocks (tasteful indigo contour lines, no heavy black boxes!)
  const abRows = [
    [-33, 11.5, 10.5],
    [-20, 11.0, 10.0],
    [-8, 9.8, 9.0],
  ];
  for (const [ay, aw, ah] of abRows) {
    for (const side of [-1, 1]) {
      const bx = side < 0 ? -aw - 1.5 : 1.5;
      roundRect(ctx, bx, ay, aw, ah, 3.8);
      ctx.fillStyle = "#0055cc";
      ctx.fill();
      ctx.fillStyle = "rgba(96,184,255,0.36)";
      roundRect(ctx, bx + 1.2, ay + 1.0, aw - 2.4, ah * 0.42, 2.2);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,27,102,0.72)";
      ctx.lineWidth = 2.0;
      roundRect(ctx, bx, ay, aw, ah, 3.8);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#141b66";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -60); ctx.lineTo(0, -37);
  ctx.moveTo(-2, -42); ctx.quadraticCurveTo(-18, -38, -28, -48);
  ctx.moveTo(2, -42); ctx.quadraticCurveTo(18, -38, 28, -48);
  ctx.stroke();
  ctx.restore();

  traceTank();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

// Tapered filled cloth limb segment with two-tone shadow strip & crisp indigo outline!
function drawTaperedClothSegment(ctx, x1, y1, x2, y2, r1, r2, fill, darkFill, crease = false) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const a1 = Math.atan2(ny, nx);
  const a2 = Math.atan2(-ny, -nx);

  const traceCapsule = () => {
    ctx.beginPath();
    ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
    ctx.arc(x2, y2, r2, a1, a2, true);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.arc(x1, y1, r1, a2, a1, true);
    ctx.closePath();
  };

  ctx.save();
  traceCapsule();
  ctx.fillStyle = fill;
  ctx.fill();

  // Two-tone underside shadow strip (rebuild outer capsule path right after restore!)
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x1 - nx * r1 * 0.15, y1 - ny * r1 * 0.15);
  ctx.lineTo(x2 - nx * r2 * 0.15, y2 - ny * r2 * 0.15);
  ctx.lineTo(x2 - nx * r2 * 1.6, y2 - ny * r2 * 1.6);
  ctx.lineTo(x1 - nx * r1 * 1.6, y1 - ny * r1 * 1.6);
  ctx.closePath();
  ctx.fillStyle = darkFill;
  ctx.fill();
  ctx.restore();

  traceCapsule();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = "round";
  ctx.stroke();

  if (crease) {
    ctx.strokeStyle = "rgba(29,18,89,0.48)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x2 - nx * r2 * 0.4, y2 - ny * r2 * 0.4);
    ctx.lineTo(x2 + nx * r2 * 0.2, y2 + ny * r2 * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

// 6 Frame-Switched 4-Finger White Cartoon Hand Sprites!
function drawStickmanHand(ctx, x, y, ang, handType, flipX = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(flipX, 1);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const drawCap = (fx, fy, fw, fh, rot) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    roundRect(ctx, -fw / 2, -fh / 2, fw, fh, fw / 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  if (handType === "chest_curl") {
    // Reference plump chibi back-of-hand with thumb tucked over 3 curled horizontal fingers!
    ctx.save();
    ctx.scale(1.16, 1.16);
    drawCap(10, -4, 9.5, 16, 0.25);
    drawCap(12, 3, 9.5, 15, 0.35);
    drawCap(9, 9, 9.0, 14, 0.42);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(0, 1, 14, 11.5, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#dcd6f0";
    ctx.beginPath(); ctx.ellipse(2, 4, 10, 7, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 1, 14, 11.5, -0.08, 0, Math.PI * 2); ctx.stroke();
    drawCap(-8, -5, 9.5, 15, -0.65);
    ctx.restore();
  } else if (handType === "splay_open") {
    // Wide plump chibi 4-finger white hand + thumb!
    ctx.save();
    ctx.scale(1.15, 1.15);
    drawCap(-10, -10, 9.5, 21, -0.82);
    drawCap(-6, -20, 9.0, 22, -0.34);
    drawCap(4, -22, 9.0, 24, 0.04);
    drawCap(13, -18, 8.6, 21, 0.42);
    ctx.beginPath(); ctx.ellipse(2, -2, 13.5, 12, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#dcd6f0";
    ctx.beginPath(); ctx.ellipse(4, 1, 8.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (handType === "pinch_hold") {
    // Curled fingers pinching/holding dollar bill or prop at chest!
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0.1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      drawCap(4 - i * 4, 8 - i * 1.5, 7.5, 11, 0.25);
    }
    drawCap(-8, -6, 8, 13, -0.55);
  } else if (handType === "point_finger") {
    drawCap(13, -12, 7.8, 22, 0.85);
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    drawCap(2, 7, 7, 10, 0.1);
    drawCap(-5, 7, 7, 10, 0.1);
  } else if (handType === "fist_clench") {
    roundRect(ctx, -12, -11, 24, 21, 8);
    ctx.fill(); ctx.stroke();
    for (const fx of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(fx, -4); ctx.lineTo(fx, 8); ctx.stroke();
    }
    drawCap(-9, 1, 9, 14, 0.72);
  } else if (handType === "cup_reach") {
    drawCap(6, -15, 7.5, 18, 0.25);
    drawCap(-2, -16, 7.5, 17, 0.05);
    drawCap(-9, -12, 7.5, 15, -0.32);
    ctx.beginPath(); ctx.ellipse(0, -1, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else {
    // relaxed_side (yellow hoodie hanging hands!)
    drawCap(-9, 10, 7.2, 14, 0.36);
    drawCap(-3, 14, 7.4, 17, 0.12);
    drawCap(4, 14, 7.4, 17, -0.04);
    drawCap(10, 11, 6.8, 14, -0.24);
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export class Stickman25DEngine {
  constructor() {
    this.popups = [];
  }

  _drawBGExtras(ctx, loc, tStep, projectFn, W, H) {
    if (loc === "hanh_lang") {
      // Blue school backpack leaning against lockers (hallway screenshot!)
      const bp = projectFn(-1.85, 0, -2.6);
      if (bp) {
        const s = bp.scale * 0.92;
        ctx.save();
        ctx.translate(bp.x, bp.y);
        ctx.scale(s, s);
        ctx.fillStyle = "rgba(29,18,89,0.22)";
        ctx.beginPath(); ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
        roundRect(ctx, -22, -60, 44, 58, 14);
        ctx.fillStyle = "#1d4ed8"; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
        roundRect(ctx, -16, -28, 32, 22, 7);
        ctx.fillStyle = "#1e3a8a"; ctx.fill(); ctx.stroke();
        roundRect(ctx, -10, -70, 20, 12, 6);
        ctx.fillStyle = "#1e40af"; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      // 2-3 distant background stickman classmates watching
      const bgList = [
        { x: -3.45, z: -2.2, facing: 1, name: "bg_a", roleType: "ao xanh la" },
        { x: 3.55, z: -2.3, facing: -1, name: "bg_b", roleType: "ban nu" },
      ];
      for (const b of bgList) {
        const p = projectFn(b.x, 0, b.z);
        if (!p) continue;
        const st = resolveStickmanStyle(b.name, { roleType: b.roleType });
        this._drawStickmanHuman(ctx, st, p.x, p.y, p.scale * 0.86, b.facing, "idle", "binh_thuong", 0, tStep, 0, "", false);
      }
    }
  }

  _drawPuppy2D(ctx, x, y, scale, tStep) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Contact shadow
    ctx.fillStyle = "rgba(29,18,89,0.24)";
    ctx.beginPath(); ctx.ellipse(0, 2, 32, 8, 0, 0, Math.PI * 2); ctx.fill();

    // Wagging tail
    const wag = Math.sin(tStep * 10) * 0.35;
    ctx.save();
    ctx.translate(20, -28);
    ctx.rotate(-0.45 + wag);
    ctx.fillStyle = "#c98544"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(10, -8, 12, 6, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Body + sitting back legs
    ctx.fillStyle = "#b87439"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -26, 22, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f7e3c6";
    ctx.beginPath(); ctx.ellipse(0, -22, 12, 17, 0, 0, Math.PI * 2); ctx.fill();
    // Front paws
    for (const px of [-11, 11]) {
      roundRect(ctx, px - 6, -24, 12, 24, 5);
      ctx.fillStyle = "#c98544"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f7e3c6";
      ctx.beginPath(); ctx.ellipse(px, 0, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Blue collar
    roundRect(ctx, -16, -50, 32, 9, 4);
    ctx.fillStyle = "#0ea5e9"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(0, -41, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Head
    ctx.save();
    ctx.translate(0, -68 + Math.sin(tStep * 4) * 1.5);
    // Cute ears (one perked, one slightly floppy)
    ctx.fillStyle = "#8c4f20"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-28, -32); ctx.lineTo(-8, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -6); ctx.lineTo(31, -24); ctx.lineTo(10, -16); ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#c98544";
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Cream snout patch
    ctx.fillStyle = "#f7e3c6";
    ctx.beginPath(); ctx.ellipse(0, 8, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    // Big sparkling puppy eyes
    const blink = Math.sin(tStep * 1.1) > 0.96;
    for (const ex of [-10, 10]) {
      if (blink) {
        ctx.beginPath(); ctx.moveTo(ex - 5, -3); ctx.lineTo(ex + 5, -3); ctx.stroke();
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex, -4, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(ex, -4, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(ex - 2, -6, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Nose
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(0, 3, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    // Looped coral-red walking leash held playfully in mouth!
    ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, 9);
    ctx.bezierCurveTo(-18, 36, -6, 44, 0, 34);
    ctx.bezierCurveTo(6, 44, 18, 36, 4, 9);
    ctx.stroke();
    ctx.strokeStyle = "#e8635a"; ctx.lineWidth = 5.5;
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  _drawCashProp(ctx, x, y, ang = -0.15) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Crisp green "$" bill fan held in hand!
    for (const [ox, oy, rot] of [[-4, 2, -0.14], [0, 0, 0]]) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      roundRect(ctx, -18, -30, 36, 58, 4);
      ctx.fillStyle = "#4fa85b";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.fillStyle = "#d9f99d";
      ctx.beginPath(); ctx.ellipse(0, -2, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#166534";
      ctx.font = `900 18px ${FONT_STACK}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("$", 0, -1);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawPhoneProp(ctx, x, y, ang = 0.1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    roundRect(ctx, -14, -24, 28, 48, 5);
    ctx.fillStyle = "#1e293b"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    roundRect(ctx, -10, -18, 20, 34, 3); ctx.fill();
    ctx.fillStyle = "#22c55e";
    roundRect(ctx, -8, -8, 16, 12, 2); ctx.fill();
    ctx.restore();
  }

  // Hand-locked Suitcase hanging upright under exact wrist coordinates (zero floating!)
  _drawSuitcaseProp(ctx, x, y, counterAng = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(counterAng);
    // U-shaped handle locked right inside the closed fist!
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(-14, -2); ctx.quadraticCurveTo(0, -10, 14, -2); ctx.lineTo(14, 16); ctx.stroke();
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3.5; ctx.stroke();
    // Structured leather briefcase body
    roundRect(ctx, -40, 14, 80, 56, 9);
    ctx.fillStyle = "#92400e"; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#78350f"; ctx.fillRect(10, 14, 32, 60);
    ctx.fillStyle = "#b45309"; ctx.fillRect(-40, 14, 24, 16);
    ctx.restore();
    roundRect(ctx, -40, 14, 80, 56, 9);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
    // Gold latch clasps
    for (const lx of [-18, 18]) {
      roundRect(ctx, lx - 5, 24, 10, 11, 2);
      ctx.fillStyle = "#fbbf24"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    }
    ctx.restore();
  }

  // Closed ribboned birthday cake box (two-handed steady carry!)
  _drawCakeBoxClosed(ctx, x, y, tilt = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    roundRect(ctx, -42, -32, 84, 54, 7);
    ctx.fillStyle = "#fff7ed"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    // Lid rim
    roundRect(ctx, -45, -36, 90, 18, 6);
    ctx.fillStyle = "#fed7aa"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
    // Crimson ribbon + bow
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-7, -36, 14, 58);
    ctx.beginPath(); ctx.ellipse(-10, -40, 12, 7, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, -40, 12, 7, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Open birthday cake with single candle (lit -> blown out wisp!)
  _drawBirthdayCake(ctx, x, y, blownOut, tStep) {
    ctx.save();
    ctx.translate(x, y);
    // Ceramic plate
    ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.ellipse(0, 18, 48, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Cake base & cream frosting
    roundRect(ctx, -36, -22, 72, 40, 10);
    ctx.fillStyle = "#f9a8d4"; ctx.fill(); ctx.stroke();
    roundRect(ctx, -36, -22, 72, 16, 8);
    ctx.fillStyle = "#fff1f2"; ctx.fill(); ctx.stroke();
    // Single red birthday candle
    roundRect(ctx, -4, -50, 8, 28, 3);
    ctx.fillStyle = "#ef4444"; ctx.fill(); ctx.stroke();
    if (!blownOut) {
      const flk = Math.sin(tStep * 14) * 2.5;
      ctx.save();
      ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 16;
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.ellipse(flk * 0.4, -64, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(0, -61, 3.2, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      // Delicate curling white smoke ribbon after Mom blows it out!
      ctx.strokeStyle = "rgba(226,232,240,0.85)"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.bezierCurveTo(-10, -66, 12, -80, Math.sin(tStep * 3) * 8, -98);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Open sketchbook displaying the exact cyan skyscraper tower motif!
  _drawTowerNotebook(ctx, x, y, counterAng = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(counterAng);
    roundRect(ctx, -36, -26, 72, 52, 5);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 26); ctx.stroke();
    // Drawn cyan skyscraper tower on right page
    ctx.fillStyle = "#38bdf8"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.fillRect(10, -10, 18, 28); ctx.strokeRect(10, -10, 18, 28);
    ctx.fillRect(13, -18, 12, 8); ctx.strokeRect(13, -18, 12, 8);
    ctx.beginPath(); ctx.moveTo(19, -18); ctx.lineTo(19, -23); ctx.stroke();
    // Sketch lines on left page
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
    for (let ly = -14; ly <= 14; ly += 8) {
      ctx.beginPath(); ctx.moveTo(-28, ly); ctx.lineTo(-8, ly); ctx.stroke();
    }
    ctx.restore();
  }

  // Matchstick (burning before u=0.52 -> extinguished smoke wisp after!)
  _drawMatchstick(ctx, x, y, lit, tStep) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.45);
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -26); ctx.stroke();
    ctx.strokeStyle = "#d9b382"; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = lit ? "#dc2626" : "#334155";
    ctx.beginPath(); ctx.arc(0, -28, 5, 0, Math.PI * 2); ctx.fill();
    if (lit) {
      ctx.save();
      ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 18;
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.ellipse(Math.sin(tStep * 16) * 2, -40, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.strokeStyle = "rgba(203,213,225,0.75)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(8, -48, -4, -60); ctx.stroke();
    }
    ctx.restore();
  }

  // Colorful Diamond Kite with taut string anchored to exact hand coordinates!
  _drawKiteFromHand(ctx, hx, hy, tStep) {
    const kx = hx + 95 + Math.sin(tStep * 3.5) * 14;
    const ky = hy - 140 + Math.cos(tStep * 2.8) * 10;
    ctx.save();
    ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + kx) * 0.5 + 16, (hy + ky) * 0.5 + 22, kx, ky); ctx.stroke();
    // Tail bows
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(kx, ky + 34); ctx.bezierCurveTo(kx - 16, ky + 60, kx + 18, ky + 82, kx - 6, ky + 105); ctx.stroke();
    // Diamond body
    ctx.translate(kx, ky);
    ctx.rotate(0.28 + Math.sin(tStep * 3) * 0.08);
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(26, 0); ctx.lineTo(0, 34); ctx.lineTo(-26, 0); ctx.closePath();
    ctx.fillStyle = "#facc15"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(26, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(-26, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  _drawCat2D(ctx, x, y, scale, tStep, darting = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(29,18,89,0.24)";
    ctx.beginPath(); ctx.ellipse(0, 2, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
    const bob = darting ? Math.abs(Math.sin(tStep * 18)) * 10 : Math.sin(tStep * 4) * 2;
    ctx.translate(0, -bob);
    // Swishing tail
    ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-24, -22); ctx.quadraticCurveTo(-48, -44 + Math.sin(tStep * 8) * 10, -38, -62); ctx.stroke();
    ctx.strokeStyle = "#f97316"; ctx.lineWidth = 5.5; ctx.stroke();
    // Sleek tabby body
    ctx.fillStyle = "#f97316"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -24, 28, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Striding legs
    const sw = darting ? Math.sin(tStep * 18) * 16 : 0;
    for (const [lx, s] of [[-14, -sw], [14, sw]]) {
      roundRect(ctx, lx - 4 + s * 0.5, -18, 8, 20, 4); ctx.fill(); ctx.stroke();
    }
    // Head + pointed ears
    ctx.save(); ctx.translate(26, -34);
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-14, -28); ctx.lineTo(-1, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(14, -28); ctx.lineTo(1, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(6, -2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 3, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  _drawDucks2D(ctx, x, y, scale, tStep) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const items = [[0, 1.0], [-48, 0.62], [-84, 0.54]];
    for (let i = 0; i < items.length; i++) {
      const [ox, sc] = items[i];
      const waddle = Math.sin(tStep * 7 + i * 1.4) * 3;
      ctx.save(); ctx.translate(ox, waddle); ctx.scale(sc, sc);
      ctx.fillStyle = "rgba(29,18,89,0.2)";
      ctx.beginPath(); ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fde047"; ctx.strokeStyle = INK; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.ellipse(0, -18, 20, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -34, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Orange bill
      ctx.fillStyle = "#f97316";
      ctx.beginPath(); ctx.moveTo(26, -35); ctx.lineTo(39, -31); ctx.lineTo(26, -27); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(19, -36, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawRaceCar2D(ctx, st, x, y, scale, tStep, isTopDown) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (isTopDown) {
      // Crisp overhead race car view so overtakes & turns read unmistakably!
      ctx.fillStyle = "rgba(15,23,42,0.34)";
      roundRect(ctx, -64, -22, 134, 52, 18); ctx.fill();
      // Four black racing tires
      ctx.fillStyle = "#0f172a"; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      for (const [tx, ty] of [[-40, -30], [34, -30], [-40, 18], [34, 18]]) {
        roundRect(ctx, tx - 14, ty - 7, 28, 14, 4); ctx.fill(); ctx.stroke();
      }
      // Sleek chassis body
      roundRect(ctx, -66, -24, 132, 48, 20);
      ctx.fillStyle = st.carColor; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
      // Center racing stripe
      ctx.fillStyle = st.stripe; ctx.fillRect(-62, -6, 124, 12);
      // Rear spoiler
      roundRect(ctx, -70, -28, 14, 56, 4);
      ctx.fillStyle = st.carDark; ctx.fill(); ctx.stroke();
      // Open cockpit + white-head stickman driver from above!
      roundRect(ctx, -20, -16, 38, 32, 10);
      ctx.fillStyle = "#1e293b"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(-2, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Number decal on nose
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.font = `900 18px ${FONT_STACK}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeText(st.num, 38, 0); ctx.fillText(st.num, 38, 0);
    } else {
      // Side profile open-top race car with stickman driver!
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      ctx.beginPath(); ctx.ellipse(0, 2, 72, 10, 0, 0, Math.PI * 2); ctx.fill();
      // White-head driver poking above cockpit
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(-6, -68 + Math.sin(tStep * 14) * 2, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(4, -70, 3.6, 0, Math.PI * 2); ctx.fill();
      // Aerodynamic body
      roundRect(ctx, -68, -46, 136, 36, 14);
      ctx.fillStyle = st.carColor; ctx.fill(); ctx.stroke();
      roundRect(ctx, -74, -62, 18, 22, 4); ctx.fillStyle = st.carDark; ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.stripe; ctx.fillRect(-62, -32, 124, 8);
      // Spinning wheels
      for (const wx of [-38, 38]) {
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.arc(wx, -14, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath(); ctx.arc(wx, -14, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawSeaMonster2D(ctx, x, y, scale, tStep) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Wriggling teal-purple tentacles!
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(tStep * 4.5 + i * 1.3) * 26;
      ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(i * 34, 0); ctx.quadraticCurveTo(i * 42 + sway, -85, i * 30 - sway * 0.5, -148); ctx.stroke();
      ctx.strokeStyle = i % 2 === 0 ? "#0f766e" : "#115e59"; ctx.lineWidth = 14; ctx.stroke();
    }
    // Giant monster head crest
    ctx.fillStyle = "#0d9488"; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, -108, 66, 78, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glowing amber eyes
    for (const ex of [-22, 22]) {
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.ellipse(ex, -112, 13, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex, -112, 5, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _drawBoat2D(ctx, x, y, scale, tStep) {
    const bob = Math.sin(tStep * 2.5) * 6;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#78350f"; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-64, -22); ctx.lineTo(64, -22); ctx.lineTo(44, 14); ctx.lineTo(-44, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(46, -34, 7, 0, Math.PI * 2); ctx.fillStyle = "#fef08a"; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  _drawStickmanHair(ctx, st, headR, headMode) {
    if (st.hairStyle === "bald_stickman") return;
    ctx.save();
    ctx.fillStyle = st.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;

    if (st.hairStyle === "spiky_blonde_hero") {
      // Exact organic arched anime blonde hair matching reference: 3/4 sideburn + white ear notch + varied crown spikes + separated M-sheens!
      const traceHair = () => {
        ctx.beginPath();
        // Back-3/4 cheek/sideburn (-X) wrapping neatly down with curved white ear cutout!
        ctx.moveTo(-48, 12);
        ctx.lineTo(-56, -2);
        ctx.lineTo(-47, -14);
        ctx.lineTo(-68, -28);
        ctx.lineTo(-53, -44);
        ctx.lineTo(-64, -64);
        ctx.lineTo(-38, -64);
        ctx.lineTo(-38, -88);
        ctx.lineTo(-14, -72);
        ctx.lineTo(2, -96);
        ctx.lineTo(18, -72);
        ctx.lineTo(42, -88);
        ctx.lineTo(40, -64);
        ctx.lineTo(66, -62);
        ctx.lineTo(48, -42);
        ctx.lineTo(68, -28);
        ctx.lineTo(48, -16);
        ctx.lineTo(54, 4);
        // Right temple tuck -> 5 organically angled arched bangs sitting cleanly ABOVE eyebrows
        ctx.quadraticCurveTo(44, -14, 38, -22);
        ctx.lineTo(31, -8);
        ctx.quadraticCurveTo(22, -24, 16, -28);
        ctx.lineTo(8, -12);
        ctx.quadraticCurveTo(-2, -28, -8, -32);
        ctx.lineTo(-17, -13);
        ctx.quadraticCurveTo(-26, -26, -32, -26);
        ctx.lineTo(-38, -6);
        // Curved white ear/cheek notch separating sideburn from forehead bangs!
        ctx.quadraticCurveTo(-42, 0, -48, 12);
        ctx.closePath();
      };
      traceHair();
      const hg = ctx.createLinearGradient(0, -96, 0, 4);
      hg.addColorStop(0, "#ffea61");
      hg.addColorStop(0.58, "#ffd23f");
      hg.addColorStop(1, "#dfa022");
      ctx.fillStyle = hg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      // 4 separated pale-lemon M-shaped anime sheen clusters (no flat zig-zag bar!)
      ctx.fillStyle = "#fff5a8";
      const clusters = [
        [[-46, -42], [-34, -56], [-24, -44], [-34, -36]],
        [[-18, -46], [-4, -62], [8, -48], [-4, -40]],
        [[14, -48], [28, -62], [40, -48], [28, -40]],
        [[38, -34], [52, -44], [58, -32], [46, -26]],
      ];
      for (const pts of clusters) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      traceHair();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      ctx.lineJoin = "round";
      ctx.stroke();
    } else if (st.hairStyle === "curly_puffs") {
      // Iconic 16 overlapping dark-indigo circular curls with crescent inner highlights (matches porch left!)
      const curls = [
        [-42, -26, 15], [-36, -42, 16], [-20, -52, 17], [0, -55, 18], [20, -52, 17],
        [36, -42, 16], [42, -24, 15], [-32, -16, 14], [-14, -34, 16], [4, -36, 17],
        [22, -33, 16], [36, -18, 14], [-4, -46, 16], [-22, -20, 14], [18, -18, 14],
        [-38, -2, 13],
      ];
      for (const [cx, cy, cr] of curls) {
        if (headMode === "threeQuarter" && cx > 30) continue;
        ctx.fillStyle = st.hair;
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = st.hairHi;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(cx, cy, cr * 0.62, Math.PI * 0.9, Math.PI * 1.65); ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
      }
    } else if (st.hairStyle === "varsity_parted") {
      ctx.beginPath();
      ctx.arc(0, -16, headR + 2, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(18, -38, -24, -34);
      ctx.quadraticCurveTo(-headR + 8, -26, -headR, -20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st.hairStyle === "blonde_crop") {
      ctx.beginPath();
      ctx.arc(0, -16, headR + 2, Math.PI * 1.04, Math.PI * 1.96);
      ctx.quadraticCurveTo(8, -36, -headR + 2, -26);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st.hairStyle === "long_girl") {
      ctx.beginPath();
      ctx.arc(0, -12, headR + 5, Math.PI * 1.02, Math.PI * 1.98);
      ctx.lineTo(headR + 8, 28);
      ctx.quadraticCurveTo(headR - 8, 12, headR - 14, -22);
      ctx.quadraticCurveTo(0, -40, -headR + 14, -22);
      ctx.quadraticCurveTo(-headR + 8, 12, -headR - 8, 28);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (st.hairStyle === "mom_bun") {
      ctx.beginPath(); ctx.arc(0, -16, headR + 2, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-4, -headR - 10, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      // dark_swept / short_wave: sleek swept crown cleanly ABOVE eyebrows!
      ctx.beginPath();
      ctx.arc(0, -14, headR + 3, Math.PI * 1.06, Math.PI * 1.94);
      ctx.quadraticCurveTo(22, -36, -8, -34);
      ctx.quadraticCurveTo(-36, -32, -headR + 2, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  _drawAccessories(ctx, st, headR, headMode) {
    // Headwear (Red Beanie, Crown, Pirate Hat, Sailor Cap, Graduation Cap)
    if (st.hat === "red_beanie") {
      ctx.save();
      ctx.fillStyle = "#dc2626"; ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.arc(0, -16, headR + 3, Math.PI * 0.98, Math.PI * 2.02); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Pom-pom
      ctx.beginPath(); ctx.arc(0, -headR - 16, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Ribbed brim fold
      roundRect(ctx, -headR - 5, -26, (headR + 5) * 2, 20, 9);
      ctx.fillStyle = "#ef4444"; ctx.fill(); ctx.stroke();
      for (let rx = -40; rx <= 40; rx += 16) {
        ctx.beginPath(); ctx.moveTo(rx, -25); ctx.lineTo(rx, -7); ctx.stroke();
      }
      ctx.restore();
    } else if (st.hat === "crown") {
      ctx.save();
      ctx.fillStyle = "#facc15"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-34, -40); ctx.lineTo(-40, -78); ctx.lineTo(-14, -56);
      ctx.lineTo(0, -86); ctx.lineTo(14, -56); ctx.lineTo(40, -78);
      ctx.lineTo(34, -40); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (st.hat === "pirate_hat") {
      ctx.save();
      ctx.fillStyle = "#1e293b"; ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(-64, -22); ctx.quadraticCurveTo(0, -92, 64, -22);
      ctx.quadraticCurveTo(0, -34, -64, -22); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(0, -48, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (st.hat === "sailor_cap") {
      ctx.save();
      ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      roundRect(ctx, -40, -68, 80, 26, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1d4ed8"; roundRect(ctx, -42, -48, 84, 10, 4); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (st.hat === "grad_cap") {
      ctx.save();
      ctx.fillStyle = "#0f172a"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(62, -52); ctx.lineTo(0, -34); ctx.lineTo(-62, -52); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(42, -50); ctx.lineTo(48, -18); ctx.stroke();
      ctx.restore();
    }

    // Over-ear Headphones (kit girl!)
    if (st.headphones) {
      ctx.save();
      ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, -4, headR + 5, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
      ctx.strokeStyle = "#0ea5e9"; ctx.lineWidth = 7.5; ctx.stroke();
      ctx.fillStyle = "#0ea5e9"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      roundRect(ctx, -headR - 14, -18, 22, 42, 10); ctx.fill(); ctx.stroke();
      roundRect(ctx, headR - 8, -18, 22, 42, 10); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // TOI Cool Sunglasses
    if (st.sunglasses) {
      const offX = headMode === "profile" ? 16 : headMode === "threeQuarter" ? 10 : 0;
      ctx.save();
      ctx.fillStyle = "#09090b"; ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
      roundRect(ctx, offX - 30, -14, 26, 19, 5); ctx.fill(); ctx.stroke();
      roundRect(ctx, offX + 4, -14, 26, 19, 5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(offX - 4, -6); ctx.lineTo(offX + 4, -6); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(offX - 24, -2); ctx.lineTo(offX - 16, -10); ctx.moveTo(offX + 10, -2); ctx.lineTo(offX + 18, -10); ctx.stroke();
      ctx.restore();
    }
  }

  _drawStickmanFace(ctx, st, emotion, mouthOpen, blink, headMode, tStep) {
    const isHeroHair = st.hairStyle === "spiky_blonde_hero";
    const offX = headMode === "profile" ? 16 : headMode === "threeQuarter" ? 9 : 0;
    const eyeSep = headMode === "profile" ? 12 : 17;
    const eyeY = isHeroHair ? 6 : -2;

    // Soft rosy cheek blush (skip on sharp muscular hero matching reference!)
    if (!st.noBlush) {
      ctx.fillStyle = "rgba(255, 132, 158, 0.28)";
      ctx.beginPath(); ctx.ellipse(offX - 24, 15, 10, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      if (headMode !== "profile") {
        ctx.beginPath(); ctx.ellipse(offX + 24, 15, 10, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Thick expressive eyebrows + restrained natural oval indigo eyes
    const drawOneEye = (ex, side) => {
      ctx.save();
      ctx.translate(ex, eyeY);
      if (blink) {
        ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-9.5, 2); ctx.quadraticCurveTo(0, 6.5, 9.5, 2); ctx.stroke();
      } else {
        const subtleShock = emotion === "ngac_nhien" || emotion === "lo";
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.ellipse(0, 0, subtleShock ? 9.8 : 9.4, subtleShock ? 13.6 : 12.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(-3.0, -4.6, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(2.4, 3.6, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle, natural rounded eyebrows (never overly angry/dramatic!)
      let dy = isHeroHair ? -18.5 : -20.5, ang = side < 0 ? -0.04 : 0.04;
      if (emotion === "gian") { dy = -16.5; ang = side < 0 ? 0.18 : -0.18; }
      else if (emotion === "lo" || emotion === "khoc") { dy = -19.5; ang = side < 0 ? -0.16 : 0.16; }
      else if (emotion === "ngac_nhien") { dy = -22.5; ang = 0; }
      ctx.translate(0, dy);
      ctx.rotate(ang);
      ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-9.5, 0); ctx.lineTo(9.5, 0); ctx.stroke();
      ctx.restore();
    };

    if (headMode === "profile") {
      drawOneEye(offX + 10, 1);
    } else {
      drawOneEye(offX - eyeSep, -1);
      drawOneEye(offX + eyeSep, 1);
    }

    // Restrained, charming compact curved D-mouth (NO harsh white teeth bar, soft pink tongue oval!)
    ctx.save();
    ctx.translate(offX + (headMode === "profile" ? 4 : 0), isHeroHair ? 29 : 22);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.lineCap = "round"; ctx.lineJoin = "round";
    const effOpen = clamp(mouthOpen * 0.68, 0, 0.64);

    if (effOpen > 0.14) {
      const mw = 11.5 + effOpen * 4.0;
      const mh = 5.5 + effOpen * 7.5;
      ctx.beginPath();
      ctx.moveTo(-mw, -2);
      ctx.quadraticCurveTo(0, -4, mw, -2);
      ctx.quadraticCurveTo(mw * 0.9, mh, 0, mh);
      ctx.quadraticCurveTo(-mw * 0.9, mh, -mw, -2);
      ctx.closePath();
      ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "#e580b2";
      ctx.beginPath(); ctx.ellipse(0, mh - 1.5, mw * 0.56, mh * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.stroke();
    } else if (emotion === "gian") {
      ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(0, -2, 10, 2); ctx.stroke();
    } else if (emotion === "ngac_nhien") {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(0, 1.5, 5.2, 6.4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (emotion === "lo" || emotion === "khoc") {
      ctx.beginPath(); ctx.moveTo(-9, 3.5); ctx.quadraticCurveTo(0, -3.5, 9, 3.5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-9.5, -1); ctx.quadraticCurveTo(0, 7.5, 9.5, -1); ctx.stroke();
    }
    ctx.restore();
  }

  _drawStickmanHuman(ctx, st, x, y, scale, facing, pose, emotion, mouthOpen, tStep, u, activeProp, showCashDefault, loc = "") {
    // Frame-snapped 15fps pose cycling — calm natural cadence (1.15s)!
    let effPose = pose;
    if (pose === "talk") {
      const cycle = Math.floor(tStep / 1.15) % 2;
      effPose = cycle === 0 ? (showCashDefault ? "show_cash" : "talk_open") : "talk_explain";
    }
    const ageScale = typeof st.ageScale === "number" ? st.ageScale : 1.0;
    const breath = Math.sin(tStep * 2.4) * 1.8;
    let bodyY = breath, bodyRot = 0, torsoAng = 0, headAng = Math.sin(tStep * 1.3) * 0.025;
    let headMode = facing !== 0 ? "threeQuarter" : "front";
    let handL = [-42, -58], handR = [42, -58];
    let handTypeL = "relaxed_side", handTypeR = "relaxed_side";
    let footL = [-16, 0], footR = [16, 0];
    let showCashHand = activeProp === "tien_do" || effPose === "show_cash";
    let showPhoneHand = activeProp === "dien_thoai";
    let bendDirR = 1;
    const isMuscular = st.kind === "muscular_tank";
    const hasDesk = (effPose === "sit" || effPose === "draw_notebook") && (loc === "phong_ngu" || loc === "lop_hoc" || loc === "van_phong");
    let showSuitcase = activeProp === "vali" || effPose === "carry_suitcase";
    let showCakeBox = activeProp === "hop_banh_dong" || effPose === "carry_cake" || effPose === "steady_box";
    let showBirthdayCake = activeProp === "banh_sinh_nhat" || activeProp === "nen_tat" || effPose === "blow_candle";
    let showNotebook = (activeProp === "ban_ve_thap" || effPose === "draw_notebook") && !hasDesk;
    let showDeskNotebook = (activeProp === "ban_ve_thap" || effPose === "draw_notebook") && hasDesk;
    let showMatch = activeProp === "que_diem" || effPose === "light_match";
    let showKite = activeProp === "canh_dieu" || effPose === "chase_kite" || effPose === "leap_grab";

    // Clean natural straight resting arm target (hand at hip, elbow slightly outside)
    if (effPose === "idle" && isMuscular) {
      handL = [-44, -56]; handR = [44, -56];
      handTypeL = "relaxed_side"; handTypeR = "relaxed_side";
      headMode = "threeQuarter";
    } else if (effPose === "show_cash") {
      // Exact calm reference gesture: chest_curl hand + open splay_open hand, keeping natural 3/4 head!
      handR = [14, -64 + Math.sin(tStep * 3.0) * 2.5]; handTypeR = isMuscular && !showCashHand ? "chest_curl" : "pinch_hold";
      handL = [-76, -118 + Math.cos(tStep * 2.8) * 3.5]; handTypeL = "splay_open";
      headMode = "threeQuarter"; torsoAng = -0.015;
      bendDirR = 1;
    } else if (effPose === "draw_notebook") {
      handL = [12, -98]; handTypeL = "relaxed_side";
      handR = [36 + Math.sin(tStep * 10) * 6, -104 + Math.cos(tStep * 10) * 4]; handTypeR = "pinch_hold";
      headAng = 0.14; torsoAng = 0.10;
    } else if (effPose === "carry_suitcase") {
      const s = Math.sin(tStep * 9.0);
      bodyY = -Math.abs(s) * 7;
      footL = [s * 28, Math.min(0, -s * 14)]; footR = [-s * 28, Math.min(0, s * 14)];
      handL = [-s * 28, -88]; handTypeL = "relaxed_side";
      handR = [44, -68]; handTypeR = "fist_clench"; // locked right onto suitcase handle!
    } else if (effPose === "carry_cake") {
      const s = Math.sin(tStep * 8.0);
      bodyY = -Math.abs(s) * 5;
      footL = [s * 26, Math.min(0, -s * 12)]; footR = [-s * 26, Math.min(0, s * 12)];
      handL = [22, -106]; handTypeL = "cup_reach";
      handR = [62, -106]; handTypeR = "cup_reach";
    } else if (effPose === "steady_box") {
      // Dramatic stop pose steadying closed cake box when cat darts past!
      torsoAng = -0.18; headAng = 0.15; bodyY = 12;
      handL = [24, -124 + Math.sin(tStep * 14) * 5]; handTypeL = "cup_reach";
      handR = [66, -128 - Math.sin(tStep * 14) * 5]; handTypeR = "cup_reach";
      footL = [-28, 0]; footR = [34, 0];
    } else if (effPose === "blow_candle") {
      torsoAng = 0.16; headAng = 0.10;
      handL = [18, -96]; handR = [62, -96];
      handTypeL = "relaxed_side"; handTypeR = "relaxed_side";
    } else if (effPose === "light_match") {
      // Exact .srt handoff: reach forward until u=0.52 (wick catches), then extinguish & retract hand!
      const reach = u < 0.52 ? easeOutBack(clamp(u / 0.42)) : lerp(1.0, 0.25, clamp((u - 0.52) / 0.40));
      handR = [lerp(34, 92, reach), lerp(-102, -138, reach)];
      handTypeR = "pinch_hold";
      handL = [-34, -84]; handTypeL = "relaxed_side";
      torsoAng = reach * 0.12;
    } else if (effPose === "leap_grab") {
      const arc = Math.sin(clamp(u) * Math.PI);
      bodyY = -arc * 78;
      torsoAng = 0.24;
      handR = [68, -198]; handTypeR = "fist_clench";
      handL = [-46, -148]; handTypeL = "splay_open";
      footL = [-34, -22]; footR = [14, -8];
    } else if (effPose === "chase_kite") {
      const s = Math.sin(tStep * 14.0);
      bodyY = -Math.abs(s) * 14;
      torsoAng = 0.22;
      footL = [s * 42, Math.min(0, -s * 24)]; footR = [-s * 42, Math.min(0, s * 24)];
      handR = [66, -162]; handTypeR = "fist_clench";
      handL = [-s * 36, -118]; handTypeL = "splay_open";
    } else if (effPose === "pirate_duel") {
      torsoAng = 0.14;
      handR = [76, -146 + Math.sin(tStep * 11) * 18]; handTypeR = "fist_clench";
      handL = [-42, -126]; handTypeL = "splay_open";
      footL = [-28, 0]; footR = [30, 0];
    } else if (effPose === "fire_net") {
      torsoAng = 0.08;
      handR = [82, -142]; handTypeR = "splay_open";
      handL = [18, -122]; handTypeL = "fist_clench";
    } else if (effPose === "talk_open") {
      handR = [isMuscular ? 14 : 62, (isMuscular ? -64 : -134) + Math.sin(tStep * 3.0) * 3.0]; handTypeR = isMuscular ? "chest_curl" : "splay_open";
      handL = [isMuscular ? -76 : -32, (isMuscular ? -118 : -108) + Math.cos(tStep * 2.8) * 3.5]; handTypeL = isMuscular ? "splay_open" : "relaxed_side";
      headMode = "threeQuarter";
      bendDirR = 1;
    } else if (effPose === "talk_explain") {
      handR = [isMuscular ? 58 : 60, -116 + Math.sin(tStep * 3.2) * 4.0]; handTypeR = "splay_open";
      handL = [isMuscular ? -44 : -34, -64 + Math.cos(tStep * 2.6) * 2.5]; handTypeL = "relaxed_side";
      headMode = "threeQuarter";
      bendDirR = 1;
    } else if (effPose === "talk_point" || effPose === "point") {
      handR = [72, -142]; handTypeR = "point_finger";
      handL = [-34, -84]; handTypeL = "relaxed_side";
    } else if (effPose === "grab_collar") {
      const sh = Math.sin(tStep * 10) * 3;
      torsoAng = 0.09;
      handR = [72 + sh, -148]; handTypeR = "fist_clench";
      handL = [-34, -82]; handTypeL = "fist_clench";
    } else if (effPose === "pinned") {
      torsoAng = -0.08;
      handL = [-28, -118]; handTypeL = "splay_open";
      handR = [28, -118]; handTypeR = "splay_open";
    } else if (effPose === "walk") {
      const s = Math.sin(tStep * 9.0);
      bodyY = -Math.abs(s) * 9;
      torsoAng = 0.06;
      footL = [s * 34, Math.min(0, -s * 16)];
      footR = [-s * 34, Math.min(0, s * 16)];
      handL = [-s * 34, -86]; handTypeL = "relaxed_side";
      handR = [s * 34, -86]; handTypeR = "relaxed_side";
    } else if (effPose === "run" || effPose === "run_treadmill") {
      const s = Math.sin(tStep * 14.5);
      bodyY = -Math.abs(s) * 14;
      torsoAng = 0.22;
      footL = [s * 42, Math.min(0, -s * 24)];
      footR = [-s * 42, Math.min(0, s * 24)];
      handL = [-s * 38, -124]; handTypeL = "fist_clench";
      handR = [s * 38, -124]; handTypeR = "fist_clench";
      headMode = "threeQuarter";
    } else if (effPose === "exhausted") {
      bodyY = 14 + Math.sin(tStep * 6) * 4;
      torsoAng = 0.34; headAng = 0.22;
      handL = [-22, -62]; handR = [28, -62];
      handTypeL = "splay_open"; handTypeR = "splay_open";
    } else if (effPose === "celebrate" || effPose === "jump_lunge" || effPose === "shout") {
      const arc = Math.abs(Math.sin(tStep * 7.5));
      bodyY = -arc * 24;
      handL = [-54, -220]; handTypeL = "fist_clench";
      handR = [54, -220]; handTypeR = "fist_clench";
    } else if (effPose === "hands_on_hips") {
      handL = [-46, -104]; handTypeL = "fist_clench";
      handR = [46, -104]; handTypeR = "fist_clench";
    } else if (effPose === "wake_up") {
      // Morning stretch -> noticing glowing number in the mirror!
      if (u < 0.45) {
        const stretch = Math.sin(clamp(u / 0.45) * Math.PI);
        bodyY = -stretch * 8;
        torsoAng = -stretch * 0.05;
        handL = [-68, -192 - stretch * 16]; handTypeL = "splay_open";
        handR = [68, -192 - stretch * 16]; handTypeR = "splay_open";
        headMode = "front";
      } else {
        const look = clamp((u - 0.45) / 0.35);
        bodyY = 0;
        torsoAng = look * 0.03;
        handL = [-46, -84]; handTypeL = "relaxed_side";
        handR = [lerp(66, 86, look), lerp(-184, -148, look)]; handTypeR = "point_finger";
        headMode = "threeQuarter";
        headAng = -0.04 * look;
      }
    } else if (effPose === "look_mirror") {
      headMode = "threeQuarter";
      headAng = -0.04;
      torsoAng = 0.02;
      handR = [86, -152 + Math.sin(tStep * 3.0) * 3]; handTypeR = "point_finger";
      handL = [-46, -84]; handTypeL = "relaxed_side";
    } else if (effPose === "slip_trash") {
      // Full-body 3-phase slip -> horizontal torpedo skid -> head-first slam into stationary trash can!
      if (u < 0.20) {
        const k = clamp(u / 0.20);
        const e = k * k;
        bodyRot = lerp(0, -0.78, e);
        bodyY = lerp(0, -18, e);
        footL = [18 + k * 34, -18 * k];
        footR = [36 + k * 34, -36 * k];
        handL = [-68, -196 - k * 24]; handTypeL = "splay_open";
        handR = [68, -184 + Math.sin(tStep * 22) * 18]; handTypeR = "splay_open";
        headAng = -0.18 * k;
        headMode = "threeQuarter";
      } else if (u < 0.46) {
        const k = clamp((u - 0.20) / 0.26);
        const e = k * k * 0.65 + k * 0.35;
        bodyRot = lerp(-0.78, 1.32, e);
        bodyY = lerp(-18, 28, k);
        footL = [-28, -4];
        footR = [-6, -20];
        handL = [-54, -138]; handTypeL = "splay_open";
        handR = [62, -162]; handTypeR = "splay_open";
        headAng = -0.22;
        headMode = "threeQuarter";
      } else {
        const post = clamp((u - 0.46) / 0.54);
        const bounce = Math.exp(-post * 5.0) * Math.sin(post * 24) * 0.14;
        bodyRot = 1.44 + bounce;
        bodyY = 58 + Math.abs(Math.sin(tStep * 8.0)) * 3.0 * (1 - post);
        footL = [-22, 0];
        footR = [16, -26];
        handL = [-46, -66]; handTypeL = "relaxed_side";
        handR = [36, -148]; handTypeR = "splay_open";
        headAng = 0.16 + Math.sin(tStep * 10.0) * 0.08 * (1 - post * 0.6);
        headMode = "threeQuarter";
      }
    } else if (effPose === "fall") {
      const k = clamp(u * 2.2);
      const e = k * k * (3 - 2 * k);
      const wobble = Math.sin(tStep * 9.0) * 0.04 * (1 - k * 0.5);
      bodyRot = lerp(0, 1.38, e) + wobble;
      bodyY = lerp(0, 58, e);
      footL = [-18, 0];
      footR = [16, -18];
      handL = [-52, -148 + Math.sin(tStep * 14) * 10 * (1 - k)]; handTypeL = "splay_open";
      handR = [52, -158 - Math.sin(tStep * 14) * 10 * (1 - k)]; handTypeR = "splay_open";
      headAng = 0.18;
      headMode = "threeQuarter";
    } else if (effPose === "kneel_pant") {
      const pant = Math.sin(tStep * 8.5) * 4.5;
      bodyY = 56 + pant * 0.6;
      torsoAng = 0.34 + pant * 0.012;
      headAng = 0.24 + pant * 0.015;
      footL = [-22, -46];
      footR = [18, -46];
      handL = [-12, -96 + pant]; handTypeL = "splay_open";
      handR = [32, -96 + pant]; handTypeR = "splay_open";
    } else if (effPose === "clutch_throat") {
      const shiver = Math.sin(tStep * 18.0) * 2.2;
      bodyY = 4 + Math.abs(shiver) * 0.6;
      torsoAng = 0.06;
      headAng = -0.06 + shiver * 0.015;
      handL = [-14 + shiver, -172]; handTypeL = "fist_clench";
      handR = [14 + shiver, -172]; handTypeR = "fist_clench";
    } else if (effPose === "hug") {
      torsoAng = 0.12;
      bodyY = 2 + Math.sin(tStep * 3.0) * 1.5;
      handL = [36, -138]; handTypeL = "splay_open";
      handR = [58, -124]; handTypeR = "splay_open";
      headAng = 0.08;
    } else if (effPose === "punch") {
      const ext = Math.sin(clamp(u * 1.8) * Math.PI);
      torsoAng = 0.20 * ext;
      footL = [-28, 0]; footR = [34, 0];
      handR = [lerp(42, 92, ext), lerp(-124, -148, ext)]; handTypeR = "fist_clench";
      handL = [-36, -128]; handTypeL = "fist_clench";
    } else if (effPose === "tied") {
      const wriggle = Math.sin(tStep * 10.0);
      bodyY = 20 + Math.abs(wriggle) * 3;
      torsoAng = 0.08 + wriggle * 0.06;
      handL = [-10, -108 + wriggle * 2]; handTypeL = "fist_clench";
      handR = [10, -108 - wriggle * 2]; handTypeR = "fist_clench";
      footL = [-12, 0]; footR = [12, 0];
    } else if (effPose === "give_item") {
      const ext = easeOutBack(clamp(u * 2.4));
      torsoAng = 0.14 * ext;
      footL = [-20, 0]; footR = [26, 0];
      handL = [-28, -94]; handTypeL = "relaxed_side";
      handR = [lerp(34, 78, ext), lerp(-104, -126, ext)]; handTypeR = "pinch_hold";
      headMode = "threeQuarter";
    } else if (effPose === "receive_item") {
      const ext = easeOutBack(clamp((u - 0.12) * 2.2));
      torsoAng = 0.10 * ext;
      handL = [lerp(18, 56, ext), -116]; handTypeL = "cup_reach";
      handR = [lerp(34, 72, ext), -120]; handTypeR = "cup_reach";
      headMode = "threeQuarter";
    } else if (effPose === "flinch_back") {
      const recoil = Math.sin(clamp(u * 2.5) * Math.PI * 0.5);
      bodyY = 6 * recoil;
      torsoAng = -0.24 * recoil;
      headAng = -0.10 * recoil;
      footL = [-28, 0]; footR = [20, 0];
      handL = [-18, -142]; handTypeL = "splay_open";
      handR = [44, -146]; handTypeR = "splay_open";
    } else if (effPose === "dodge") {
      const lean = Math.sin(clamp(u * 1.4) * Math.PI);
      bodyY = 12 * lean;
      torsoAng = -0.32 * lean;
      footL = [-34, 0]; footR = [26, 0];
      handL = [-54, -142]; handTypeL = "splay_open";
      handR = [36, -158]; handTypeR = "splay_open";
    } else if (effPose === "surprised_back") {
      const pop = easeOutBack(clamp(u * 3.0));
      bodyY = -Math.sin(clamp(u * 3.0) * Math.PI) * 14;
      torsoAng = -0.14 * pop;
      headAng = -0.06;
      handL = [-58, -152]; handTypeL = "splay_open";
      handR = [58, -152]; handTypeR = "splay_open";
    } else if (effPose === "hold_head") {
      const sh = Math.sin(tStep * 8.0) * 3.0;
      bodyY = 10;
      torsoAng = 0.22; headAng = 0.16;
      handL = [-44 + sh, -214]; handTypeL = "splay_open";
      handR = [44 - sh, -214]; handTypeR = "splay_open";
    } else if (effPose === "cover_mouth") {
      const shiv = Math.sin(tStep * 14.0) * 2.0;
      bodyY = 4; torsoAng = 0.05;
      handL = [-14 + shiv, -198]; handTypeL = "splay_open";
      handR = [16 - shiv, -198]; handTypeR = "splay_open";
    } else if (effPose === "cross_arms") {
      torsoAng = -0.04;
      footL = [-22, 0]; footR = [22, 0];
      handL = [26, -124]; handTypeL = "fist_clench";
      handR = [-26, -128]; handTypeR = "fist_clench";
    } else if (effPose === "snap_fingers") {
      const snap = u >= 0.45;
      const lift = snap ? 1 : clamp(u / 0.45);
      const rec = snap ? Math.exp(-(u - 0.45) * 8) * Math.sin((u - 0.45) * 24) * 8 : 0;
      torsoAng = -0.06 * lift;
      handR = [56 + rec, -198 - lift * 16];
      handTypeR = snap ? "splay_open" : "pinch_hold";
      handL = [-42, -96]; handTypeL = "fist_clench";
    } else if (effPose === "wave_hand") {
      const sw = Math.sin(tStep * 11.0) * 22;
      handR = [66 + sw, -196]; handTypeR = "splay_open";
      handL = [-40, -76]; handTypeL = "relaxed_side";
    } else if (effPose === "think_chin") {
      torsoAng = 0.05; headAng = 0.08 + Math.sin(tStep * 1.8) * 0.03;
      handR = [18, -178]; handTypeR = "pinch_hold";
      handL = [-28, -116]; handTypeL = "relaxed_side";
    } else if (effPose === "listen_nod") {
      const nod = Math.max(0, Math.sin(tStep * 2.2)) * 0.07;
      bodyY = Math.sin(tStep * 2.0) * 2.2;
      torsoAng = 0.03 + Math.sin(tStep * 1.1) * 0.02;
      headAng = nod;
      handL = [-42, -62 + Math.sin(tStep * 1.6) * 3]; handTypeL = "relaxed_side";
      handR = [44, -66 + Math.cos(tStep * 1.6) * 3]; handTypeR = "relaxed_side";
    } else if (effPose === "shrug") {
      handL = [-62, -138]; handTypeL = "splay_open";
      handR = [62, -138]; handTypeR = "splay_open";
    } else if (Studio3DExtensions.hasAction2D(effPose)) {
      const customPose = Studio3DExtensions.applyAction2D(effPose, {
        bodyY, bodyRot, torsoAng, headAng, headMode,
        handL: [...handL], handR: [...handR],
        handTypeL, handTypeR,
        footL: [...footL], footR: [...footR],
      }, tStep, u);
      if (customPose) {
        if (typeof customPose.bodyY === "number") bodyY = customPose.bodyY;
        if (typeof customPose.bodyRot === "number") bodyRot = customPose.bodyRot;
        if (typeof customPose.torsoAng === "number") torsoAng = customPose.torsoAng;
        if (typeof customPose.headAng === "number") headAng = customPose.headAng;
        if (customPose.headMode) headMode = customPose.headMode;
        if (Array.isArray(customPose.handL)) handL = customPose.handL;
        if (Array.isArray(customPose.handR)) handR = customPose.handR;
        if (customPose.handTypeL) handTypeL = customPose.handTypeL;
        if (customPose.handTypeR) handTypeR = customPose.handTypeR;
        if (Array.isArray(customPose.footL)) footL = customPose.footL;
        if (Array.isArray(customPose.footR)) footR = customPose.footR;
      }
    }

    const totalScale = scale * st.scale * ageScale;
    // Same-desk time progression: fixed desk height, child's feet dangle while adult's feet touch floor!
    const deskFloorY = y;
    const chairSeatY = deskFloorY - 94 * scale;
    const effY = hasDesk ? (chairSeatY + 104 * totalScale) : (y + bodyY * totalScale);

    ctx.save();
    ctx.translate(x, effY);
    ctx.scale(facing * totalScale, totalScale);

    // Contact shadow on ground (fixed on floor even when child's legs dangle or body rotates!)
    if (!hasDesk) {
      ctx.fillStyle = "rgba(29,18,89,0.26)";
      ctx.beginPath(); ctx.ellipse(bodyRot > 0.6 ? 24 : 0, 2, bodyRot > 0.6 ? 68 : 42, 10, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // Wooden chair silhouette behind seated character (fixed to floor scale!)
      ctx.save();
      ctx.scale(1 / totalScale * scale, 1 / totalScale * scale);
      ctx.translate(0, (deskFloorY - effY) / scale);
      ctx.fillStyle = "#78350f"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      roundRect(ctx, -46, -184, 14, 102, 5); ctx.fill(); ctx.stroke(); // backrest
      roundRect(ctx, -44, -96, 86, 14, 5); ctx.fill(); ctx.stroke(); // seat
      roundRect(ctx, -38, -82, 10, 82, 4); ctx.fill(); ctx.stroke();
      roundRect(ctx, 26, -82, 10, 82, 4); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Whole-body rotation around pelvis pivot so legs, torso, arms & head fall/slip together!
    if (Math.abs(bodyRot) > 0.001) {
      ctx.translate(0, isMuscular ? -94 : -104);
      ctx.rotate(bodyRot);
      ctx.translate(0, isMuscular ? 94 : 104);
    }

    // --- Tapered 2-Bone IK Trousers & White Sneakers ---
    const isMoving = effPose === "walk" || effPose === "run" || effPose === "run_treadmill" || effPose === "slip_trash" || effPose === "fall" || effPose === "kneel_pant";
    const legR1 = isMuscular ? 15.5 : 14;
    const legR2 = isMuscular ? 14.0 : 12.5;
    const drawLeg = (hipX, foot, fill, hi) => {
    // Clean straight pants cuffs when standing (no inverted arc!)
    if (!isMoving) {
      const lx = hipX;
      ctx.save();
      const traceStraightLeg = () => {
        ctx.beginPath();
        ctx.moveTo(lx - legR1, -106);
        ctx.lineTo(lx + legR1, -106);
        ctx.lineTo(foot[0] + legR2, foot[1] - 12);
        ctx.lineTo(foot[0] - legR2, foot[1] - 12);
        ctx.closePath();
      };
      traceStraightLeg();
      ctx.fillStyle = fill; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = hi; ctx.fillRect(lx - legR1, -108, legR1 * 0.85, 102);
      ctx.restore();
      traceStraightLeg();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.lineJoin = "round"; ctx.stroke();
      ctx.strokeStyle = isMuscular ? (st.pantsSeam || "#2a375e") : "rgba(255,255,255,0.16)";
      ctx.lineWidth = isMuscular ? 2.6 : 2.2;
      ctx.beginPath(); ctx.moveTo(lx + 4, -96); ctx.lineTo(foot[0] + 4, foot[1] - 20); ctx.stroke();
      if (isMuscular) {
        ctx.strokeStyle = "#2a375e"; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(foot[0] - legR2 + 2, foot[1] - 20); ctx.lineTo(foot[0] + legR2 - 2, foot[1] - 20); ctx.stroke();
      }
      if (st.stripe) {
        ctx.strokeStyle = st.stripe; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lx + 6, -102); ctx.lineTo(foot[0] + 5, foot[1] - 14); ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.translate(foot[0] + 4, foot[1] - 5);
      roundRect(ctx, -14, -6, 36, 15, 7);
      ctx.fillStyle = st.shoe; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
      ctx.strokeStyle = st.shoeAcc || "#0077ff"; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(8, -1); if (isMuscular) { ctx.moveTo(-1, -4); ctx.lineTo(6, 2); } ctx.stroke();
      ctx.restore();
      return;
    }
      const ik = solveIK2D(hipX, -106, foot[0], foot[1] - 12, 49, 48, 1);
      drawTaperedClothSegment(ctx, hipX, -106, ik.jx, ik.jy, legR1, legR2, fill, hi, true);
      drawTaperedClothSegment(ctx, ik.jx, ik.jy, ik.ex, ik.ey, legR2, legR2 - 1, fill, hi, false);
      if (st.stripe) {
        ctx.strokeStyle = st.stripe; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(hipX + 5, -102); ctx.lineTo(ik.jx + 4, ik.jy); ctx.lineTo(ik.ex + 4, ik.ey); ctx.stroke();
      }
      ctx.save();
      ctx.translate(ik.ex + 4, ik.ey + 6);
      roundRect(ctx, -14, -6, 36, 15, 7);
      ctx.fillStyle = st.shoe; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
      ctx.strokeStyle = st.shoeAcc || "#0077ff"; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(8, -1); ctx.stroke();
      ctx.restore();
    };
    drawLeg(-16, footL, st.pants, st.pantsHi);
    drawLeg(16, footR, st.pants, st.pantsHi);
    if (isMuscular) {
      // Dark navy waistband, hip pocket arcs & center fly seam
      roundRect(ctx, -31, -112, 62, 18, 6);
      ctx.fillStyle = st.pants; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
      ctx.strokeStyle = st.pantsSeam || "#2a375e"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -110); ctx.lineTo(0, -90);
      ctx.moveTo(-29, -101); ctx.quadraticCurveTo(-18, -100, -16, -90);
      ctx.moveTo(29, -101); ctx.quadraticCurveTo(18, -100, 16, -90);
      ctx.stroke();
    }

    // --- Torso Pivot (compact chibi height for muscular hero!) ---
    ctx.save();
    ctx.translate(0, isMuscular ? -94 : -104);
    ctx.rotate(torsoAng);

    // Back arm (drawn behind torso)
    const armCol = st.sleeve || st.shirt;
    const armDark = st.sleeveDark || st.shirtDark;
    const sxL = isMuscular ? -34 : -30;
    const sxR = isMuscular ? 34 : 28;
    const syArm = isMuscular ? -68 : -84;
    const isRelaxedHangR = isMuscular && effPose === "idle";
    const ikL = (isMuscular && effPose === "idle")
      ? { jx: -42, jy: -32, ex: -42, ey: 4 }
      : solveIK2D(sxL, syArm, handL[0], handL[1] + 96, isMuscular ? 39 : 44, isMuscular ? 37 : 42, -1);
    if (isMuscular) {
      drawMuscularArm2D(ctx, sxL, syArm, ikL.jx, ikL.jy, ikL.ex, ikL.ey, true);
    } else {
      drawTaperedClothSegment(ctx, sxL, syArm, ikL.jx, ikL.jy, 14.5, 12.5, armDark, armDark, true);
      drawTaperedClothSegment(ctx, ikL.jx, ikL.jy, ikL.ex, ikL.ey, 12.5, 10.5, armCol, armDark, false);
    }
    drawStickmanHand(ctx, ikL.ex, ikL.ey, Math.atan2(ikL.ey - ikL.jy, ikL.ex - ikL.jx) + Math.PI / 2, handTypeL, -1);

    if (isMuscular) {
      drawMuscularTorso2D(ctx, st);
    } else {
      // Two-tone sculpted Hoodie / Jacket Torso
      roundRect(ctx, -38, -104, 76, 108, 22);
      ctx.fillStyle = st.shirt; ctx.fill();
      ctx.save(); ctx.clip();
      // Cel highlight left & shade right
      ctx.fillStyle = st.shirtHi || st.shirt;
      ctx.fillRect(-40, -106, 28, 114);
      ctx.fillStyle = st.shirtDark || st.shirt;
      ctx.fillRect(16, -106, 26, 114);

      if (st.kind === "pullover_hoodie") {
        ctx.fillStyle = st.shirtDark;
        ctx.fillRect(-40, -16, 80, 18);
        roundRect(ctx, -26, -50, 52, 32, 8);
        ctx.fillStyle = st.shirt; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
      } else if (st.kind === "zip_hoodie") {
        ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, 4); ctx.stroke();
        ctx.fillStyle = st.shirtDark;
        ctx.fillRect(-40, -16, 80, 18);
        roundRect(ctx, 8, -48, 24, 30, 6);
        ctx.fillStyle = st.shirt; ctx.fill(); ctx.stroke();
      } else if (st.kind === "varsity") {
        ctx.fillStyle = "#f3e6ce";
        ctx.fillRect(-40, -68, 80, 10);
        ctx.fillRect(-40, -50, 80, 10);
        ctx.fillRect(-40, -16, 80, 14);
      } else if (st.kind === "open_jacket") {
        ctx.fillStyle = st.inner || "#f8fafc";
        ctx.fillRect(-16, -104, 32, 108);
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-16, -104); ctx.lineTo(-16, 4); ctx.moveTo(16, -104); ctx.lineTo(16, 4); ctx.stroke();
      } else if (st.kind === "raglan") {
        ctx.fillStyle = "#1b9e4b";
        ctx.fillRect(-40, -58, 80, 9);
        ctx.fillRect(-40, -40, 80, 8);
      } else if (st.kind === "apron") {
        ctx.fillStyle = st.apron || "#15803d";
        ctx.fillRect(-26, -78, 52, 82);
      } else if (st.kind === "suit_tie") {
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.moveTo(-16, -104); ctx.lineTo(16, -104); ctx.lineTo(0, -48); ctx.closePath(); ctx.fill();
        ctx.fillStyle = st.tie || "#dc2626";
        ctx.beginPath(); ctx.moveTo(-5, -96); ctx.lineTo(5, -96); ctx.lineTo(8, -56); ctx.lineTo(0, -42); ctx.lineTo(-8, -56); ctx.closePath(); ctx.fill();
      } else if (st.kind === "pirate_coat") {
        ctx.fillStyle = "#1c1917"; ctx.fillRect(-40, -34, 80, 14);
        ctx.fillStyle = "#fbbf24"; roundRect(ctx, -10, -37, 20, 20, 3); ctx.fill();
      } else if (st.kind === "sailor_shirt") {
        ctx.fillStyle = "#1d4ed8";
        for (let sy = -84; sy < 0; sy += 22) ctx.fillRect(-40, sy, 80, 9);
      } else if (st.kind === "doctor_coat") {
        ctx.fillStyle = st.inner || "#0ea5e9"; ctx.fillRect(-14, -104, 28, 108);
        ctx.strokeStyle = "#334155"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, -84, 16, 0, Math.PI); ctx.stroke();
      } else if (st.kind === "police_uniform") {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath(); ctx.arc(16, -72, 7, 0, Math.PI * 2); ctx.fill();
      } else if (st.kind === "mom_cardigan") {
        ctx.fillStyle = st.inner || "#fef3c7"; ctx.fillRect(-14, -104, 28, 108);
      }
      ctx.restore();
      roundRect(ctx, -38, -104, 76, 108, 22);
      ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.stroke();

      // Bunched 3D-feel hood collar & hanging drawstrings (with rectangular tips!)
      if (st.kind === "pullover_hoodie" || st.kind === "zip_hoodie") {
        ctx.fillStyle = st.shirt; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, -102, 34, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (const [cx, dx, len] of [[-11, -6, 34], [11, 5, 30]]) {
          ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(cx, -94); ctx.quadraticCurveTo(cx + dx, -74, cx + dx * 0.4, -94 + len); ctx.stroke();
          ctx.strokeStyle = st.cord || "#38bdf8"; ctx.lineWidth = 4.2; ctx.stroke();
          roundRect(ctx, cx + dx * 0.4 - 4.5, -94 + len, 9, 10, 2);
          ctx.fillStyle = st.cord || "#38bdf8"; ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
        }
      }
    }

    // Front arm (drawn over torso) + smooth straight resting hang on idle!
    const useHeroFlexR = isMuscular && (effPose === "show_cash" || effPose === "talk_open");
    const ikR = useHeroFlexR
      ? { jx: 72, jy: -66 + Math.sin(tStep * 3.0) * 2, ex: handR[0], ey: handR[1] }
      : isRelaxedHangR
      ? { jx: 42, jy: -32, ex: 42, ey: 4 }
      : solveIK2D(sxR, syArm, handR[0], handR[1] + 96, isMuscular ? 39 : 44, isMuscular ? 37 : 42, bendDirR);
    if (isMuscular) {
      drawMuscularArm2D(ctx, sxR, syArm, ikR.jx, ikR.jy, ikR.ex, ikR.ey, false);
    } else {
      drawTaperedClothSegment(ctx, sxR, syArm, ikR.jx, ikR.jy, 14.5, 12.5, armCol, armDark, true);
      drawTaperedClothSegment(ctx, ikR.jx, ikR.jy, ikR.ex, ikR.ey, 12.5, 10.5, armCol, armDark, false);
    }

    if (showSuitcase) {
      // Strictly locked to exact IK wrist (zero floating!) + upright gravity counter-rotation
      this._drawSuitcaseProp(ctx, ikR.ex, ikR.ey, -torsoAng);
    } else if (showCakeBox) {
      const mx = (ikL.ex + ikR.ex) * 0.5;
      const my = (ikL.ey + ikR.ey) * 0.5 - 12;
      const tilt = effPose === "steady_box" ? Math.sin(tStep * 14) * 0.14 : 0;
      this._drawCakeBoxClosed(ctx, mx, my, tilt - torsoAng);
    } else if (showBirthdayCake) {
      const blown = activeProp === "nen_tat" || (effPose === "blow_candle" && u >= 0.55);
      this._drawBirthdayCake(ctx, ikR.ex + 18, ikR.ey - 10, blown, tStep);
    } else if (showNotebook) {
      this._drawTowerNotebook(ctx, ikR.ex + 8, ikR.ey - 6, -torsoAng);
    } else if (showMatch) {
      this._drawMatchstick(ctx, ikR.ex + 6, ikR.ey - 4, u < 0.52, tStep);
    } else if (showKite) {
      this._drawKiteFromHand(ctx, ikR.ex, ikR.ey, tStep);
    } else if (showCashHand) {
      this._drawCashProp(ctx, ikR.ex + 4, ikR.ey + 4, -0.18);
    } else if (showPhoneHand) {
      this._drawPhoneProp(ctx, ikR.ex + 4, ikR.ey - 10, 0.12);
    } else if (activeProp && Studio3DExtensions.hasProp2D(activeProp)) {
      const pDef = Studio3DExtensions.getProp2D(activeProp);
      if (pDef && pDef.anchor === "hand_both") {
        Studio3DExtensions.drawProp2D(activeProp, ctx, (ikL.ex + ikR.ex) * 0.5, (ikL.ey + ikR.ey) * 0.5 - 10, { tStep, u, rot: -torsoAng, INK, roundRect });
      } else if (pDef && pDef.anchor === "hand_r") {
        Studio3DExtensions.drawProp2D(activeProp, ctx, ikR.ex + 6, ikR.ey - 4, { tStep, u, rot: -torsoAng, INK, roundRect });
      }
    }
    const handAngR = useHeroFlexR ? 0.08 : Math.atan2(ikR.ey - ikR.jy, ikR.ex - ikR.jx) + Math.PI / 2;
    drawStickmanHand(ctx, ikR.ex, ikR.ey, handAngR, handTypeR, 1);

    // --- Pure White Round Chibi Stickman Head (big 35% head ratio, zero giraffe neck!) ---
    const headR = isMuscular ? 60 : 58;
    ctx.save();
    ctx.translate(0, isMuscular ? -144 : -154);
    ctx.rotate(headAng);

    if (st.mask) {
      ctx.fillStyle = "#181c28"; ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, -28, -14, 22, 10, 4); ctx.fill();
      roundRect(ctx, 6, -14, 22, 10, 4); ctx.fill();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.clip();
      // Soft cool lavender shadow crescent along lower-left curve
      ctx.fillStyle = "#dcd7ee";
      ctx.beginPath(); ctx.arc(10, -10, headR + 4, 0, Math.PI * 2);
      ctx.rect(headR + 20, -headR - 20, -(headR * 2 + 40), headR * 2 + 40);
      ctx.fill("evenodd");
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.arc(0, 0, headR, 0, Math.PI * 2); ctx.stroke();

      const blink = Math.sin(tStep * 1.15 + st.scale * 13) > 0.968;
      this._drawStickmanFace(ctx, st, emotion, mouthOpen, blink, headMode, tStep);
      this._drawStickmanHair(ctx, st, headR, headMode);
      this._drawAccessories(ctx, st, headR, headMode);
    }

    ctx.restore(); // head
    if (activeProp && activeProp !== "overhead_number_focus" && Studio3DExtensions.hasProp2D(activeProp)) {
      const pDefHead = Studio3DExtensions.getProp2D(activeProp);
      if (pDefHead && pDefHead.anchor === "head_top") {
        // Place genuine overhead props (e.g. storm clouds) cleanly ABOVE the spiky hair!
        Studio3DExtensions.drawProp2D(activeProp, ctx, 0, isMuscular ? -278 : -284, { tStep, u, rot: -torsoAng, INK, roundRect });
      }
    }
    ctx.restore(); // torso
    if (activeProp && Studio3DExtensions.hasProp2D(activeProp)) {
      const pDefGnd = Studio3DExtensions.getProp2D(activeProp);
      if (pDefGnd && pDefGnd.anchor === "ground") {
        Studio3DExtensions.drawProp2D(activeProp, ctx, 68, -6, { tStep, u, rot: 0, INK, roundRect });
      }
    }
    // Draw fixed study desk in front of seated knees so feet dangling vs floor contact reads unmistakably!
    if (hasDesk) {
      ctx.save();
      ctx.scale(1 / totalScale * scale, 1 / totalScale * scale);
      ctx.translate(0, (deskFloorY - effY) / scale);
      ctx.fillStyle = "#b45309"; ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
      roundRect(ctx, 20, -148, 128, 18, 5); ctx.fill(); ctx.stroke(); // desktop
      roundRect(ctx, 126, -130, 14, 130, 4); ctx.fill(); ctx.stroke(); // front leg
      roundRect(ctx, 28, -130, 14, 130, 4); ctx.fill(); ctx.stroke(); // back leg
      // Single crisp tower notebook resting on desktop!
      if (showDeskNotebook) this._drawTowerNotebook(ctx, 84, -172, 0);
      ctx.restore();
    }
    ctx.restore(); // root
  }

  _drawOverheadTag(ctx, text, x, y) {
    if (!text) return;
    ctx.save();
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#ffd43b";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  _drawOverheadNumber(ctx, rawVal, prevRawVal, u, t, x, y, scale = 1.0, opts = {}) {
    if (rawVal === undefined || rawVal === null || rawVal === "") return null;
    const isNum = typeof rawVal === "number" && Number.isFinite(rawVal);
    const hasPrevNum = typeof prevRawVal === "number" && Number.isFinite(prevRawVal);
    const changed = isNum && hasPrevNum && prevRawVal !== rawVal;
    const animProg = changed ? clamp(u / 0.42) : 1.0;
    const dispVal = changed ? Math.round(lerp(prevRawVal, rawVal, animProg)) : rawVal;
    const lang = opts.lang || "vi";
    const theme = opts.theme || "";
    const focusBoost = opts.focus ? 1.14 : 1.0;
    const fmt = (v) => {
      if (typeof v !== "number") return String(v);
      if (Math.abs(v) < 1000) return String(v);
      return lang === "vi" ? v.toLocaleString("de-DE") : v.toLocaleString("en-US");
    };
    const text = fmt(dispVal);

    // Theme matches screenplay: glowing cyan (normal) -> amber (6..20) -> pulsing crimson (<=5 / crimson / villain)
    let mainColor = "#7dd3fc";
    let subColor = "#0ea5e9";
    let glowColor = "rgba(56, 189, 248, 0.92)";
    let borderCol = "#38bdf8";
    let auraInner = "rgba(56, 189, 248, 0.48)";
    let urgentPulse = 0;
    if (theme === "villain" || theme === "crimson" || (isNum && rawVal <= 5)) {
      mainColor = theme === "villain" ? "#fb7185" : "#fca5a5";
      subColor = "#ef4444";
      glowColor = "rgba(239, 68, 68, 0.95)";
      borderCol = "#f87171";
      auraInner = "rgba(239, 68, 68, 0.52)";
      urgentPulse = Math.sin(t * (theme === "villain" ? 4.8 : 9.5)) * (theme === "villain" ? 0.04 : 0.08);
    } else if (isNum && rawVal <= 20) {
      mainColor = "#fef3c7";
      subColor = "#fb923c";
      glowColor = "rgba(245, 158, 11, 0.92)";
      borderCol = "#f59e0b";
      auraInner = "rgba(251, 146, 60, 0.46)";
      urgentPulse = Math.sin(t * 5.0) * 0.04;
    }

    const changePop = changed && u < 0.35 ? Math.sin((u / 0.35) * Math.PI) * 0.22 : 0;
    const s = clamp(scale, 0.72, 1.38) * focusBoost * (1 + urgentPulse + changePop);
    const floatY = Math.sin(t * 3.2) * 3.2;
    const cy = Math.max(46, y + floatY);
    const fs = Math.round((text.length > 5 ? 26 : 33) * s);

    ctx.save();
    ctx.translate(x, cy);

    // Soft radial luminous aura behind the floating digits
    const auraR = Math.max(44, fs * 1.6);
    const aura = ctx.createRadialGradient(0, 0, fs * 0.12, 0, 0, auraR);
    aura.addColorStop(0, auraInner);
    aura.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle frosted neon pill behind number for razor readability against bright sky/walls
    ctx.font = `900 ${fs}px ${FONT_STACK}`;
    const tw = ctx.measureText(text).width;
    const pw = Math.max(fs * 1.65, tw + 26 * s);
    const ph = fs + 14 * s;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18 * s;
    ctx.fillStyle = theme === "villain" ? "rgba(42, 10, 24, 0.78)" : "rgba(15, 23, 42, 0.62)";
    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = Math.max(2.2, 2.8 * s);
    ctx.stroke();

    // Multi-layered glowing digits
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.shadowBlur = 16 * s;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(4.2, 6.2 * s);
    ctx.strokeText(text, 0, 1);

    const grad = ctx.createLinearGradient(0, -fs * 0.55, 0, fs * 0.55);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.38, mainColor);
    grad.addColorStop(1, subColor);
    ctx.fillStyle = grad;
    ctx.fillText(text, 0, 1);

    // Floating word-cost delta spark (-10, -3, +38) right beside badge when changing
    if (changed && u < 0.78) {
      const delta = rawVal - prevRawVal;
      const dTxt = delta > 0 ? `+${fmt(delta)}` : `${fmt(delta)}`;
      const dp = u / 0.78;
      ctx.shadowBlur = 8;
      ctx.shadowColor = delta < 0 ? "#ef4444" : "#22c55e";
      ctx.globalAlpha = 1 - dp;
      ctx.font = `900 ${Math.round(20 * s)}px ${FONT_STACK}`;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      const dx = pw / 2 + 24 * s;
      const dy = -dp * 28 * s;
      ctx.strokeText(dTxt, dx, dy);
      ctx.fillStyle = delta < 0 ? "#fca5a5" : "#86efac";
      ctx.fillText(dTxt, dx, dy);
    }
    ctx.restore();
    return { x, y: cy, s };
  }

  _drawMoneyStepHUD(ctx, ev, u, t, W, H) {
    if (!ev.counterHud && !ev.counterNum && ev.prevCounterNum === undefined) return;
    const targetNum = Number(ev.counterNum || 0);
    const startNum = Number(ev.prevCounterNum || 0);
    if (!ev.counterHud && targetNum <= 0) return;

    const dispNum = targetNum > startNum ? Math.round(lerp(startNum, targetNum, clamp(u * 1.15))) : targetNum;
    const labelStr = (dispNum > 0 || targetNum > startNum)
      ? `$${dispNum.toLocaleString("en-US")}`
      : String(ev.counterHud || "$0");

    const s = Math.max(0.75, Math.min(1.15, W / 1280));
    const px = W - Math.round(230 * s);
    const py = Math.round(24 * s);
    const pw = Math.round(204 * s);
    const ph = Math.round(64 * s);

    ctx.save();
    ctx.shadowColor = "rgba(34, 197, 94, 0.55)";
    ctx.shadowBlur = 16 * s;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRect(ctx, px, py, pw, ph, 14 * s);
    ctx.fill();
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#86efac";
    ctx.font = `800 ${Math.round(12 * s)}px ${FONT_STACK}`;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("💰 STEP BALANCE", px + 16 * s, py + 8 * s);

    ctx.fillStyle = "#fde047";
    ctx.font = `900 ${Math.round(28 * s)}px "Consolas", "Segoe UI", monospace`;
    ctx.fillText(labelStr, px + 16 * s, py + 24 * s);
    ctx.restore();
  }

  _drawStepPopups(ctx, actorScreen, pose, t, showCash) {
    if (!actorScreen || !showCash) return;
    if (pose !== "walk" && pose !== "run" && pose !== "run_treadmill" && pose !== "show_cash") return;
    ctx.save();
    ctx.font = `900 22px ${FONT_STACK}`;
    ctx.textAlign = "center";
    const count = pose === "show_cash" ? 1 : 3;
    for (let i = 0; i < count; i++) {
      const p = (t * (pose === "run_treadmill" || pose === "run" ? 1.8 : 1.0) + i * 0.34) % 1.0;
      const sx = actorScreen.x + Math.sin(i * 2.1 + t * 2) * 38;
      const sy = actorScreen.y - 36 - p * 120;
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.strokeText("+$1", sx, sy);
      ctx.fillStyle = "#4ade80";
      ctx.fillText("+$1", sx, sy);
    }
    ctx.restore();
  }

  _drawStatusHUD(ctx, statusText, W) {
    if (!statusText) return;
    const s = Math.max(0.75, Math.min(1.15, W / 1280));
    ctx.save();
    ctx.font = `900 ${Math.round(18 * s)}px ${FONT_STACK}`;
    const padX = Math.round(18 * s);
    const pw = ctx.measureText(statusText).width + padX * 2;
    const ph = Math.round(42 * s);
    const px = Math.round(24 * s);
    const py = Math.round(24 * s);
    ctx.shadowColor = "rgba(250, 204, 21, 0.45)"; ctx.shadowBlur = 14 * s;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRect(ctx, px, py, pw, ph, 21 * s); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fef08a";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(statusText, px + padX, py + ph / 2 + 1);
    ctx.restore();
  }

  _drawSlipTrashPuddle2D(ctx, slipTrash, victimProj, projectFn, tStep) {
    if (!slipTrash || !slipTrash.active) return;
    const pStart = projectFn(...slipTrash.startWorld);
    const pEnd = projectFn(...slipTrash.binWorld);
    if (!pStart || !pEnd) return;
    const sc = clamp(pEnd.scale, 0.55, 1.5);
    const midX = (pStart.x + pEnd.x) * 0.5 - 24 * sc;
    const midY = (pStart.y + pEnd.y) * 0.5 + 4 * sc;
    const rx = Math.max(85 * sc, Math.abs(pEnd.x - pStart.x) * 0.48);
    const ry = 22 * sc;

    ctx.save();
    // Glossy translucent grease / oil slick across the schoolyard floor
    const g = ctx.createRadialGradient(midX, midY, 8 * sc, midX, midY, rx);
    g.addColorStop(0, "rgba(186, 230, 253, 0.72)");
    g.addColorStop(0.6, "rgba(56, 189, 248, 0.36)");
    g.addColorStop(1, "rgba(14, 165, 233, 0.08)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(midX, midY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(29, 18, 89, 0.45)";
    ctx.lineWidth = 2.6 * sc;
    ctx.stroke();

    // Diagonal shine specular streaks
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 4.2 * sc;
    ctx.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      const sx = midX + i * (rx * 0.34);
      ctx.beginPath();
      ctx.moveTo(sx - 18 * sc, midY + 7 * sc);
      ctx.lineTo(sx + 16 * sc, midY - 6 * sc);
      ctx.stroke();
    }

    // Skid speed lines trailing behind the sliding victim
    const p = clamp(slipTrash.u);
    if (victimProj && p > 0.08 && p < 0.62) {
      ctx.strokeStyle = "rgba(224, 242, 254, 0.90)";
      ctx.lineWidth = 3.6 * sc;
      for (let i = 0; i < 4; i++) {
        const sy = victimProj.y - (18 + i * 26) * sc;
        const tailX = victimProj.x - (24 + i * 16 + ((tStep * 140 + i * 25) % 42)) * sc;
        ctx.beginPath();
        ctx.moveTo(Math.max(pStart.x - 40 * sc, tailX - 88 * sc), sy);
        ctx.lineTo(tailX, sy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawSlipTrashCan2D(ctx, slipTrash, victimProj, projectFn, tStep, fxOnly = false) {
    if (!slipTrash || !slipTrash.active) return;
    const binProj = projectFn(...slipTrash.binWorld);
    if (!binProj) return;
    const sc = clamp(binProj.scale, 0.55, 1.5);
    const binX = binProj.x;
    const binY = binProj.y + 4 * sc;
    const p = clamp(slipTrash.u);
    const hitMoment = 0.46;
    const post = p >= hitMoment ? clamp((p - hitMoment) / 0.54) : 0;
    const binTilt = p >= hitMoment
      ? (0.34 * Math.exp(-post * 2.5) * Math.sin(post * 20) + 0.19 * Math.min(1, post * 3.0))
      : 0;
    const binShift = p >= hitMoment ? (18 * Math.min(1, post * 3.5)) * sc : 0;

    ctx.save();
    if (!fxOnly) {
    // Stationary trash can body (world-anchored so victim physically slams INTO it!)
    ctx.save();
    ctx.translate(binX + binShift, binY);
    ctx.rotate(binTilt);
    ctx.fillStyle = "rgba(29, 18, 89, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 2 * sc, 42 * sc, 11 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    const bw = 64 * sc;
    const bh = 96 * sc;
    const traceBin = () => {
      ctx.beginPath();
      ctx.moveTo(-bw * 0.44, 0);
      ctx.lineTo(-bw * 0.52, -bh);
      ctx.lineTo(bw * 0.52, -bh);
      ctx.lineTo(bw * 0.44, 0);
      ctx.closePath();
    };
    traceBin();
    const bg = ctx.createLinearGradient(-bw * 0.5, 0, bw * 0.5, 0);
    bg.addColorStop(0, "#15803d");
    bg.addColorStop(0.35, "#22c55e");
    bg.addColorStop(0.75, "#16a34a");
    bg.addColorStop(1, "#14532d");
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.0 * sc;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Dent crater on left impact wall after collision
    if (p >= hitMoment) {
      ctx.fillStyle = "rgba(20, 83, 45, 0.65)";
      ctx.beginPath();
      ctx.ellipse(-bw * 0.34, -bh * 0.56, 11 * sc, 18 * sc, 0.20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6 * sc;
      ctx.stroke();
    }

    // Vertical metal ribs
    ctx.strokeStyle = "rgba(29, 18, 89, 0.45)";
    ctx.lineWidth = 2.4 * sc;
    for (let r = -1; r <= 1; r++) {
      const rx = r * 14 * sc;
      ctx.beginPath();
      ctx.moveTo(rx * 0.9, -10 * sc);
      ctx.lineTo(rx * 1.05, -bh + 12 * sc);
      ctx.stroke();
    }

    // Top rim
    roundRect(ctx, -bw * 0.58, -bh - 9 * sc, bw * 1.16, 13 * sc, 4 * sc);
    ctx.fillStyle = "#4ade80";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6 * sc;
    ctx.stroke();
    ctx.restore();

    // Popping trash-can lid flying into the air on collision
    const lidFly = p >= hitMoment ? Math.min(1, post * 1.55) : 0;
    const lidX = binX + binShift + lidFly * 68 * sc;
    const lidY = binY - 108 * sc - Math.sin(lidFly * Math.PI) * 124 * sc + lidFly * 10 * sc;
    ctx.save();
    ctx.translate(lidX, lidY);
    ctx.rotate(lidFly * 2.8);
    roundRect(ctx, -38 * sc, -7 * sc, 76 * sc, 12 * sc, 4 * sc);
    ctx.fillStyle = "#86efac";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6 * sc;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -8 * sc, 9 * sc, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
    }

    if (p >= hitMoment) {
      // Flying crumpled paper balls
      for (let i = 0; i < 4; i++) {
        const tf = Math.min(1, post * 1.35);
        const px = binX + (i - 1.5) * 38 * sc * tf;
        const py = binY - 102 * sc - Math.sin(tf * Math.PI) * (76 + (i % 2) * 26) * sc + tf * 30 * sc;
        ctx.beginPath();
        ctx.arc(px, py, (7 + (i % 2) * 2.5) * sc, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? "#f8fafc" : "#fde047";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6 * sc;
        ctx.stroke();
      }

      // Comic impact starburst ("BỘP!") flashes on impact (fades cleanly before dizzy-rest phase!)
      const impactX = binX - 38 * sc;
      const impactY = binY - 68 * sc;
      if (post < 0.44) {
        const pop = Math.sin(Math.min(1, post / 0.14) * Math.PI * 0.5) * (1 - Math.max(0, (post - 0.22) / 0.22));
        ctx.save();
        ctx.translate(impactX, impactY);
        ctx.scale(0.65 + pop * 0.68, 0.65 + pop * 0.68);
        ctx.beginPath();
        const spikes = 10;
        for (let s = 0; s < spikes * 2; s++) {
          const ang = (s * Math.PI) / spikes;
          const rad = (s % 2 === 0 ? 54 : 27) * sc;
          const sx = Math.cos(ang) * rad;
          const sy = Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = "#fde047";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.8 * sc;
        ctx.stroke();

        ctx.font = `900 ${Math.round(25 * sc)}px ${FONT_STACK}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 4.6 * sc;
        ctx.strokeStyle = INK;
        ctx.strokeText("BỘP!", 0, 1);
        ctx.fillStyle = "#ef4444";
        ctx.fillText("BỘP!", 0, 1);
        ctx.restore();
      }

      // 3 golden dizzy stars orbiting cleanly ABOVE the fallen victim's head!
      const headX = victimProj ? victimProj.x + 148 * sc : impactX - 42 * sc;
      const headY = victimProj ? victimProj.y - 148 * sc : binY - 148 * sc;
      for (let i = 0; i < 3; i++) {
        const ang = tStep * 4.8 + (i * Math.PI * 2) / 3;
        const sx = headX + Math.cos(ang) * 34 * sc;
        const sy = headY + Math.sin(ang) * 11 * sc;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(tStep * 3.2 + i);
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - Math.PI / 2;
          const r = (k % 2 === 0 ? 10 : 4.5) * sc;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = "#facc15";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4 * sc;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  renderOverlay(ctx, opts) {
    const { ev, u, t, width: W, height: H, roles, charsMap, lip, camera, isFrozen, isRewind, camTag, hudOnly = false, headAnchorMap = null } = opts;
    const tStep = isFrozen ? 0 : Math.floor(t * 15) / 15;
    const isTopDown = camTag === "top_down";

    // True perspective height scaled with generous 12% top headroom for spiky hair!
    const projectFn = (wx, wy, wz) => {
      const v = new THREE.Vector3(wx, wy, wz);
      const vCam = v.clone().applyMatrix4(camera.matrixWorldInverse);
      const depth = -vCam.z;
      if (depth < 0.35) return null;
      v.project(camera);
      if (v.z < -1 || v.z > 1) return null;
      const visibleWorldH = 2 * depth * Math.tan((camera.fov * Math.PI) / 360);
      const charWorldH = camTag === "tiny_in_doorway" ? 1.48 : 1.72;
      const minScale = camTag === "tiny_in_doorway" ? 0.22 : 0.45;
      const scale = clamp((charWorldH / Math.max(0.5, visibleWorldH)) * (H / 296), minScale, 3.6);
      return {
        x: (v.x * 0.5 + 0.5) * W,
        y: (-v.y * 0.5 + 0.5) * H,
        scale,
        z: depth,
      };
    };

    ctx.save();
    // Draw background 2D stickman extras & hallway backpack (skip in TOI 3D hudOnly mode!)
    if (!hudOnly) {
      this._drawBGExtras(ctx, ev.location, tStep, projectFn, W, H);
    }

    // Build depth-sorted draw list (back-to-front by camera distance!)
    const drawItems = [];
    const showCashStory = Boolean(ev.counterHud || ev.counterNum > 0 || (ev.autoProp === "tien_do") || (ev.location === "hien_nha"));
    const primaryHeroName = findPrimaryHeroName(roles, charsMap);
    let activeScreen = null;
    let thoughtPos = null;

    charsMap.forEach((data, name) => {
      const proj = projectFn(data.x, data.y, data.z);
      if (!proj) return;
      const roleMeta = (roles && roles[name]) || {};
      const st = resolveStickmanStyle(name, roleMeta, name === primaryHeroName);
      if (ev.charAges && typeof ev.charAges[name] === "number") {
        st.ageScale = ev.charAges[name];
      }
      const pose = data.poseOpts?.pose || "idle";
      const emotion = data.poseOpts?.emotion || "binh_thuong";
      const mouthOpen = ev.type === "dialogue" && ev.speaker === name ? (lip?.open || 0) : 0;
      const facing = data.rotY >= 0 ? 1 : -1;
      const isActor = name === (ev.activeActor || ev.speaker);
      const isHumanActive = isActor || (ev.location === "duong_pho" && st.species === "human" && ev.autoProp === "hop_banh_dong");
      const activeProp = isHumanActive ? ((ev.prop && ev.prop.key) || ev.autoProp || "") : "";
      drawItems.push({ name, st, proj, facing, pose, emotion, mouthOpen, activeProp, isActive: isHumanActive, x: data.x, y: data.y, z: data.z, wx: data.x, wy: data.y, wz: data.z });
      const headPt = headAnchorMap && headAnchorMap[name];
      if (isHumanActive) activeScreen = headPt || proj;
      if (ev.type === "thought" && ev.speaker === name) {
        thoughtPos = headPt
          ? { x: headPt.x, y: headPt.y - 18 * clamp(proj.scale, 0.75, 1.3) }
          : { x: proj.x, y: proj.y - 315 * proj.scale * (st.ageScale || 1) };
      }
    });

    drawItems.sort((a, b) => b.proj.z - a.proj.z);

    // Grease puddle & skid streaks under the sliding character before drawing humans
    const slipVictimItem = opts.slipTrash && opts.slipTrash.active
      ? drawItems.find((d) => d.name === opts.slipTrash.victim) || null
      : null;
    if (opts.slipTrash && opts.slipTrash.active) {
      this._drawSlipTrashPuddle2D(ctx, opts.slipTrash, slipVictimItem?.proj || null, projectFn, tStep);
    }

    const badgeAnchors = {};
    for (const it of drawItems) {
      if (it.st.species === "puppy") {
        this._drawPuppy2D(ctx, it.proj.x, it.proj.y, it.proj.scale * 1.12, tStep);
      } else if (it.st.species === "cat") {
        const cx = it.pose === "dart_across" ? lerp(W * 0.22, W * 0.80, clamp(u * 1.1)) : it.proj.x;
        const cy = Math.min(it.proj.y, H * 0.72);
        this._drawCat2D(ctx, cx, cy, it.proj.scale * 1.12, tStep, it.pose === "dart_across");
      } else if (it.st.species === "ducks") {
        this._drawDucks2D(ctx, it.proj.x, Math.min(it.proj.y, H * 0.72), it.proj.scale * 1.08, tStep);
      } else if (it.st.species === "race_car") {
        const isRed = it.st.carColor === "#ef4444";
        const dx = isRed
          ? lerp(W * 0.30, W * 0.62, clamp(u))
          : lerp(W * 0.42, W * 0.56, clamp(u));
        const dy = isTopDown ? (isRed ? H * 0.40 : H * 0.56) : it.proj.y;
        this._drawRaceCar2D(ctx, it.st, dx, dy, it.proj.scale * (isTopDown ? 2.1 : 1.25), tStep, isTopDown);
      } else if (it.st.species === "sea_monster") {
        this._drawSeaMonster2D(ctx, it.proj.x, it.proj.y, it.proj.scale * 1.22, tStep);
      } else if (it.st.species === "boat") {
        this._drawBoat2D(ctx, it.proj.x, it.proj.y, it.proj.scale * 1.18, tStep);
      } else if (!hudOnly) {
        this._drawStickmanHuman(
          ctx, it.st, it.proj.x, it.proj.y, it.proj.scale,
          it.facing, it.pose, it.emotion, it.mouthOpen, tStep, u, it.activeProp,
          it.isActive && showCashStory && it.activeProp === "tien_do",
          ev.location
        );
      }
      // Draw overhead nickname tag & glowing overhead number UNFLIPPED (anchored to real 3D head when hudOnly!)
      const headPt = headAnchorMap && headAnchorMap[it.name];
      const badgeX = headPt ? headPt.x : it.proj.x;
      let overheadY = headPt
        ? headPt.y
        : it.proj.y - (it.st.species === "puppy" ? 130 : it.st.species === "race_car" ? 95 : 352 * (it.st.ageScale || 1)) * it.proj.scale;
      if (it.st.tag) {
        this._drawOverheadTag(ctx, it.st.tag, badgeX, overheadY);
        overheadY -= 44 * clamp(it.proj.scale, 0.75, 1.25);
      }
      const ohVal = ev.overheadNumbers && ev.overheadNumbers[it.name];
      if (ohVal !== undefined && ohVal !== "") {
        const ohPrev = ev.prevOverheadNumbers ? ev.prevOverheadNumbers[it.name] : ohVal;
        const ohTheme = (ev.overheadThemes && ev.overheadThemes[it.name]) || "";
        const anchor = this._drawOverheadNumber(ctx, ohVal, ohPrev, u, t, badgeX, overheadY - 10 * clamp(it.proj.scale, 0.75, 1.3), it.proj.scale, {
          lang: opts.lang || "vi",
          theme: ohTheme,
          focus: Boolean(ev.prop && ev.prop.key === "overhead_number_focus"),
        });
        if (anchor) badgeAnchors[it.name] = anchor;
      }
    }

    // Stationary schoolyard trash can collision + BỘP starburst + flying lid & dizzy stars!
    // In TOI 3D mode (`hudOnly`), the 3D trash can mesh is rendered in WebGL, so draw only the comic FX!
    if (opts.slipTrash && opts.slipTrash.active) {
      this._drawSlipTrashCan2D(ctx, opts.slipTrash, slipVictimItem?.proj || null, projectFn, tStep, hudOnly);
    }

    // Draw sleek golden-cyan transfer arc when two characters swap overhead numbers!
    if (ev.overheadSwap && badgeAnchors[ev.overheadSwap.from] && badgeAnchors[ev.overheadSwap.to]) {
      const a = badgeAnchors[ev.overheadSwap.from];
      const b = badgeAnchors[ev.overheadSwap.to];
      const sp = clamp(u * 1.15);
      const mx = (a.x + b.x) * 0.5;
      const my = Math.min(a.y, b.y) - 52;
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(mx, Math.max(a.y, b.y) + 38, a.x, a.y); ctx.stroke();
      const qx = (1 - sp) * (1 - sp) * a.x + 2 * (1 - sp) * sp * mx + sp * sp * b.x;
      const qy = (1 - sp) * (1 - sp) * a.y + 2 * (1 - sp) * sp * my + sp * sp * b.y;
      ctx.fillStyle = "#fde047"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(qx, qy, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Run world-anchored custom choreography draw layer (uses projectFn so props stay fixed in 3D!)
    const activeChoreo = Studio3DExtensions.findChoreoForBeat(ev, stripKey(opts.title || ""));
    if (activeChoreo && typeof activeChoreo.worldDraw === "function") {
      try {
        ctx.save();
        activeChoreo.worldDraw(ctx, {
          ev, u, t, tStep, W, H, projectFn,
          chars: drawItems,
          hero: drawItems.find((d) => d.name === primaryHeroName) || drawItems[0] || null,
          INK, roundRect, FONT_STACK,
        });
        ctx.restore();
      } catch (err) {
        ctx.restore();
        console.warn("[Studio3DExtensions] choreo2d worldDraw error:", activeChoreo.key, err);
      }
    }

    // Run any custom Antigravity-generated 2D overlay mechanics (now with world projectFn!)
    Studio3DExtensions.renderOverlays2D(ctx, {
      ev, u, t, tStep, W, H, projectFn,
      chars: drawItems,
      hero: drawItems.find((d) => d.name === primaryHeroName) || drawItems[0] || null,
      storyNorm: stripKey(opts.title || ""),
      beatNorm: stripKey(ev.text || ""),
      INK, roundRect, FONT_STACK,
    });

    // Gamified "+$1" floating step popups, TOI status/level badge & rolling corner balance card
    this._drawStepPopups(ctx, activeScreen, ev.inferredPose || "", t, showCashStory);
    this._drawMoneyStepHUD(ctx, ev, u, t, W, H);
    this._drawStatusHUD(ctx, ev.statusHud || "", W);
    ctx.restore();

    return { thoughtPos };
  }
}
