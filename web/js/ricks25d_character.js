// Module 1B — Stickman Shorts 2.5D Master Character Engine (v5.0.0)
// Distilled from stickman-shorts-engine (STYLE_REPORT.md + character3d.js + draw.js + motion_lib.js):
//  - Measured proportions: 3.17x head diameters tall (BODY: slim, average, stocky, tall)
//  - Exact palette: warm porcelain skin #FCF2EF, plum-brown ink #291B24 (ow = 0.083 * R)
//  - Shifted-ellipse tapered outline (top 0.75 : cheek 1.0 : chin/bottom ~1.6)
//  - 80/20 lit MeshStandardMaterial (EMISSIVE_SHARE = 0.80) so colored room light tints skin ~15-20%
//  - Cylindrical billboard with tilt (35° → 75°, max 45°) + upright-billboard Z-depth vertex shader
//  - Soft Gaussian #1A1016 contact shadow decal under feet
//  - Half-lidded default eyes + thick upper lid + hair-matched brows + 12 expressions + crimson 💢 vein
//  - Rare 2-frame seeded blink (12–20s interval)
//  - Strict narrator no-mouth-flap rule (mouthOpen only animates on direct character dialogue)
//  - Planted-foot walkSteps() & continuous idle breathing / micro-sway
//  - L001 anti-overlap hand clearance clamp (hold_letter, wave, point_at_map, etc.)
//  - 16 layered archetypes (matching Van Halen M&M's, Bank of Vernal, Plimsoll Ship, Agloe Map & classic story roles)

import * as THREE from "three";

export const RICKS_OUT = "#291B24";
export const RICKS_SKIN = "#FCF2EF";
export const RICKS_EMISSIVE_SHARE = 0.80;
export const RICKS_HEAD_D = 0.56;
const R_PX = 128;
const TAU = Math.PI * 2;

export const RICKS_BODY = {
  slim:    { tw: 0.60, torsoShare: 0.50, bottomBulge: 1.00 },
  average: { tw: 0.70, torsoShare: 0.50, bottomBulge: 1.04 },
  stocky:  { tw: 0.90, torsoShare: 0.55, bottomBulge: 1.10 },
  tall:    { tw: 0.64, torsoShare: 0.48, bottomBulge: 1.00 },
};

export const RICKS_EXPRESSIONS = {
  neutral:    { lid: 0.50, brow: [0.00, 0.00],  mouth: "flat" },
  sly:        { lid: 0.40, brow: [0.00, 0.02],  browAsym: 0.08, mouth: "smirk" },
  determined: { lid: 0.55, brow: [-0.07, 0.03], mouth: "tight" },
  smug:       { lid: 0.30, brow: [0.03, 0.05],  browAsym: 0.05, mouth: "smirk_big" },
  bored:      { lid: 0.24, brow: [-0.02, -0.02], mouth: "flat_slant" },
  exhausted:  { lid: 0.20, brow: [0.07, -0.03], mouth: "wavy", bags: true },
  asleep:     { eyes: "closed_arc", brow: [0.00, -0.02], mouth: "small_o", bags: true },
  proud:      { eyes: "happy_arc",  brow: [0.05, 0.05],  mouth: "smile" },
  angry:      { lid: 0.72, brow: [-0.11, 0.05], mouth: "open_frown", vein: true },
  confident:  { lid: 0.45, brow: [0.04, 0.06],  browAsym: 0.04, mouth: "grin" },
  happy:      { eyes: "happy_arc",  brow: [0.06, 0.06],  mouth: "open_smile" },
  surprised:  { lid: 0.94, brow: [0.15, 0.13],  mouth: "small_o" },
};

const EMO_MAP = {
  binh_thuong: "neutral",
  cuoi: "happy",
  haha: "happy",
  nua: "sly",
  khinh: "smug",
  lanh: "bored",
  lo: "exhausted",
  buon: "exhausted",
  khoc: "exhausted",
  gian: "angry",
  het: "angry",
  ngac_nhien: "surprised",
  soc: "surprised",
  hoang: "surprised",
  ngai: "sly",
  nghi: "determined",
  tu_hao: "proud",
  tu_tin: "confident",
  ngu: "asleep",
  chan: "bored",
  met: "exhausted",
};

// Hand targets in D units relative to shoulder; x outward (+) from body side.
// L001 compliant: hold_letter lowered to [0.27, 0.54], wave kept wide at x >= 0.54.
const RICKS_POSES = {
  default:           { front: [0.17, 0.80],  back: [0.15, 0.80] },
  idle:              { front: [0.17, 0.80],  back: [0.15, 0.80] },
  talk:              { front: [0.42, 0.48],  back: [0.16, 0.78] },
  walk:              { front: [0.22, 0.76],  back: [0.22, 0.76] },
  run:               { front: [0.34, 0.62],  back: [0.34, 0.62], tilt: 0.14 },
  pencil_in_hand:    { front: [0.22, 0.36],  back: [0.15, 0.80], prop: "pencil" },
  lean_in:           { front: [0.30, 0.55],  back: [0.12, 0.80], tilt: 0.12 },
  cross_arms:        { front: [-0.46, 0.42], back: [-0.46, 0.36], over: true },
  arms_crossed:      { front: [-0.46, 0.42], back: [-0.46, 0.36], over: true },
  think_chin:        { front: [-0.28, -0.06], back: [0.12, 0.80], headTilt: -0.06, headDrop: 0.04, handOverHead: true },
  slumped:           { front: [0.10, 0.84],  back: [0.08, 0.84], tilt: 0.10, headTilt: 0.22, headDrop: 0.06 },
  point:             { front: [0.86, 0.26],  back: [0.15, 0.80], finger: "front" },
  point_at_map:      { front: [0.86, 0.22],  back: [0.15, 0.80], finger: "front" },
  point_at_wall_map: { front: [0.84, -0.18], back: [0.14, 0.80], finger: "front" },
  inspect_map:       { front: [0.68, 0.34],  back: [0.16, 0.78], prop: "magnifier" },
  hold_letter:       { front: [0.27, 0.54],  back: [0.15, 0.80], prop: "letter" },
  swipe_bowl:        { front: [0.72, 0.28],  back: [0.24, 0.46], tilt: 0.12 },
  pick_candy:        { front: [0.30, 0.56],  back: [0.20, 0.68], tilt: 0.08 },
  peer_bowl:         { front: [0.30, 0.58],  back: [0.18, 0.68], tilt: 0.12 },
  write_map:         { front: [0.34, 0.48],  back: [0.16, 0.78], tilt: 0.10, prop: "pencil" },
  weigh_parcel:      { front: [0.42, 0.50],  back: [0.18, 0.74], tilt: 0.08 },
  startle_pulse:     { front: [0.17, 0.80],  back: [0.15, 0.80] },
  flash_photo:       { front: [0.66, 0.32],  back: [0.34, 0.34], prop: "camera" },
  wave_hand:         { front: [0.62, -0.14], back: [0.15, 0.80] },
  shout:             { front: [0.66, -0.04], back: [0.58, 0.04] },
  celebrate:         { front: [0.64, -0.22], back: [0.60, -0.18] },
  wake_up:           { front: [0.64, -0.16], back: [0.60, -0.12] },
  flinch_back:       { front: [0.58, 0.18],  back: [0.52, 0.26], tilt: -0.12 },
  surprised_back:    { front: [0.58, 0.18],  back: [0.52, 0.26], tilt: -0.12 },
  punch:             { front: [0.92, 0.22],  back: [0.10, 0.56], tilt: 0.12 },
  fall:              { front: [0.55, 0.28],  back: [0.48, 0.24], tilt: 0.92 },
  slip_trash:        { front: [0.56, 0.16],  back: [0.50, 0.18], tilt: 0.96 },
  hold_briefcase:    { front: [0.12, 0.82],  back: [0.15, 0.80], prop: "briefcase" },
  sit:               { front: [0.24, 0.62],  back: [0.18, 0.62] },
  sit_floor:         { front: [0.24, 0.62],  back: [0.18, 0.62] },
  use_phone:         { front: [0.32, 0.42],  back: [0.16, 0.72], prop: "letter" },
  phone:             { front: [0.32, 0.42],  back: [0.16, 0.72], prop: "letter" },
  hug:               { front: [0.52, 0.36],  back: [0.48, 0.36] },
  hold_head:         { front: [-0.28, -0.14], back: [-0.28, -0.14], handOverHead: true },
  cover_mouth:       { front: [-0.22, -0.02], back: [0.15, 0.80], handOverHead: true },
  cradle_baby:       { front: [-0.36, 0.46], back: [-0.36, 0.44], over: true },
  lean_back:         { front: [0.28, 0.55],  back: [0.22, 0.55], tilt: -0.10 },
};

export const RICKS_ARCHETYPE_LABELS = [
  { key: "rock_star_80s",      label: "Rock Star 80s (Tóc vàng xoăn, Áo da & Khăn đỏ)" },
  { key: "chef_toque",         label: "Đầu Bếp Hậu Trường (Mũ Toque & Áo bếp trắng)" },
  { key: "victorian_banker",   label: "Chủ Ngân Hàng Cổ (Mũ quả dưa & Vest nâu)" },
  { key: "postal_clerk",       label: "Nhân Viên Bưu Điện (Mũ lưỡi trai xanh lá)" },
  { key: "shipowner_tophat",   label: "Chủ Tàu Thủy (Mũ chóp cao & Ria mép)" },
  { key: "angry_mp_glasses",   label: "Nghị Sĩ Plimsoll (Kính tròn & Vest xanh than)" },
  { key: "cartographer_vest",  label: "Nhà Bản Đồ (Kính tròn, Gilet xanh rêu & Bút chì)" },
  { key: "cartographer_curly", label: "Thợ Vẽ Bản Đồ (Tóc xoăn nâu, Nơ đỏ & Bút chì)" },
  { key: "flannel_shopkeeper", label: "Chủ Cửa Hàng (Áo caro đỏ đen Buffalo Plaid)" },
  { key: "sailor_striped",     label: "Thủy Thủ (Áo sọc xanh trắng & Mũ hải quân)" },
  { key: "stage_crew_hivis",   label: "Kỹ Thuật Sân Khấu (Áo phản quang Hi-Vis)" },
  { key: "press_reporter",     label: "Phóng Viên (Mũ Fedora & Máy ảnh Flash)" },
  { key: "judge_wig",          label: "Thẩm Phán / Chủ Tọa (Tóc giả trắng & Áo choàng)" },
  { key: "sheriff_western",    label: "Cảnh Sát Trưởng (Mũ cao bồi & Sao vàng)" },
  { key: "detective_trench",   label: "Thám Tử (Áo Trench nâu & Kính lúp)" },
];

const ARCHETYPE_SPECS = {
  rock_star_80s: {
    id: "rock_star_80s", bodyType: "slim", height_heads: 3.16,
    hair: { style: "shaggy_rock", color: "#DFB048", shine: true },
    outfit: {
      shirt: { color: "#C8342E", pattern: "buffalo_plaid", colors: ["#C8342E", "#1F161A"], sleeves: "long" },
      jacket: { color: "#1E1B24", lapels: true, biker: true, accent: "#C82838" },
      scarf: { color: "#D62C38", plaid: true },
      pants: { color: "#222430" }, shoes: { color: "#1C181C" },
    },
    accessories: ["rock_scarf", "rock_sunglasses"],
  },
  chef_toque: {
    id: "chef_toque", bodyType: "stocky", height_heads: 3.12,
    hair: { style: "short", color: "#5C4030" },
    outfit: {
      shirt: { color: "#F6F4EF", doubleBreasted: true, sleeves: "long" },
      pants: { color: "#3A3A42" }, shoes: { color: "#252126" },
    },
    accessories: ["chef_toque"],
  },
  victorian_banker: {
    id: "victorian_banker", bodyType: "stocky", height_heads: 3.18,
    hair: { style: "slicked_back", color: "#3A2D28" },
    outfit: {
      shirt: { color: "#F5EEE0", sleeves: "long" },
      vest: { type: "waistcoat", color: "#5C2532", buttons: "#D9B45A" },
      jacket: { color: "#4D1F2B", lapels: true },
      tie: { type: "necktie", color: "#C89A32" },
      pants: { color: "#351A22" }, shoes: { color: "#1E161A" },
    },
    accessories: ["bowler_hat", "mustache_big", "pocket_square_white"],
  },
  postal_clerk: {
    id: "postal_clerk", bodyType: "average", height_heads: 3.16,
    hair: { style: "short", color: "#403228" },
    outfit: {
      shirt: { color: "#F4F2EC", sleeves: "rolled" },
      vest: { type: "waistcoat", color: "#3D6346", buttons: "#2B3D2F" },
      tie: { type: "bow_tie", color: "#3D6346" },
      pants: { color: "#424840" }, shoes: { color: "#2A2420" },
    },
    accessories: ["green_visor_cap"],
  },
  shipowner_tophat: {
    id: "shipowner_tophat", bodyType: "stocky", height_heads: 3.20,
    hair: { style: "slicked_back", color: "#3B2620" },
    outfit: {
      shirt: { color: "#F7F2E8", sleeves: "long" },
      vest: { type: "waistcoat", color: "#684252", buttons: "#D9B45A" },
      jacket: { color: "#2B2638", lapels: true },
      tie: { type: "bow_tie", color: "#9C2F3A" },
      pants: { color: "#23202E" }, shoes: { color: "#1B161C" },
    },
    accessories: ["top_hat_burgundy", "mustache_big"],
  },
  angry_mp_glasses: {
    id: "angry_mp_glasses", bodyType: "average", height_heads: 3.18,
    hair: { style: "short_side_part", color: "#4A3122", shine: true },
    outfit: {
      shirt: { color: "#F6F4EE", sleeves: "long" },
      jacket: { color: "#2A3E59", lapels: true },
      tie: { type: "necktie", color: "#C85A2E" },
      pants: { color: "#202D40" }, shoes: { color: "#1D191E" },
    },
    accessories: ["round_glasses", "pocket_square_white"],
  },
  cartographer_vest: {
    id: "cartographer_vest", bodyType: "slim", height_heads: 3.16,
    hair: { style: "short_side_part", color: "#2E282A" },
    outfit: {
      shirt: { color: "#F3ECE0", sleeves: "rolled" },
      vest: { type: "sweater_vest", color: "#5F7842" },
      tie: { type: "necktie", color: "#7C3E2A" },
      pants: { color: "#3E3834" }, shoes: { color: "#261E1A" },
    },
    accessories: ["round_glasses", "pencil_behind_ear"],
  },
  cartographer_curly: {
    id: "cartographer_curly", bodyType: "average", height_heads: 3.12,
    hair: { style: "short_curly", color: "#7E4B2B" },
    outfit: {
      shirt: { color: "#F5EAD2", sleeves: "rolled" },
      vest: { type: "waistcoat", color: "#806645", buttons: "#3A2D1E" },
      tie: { type: "bow_tie", color: "#8C3332" },
      pants: { color: "#463D34" }, shoes: { color: "#2A1F1A" },
    },
    accessories: ["pencil_behind_ear"],
  },
  flannel_shopkeeper: {
    id: "flannel_shopkeeper", bodyType: "stocky", height_heads: 3.15,
    hair: { style: "short", color: "#553828" },
    outfit: {
      shirt: { color: "#B8302A", pattern: "buffalo_plaid", colors: ["#B8302A", "#1F1A1A"], sleeves: "rolled" },
      apron: { color: "#D6C5A2", strap: "#8A6A40" },
      pants: { color: "#323A4A", type: "jeans" }, shoes: { color: "#402B20" },
    },
    accessories: ["mustache_small"],
  },
  sailor_striped: {
    id: "sailor_striped", bodyType: "average", height_heads: 3.14,
    hair: { style: "short", color: "#423026" },
    outfit: {
      shirt: { color: "#F2EFE8", pattern: "breton_stripe", colors: ["#F2EFE8", "#2B466A"], sleeves: "rolled" },
      pants: { color: "#2B3C54" }, shoes: { color: "#221C1A" },
    },
    accessories: ["sailor_cap"],
  },
  stage_crew_hivis: {
    id: "stage_crew_hivis", bodyType: "average", height_heads: 3.16,
    hair: { style: "short", color: "#332826" },
    outfit: {
      shirt: { color: "#343740", sleeves: "rolled" },
      vest: { type: "hivis_vest", color: "#C8E032" },
      pants: { color: "#2C2E38" }, shoes: { color: "#1E1B1F" },
    },
    accessories: ["baseball_cap_green"],
  },
  press_reporter: {
    id: "press_reporter", bodyType: "slim", height_heads: 3.18,
    hair: { style: "short_side_part", color: "#3A2C26" },
    outfit: {
      shirt: { color: "#EDE6D8", sleeves: "long" },
      jacket: { color: "#6E655A", lapels: true },
      tie: { type: "necktie", color: "#8C302C" },
      pants: { color: "#423C36" }, shoes: { color: "#221B18" },
    },
    accessories: ["fedora_hat"],
  },
  judge_wig: {
    id: "judge_wig", bodyType: "stocky", height_heads: 3.20,
    hair: { style: "judge_wig", color: "#E8E4DA" },
    outfit: {
      shirt: { color: "#F7F5F0", sleeves: "long" },
      jacket: { color: "#1F1B24", lapels: true },
      tie: { type: "bow_tie", color: "#F5F2EB" },
      pants: { color: "#18151C" }, shoes: { color: "#141016" },
    },
    accessories: ["round_glasses"],
  },
  sheriff_western: {
    id: "sheriff_western", bodyType: "tall", height_heads: 3.22,
    hair: { style: "short", color: "#4D3424" },
    outfit: {
      shirt: { color: "#C8A878", sleeves: "rolled" },
      vest: { type: "waistcoat", color: "#5C3D28", buttons: "#D9B45A" },
      pants: { color: "#3C322A" }, shoes: { color: "#281C14" },
    },
    accessories: ["cowboy_hat", "mustache_small", "sheriff_star"],
  },
  detective_trench: {
    id: "detective_trench", bodyType: "tall", height_heads: 3.20,
    hair: { style: "slicked_side_part", color: "#2E2524" },
    outfit: {
      shirt: { color: "#F2ECE0", sleeves: "long" },
      jacket: { color: "#8F7452", lapels: true },
      tie: { type: "necktie", color: "#4A2A24" },
      pants: { color: "#3E342C" }, shoes: { color: "#221A16" },
    },
    accessories: ["fedora_hat", "round_glasses"],
  },
  default_story: {
    id: "default_story", bodyType: "average", height_heads: 3.17,
    hair: { style: "short_side_part", color: "#3E2C24", shine: true },
    outfit: {
      shirt: { color: "#3D6C9C", sleeves: "rolled" },
      pants: { color: "#2F313E" }, shoes: { color: "#231B1C" },
    },
    accessories: [],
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

function charHashSeed(name) {
  let h = 2166136261;
  const s = String(name || "actor");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 997;
}

function resolveRicksSpec(name, roleType = "", isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleType);
  const combo = `${k} ${r}`;

  if (ARCHETYPE_SPECS[r]) return { ...ARCHETYPE_SPECS[r], name };
  if (ARCHETYPE_SPECS[k]) return { ...ARCHETYPE_SPECS[k], name };

  if (/\b(rock|ca si|van halen|david|singer|guitar|eddie|ngoi sao|toc vang)\b/.test(combo)) return { ...ARCHETYPE_SPECS.rock_star_80s, name };
  if (/\b(dau bep|chef|cook|nha bep|hau truong bep)\b/.test(combo)) return { ...ARCHETYPE_SPECS.chef_toque, name };
  if (/\b(ngan hang|banker|chu bank|coltharp|giam doc bank)\b/.test(combo)) return { ...ARCHETYPE_SPECS.victorian_banker, name };
  if (/\b(buu dien|postal|thu thu|nhan vien buu|clerk|giao hang)\b/.test(combo)) return { ...ARCHETYPE_SPECS.postal_clerk, name };
  if (/\b(chu tau|shipowner|ty phu|mu chop|top hat|bates)\b/.test(combo)) return { ...ARCHETYPE_SPECS.shipowner_tophat, name };
  if (/\b(nghi si|plimsoll|mp|chinh tri|luat su|dai bieu)\b/.test(combo)) return { ...ARCHETYPE_SPECS.angry_mp_glasses, name };
  if (/\b(ban do|cartograph|linberg|agloe|ve ban do)\b/.test(combo)) {
    return { ...(combo.includes("xoan") || combo.includes("curly") || combo.includes("al") ? ARCHETYPE_SPECS.cartographer_curly : ARCHETYPE_SPECS.cartographer_vest), name };
  }
  if (/\b(cua hang|shopkeep|tạp hoa|flannel|caro)\b/.test(combo)) return { ...ARCHETYPE_SPECS.flannel_shopkeeper, name };
  if (/\b(thuy thu|sailor|hai quan|thuyen vien)\b/.test(combo)) return { ...ARCHETYPE_SPECS.sailor_striped, name };
  if (/\b(ky thuat|stage crew|hivis|bao tri|cong nhan)\b/.test(combo)) return { ...ARCHETYPE_SPECS.stage_crew_hivis, name };
  if (/\b(phong vien|reporter|nha bao|press|chup anh)\b/.test(combo)) return { ...ARCHETYPE_SPECS.press_reporter, name };
  if (/\b(tham phan|judge|chu toa|toa an)\b/.test(combo)) return { ...ARCHETYPE_SPECS.judge_wig, name };
  if (/\b(sheriff|cao boi|canh sat|bao ve|police)\b/.test(combo)) return { ...ARCHETYPE_SPECS.sheriff_western, name };
  if (/\b(tham tu|detective|dieu tra|co giao|giao vien)\b/.test(combo)) return { ...ARCHETYPE_SPECS.detective_trench, name };
  if (/\b(dau gau|bully|cuop|trom|trum|mafia)\b/.test(combo)) return { ...ARCHETYPE_SPECS.flannel_shopkeeper, name };
  if (/\b(bo|dad|cha)\b/.test(combo)) return { ...ARCHETYPE_SPECS.victorian_banker, name };
  if (/\b(me|mom|ba|nu|linh|lan|mai|hoa)\b/.test(combo)) {
    return {
      ...ARCHETYPE_SPECS.cartographer_vest,
      hair: { style: "bun", color: "#8A4B2A", shine: true },
      outfit: {
        shirt: { color: "#C85A3A", sleeves: "rolled" },
        vest: { type: "sweater_vest", color: "#32584A" },
        pants: { color: "#2D3044" }, shoes: { color: "#4A2C20" },
      },
      accessories: [],
      name,
    };
  }
  if (isPrimaryHero) return { ...ARCHETYPE_SPECS.angry_mp_glasses, accessories: [], name };

  // Deterministic varied palette fallback
  const pool = [
    ARCHETYPE_SPECS.cartographer_vest,
    ARCHETYPE_SPECS.postal_clerk,
    ARCHETYPE_SPECS.sailor_striped,
    ARCHETYPE_SPECS.angry_mp_glasses,
    ARCHETYPE_SPECS.stage_crew_hivis,
  ];
  return { ...pool[charHashSeed(name) % pool.length], name };
}

function shade(hex, k) {
  if (!hex || hex[0] !== "#") return hex || "#555";
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

function capsule(ctx, x1, y1, x2, y2, r) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.arc(x1, y1, r, a + Math.PI / 2, a + 1.5 * Math.PI);
  ctx.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}

function strokeFill(ctx, fill, ow, outline = RICKS_OUT) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = outline;
  ctx.lineWidth = ow * 2;
  ctx.stroke();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function roundRectPath(ctx, x, y, w, h, rTop, rBot) {
  ctx.beginPath();
  ctx.moveTo(x + rTop, y);
  ctx.lineTo(x + w - rTop, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rTop);
  ctx.lineTo(x + w, y + h - rBot);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rBot, y + h);
  ctx.lineTo(x + rBot, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rBot);
  ctx.lineTo(x, y + rTop);
  ctx.quadraticCurveTo(x, y, x + rTop, y);
  ctx.closePath();
}

export function makeRicksLayout(spec, R = R_PX) {
  const D = 2 * R;
  const hh = spec.height_heads || 3.17;
  const h = hh * D;
  const ext = 0.90 * D;
  const top = 0.85 * D;
  const W = Math.round(3.6 * D);
  const H = Math.round(top + h + ext);
  return { R, D, h, W, H, contactY: Math.round(top + h), top, ext, ppu: D / RICKS_HEAD_D };
}

function sleeveStyle(outfit) {
  const shirt = outfit.shirt || {};
  const jacket = outfit.jacket;
  if (jacket) {
    return {
      upper: jacket.color, lower: jacket.color, rolled: false,
      cuff: jacket.biker ? "#C8342E" : "#F4F4F0",
      plaid: jacket.biker ? ["#C8342E", "#1F161A"] : null,
    };
  }
  if (shirt.pattern === "buffalo_plaid") {
    const [c1, c2] = shirt.colors || ["#B8302A", "#1F1A1A"];
    return { upper: c1, lower: c1, rolled: shirt.sleeves === "rolled", plaid: [c1, c2] };
  }
  if (shirt.pattern === "breton_stripe") {
    const [c1, c2] = shirt.colors || ["#F2EFE8", "#2B466A"];
    return { upper: c1, lower: c1, rolled: shirt.sleeves === "rolled", stripe: [c1, c2] };
  }
  return {
    upper: shirt.color || "#EDE6D6",
    lower: shirt.color || "#EDE6D6",
    rolled: shirt.sleeves === "rolled",
    cuff: shirt.sleeves === "long" ? shade(shirt.color || "#EDE6D6", -0.10) : null,
  };
}

function plaidLimb(ctx, x1, y1, x2, y2, r, colors, D) {
  ctx.save();
  capsule(ctx, x1, y1, x2, y2, r);
  ctx.clip();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.translate(x1, y1);
  ctx.rotate(a);
  const len = Math.hypot(x2 - x1, y2 - y1);
  ctx.fillStyle = colors[1];
  ctx.globalAlpha = 0.55;
  const sq = 0.075 * D;
  for (let u = -sq; u < len + sq; u += sq * 2) ctx.fillRect(u, -r * 1.5, sq, r * 3);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(-sq, -r * 0.25, len + 2 * sq, r * 0.5);
  ctx.restore();
}

function stripeLimb(ctx, x1, y1, x2, y2, r, colors, D) {
  ctx.save();
  capsule(ctx, x1, y1, x2, y2, r);
  ctx.clip();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.translate(x1, y1);
  ctx.rotate(a);
  const len = Math.hypot(x2 - x1, y2 - y1);
  ctx.fillStyle = colors[1];
  const sq = 0.068 * D;
  for (let u = -sq; u < len + sq; u += sq * 2) ctx.fillRect(u, -r * 1.6, sq * 0.85, r * 3.2);
  ctx.restore();
}

function drawTorsoClothes(ctx, cx, torsoTop, T, bw, D, R, ow, outfit, accessories, facing, pantsColor) {
  const shirt = outfit.shirt || {};
  const x0 = cx - bw, x1 = cx + bw, y0 = torsoTop - 2, y1 = torsoTop + T + 4;
  ctx.fillStyle = shirt.color || (shirt.colors ? shirt.colors[0] : "#EDE6D6");
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

  if (shirt.pattern === "buffalo_plaid") {
    const [c1, c2] = shirt.colors || ["#B8302A", "#1F1A1A"];
    ctx.fillStyle = c1; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const sq = 0.105 * D;
    ctx.fillStyle = c2;
    ctx.globalAlpha = 0.50;
    for (let x = cx - sq / 2 - sq * 8; x < x1; x += sq * 2) ctx.fillRect(x, y0, sq, y1 - y0);
    for (let y = torsoTop + sq * 0.6; y < y1; y += sq * 2) ctx.fillRect(x0, y, x1 - x0, sq);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(30,20,20,0.6)"; ctx.lineWidth = ow * 0.55;
    ctx.beginPath(); ctx.moveTo(cx, torsoTop + 0.1 * D); ctx.lineTo(cx, torsoTop + T * 0.8); ctx.stroke();
  } else if (shirt.pattern === "breton_stripe") {
    const [c1, c2] = shirt.colors || ["#F2EFE8", "#2B466A"];
    ctx.fillStyle = c1; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = c2;
    const sq = 0.08 * D;
    for (let y = torsoTop + sq * 0.5; y < y1; y += sq * 2) ctx.fillRect(x0, y, x1 - x0, sq * 0.9);
  } else if (shirt.doubleBreasted) {
    ctx.fillStyle = "rgba(41,27,36,0.06)";
    ctx.fillRect(cx + bw * 0.18, y0, bw, y1 - y0);
    ctx.fillStyle = RICKS_OUT;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(cx + s * bw * 0.16, torsoTop + 0.24 * D + i * T * 0.19, ow * 0.42, 0, TAU); ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = "rgba(41,27,36,0.06)";
    ctx.fillRect(cx + bw * 0.18, y0, bw, y1 - y0);
    ctx.fillStyle = "rgba(41,27,36,0.35)";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(cx, torsoTop + 0.2 * D + i * T * 0.18, ow * 0.35, 0, TAU); ctx.fill();
    }
  }

  // Pants top / belt
  const beltY = torsoTop + T * 0.80;
  ctx.fillStyle = pantsColor; ctx.fillRect(x0, beltY, x1 - x0, y1 - beltY);
  ctx.fillStyle = "rgba(0,0,0,0.32)"; ctx.fillRect(x0, beltY, x1 - x0, ow * 0.9);
  ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.8;
  ctx.beginPath(); ctx.moveTo(x0, beltY); ctx.lineTo(x1, beltY); ctx.stroke();

  const vest = outfit.vest;
  if (vest) {
    if (vest.type === "hivis_vest") {
      ctx.fillStyle = vest.color;
      ctx.fillRect(x0, y0, cx - bw * 0.20 - x0, beltY - y0 + 0.08 * D);
      ctx.fillRect(cx + bw * 0.20, y0, x1 - (cx + bw * 0.20), beltY - y0 + 0.08 * D);
      ctx.fillRect(x0, torsoTop + T * 0.38, x1 - x0, T * 0.50);
      ctx.fillStyle = "#E8ECEF";
      ctx.fillRect(x0, torsoTop + T * 0.54, x1 - x0, T * 0.09);
      ctx.fillRect(x0, torsoTop + T * 0.72, x1 - x0, T * 0.09);
    } else {
      ctx.fillStyle = vest.color;
      const vY = torsoTop + T * (vest.type === "sweater_vest" ? 0.36 : 0.42);
      const bottom = torsoTop + T * (vest.type === "sweater_vest" ? 0.86 : 0.88);
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(cx - bw * 0.22, y0); ctx.lineTo(cx, vY); ctx.lineTo(cx + bw * 0.22, y0);
      ctx.lineTo(x1, y0); ctx.lineTo(x1, bottom);
      if (vest.type === "waistcoat") {
        ctx.lineTo(cx + 0.05 * D, bottom); ctx.lineTo(cx, bottom + 0.07 * D); ctx.lineTo(cx - 0.05 * D, bottom);
      }
      ctx.lineTo(x0, bottom); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.9; ctx.stroke();
      if (vest.type === "sweater_vest") {
        ctx.fillStyle = shade(vest.color, -0.22);
        ctx.fillRect(x0, bottom - 0.08 * D, x1 - x0, 0.08 * D);
        ctx.strokeStyle = shade(vest.color, 0.25); ctx.lineWidth = 2.4;
        const dm = 0.14 * D;
        for (let y = vY + 0.06 * D; y < bottom - 0.12 * D; y += dm) {
          for (let x = cx - bw; x < cx + bw; x += dm) {
            ctx.beginPath(); ctx.moveTo(x, y + dm / 2); ctx.lineTo(x + dm / 2, y); ctx.lineTo(x + dm, y + dm / 2); ctx.lineTo(x + dm / 2, y + dm); ctx.closePath(); ctx.stroke();
          }
        }
      } else {
        ctx.fillStyle = vest.buttons || "#2E2A1E";
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.arc(cx + 0.012 * D, vY + 0.06 * D + i * (bottom - vY - 0.1 * D) / 3.2, ow * 0.55, 0, TAU); ctx.fill();
        }
      }
    }
  }

  const jacket = outfit.jacket;
  if (jacket) {
    const vY = torsoTop + T * 0.55;
    ctx.fillStyle = jacket.color;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(cx - bw * 0.2, y0); ctx.lineTo(cx, vY); ctx.lineTo(cx + bw * 0.2, y0);
    ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); ctx.fill();
    if (jacket.lapels) {
      ctx.fillStyle = jacket.accent || shade(jacket.color, jacket.biker ? 0.14 : -0.26);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * bw * 0.2, y0);
        ctx.lineTo(cx + s * bw * 0.36, torsoTop + T * 0.20);
        ctx.lineTo(cx + s * bw * 0.22, torsoTop + T * 0.25);
        ctx.lineTo(cx + s * 0.02 * D, vY);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.6; ctx.stroke();
      }
    }
    if (jacket.biker) {
      if (jacket.accent) {
        ctx.fillStyle = jacket.accent;
        ctx.fillRect(x0, y0 + D * 0.03, x1 - x0, D * 0.075);
        ctx.fillRect(x0, torsoTop + T * 0.78, x1 - x0, D * 0.065);
        ctx.fillStyle = "#E8C65B";
        ctx.fillRect(cx - D * 0.07, torsoTop + T * 0.77, D * 0.14, D * 0.085);
      }
      ctx.strokeStyle = "#C9CFD6"; ctx.lineWidth = ow * 0.55;
      ctx.beginPath(); ctx.moveTo(cx + 0.08 * D, vY * 0.55 + torsoTop * 0.45); ctx.lineTo(cx + 0.04 * D, y1); ctx.stroke();
    }
    if (accessories.includes("sheriff_star")) {
      const sx = cx - facing * bw * 0.24, sy = torsoTop + T * 0.34, sr = 0.075 * D;
      ctx.fillStyle = "#E8C24A"; ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? sr : sr * 0.48;
        const aa = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr);
        else ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.7;
    ctx.beginPath(); ctx.moveTo(cx, vY); ctx.lineTo(cx, y1); ctx.stroke();
    if (accessories.includes("pocket_square_white")) {
      const px = cx - facing * bw * 0.30, py = torsoTop + T * 0.36;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath(); ctx.moveTo(px - 0.07 * D, py); ctx.lineTo(px - 0.03 * D, py - 0.06 * D); ctx.lineTo(px + 0.03 * D, py - 0.04 * D); ctx.lineTo(px + 0.07 * D, py); ctx.closePath();
      ctx.fill(); ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.5; ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x0, torsoTop + T * 0.9, x1 - x0, T);
  }

  const apron = outfit.apron;
  if (apron) {
    const ay = torsoTop + T * 0.22;
    ctx.fillStyle = apron.color;
    roundRectPath(ctx, cx - bw * 0.36, ay, bw * 0.72, T * 1.1, 0.06 * D, 0.02 * D);
    ctx.fill(); ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.8; ctx.stroke();
    ctx.strokeStyle = apron.strap || "#8A6A40"; ctx.lineWidth = ow * 1.05;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * bw * 0.3, ay + 0.02 * D); ctx.lineTo(cx + s * bw * 0.16, y0); ctx.stroke(); }
  }
}

function drawCollarTie(ctx, cx, D, R, ow, outfit, headCY, tieAngle, accessories) {
  const shirt = outfit.shirt || {};
  const chinY = headCY + R;
  const collarColor = shirt.pattern === "buffalo_plaid" ? (shirt.colors || ["#B8302A"])[0] : (shirt.color || "#F4F4F0");
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.02 * D, chinY - 0.03 * D);
    ctx.lineTo(cx + s * 0.17 * D, chinY - 0.045 * D);
    ctx.lineTo(cx + s * 0.09 * D, chinY + 0.08 * D);
    ctx.closePath();
    strokeFill(ctx, collarColor, ow * 0.6);
  }
  const tie = outfit.tie;
  if (tie && tie.type === "necktie") {
    ctx.save(); ctx.translate(cx, chinY); ctx.rotate(tieAngle || 0); ctx.translate(-cx, -chinY);
    ctx.beginPath();
    ctx.moveTo(cx - 0.045 * D, chinY); ctx.lineTo(cx + 0.045 * D, chinY); ctx.lineTo(cx + 0.03 * D, chinY + 0.07 * D); ctx.lineTo(cx - 0.03 * D, chinY + 0.07 * D); ctx.closePath();
    strokeFill(ctx, tie.color, ow * 0.6);
    ctx.beginPath();
    ctx.moveTo(cx - 0.03 * D, chinY + 0.07 * D); ctx.lineTo(cx + 0.03 * D, chinY + 0.07 * D); ctx.lineTo(cx + 0.065 * D, chinY + 0.42 * D); ctx.lineTo(cx, chinY + 0.5 * D); ctx.lineTo(cx - 0.065 * D, chinY + 0.42 * D); ctx.closePath();
    strokeFill(ctx, tie.color, ow * 0.7);
    ctx.restore();
  } else if (tie && tie.type === "bow_tie") {
    const y = chinY + 0.02 * D;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + s * 0.13 * D, y - 0.065 * D); ctx.lineTo(cx + s * 0.13 * D, y + 0.065 * D); ctx.closePath();
      strokeFill(ctx, tie.color, ow * 0.7);
    }
    ctx.beginPath(); ctx.arc(cx, y, 0.035 * D, 0, TAU); strokeFill(ctx, shade(tie.color, -0.15), ow * 0.6);
  }
  if (accessories.includes("rock_scarf")) {
    ctx.save(); ctx.translate(cx, chinY + 0.02 * D); ctx.rotate(tieAngle * 0.6);
    roundRectPath(ctx, -0.22 * D, -0.05 * D, 0.44 * D, 0.13 * D, 0.06 * D, 0.06 * D);
    strokeFill(ctx, "#C8342E", ow * 0.75);
    ctx.beginPath(); ctx.moveTo(0.06 * D, 0.06 * D); ctx.lineTo(0.18 * D, 0.06 * D); ctx.lineTo(0.22 * D, 0.42 * D); ctx.lineTo(0.08 * D, 0.36 * D); ctx.closePath();
    strokeFill(ctx, "#B62B26", ow * 0.7);
    ctx.strokeStyle = "#1F161A"; ctx.lineWidth = ow * 0.45;
    ctx.beginPath(); ctx.moveTo(0.09 * D, 0.18 * D); ctx.lineTo(0.19 * D, 0.18 * D); ctx.moveTo(0.10 * D, 0.28 * D); ctx.lineTo(0.21 * D, 0.28 * D); ctx.stroke();
    ctx.restore();
  }
}

function drawPencil(ctx, x, y, angle, len, ow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const w = len * 0.09;
  ctx.beginPath(); ctx.rect(-w, -len * 0.82, 2 * w, len * 0.82); strokeFill(ctx, "#E8B530", ow * 0.6);
  ctx.beginPath(); ctx.rect(-w, -len, 2 * w, len * 0.12); strokeFill(ctx, "#E59AA0", ow * 0.6);
  ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0); ctx.lineTo(0, len * 0.16); ctx.closePath(); strokeFill(ctx, "#EBCB9A", ow * 0.6);
  ctx.restore();
}

function drawHeadAndFace(ctx, o) {
  const { x, y, R, ow, spec, expr, look, facing, blink, accessories, hairAngle, mouthOpen, isSpeakingDirect } = o;
  const hair = spec.hair || {};
  const col = hair.color || "#3A2A22";
  const dark = shade(col, -0.35);
  const f = facing;

  if (accessories.includes("pencil_behind_ear")) {
    drawPencil(ctx, x - f * R * 0.86, y - R * 0.05, -f * 0.5, R * 0.95, ow);
  }
  if (hair.style === "bun") {
    ctx.beginPath(); ctx.arc(x - f * R * 0.18, y - R * 1.02, R * 0.36, 0, TAU);
    strokeFill(ctx, col, ow);
  }
  // Shaggy rock hair back curls (behind head)
  if (hair.style === "shaggy_rock") {
    ctx.save(); ctx.translate(x, y); ctx.rotate(hairAngle); ctx.translate(-x, -y);
    ctx.beginPath();
    ctx.moveTo(x - R * 1.18, y + R * 0.05);
    ctx.bezierCurveTo(x - R * 1.38, y + R * 0.55, x - R * 1.12, y + R * 1.05, x - R * 0.72, y + R * 0.98);
    ctx.lineTo(x + R * 0.72, y + R * 0.98);
    ctx.bezierCurveTo(x + R * 1.12, y + R * 1.05, x + R * 1.38, y + R * 0.55, x + R * 1.18, y + R * 0.05);
    ctx.closePath();
    strokeFill(ctx, shade(col, -0.14), ow * 0.95);
    ctx.restore();
  }
  if (hair.style === "judge_wig") {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(x + s * R * 0.98, y - R * 0.15 + i * R * 0.28, R * 0.26, 0, TAU);
        strokeFill(ctx, col, ow * 0.85);
      }
    }
  }

  // Shifted-ellipse tapered outline (top 0.75 : cheek 1.0 : chin/bottom ~1.6)
  const a = 1.0 * ow, c = 0.175 * ow, d = 0.425 * ow;
  ctx.beginPath(); ctx.ellipse(x, y + d, R + a, R + a + c, 0, 0, TAU); ctx.fillStyle = RICKS_OUT; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = RICKS_SKIN; ctx.fill();

  const g = ctx.createRadialGradient(x + f * R * 0.3, y - R * 0.3, R * 0.2, x, y, R * 1.05);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.8, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(160,110,130,0.16)");
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = g; ctx.fill();

  const hasHat = accessories.some((n) => ["bowler_hat", "top_hat_burgundy", "chef_toque", "green_visor_cap", "sailor_cap", "fedora_hat", "cowboy_hat", "baseball_cap_green"].includes(n));
  const Rh = R * 1.035;
  ctx.save(); ctx.translate(x, y); ctx.rotate(hairAngle); ctx.translate(-x, -y);
  if (hasHat && !accessories.includes("chef_toque") && !accessories.includes("green_visor_cap")) {
    // subtle hair peek under hat
    ctx.beginPath();
    ctx.arc(x, y, Rh, Math.PI * 0.96, Math.PI * 2.04);
    ctx.quadraticCurveTo(x, y - R * 0.42, x - Rh, y);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 1.2; ctx.stroke();
  } else {
    const capPath = () => {
      ctx.beginPath();
      if (hair.style === "shaggy_rock") {
        ctx.moveTo(x - Rh * 1.08, y + R * 0.25);
        ctx.lineTo(x - Rh * 1.22, y - R * 0.22);
        ctx.quadraticCurveTo(x - R * 1.05, y - R * 1.08, x - R * 0.22, y - R * 1.08);
        ctx.quadraticCurveTo(x + R * 0.45, y - R * 1.15, x + Rh * 1.08, y - R * 0.35);
        ctx.lineTo(x + Rh * 1.18, y + R * 0.22);
        ctx.quadraticCurveTo(x + R * 0.72, y - R * 0.22, x + R * 0.42, y - R * 0.46);
        ctx.lineTo(x + R * 0.16, y - R * 0.24);
        ctx.lineTo(x - R * 0.08, y - R * 0.48);
        ctx.lineTo(x - R * 0.38, y - R * 0.26);
        ctx.quadraticCurveTo(x - R * 0.78, y - R * 0.30, x - Rh * 1.08, y + R * 0.25);
      } else if (hair.style === "short_side_part" || hair.style === "slicked_side_part") {
        ctx.moveTo(x - f * Rh * 0.98, y + R * 0.04);
        ctx.bezierCurveTo(x - f * R * 0.9, y - R * 0.48, x - f * R * 0.35, y - R * 0.64, x + f * R * 0.15, y - R * 0.54);
        ctx.bezierCurveTo(x + f * R * 0.55, y - R * 0.45, x + f * R * 0.85, y - R * 0.3, x + f * Rh * 0.97, y - R * 0.12);
        ctx.arc(x, y, Rh, f > 0 ? -0.12 : Math.PI + 0.12, f > 0 ? Math.PI + 0.05 : -0.05, f > 0);
      } else if (hair.style === "slicked_back") {
        ctx.moveTo(x - Rh * 0.97, y - R * 0.18);
        ctx.bezierCurveTo(x - R * 0.7, y - R * 0.62, x + R * 0.7, y - R * 0.62, x + Rh * 0.97, y - R * 0.18);
        ctx.arc(x, y, Rh, -0.19, Math.PI + 0.19, true);
      } else if (hair.style === "short_curly") {
        ctx.moveTo(x - Rh, y - R * 0.05);
        for (let i = 0; i <= 6; i++) {
          const px = x - R * 0.9 + (1.8 * R * i) / 6;
          const py = y - R * 0.5 - Math.sin((i / 6) * Math.PI) * R * 0.08;
          ctx.quadraticCurveTo(px - R * 0.15, py + R * 0.14, px, py);
        }
        ctx.lineTo(x + Rh, y - R * 0.05);
        ctx.arc(x, y, Rh, -0.05, Math.PI + 0.05, true);
      } else if (hair.style === "judge_wig") {
        ctx.arc(x, y - R * 0.06, Rh * 1.04, Math.PI * 0.98, Math.PI * 2.02);
        ctx.quadraticCurveTo(x, y - R * 0.35, x - Rh * 1.04, y - R * 0.06);
      } else {
        ctx.moveTo(x - Rh * 0.98, y - R * 0.08);
        ctx.bezierCurveTo(x - R * 0.7, y - R * 0.5, x - R * 0.2, y - R * 0.45, x + f * R * 0.1, y - R * 0.5);
        ctx.bezierCurveTo(x + R * 0.4, y - R * 0.56, x + R * 0.8, y - R * 0.45, x + Rh * 0.98, y - R * 0.08);
        ctx.arc(x, y, Rh, -0.08, Math.PI + 0.08, true);
      }
      ctx.closePath();
    };
    capPath(); ctx.lineJoin = "round"; ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 1.6; ctx.stroke();
    ctx.fillStyle = col; ctx.fill();
    if (hair.style === "short_curly") {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < 9; i++) {
          const ang = Math.PI + 0.25 + (i / 8) * (Math.PI - 0.5);
          ctx.beginPath(); ctx.arc(x + Math.cos(ang) * Rh * 0.98, y + Math.sin(ang) * Rh * 0.98, R * 0.2, 0, TAU);
          if (pass === 0) { ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 1.4; ctx.stroke(); }
          else { ctx.fillStyle = col; ctx.fill(); }
        }
      }
      capPath(); ctx.fillStyle = col; ctx.fill();
    }
    if (hair.style === "shaggy_rock") {
      ctx.strokeStyle = dark; ctx.lineWidth = ow * 0.6;
      for (const sx of [-0.65, -0.30, 0.12, 0.48]) {
        ctx.beginPath(); ctx.moveTo(x + sx * R, y - R * 0.92); ctx.quadraticCurveTo(x + (sx + 0.12) * R, y - R * 0.62, x + sx * R, y - R * 0.36); ctx.stroke();
      }
    }
    if (hair.shine) {
      ctx.strokeStyle = "rgba(255,255,255,0.52)"; ctx.lineWidth = ow * 0.9;
      ctx.beginPath(); ctx.arc(x, y, R * 0.85, Math.PI * 1.22, Math.PI * 1.44); ctx.stroke();
    }
  }
  ctx.restore();

  // ---- FACE (exact stickman-shorts half-lidded eyes + thick lid + hair-matched brows) ----
  const fx = x + f * look.face * 0.16 * R;
  const eyeY = y + 0.03 * R;
  const sep = 0.265 * R;
  const ew = 0.39 * R, eh = 0.26 * R;
  const eyes = [fx - sep, fx + sep];
  ctx.lineCap = "round"; ctx.lineJoin = "round";

  if (expr.bags) {
    ctx.strokeStyle = "rgba(120,80,110,0.55)"; ctx.lineWidth = ow * 0.55;
    for (const ex of eyes) { ctx.beginPath(); ctx.arc(ex, eyeY + eh * 0.35, ew * 0.4, 0.35, Math.PI - 0.35); ctx.stroke(); }
  }
  const eyesMode = blink ? "blink" : (expr.eyes || "half");
  const pdx = (look.dx || 0) * f, pdy = look.dy || 0;
  for (let k = 0; k < 2; k++) {
    const ex = eyes[k];
    ctx.strokeStyle = RICKS_OUT; ctx.fillStyle = RICKS_OUT;
    if (eyesMode === "blink") {
      ctx.lineWidth = ow * 1.1;
      ctx.beginPath(); ctx.moveTo(ex - ew * 0.42, eyeY + eh * 0.12); ctx.quadraticCurveTo(ex, eyeY + eh * 0.3, ex + ew * 0.42, eyeY + eh * 0.12); ctx.stroke();
    } else if (eyesMode === "closed_arc") {
      ctx.lineWidth = ow * 1.0;
      ctx.beginPath(); ctx.arc(ex, eyeY - eh * 0.05, ew * 0.38, 0.35, Math.PI - 0.35); ctx.stroke();
    } else if (eyesMode === "happy_arc") {
      ctx.lineWidth = ow * 1.1;
      ctx.beginPath(); ctx.arc(ex, eyeY + eh * 0.32, ew * 0.38, Math.PI + 0.45, -0.45); ctx.stroke();
    } else {
      let lid = Math.max(0.14, Math.min(0.95, (expr.lid ?? 0.5) + (look.lidUp || 0)));
      const lidY = eyeY - eh * 0.5 + (1 - lid) * eh;
      const pr = 0.11 * R;
      const px = ex + pdx * 0.085 * R, py = eyeY + 0.02 * R + pdy * 0.04 * R;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(ex, eyeY, ew * 0.52, eh * 0.62, 0, 0, TAU); ctx.clip();
      ctx.beginPath(); ctx.rect(ex - ew, lidY, ew * 2, eh * 2); ctx.clip();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fillStyle = RICKS_OUT; ctx.fill();
      ctx.beginPath(); ctx.arc(px - pr * 0.35, Math.max(py - pr * 0.3, lidY + pr * 0.35), pr * 0.26, 0, TAU); ctx.fillStyle = "#FFFFFF"; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 1.15;
      ctx.beginPath();
      ctx.moveTo(ex - ew * 0.5, lidY + eh * 0.04);
      ctx.quadraticCurveTo(ex, lidY - eh * 0.06, ex + ew * 0.5, lidY + eh * 0.04);
      ctx.stroke();
    }
  }

  if (accessories.includes("round_glasses")) {
    ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.78;
    for (const ex of eyes) {
      ctx.beginPath(); ctx.arc(ex, eyeY + 0.01 * R, 0.235 * R, 0, TAU);
      ctx.fillStyle = "rgba(220,235,245,0.22)"; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = ow * 0.42;
      ctx.beginPath(); ctx.arc(ex, eyeY + 0.01 * R, 0.17 * R, Math.PI * 1.15, Math.PI * 1.4); ctx.stroke();
      ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.78;
    }
    ctx.beginPath(); ctx.moveTo(eyes[0] + 0.235 * R, eyeY - 0.02 * R); ctx.quadraticCurveTo(fx, eyeY - 0.07 * R, eyes[1] - 0.235 * R, eyeY - 0.02 * R); ctx.stroke();
  }

  // 1980s rock-star shades (come off automatically when angry / surprised / swiping bowl!)
  if (accessories.includes("rock_sunglasses") && !o.sunglassesOff && o.exprKey !== "angry" && o.exprKey !== "surprised") {
    ctx.save();
    for (const ex of eyes) {
      roundRectPath(ctx, ex - 0.235 * R, eyeY - 0.15 * R, 0.47 * R, 0.30 * R, 0.08 * R, 0.08 * R);
      ctx.fillStyle = "#191521"; ctx.fill();
      ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.85; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.52)"; ctx.lineWidth = ow * 0.45;
      ctx.beginPath(); ctx.moveTo(ex - 0.13 * R, eyeY - 0.08 * R); ctx.lineTo(ex + 0.03 * R, eyeY + 0.08 * R); ctx.stroke();
    }
    ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.85;
    ctx.beginPath(); ctx.moveTo(fx - 0.04 * R, eyeY - 0.06 * R); ctx.lineTo(fx + 0.04 * R, eyeY - 0.06 * R); ctx.stroke();
    ctx.restore();
  }

  // Hair-matched brows
  const [inner, outer] = expr.brow || [0, 0];
  ctx.strokeStyle = shade(col, -0.45);
  ctx.lineWidth = ow * 1.25;
  for (let k = 0; k < 2; k++) {
    const ex = eyes[k];
    const side = k === 0 ? -1 : 1;
    const asym = (expr.browAsym || 0) * (side === f ? 1 : 0);
    const by = eyeY - 0.3 * R - (accessories.includes("round_glasses") ? 0.05 * R : 0);
    const xin = ex - side * 0.13 * R, xout = ex + side * 0.15 * R;
    const yin = by - (inner + asym) * R, yout = by - (outer + asym) * R;
    ctx.beginPath(); ctx.moveTo(xin, yin); ctx.quadraticCurveTo((xin + xout) / 2, Math.min(yin, yout) - 0.025 * R, xout, yout); ctx.stroke();
  }

  // Mouth — STRICT NARRATOR NO-MOUTH-FLAP (mouthOpen only activates on direct character dialogue!)
  const mx = x + f * look.face * 0.19 * R, my = y + 0.48 * R;
  const mw = 0.3 * R;
  ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 1.05; ctx.fillStyle = RICKS_OUT;
  if (isSpeakingDirect && mouthOpen > 0.18) {
    const oh = 0.06 * R + mouthOpen * 0.14 * R;
    const owm = 0.18 * R + mouthOpen * 0.08 * R;
    ctx.beginPath();
    ctx.ellipse(mx, my + 0.03 * R, owm, oh, 0, 0, TAU);
    ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(mx - owm, my - oh, owm * 2, oh * 0.42);
    ctx.fillStyle = "#D9606A"; ctx.beginPath(); ctx.ellipse(mx, my + oh * 0.72, owm * 0.55, oh * 0.42, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.lineWidth = ow * 0.75; ctx.stroke();
  } else switch (expr.mouth) {
    case "smirk":
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.55, my + 0.01 * R); ctx.quadraticCurveTo(mx + f * mw * 0.1, my + 0.05 * R, mx + f * mw * 0.6, my - 0.07 * R); ctx.stroke(); break;
    case "smirk_big":
      ctx.beginPath(); ctx.moveTo(mx - f * mw * 0.6, my - 0.01 * R); ctx.quadraticCurveTo(mx + f * mw * 0.1, my + 0.09 * R, mx + f * mw * 0.75, my - 0.1 * R); ctx.stroke(); break;
    case "tight":
      ctx.lineWidth = ow * 1.2; ctx.beginPath(); ctx.moveTo(mx - mw * 0.45, my); ctx.lineTo(mx + mw * 0.45, my); ctx.stroke(); break;
    case "flat_slant":
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.4, my - 0.01 * R); ctx.lineTo(mx + mw * 0.4, my + 0.03 * R); ctx.stroke(); break;
    case "wavy":
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.5, my + 0.02 * R);
      ctx.quadraticCurveTo(mx - mw * 0.25, my - 0.04 * R, mx, my + 0.02 * R);
      ctx.quadraticCurveTo(mx + mw * 0.25, my + 0.07 * R, mx + mw * 0.5, my); ctx.stroke(); break;
    case "small_o":
      ctx.beginPath(); ctx.ellipse(mx, my + 0.02 * R, 0.07 * R, 0.09 * R, 0, 0, TAU); ctx.fill(); break;
    case "smile":
      ctx.beginPath(); ctx.arc(mx, my - 0.12 * R, mw * 0.65, 0.45, Math.PI - 0.45); ctx.stroke(); break;
    case "grin":
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.7, my - 0.04 * R); ctx.quadraticCurveTo(mx, my + 0.05 * R, mx + mw * 0.7, my - 0.06 * R); ctx.quadraticCurveTo(mx, my + 0.24 * R, mx - mw * 0.7, my - 0.04 * R); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(mx - mw, my - 0.1 * R, mw * 2, 0.1 * R); ctx.restore();
      ctx.lineWidth = ow * 0.8; ctx.stroke(); break;
    case "open_smile":
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.65, my - 0.05 * R); ctx.quadraticCurveTo(mx, my - 0.01 * R, mx + mw * 0.65, my - 0.05 * R); ctx.quadraticCurveTo(mx + mw * 0.55, my + 0.26 * R, mx, my + 0.26 * R); ctx.quadraticCurveTo(mx - mw * 0.55, my + 0.26 * R, mx - mw * 0.65, my - 0.05 * R); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.beginPath(); ctx.ellipse(mx, my + 0.24 * R, mw * 0.35, 0.09 * R, 0, 0, TAU); ctx.fillStyle = "#D9606A"; ctx.fill(); ctx.restore(); break;
    case "open_frown":
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.6, my + 0.12 * R); ctx.quadraticCurveTo(mx, my - 0.12 * R, mx + mw * 0.6, my + 0.12 * R); ctx.quadraticCurveTo(mx, my + 0.05 * R, mx - mw * 0.6, my + 0.12 * R); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(mx - mw, my - 0.12 * R, mw * 2, 0.085 * R); ctx.restore();
      ctx.lineWidth = ow * 0.8; ctx.stroke(); break;
    default:
      ctx.beginPath(); ctx.moveTo(mx - mw * 0.38, my + 0.01 * R); ctx.quadraticCurveTo(mx, my + 0.025 * R, mx + mw * 0.38, my); ctx.stroke();
  }

  // Mustaches
  if (accessories.includes("mustache_big")) {
    ctx.fillStyle = col; ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.65;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mx, my - 0.12 * R);
      ctx.bezierCurveTo(mx + s * 0.22 * R, my - 0.22 * R, mx + s * 0.42 * R, my + 0.08 * R, mx + s * 0.48 * R, my - 0.08 * R);
      ctx.bezierCurveTo(mx + s * 0.38 * R, my + 0.16 * R, mx + s * 0.16 * R, my + 0.04 * R, mx, my - 0.03 * R);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (accessories.includes("mustache_small")) {
    ctx.strokeStyle = col; ctx.lineWidth = ow * 1.1;
    ctx.beginPath(); ctx.moveTo(mx - 0.22 * R, my - 0.06 * R); ctx.quadraticCurveTo(mx, my - 0.16 * R, mx + 0.22 * R, my - 0.06 * R); ctx.stroke();
  }

  // Crimson 4-arc anger vein (💢)
  if (expr.vein) {
    const vx = x - f * R * 0.55, vy = y - R * 0.55;
    ctx.strokeStyle = "#C3262E"; ctx.lineWidth = ow * 0.72;
    for (const [a1, b1, sa] of [[-1, -1, 0], [1, -1, Math.PI * 0.5], [1, 1, Math.PI], [-1, 1, Math.PI * 1.5]]) {
      ctx.beginPath(); ctx.arc(vx + a1 * 0.075 * R, vy + b1 * 0.075 * R, 0.055 * R, sa, sa + Math.PI * 0.5); ctx.stroke();
    }
  }

  // Hats (drawn crisp over top of head)
  if (accessories.includes("chef_toque")) {
    ctx.fillStyle = "#FAF8F3"; ctx.strokeStyle = RICKS_OUT; ctx.lineWidth = ow * 0.9;
    for (const [px, py, pr] of [[-0.58, -1.08, 0.42], [0, -1.26, 0.48], [0.58, -1.08, 0.42]]) {
      ctx.beginPath(); ctx.arc(x + px * R, y + py * R, pr * R, 0, TAU); ctx.fill(); ctx.stroke();
    }
    roundRectPath(ctx, x - R * 0.86, y - R * 0.96, R * 1.72, R * 0.48, R * 0.08, R * 0.08);
    strokeFill(ctx, "#F3F0E8", ow * 0.9);
  } else if (accessories.includes("top_hat_burgundy")) {
    roundRectPath(ctx, x - R * 0.72, y - R * 1.62, R * 1.44, R * 1.02, R * 0.08, R * 0.04);
    strokeFill(ctx, "#4A222C", ow * 0.95);
    ctx.fillStyle = "#7D2C3A"; ctx.fillRect(x - R * 0.70, y - R * 0.82, R * 1.40, R * 0.16);
    ctx.beginPath(); ctx.ellipse(x, y - R * 0.58, R * 1.18, R * 0.16, 0, 0, TAU);
    strokeFill(ctx, "#3A1922", ow * 0.95);
  } else if (accessories.includes("bowler_hat")) {
    ctx.beginPath(); ctx.arc(x, y - R * 0.52, R * 0.84, Math.PI, TAU); ctx.closePath();
    strokeFill(ctx, "#2B2226", ow * 0.95);
    ctx.beginPath(); ctx.ellipse(x, y - R * 0.50, R * 1.14, R * 0.14, 0, 0, TAU);
    strokeFill(ctx, "#231B1E", ow * 0.95);
  } else if (accessories.includes("green_visor_cap")) {
    ctx.beginPath(); ctx.moveTo(x - R * 0.95, y - R * 0.36); ctx.bezierCurveTo(x - R * 0.85, y - R * 0.98, x + R * 0.85, y - R * 0.98, x + R * 0.95, y - R * 0.36); ctx.closePath();
    strokeFill(ctx, "#F3F2EC", ow * 0.85);
    ctx.beginPath(); ctx.moveTo(x - R * 1.05, y - R * 0.42); ctx.quadraticCurveTo(x, y - R * 0.22, x + R * 1.24, y - R * 0.38); ctx.quadraticCurveTo(x, y - R * 0.52, x - R * 1.05, y - R * 0.42); ctx.closePath();
    strokeFill(ctx, "#2E7D54", ow * 0.9);
  } else if (accessories.includes("sailor_cap")) {
    ctx.beginPath(); ctx.ellipse(x, y - R * 0.72, R * 0.96, R * 0.32, 0, 0, TAU); strokeFill(ctx, "#F5F3EE", ow * 0.9);
    roundRectPath(ctx, x - R * 0.72, y - R * 0.74, R * 1.44, R * 0.26, R * 0.05, R * 0.05); strokeFill(ctx, "#2A3E5C", ow * 0.8);
  } else if (accessories.includes("fedora_hat")) {
    roundRectPath(ctx, x - R * 0.76, y - R * 1.26, R * 1.52, R * 0.70, R * 0.22, R * 0.05); strokeFill(ctx, "#4A4038", ow * 0.9);
    ctx.fillStyle = "#291B24"; ctx.fillRect(x - R * 0.74, y - R * 0.72, R * 1.48, R * 0.14);
    ctx.beginPath(); ctx.ellipse(x, y - R * 0.54, R * 1.22, R * 0.15, 0, 0, TAU); strokeFill(ctx, "#3E342D", ow * 0.9);
  } else if (accessories.includes("cowboy_hat")) {
    ctx.beginPath(); ctx.moveTo(x - R * 0.70, y - R * 0.56); ctx.bezierCurveTo(x - R * 0.68, y - R * 1.28, x - R * 0.12, y - R * 1.28, x, y - R * 1.12); ctx.bezierCurveTo(x + R * 0.12, y - R * 1.28, x + R * 0.68, y - R * 1.28, x + R * 0.70, y - R * 0.56); ctx.closePath();
    strokeFill(ctx, "#7A5232", ow * 0.9);
    ctx.beginPath(); ctx.moveTo(x - R * 1.38, y - R * 0.68); ctx.quadraticCurveTo(x, y - R * 0.34, x + R * 1.38, y - R * 0.68); ctx.quadraticCurveTo(x, y - R * 0.54, x - R * 1.38, y - R * 0.68); ctx.closePath();
    strokeFill(ctx, "#664328", ow * 0.9);
  } else if (accessories.includes("baseball_cap_green")) {
    ctx.beginPath(); ctx.moveTo(x - R * 1.04, y - R * 0.22); ctx.bezierCurveTo(x - R * 1.05, y - R * 1.24, x + R * 1.05, y - R * 1.24, x + R * 1.04, y - R * 0.22); ctx.closePath();
    strokeFill(ctx, "#3E6B45", ow * 0.9);
    ctx.beginPath(); ctx.moveTo(x + f * R * 0.2, y - R * 0.33); ctx.quadraticCurveTo(x + f * R * 1.1, y - R * 0.42, x + f * R * 1.44, y - R * 0.24); ctx.quadraticCurveTo(x + f * R * 1.08, y - R * 0.12, x + f * R * 0.2, y - R * 0.2); ctx.closePath();
    strokeFill(ctx, "#305436", ow * 0.9);
  }
}

export function computeRicksMotion(poseKey, seed, opts = {}) {
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
  const mix2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const pulse = (x, at, d = 0.36) => Math.sin(Math.PI * clamp01((x - at) / d)) ** 2;

  const t = opts.t || 0;
  const u = clamp01(opts.u || 0);
  const phase = (seed * 0.173) % TAU;
  const air = Math.sin(3.8 * t + phase);
  const mode = opts.motionMode || poseKey || "idle";

  const m = {
    front: null,
    back: null,
    lean: 0.013 * air,
    roll: 0.028 * Math.sin(3.0 * t + phase),
    drop: 0,
    breath: 0.012 * air,
    tie: 0.055 * air,
    hair: 0.012 * Math.sin(3.8 * t + phase - 0.6),
    swing: 0,
    gaze: opts.lookX || 0,
    gazeY: opts.lookY || 0,
    pencilAngle: 0,
    sunglassesOff: Boolean(opts.sunglassesOff),
    overridePose: null,
  };

  if (mode === "talk" || (opts.isSpeakingDirect && (mode === "idle" || mode === "default"))) {
    const enter = smooth(u / 0.18);
    const exit = 1 - smooth((u - 0.84) / 0.16);
    const env = enter * exit;
    const syll = 0.5 + 0.5 * Math.sin(t * 7.2 + phase);
    m.front = mix2([0.18, 0.78], [0.42 + syll * 0.06, 0.48 - syll * 0.04], env);
    m.back = [0.16, 0.78];
    m.lean += 0.025 * env;
  } else if (mode === "pick_candy") {
    const cyc = (t * 0.92 + (seed % 7) * 0.13) % 1;
    const dip = smooth(cyc / 0.30) * (1 - smooth((cyc - 0.38) / 0.18));
    const lift = smooth((cyc - 0.36) / 0.24) * (1 - smooth((cyc - 0.72) / 0.22));
    let F = [0.24, 0.64];
    F = mix2(F, [0.20, 0.54], dip);
    F = mix2(F, [0.46, 0.48], lift);
    m.front = F;
    m.back = [0.19, 0.72];
    m.lean += 0.06 + 0.04 * dip;
    m.drop = 0.025 * dip;
    m.gazeY = 0.62;
    m.gaze = 0.15 + 0.32 * lift;
  } else if (mode === "peer_bowl") {
    const look = smooth(u / 0.36);
    m.front = mix2([0.22, 0.72], [0.30, 0.60], look);
    m.back = [0.18, 0.72];
    m.lean += 0.04 + 0.11 * look;
    m.drop = 0.03 * look;
    m.gaze = 0.22;
    m.gazeY = 0.72 * look + 0.24 * (1 - look);
  } else if (mode === "swipe_bowl") {
    const wind = smooth(u / 0.16);
    const sweep = smooth((u - 0.14) / 0.28);
    const settle = smooth((u - 0.46) / 0.32);
    let F = [0.28, 0.60];
    F = mix2(F, [-0.10, 0.48], wind);
    F = mix2(F, [0.92, 0.34], sweep);
    F = mix2(F, [0.76, 0.30], settle);
    m.front = F;
    m.back = mix2([0.20, 0.68], [0.26, 0.48], sweep);
    m.lean += -0.06 * wind + 0.22 * sweep - 0.06 * settle;
    m.gaze = 0.55;
    m.gazeY = 0.52;
    m.sunglassesOff = true;
  } else if (mode === "write_map") {
    const osc = Math.sin(t * 9.5 + phase);
    m.front = [0.32 + 0.035 * osc, 0.48 + 0.025 * Math.cos(t * 7.2 + phase)];
    m.back = [0.18, 0.74];
    m.lean += 0.10;
    m.gazeY = 0.58;
    m.pencilAngle = 0.12 * osc;
  } else if (mode === "inspect_map") {
    const pan = Math.sin(t * 2.1 + phase);
    m.front = [0.54 + 0.08 * pan, 0.42 + 0.04 * Math.cos(t * 1.7 + phase)];
    m.back = [0.17, 0.76];
    m.lean += 0.11;
    m.gazeY = 0.60;
  } else if (mode === "weigh_parcel") {
    const tap = pulse(u, 0.25, 0.35);
    m.front = mix2([0.26, 0.68], [0.44, 0.48], tap);
    m.back = [0.18, 0.74];
    m.lean += 0.07 + 0.04 * tap;
    m.gazeY = 0.54;
  } else if (mode === "startle_pulse") {
    const p = pulse(u, 0.06, 0.38);
    m.front = mix2([0.17, 0.80], [0.38, 0.46], p);
    m.back = mix2([0.15, 0.80], [0.32, 0.50], p);
    m.lean -= 0.08 * p;
    m.overridePose = "idle";
  } else if (mode === "hold_letter") {
    m.front = [0.27 + 0.02 * Math.sin(t * 2.5 + phase), 0.54 + 0.015 * Math.cos(t * 2.0 + phase)];
    m.back = [0.15, 0.80];
    m.gazeY = 0.24;
  } else if (mode === "walk" || mode === "run") {
    m.swing = Math.cos(((t * (mode === "run" ? 3.8 : 2.3) + seed * 0.1) % 4) * Math.PI) * 0.45;
  }
  return m;
}

export function drawRicksCharacter(ctx, L, spec, state = {}) {
  const R = L.R, D = L.D, ow = 0.083 * R;
  ctx.clearRect(0, 0, L.W, L.H);

  const facing = state.facing === -1 ? -1 : 1;
  const exprKey = RICKS_EXPRESSIONS[state.emotion] ? state.emotion : (EMO_MAP[state.emotion] || "neutral");
  const expr = RICKS_EXPRESSIONS[exprKey] || RICKS_EXPRESSIONS.neutral;
  const rawPoseKey = RICKS_POSES[state.pose] ? state.pose : "default";
  const seated = rawPoseKey === "sit" || rawPoseKey === "sit_floor";
  const body = RICKS_BODY[spec.bodyType] || RICKS_BODY.average;
  const outfit = spec.outfit || {};
  const accessories = spec.accessories || [];

  const t = state.t || 0;
  const u = Math.max(0, Math.min(1, state.u || 0));
  const seed = state.seed || 0;
  const m = computeRicksMotion(rawPoseKey, seed, {
    t, u,
    motionMode: state.motionMode || rawPoseKey,
    isSpeakingDirect: Boolean(state.isSpeakingDirect),
    lookX: state.lookX || 0,
    lookY: state.lookY || 0,
    sunglassesOff: Boolean(state.sunglassesOff),
  });
  const poseKey = m.overridePose && RICKS_POSES[m.overridePose] ? m.overridePose : rawPoseKey;
  const pose = RICKS_POSES[poseKey];
  const isWalking = poseKey === "walk" || poseKey === "run";
  const walkQ = isWalking ? ((t * (poseKey === "run" ? 3.8 : 2.3) + seed * 0.1) % 4) : 0;
  const breathD = m.breath;
  const leanRad = ((pose.tilt || 0) * 0.55 + m.lean + (isWalking ? (poseKey === "run" ? 0.12 : 0.06) : 0)) * facing;
  const headRoll = ((pose.headTilt || 0) + m.roll) * facing;
  const hairAngle = m.hair;
  const tieAngle = m.tie + (isWalking ? Math.cos(walkQ * Math.PI) * 0.25 : 0);

  const cx = L.W / 2;
  const T = (L.h - 0.88 * D) * body.torsoShare;
  const Lg = (L.h - 0.88 * D) - T;
  const tw = body.tw * D;
  const bw = tw * body.bottomBulge;
  const ground = L.contactY;
  const hipDrop = seated ? Lg - 0.04 * D : m.drop * D;
  const bobD = isWalking ? Math.abs(Math.sin(walkQ * Math.PI)) * 0.045 : 0;
  const torsoBottom = ground - Lg + hipDrop - bobD * D;
  const torsoTop = torsoBottom - T + breathD * D;
  const headCY = torsoTop - 0.88 * D + R + (pose.headDrop || 0) * D;
  const headCX = cx;

  const pantsColor = (outfit.pants && outfit.pants.color) || "#4A4038";
  const shoeColor = (outfit.shoes && outfit.shoes.color) || "#2A1E18";
  const legW = 0.075 * D;
  const hipX = 0.19 * tw;
  const footLen = 0.21 * D, footH = 0.085 * D;

  ctx.save();
  // ---- LEGS (planted-foot walkSteps stride) ----
  if (isWalking && !seated) {
    const stride = (poseKey === "run" ? 0.36 : 0.24) * D;
    for (let idx = 0; idx < 2; idx++) {
      const s = idx === 0 ? -1 : 1;
      const phase = walkQ * Math.PI * 0.5 + idx * Math.PI;
      const dx = Math.sin(phase) * stride;
      const lift = Math.max(0, Math.cos(phase)) * (poseKey === "run" ? 0.16 : 0.10) * D;
      const x0 = cx + s * hipX, y0 = torsoBottom - 0.06 * D;
      const x1 = cx + s * hipX * 1.05 + dx, y1 = ground - lift - footH * 0.9;
      const kx = (x0 + x1) * 0.5 + facing * (0.015 + lift / D * 0.65) * D;
      const ky = (y0 + y1) * 0.5;
      capsule(ctx, x0, y0, kx, ky, legW); strokeFill(ctx, pantsColor, ow * 0.9);
      capsule(ctx, kx, ky, x1, y1, legW); strokeFill(ctx, pantsColor, ow * 0.9);
      ctx.beginPath(); ctx.ellipse(x1 + facing * 0.06 * D, y1 + 0.35 * footH, footLen / 2, footH * 0.6, (lift / D) * 0.5 * facing, 0, TAU);
      strokeFill(ctx, shoeColor, ow * 0.85);
    }
  } else if (!seated) {
    for (const s of [-1, 1]) {
      const x0 = cx + s * hipX, x1 = cx + s * hipX * 1.05;
      capsule(ctx, x0, torsoBottom - 0.06 * D, x1, ground - footH * 0.9, legW);
      strokeFill(ctx, pantsColor, ow * 0.9);
    }
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(cx + s * hipX * 1.05 + facing * 0.06 * D, ground - footH * 0.55, footLen / 2, footH * 0.6, 0, 0, TAU);
      strokeFill(ctx, shoeColor, ow * 0.85);
    }
  } else {
    const hipY = torsoBottom - 0.06 * D;
    const thigh = Math.min(0.42 * D, Lg * 0.55);
    const shin = Lg * 0.62;
    for (const s of [-1, 1]) {
      const x0 = cx + s * hipX * 0.6;
      const kx = x0 + facing * thigh, ky = hipY + 0.03 * D;
      capsule(ctx, x0, hipY, kx, ky, legW); strokeFill(ctx, pantsColor, ow * 0.9);
      capsule(ctx, kx, ky, kx + facing * 0.02 * D, ky + shin, legW); strokeFill(ctx, pantsColor, ow * 0.9);
      ctx.beginPath(); ctx.ellipse(kx + facing * 0.08 * D, ky + shin + footH * 0.2, footLen / 2, footH * 0.6, 0, 0, TAU);
      strokeFill(ctx, shoeColor, ow * 0.85);
    }
  }

  // Lean from hips (soles stay planted!)
  ctx.translate(cx, torsoBottom);
  ctx.rotate(leanRad);
  ctx.translate(-cx, -torsoBottom);

  // ---- TORSO (shifted-bottom heavier outline!) ----
  const torsoPath = () => {
    const x = cx - tw / 2, y = torsoTop;
    const rT = tw * 0.42, rB = bw * 0.30;
    ctx.beginPath();
    ctx.moveTo(x + rT, y); ctx.lineTo(x + tw - rT, y);
    ctx.quadraticCurveTo(x + tw, y, x + tw + (bw - tw) * 0.1, y + rT);
    ctx.quadraticCurveTo(cx + bw / 2 + (bw - tw) * 0.1, y + T * 0.6, cx + bw / 2, y + T - rB);
    ctx.quadraticCurveTo(cx + bw / 2, y + T, cx + bw / 2 - rB, y + T);
    ctx.lineTo(cx - bw / 2 + rB, y + T);
    ctx.quadraticCurveTo(cx - bw / 2, y + T, cx - bw / 2, y + T - rB);
    ctx.quadraticCurveTo(cx - bw / 2 - (bw - tw) * 0.1, y + T * 0.6, x - (bw - tw) * 0.1, y + rT);
    ctx.quadraticCurveTo(x, y, x + rT, y);
    ctx.closePath();
  };
  ctx.save(); ctx.translate(0, ow * 0.55); torsoPath();
  ctx.lineWidth = ow * 2.1; ctx.strokeStyle = RICKS_OUT; ctx.lineJoin = "round"; ctx.stroke();
  ctx.fillStyle = RICKS_OUT; ctx.fill(); ctx.restore();
  torsoPath(); ctx.lineWidth = ow * 2; ctx.strokeStyle = RICKS_OUT; ctx.stroke();

  ctx.save(); torsoPath(); ctx.clip();
  drawTorsoClothes(ctx, cx, torsoTop, T, bw, D, R, ow, outfit, accessories, facing, pantsColor);
  ctx.restore();

  // ---- ARMS: AUTHENTIC GRAVITY-DOWNWARD ELBOW IK (draw.js:377) + L001 CLEARANCE ----
  const shoulderY = torsoTop + 0.17 * D;
  const shoulderX = tw / 2 - 0.07 * D;
  const sleeve = sleeveStyle(outfit);
  const swing = isWalking ? Math.cos(walkQ * Math.PI) * 0.35 : m.swing;
  const hands = {};
  const rigProbe = { headCX, headCY, R, poseKey, handOverHead: Boolean(pose.handOverHead), front: null, back: null };
  const arms = [
    { side: facing, target: m.front || pose.front, isFront: true },
    { side: -facing, target: m.back || pose.back, isFront: false },
  ];
  for (const arm of arms) {
    const sx = cx + arm.side * shoulderX, sy = shoulderY;
    let [tx, ty] = arm.target;
    if (isWalking) { tx += 0.22 * swing * (arm.isFront ? 1 : -1); ty -= 0.10 * Math.abs(swing); }
    if (poseKey === "wave_hand" && arm.isFront) { tx = Math.max(0.54, tx) + Math.sin(t * 9.0) * 0.10; }
    let hx = sx + arm.side * tx * D, hy = sy + ty * D;
    // L001 strict non-face-touching head clearance
    if (!pose.handOverHead && hy < headCY + R + 0.08 * D && Math.abs(hx - headCX) < R + 0.14 * D) {
      hx = headCX + arm.side * (R + 0.18 * D);
    }
    const a = 0.40 * D, b = 0.40 * D;
    const dx = hx - sx, dy = hy - sy;
    const dm = Math.min(Math.hypot(dx, dy) || 1, a + b - 1);
    const ang = Math.atan2(dy, dx);
    const cosA = Math.max(-1, Math.min(1, (a * a + dm * dm - b * b) / (2 * a * dm)));
    const c1 = ang + Math.acos(cosA), c2 = ang - Math.acos(cosA);
    const e1 = [sx + a * Math.cos(c1), sy + a * Math.sin(c1)];
    const e2 = [sx + a * Math.cos(c2), sy + a * Math.sin(c2)];
    // Exact stickman-shorts gravity-downward elbow rule (NO horizontal crab-claw arms `───┐`!)
    // For downward-hanging or outward hands, pick the LOWER-on-canvas elbow (larger Y).
    const el = (tx >= -0.02)
      ? (arm.side > 0 ? e1 : e2)
      : (e1[1] >= e2[1] ? e1 : e2);
    const hand = [sx + dm * Math.cos(ang), sy + dm * Math.sin(ang)];
    rigProbe[arm.isFront ? "front" : "back"] = { sx, sy, ex: el[0], ey: el[1], hx: hand[0], hy: hand[1] };
    const armW = 0.054 * D;
    capsule(ctx, sx, sy, el[0], el[1], armW); strokeFill(ctx, sleeve.upper, ow * 0.9);
    if (sleeve.plaid) plaidLimb(ctx, sx, sy, el[0], el[1], armW, sleeve.plaid, D);
    if (sleeve.stripe) stripeLimb(ctx, sx, sy, el[0], el[1], armW, sleeve.stripe, D);
    capsule(ctx, el[0], el[1], hand[0], hand[1], sleeve.rolled ? armW * 0.82 : armW);
    strokeFill(ctx, sleeve.rolled ? RICKS_SKIN : sleeve.lower, ow * 0.9);
    if (sleeve.plaid && !sleeve.rolled) plaidLimb(ctx, el[0], el[1], hand[0], hand[1], armW, sleeve.plaid, D);
    if (sleeve.stripe && !sleeve.rolled) stripeLimb(ctx, el[0], el[1], hand[0], hand[1], armW, sleeve.stripe, D);
    if (sleeve.rolled) {
      capsule(ctx, el[0], el[1], el[0] + (hand[0] - el[0]) * 0.18, el[1] + (hand[1] - el[1]) * 0.18, armW * 1.12);
      strokeFill(ctx, sleeve.upper, ow * 0.8);
    } else if (sleeve.cuff) {
      const ux = (hand[0] - el[0]) / b, uy = (hand[1] - el[1]) / b;
      capsule(ctx, hand[0] - ux * 0.1 * D, hand[1] - uy * 0.1 * D, hand[0] - ux * 0.06 * D, hand[1] - uy * 0.06 * D, armW * 1.02);
      strokeFill(ctx, sleeve.cuff, ow * 0.7);
    }
    hands[arm.isFront ? "front" : "back"] = { x: hand[0], y: hand[1], side: arm.side, el };
  }

  // Hand props
  const fh = hands.front;
  if (pose.prop === "letter") {
    ctx.save(); ctx.translate(fh.x + fh.side * 0.06 * D, fh.y - 0.16 * D); ctx.rotate(fh.side * 0.12);
    roundRectPath(ctx, -0.17 * D, -0.22 * D, 0.34 * D, 0.42 * D, 0.015 * D, 0.015 * D);
    strokeFill(ctx, "#F7F1E1", ow * 0.8);
    ctx.strokeStyle = "rgba(41,27,36,0.55)"; ctx.lineWidth = ow * 0.45;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-0.12 * D, -0.13 * D + i * 0.07 * D); ctx.lineTo((i === 4 ? 0.02 : 0.12) * D, -0.13 * D + i * 0.07 * D); ctx.stroke();
    }
    ctx.restore();
  } else if (pose.prop === "pencil") {
    drawPencil(ctx, fh.x + fh.side * 0.02 * D, fh.y - 0.02 * D, fh.side * (0.45 + m.pencilAngle), 0.42 * D, ow);
  } else if (pose.prop === "magnifier") {
    ctx.save(); ctx.translate(fh.x + fh.side * 0.18 * D, fh.y - 0.10 * D);
    capsule(ctx, -fh.side * 0.14 * D, 0.14 * D, 0, 0, 0.028 * D); strokeFill(ctx, "#5A3824", ow * 0.65);
    ctx.beginPath(); ctx.arc(0, 0, 0.16 * D, 0, TAU); ctx.fillStyle = "rgba(210,238,252,0.55)"; ctx.fill();
    ctx.strokeStyle = "#C9A14A"; ctx.lineWidth = ow * 1.1; ctx.stroke();
    ctx.restore();
  } else if (pose.prop === "camera") {
    ctx.save(); ctx.translate(fh.x + fh.side * 0.08 * D, fh.y - 0.02 * D);
    roundRectPath(ctx, -0.18 * D, -0.12 * D, 0.36 * D, 0.24 * D, 0.03 * D, 0.03 * D); strokeFill(ctx, "#2E2B32", ow * 0.7);
    ctx.beginPath(); ctx.arc(0, 0, 0.08 * D, 0, TAU); strokeFill(ctx, "#A8C6DC", ow * 0.6);
    ctx.restore();
  } else if (pose.prop === "briefcase") {
    const bw2 = 0.48 * D, bh = 0.34 * D;
    roundRectPath(ctx, fh.x - bw2 / 2 + fh.side * 0.05 * D, fh.y + 0.07 * D, bw2, bh, 0.05 * D, 0.05 * D);
    strokeFill(ctx, "#6B4226", ow);
  }

  const drawHand = (h, finger) => {
    if (finger) {
      capsule(ctx, h.x, h.y, h.x + h.side * 0.13 * D, h.y - 0.01 * D, 0.028 * D);
      strokeFill(ctx, RICKS_SKIN, ow * 0.75);
    }
    ctx.beginPath(); ctx.arc(h.x, h.y, 0.068 * D, 0, TAU);
    strokeFill(ctx, RICKS_SKIN, ow * 0.85);
  };
  for (const arm of arms) {
    if (pose.handOverHead && arm.isFront) continue;
    drawHand(hands[arm.isFront ? "front" : "back"], pose.finger === (arm.isFront ? "front" : "back"));
  }

  // ---- HEAD ----
  ctx.save();
  if (headRoll) {
    ctx.translate(headCX, headCY + R); ctx.rotate(headRoll); ctx.translate(-headCX, -(headCY + R));
  }
  const look = { dx: m.gaze || 0, dy: m.gazeY || 0, face: 0.32, lidUp: Math.max(0, -(m.gazeY || 0)) * 0.22 };
  drawHeadAndFace(ctx, {
    x: headCX, y: headCY, R, ow, spec, expr, exprKey, look, facing,
    blink: !!state.blink, accessories, hairAngle,
    mouthOpen: state.mouthOpen || 0, isSpeakingDirect: !!state.isSpeakingDirect,
    sunglassesOff: m.sunglassesOff,
  });
  ctx.restore();

  drawCollarTie(ctx, cx, D, R, ow, outfit, headCY, tieAngle, accessories);

  if (pose.handOverHead) {
    const h = hands.front;
    capsule(ctx, h.el[0], h.el[1], h.x, h.y, 0.054 * D);
    strokeFill(ctx, sleeve.rolled ? RICKS_SKIN : sleeve.lower, ow * 0.9);
    drawHand(h, false);
  }
  ctx.restore();
  return rigProbe;
}

let SHARED_RICKS_AO = null;
function getRicksContactAO() {
  if (SHARED_RICKS_AO) return SHARED_RICKS_AO;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    g.addColorStop(t, `rgba(26,16,22,${Math.exp(-4.2 * t * t) * (1 - t)})`);
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  SHARED_RICKS_AO = tex;
  return tex;
}

function isRareBlink(seed, t) {
  const mean = 12 + (seed % 80) * 0.1; // 12–20s deterministic interval
  const cycle = Math.floor(t / mean);
  const off = ((Math.sin((seed + cycle * 17.3) * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const blinkAt = cycle * mean + (0.25 + off * 0.55) * mean;
  return t >= blinkAt && t < blinkAt + (2 / 30); // exact 2 frames @ 30fps
}

export function renderRicksSpriteDataUrl(name, roleType = "", isPrimaryHero = false, pose = "idle", emotion = "neutral") {
  const spec = resolveRicksSpec(name, roleType, isPrimaryHero);
  const L = makeRicksLayout(spec, 96);
  const c = document.createElement("canvas");
  c.width = L.W; c.height = L.H;
  drawRicksCharacter(c.getContext("2d"), L, spec, {
    pose, emotion, facing: 1, t: 0, u: 0.5, seed: charHashSeed(name), isSpeakingDirect: false,
  });
  return c.toDataURL("image/png");
}

export function createRicksCharacter3D(name, roleType = "", isPrimaryHero = false) {
  const spec = resolveRicksSpec(name, roleType, isPrimaryHero);
  const L = makeRicksLayout(spec, R_PX);
  const seed = charHashSeed(name);

  const root = new THREE.Group();
  root.name = "ricks:" + name;
  const body = new THREE.Group();
  const pelvis = new THREE.Group();
  const torso = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  body.add(pelvis, headGroup);
  pelvis.add(torso);
  root.add(body);

  const bDef = RICKS_BODY[spec.bodyType] || RICKS_BODY.average;
  const wBody = bDef.tw * bDef.bottomBulge * RICKS_HEAD_D;
  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(wBody * 1.9, wBody * 0.85),
    new THREE.MeshBasicMaterial({ map: getRicksContactAO(), color: "#1A1016", transparent: true, opacity: 0.44, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.018;
  contactAO.userData.noDepthFX = true;
  root.add(contactAO);

  const canvas = document.createElement("canvas");
  canvas.width = L.W; canvas.height = L.H;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;

  const w = L.W / L.ppu, h = L.H / L.ppu;
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2 - (L.H - L.contactY) / L.ppu, 0);

  const puppetMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(1 - RICKS_EMISSIVE_SHARE, 1 - RICKS_EMISSIVE_SHARE, 1 - RICKS_EMISSIVE_SHARE),
    emissive: new THREE.Color(RICKS_EMISSIVE_SHARE, RICKS_EMISSIVE_SHARE, RICKS_EMISSIVE_SHARE),
    emissiveMap: tex,
    map: tex,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
  });
  const tiltUniforms = { uTiltOn: { value: 0 }, uUpright: { value: new THREE.Matrix4() } };
  puppetMat.customProgramCacheKey = () => "ricks-billboard-tilt-v5";
  puppetMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, tiltUniforms);
    sh.vertexShader = "uniform float uTiltOn;\nuniform mat4 uUpright;\n" + sh.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
  if (uTiltOn > 0.5) {
    vec4 upClip = projectionMatrix * viewMatrix * uUpright * vec4(transformed, 1.0);
    gl_Position.z = upClip.z / max(0.0001, upClip.w) * gl_Position.w;
  }`
    );
  };
  const puppetMesh = new THREE.Mesh(geo, puppetMat);
  puppetMesh.rotation.order = "YXZ";
  puppetMesh.castShadow = true;
  puppetMesh.receiveShadow = false;
  puppetMesh.renderOrder = 2;
  puppetMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.45,
  });
  const _yawOnly = new THREE.Matrix4();
  let _curTilt = 0;
  puppetMesh.onBeforeRender = () => {
    tiltUniforms.uTiltOn.value = _curTilt > 1e-4 ? 1.0 : 0.0;
    if (tiltUniforms.uTiltOn.value > 0.5) {
      _yawOnly.makeRotationY(puppetMesh.rotation.y).setPosition(puppetMesh.position);
      tiltUniforms.uUpright.value.multiplyMatrices(body.matrixWorld, _yawOnly);
    }
  };
  body.add(puppetMesh);

  drawRicksCharacter(ctx, L, spec, { pose: "idle", emotion: "neutral", facing: 1, t: 0, u: 0, seed });
  tex.needsUpdate = true;

  const ch = {
    name,
    isToi3D: true,
    isRicks25D: true,
    seed,
    st: { archetype: spec.id, isChild: false, height: 1.0 },
    spec,
    root,
    body,
    pelvis,
    torso,
    headGroup,
    puppetMesh,
    puppetCanvas: canvas,
    puppetCtx: ctx,
    puppetTex: tex,
    contactAO,
    visualStyle: "ricks_25d",
    curFacing: 1,
    lastDrawKey: "",
    lastRigProbe: null,
    lastPoseOpts: { pose: "idle", motionMode: "", emotion: "neutral", mouthOpen: 0, isSpeakingDirect: false, blink: false, t: 0, u: 0, frozen: false, lookX: 0, lookY: 0, sunglassesOff: false },
    setVisualStyle() { ch.visualStyle = "ricks_25d"; },
    setStasisAura({ frozen = false }) { ch.lastPoseOpts.frozen = Boolean(frozen); },
    updateViewForCamera(camera) {
      if (!camera) return;
      const wp = new THREE.Vector3();
      root.getWorldPosition(wp);
      const dx = camera.position.x - wp.x;
      const dz = camera.position.z - wp.z;
      const dy = camera.position.y - (wp.y + 0.90);
      const camAzimuth = Math.atan2(dx, dz);
      puppetMesh.rotation.y = camAzimuth - root.rotation.y;

      const elev = Math.atan2(dy, Math.max(0.01, Math.hypot(dx, dz)));
      const tStart = 35 * Math.PI / 180, tFull = 75 * Math.PI / 180;
      const tu = Math.max(0, Math.min(1, (elev - tStart) / (tFull - tStart)));
      _curTilt = (45 * Math.PI / 180) * tu * tu * (3 - 2 * tu);
      puppetMesh.rotation.x = _curTilt > 1e-4 ? -_curTilt : 0;
      contactAO.rotation.z = -(camAzimuth - root.rotation.y);

      const relYaw = ((root.rotation.y - camAzimuth + Math.PI) % TAU + TAU) % TAU - Math.PI;
      ch.curFacing = relYaw >= -0.05 ? 1 : -1;
      ch._redrawIfNeeded();
    },
    _redrawIfNeeded() {
      const o = ch.lastPoseOpts;
      const tQ = Math.floor((o.t || 0) * 15);
      const uQ = Math.floor((o.u || 0) * 20);
      const mQ = o.isSpeakingDirect ? Math.round((o.mouthOpen || 0) * 6) : 0;
      const key = `${ch.curFacing}|${o.pose}|${o.motionMode || ""}|${o.emotion}|${mQ}|${o.isSpeakingDirect ? 1 : 0}|${o.blink ? 1 : 0}|${Math.round((o.lookX || 0) * 3)}|${Math.round((o.lookY || 0) * 3)}|${o.sunglassesOff ? 1 : 0}|${tQ}|${uQ}`;
      if (key === ch.lastDrawKey) return;
      ch.lastDrawKey = key;
      ch.lastRigProbe = drawRicksCharacter(ctx, L, spec, {
        pose: o.pose || "idle",
        motionMode: o.motionMode || o.pose || "idle",
        emotion: o.emotion || "neutral",
        facing: ch.curFacing,
        mouthOpen: o.isSpeakingDirect ? (o.mouthOpen || 0) : 0,
        isSpeakingDirect: Boolean(o.isSpeakingDirect),
        blink: Boolean(o.blink),
        lookX: o.lookX || 0,
        lookY: o.lookY || 0,
        sunglassesOff: Boolean(o.sunglassesOff),
        t: o.t || 0,
        u: o.u || 0,
        seed,
      });
      tex.needsUpdate = true;
    },
  };
  return ch;
}

export function computeRicksPoseState(c, opts = {}) {
  const t = opts.t || 0;
  const emo = opts.emotion || "neutral";
  const closed = emo === "cuoi" || emo === "haha" || emo === "happy" || emo === "proud" || emo === "ngu" || emo === "asleep";
  return {
    pose: opts.pose || "idle",
    motionMode: opts.motionMode || opts.pose || "idle",
    u: opts.u || 0,
    t,
    emotion: emo,
    mouthOpen: opts.isSpeakingDirect ? (opts.mouthOpen || 0) : 0,
    isSpeakingDirect: Boolean(opts.isSpeakingDirect),
    blink: !closed && !opts.frozen && isRareBlink(c.seed, t),
    frozen: Boolean(opts.frozen),
    lookX: opts.lookX || 0,
    lookY: opts.lookY || 0,
    sunglassesOff: Boolean(opts.sunglassesOff),
  };
}

export function applyRicksPoseState(c, st, opts = {}) {
  const pose = opts.pose || st.pose || "idle";
  const isSit = pose === "sit" || pose === "sit_floor";
  c.headGroup.position.set(0, isSit ? 1.18 : 1.48, 0);
  c.lastPoseOpts = {
    pose,
    motionMode: opts.motionMode || st.motionMode || pose,
    emotion: opts.emotion || st.emotion || "neutral",
    mouthOpen: (opts.isSpeakingDirect || st.isSpeakingDirect) ? (opts.mouthOpen ?? st.mouthOpen ?? 0) : 0,
    isSpeakingDirect: Boolean(opts.isSpeakingDirect ?? st.isSpeakingDirect),
    blink: Boolean(st.blink),
    t: opts.t ?? st.t ?? 0,
    u: opts.u ?? st.u ?? 0,
    frozen: Boolean(opts.frozen || st.frozen),
    lookX: opts.lookX ?? st.lookX ?? 0,
    lookY: opts.lookY ?? st.lookY ?? 0,
    sunglassesOff: Boolean(opts.sunglassesOff ?? st.sunglassesOff),
  };
  c._redrawIfNeeded();
}

export function applyRicksBlendedPose(c, _sA, sB, _blend, opts = {}) {
  applyRicksPoseState(c, sB, opts);
}
