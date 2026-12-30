// Module 1 — TOI Big-Head 2.5D/3D Vector Turnaround Puppet Engine (v4.0.0)
// Distilled from Ảnh 1 + Ảnh 2 + Ảnh 6 + youtube-machine (nguoi.js/phim.js/roi-giay.js) + hoat-hinh-2.5d-blender (make_chars.py):
//  - TRUE Big-Head Chibi Proportions:
//      * Adults: headW ≈ 1.48x torsoW, ~1:2.45 heads tall (rx=148, ry=140; bald hoodie egg rx=152, ry=158)
//      * Toddlers/Babies: ~1:1.65 heads tall (pear-cheeked giant head, compact romper, splayed bare/bootie feet on floor!)
//  - Low-set Chibi Facial Rig: eyes in lower half leaving ~58% forehead dome, tucked mouth, 2D gaze (lookX, lookY),
//    asymmetric eyelids (mo/moP), pupil shrink (co), tears (le), sweat drop (moHoi), eyelash flicks & phoneme mouthWidth!
//  - 16 continuous blendable expressions (FACE_STATE_TABLE + blendFaceParams)
//  - 14 TOI Character Archetypes including hero_muscle (Ảnh 1 exact hair/tank/muscles), blue_hoodie_bald (Ảnh 2 left),
//    mom_cardigan + composite cradled baby (Ảnh 2 right), toddler_cookie, toddler_pigtails, kid_overalls, teacher_glasses (Ảnh 6!)
//  - 3 pure-code rendering styles:
//      * stickman_25d    — crisp #241B4B Deep Plum-Indigo vector + warm room-matched cel shading
//      * paper_cut_25d   — tactile die-cut cream paper border (#F6EEDD) + brass joint rivets (roi-giay.js)
//      * clay_stopmo_25d — 12fps stop-motion quantization + warm sculpted clay sheen (dat-set-studio.js)
//  - Exported renderToiSpriteDataUrl() for 1-click Blender 2.5D Scene Pack export!
import * as THREE from "three";
import { clamp01, lerp, smoothstep, snappyOvershoot, anticipationCurve, charHashSeed, computeIdleLayer } from "./toi_animation.js";

export const TOI_OUTLINE_HEX = 0x231955;
export const TOI_OUTLINE_CSS = "#231955";
const HERO_INK = "#1b1947";

// 17 rich continuous facial states (modeled on youtube-machine phim.js MT + make_chars.py + Ảnh 1 sleepy baby)
export const FACE_STATE_TABLE = {
  binh_thuong: { mo: 0.90, moP: 1.0, brows: "neutral", browY: 0.0, browTilt: 0.0, mouth: "smile", co: 1.0, blush: 0.28, le: 0.0, moHoi: 0.0, eyes: "normal" },
  ngu:         { mo: 0.04, moP: 1.0, brows: "neutral", browY: -0.22, browTilt: -0.18, mouth: "flat", co: 1.0, blush: 0.42, le: 0.0, moHoi: 0.0, eyes: "closed" },
  cuoi:        { mo: 0.96, moP: 1.0, brows: "raised",  browY: -0.22, browTilt: -0.12, mouth: "smile_wide", co: 1.0, blush: 0.44, le: 0.0, moHoi: 0.0, eyes: "happy" },
  haha:        { mo: 0.04, moP: 1.0, brows: "raised",  browY: -0.45, browTilt: -0.15, mouth: "laugh_open", co: 1.0, blush: 0.56, le: 0.0, moHoi: 0.0, eyes: "happy" },
  nua:         { mo: 0.72, moP: 0.86, brows: "smug",   browY: -0.1, browTilt: 0.15, mouth: "smirk", co: 0.96, blush: 0.24, le: 0.0, moHoi: 0.0, eyes: "normal" },
  khinh:       { mo: 0.48, moP: 0.72, brows: "smug",   browY: -0.15, browTilt: 0.25, mouth: "smirk", co: 0.90, blush: 0.12, le: 0.0, moHoi: 0.0, eyes: "half_lid" },
  lanh:        { mo: 0.46, moP: 1.0, brows: "angry",   browY: 0.15, browTilt: 0.32, mouth: "flat", co: 0.90, blush: 0.06, le: 0.0, moHoi: 0.0, eyes: "half_lid" },
  lo:          { mo: 0.50, moP: 1.0, brows: "worried", browY: -0.1, browTilt: -0.45, mouth: "flat", co: 0.95, blush: 0.22, le: 0.0, moHoi: 0.0, eyes: "half_lid" },
  buon:        { mo: 0.58, moP: 1.0, brows: "worried", browY: -0.15, browTilt: -0.75, mouth: "sad", co: 0.98, blush: 0.28, le: 0.32, moHoi: 0.0, eyes: "normal" },
  khoc:        { mo: 0.72, moP: 1.0, brows: "worried", browY: -0.25, browTilt: -0.85, mouth: "sad_open", co: 1.02, blush: 0.46, le: 1.0, moHoi: 0.0, eyes: "crying" },
  gian:        { mo: 0.68, moP: 1.0, brows: "angry",   browY: 0.30, browTilt: 0.85, mouth: "sad_grit", co: 0.88, blush: 0.16, le: 0.0, moHoi: 0.0, eyes: "squint" },
  ngac_nhien:  { mo: 1.05, moP: 1.0, brows: "raised_one", browY: -0.55, browTilt: -0.1, mouth: "o_shock", co: 0.86, blush: 0.34, le: 0.0, moHoi: 0.0, eyes: "wide" },
  soc:         { mo: 1.12, moP: 1.0, brows: "raised",  browY: -0.75, browTilt: -0.2, mouth: "o_shock", co: 0.68, blush: 0.14, le: 0.0, moHoi: 0.55, eyes: "wide" },
  hoang:       { mo: 1.14, moP: 1.0, brows: "worried", browY: -0.60, browTilt: -0.70, mouth: "shout", co: 0.64, blush: 0.16, le: 0.20, moHoi: 0.95, eyes: "wide" },
  het:         { mo: 1.06, moP: 1.0, brows: "angry",   browY: -0.35, browTilt: 0.65, mouth: "shout", co: 0.82, blush: 0.32, le: 0.0, moHoi: 0.15, eyes: "wide" },
  ngai:        { mo: 0.68, moP: 1.0, brows: "worried", browY: -0.15, browTilt: -0.35, mouth: "wavy_smile", co: 0.96, blush: 0.68, le: 0.0, moHoi: 0.45, eyes: "normal" },
  nghi:        { mo: 0.72, moP: 0.92, brows: "raised_one", browY: -0.25, browTilt: -0.2, mouth: "flat", co: 0.94, blush: 0.20, le: 0.0, moHoi: 0.0, eyes: "normal" },
};

function blendFaceParams(a, b, k) {
  const t = clamp01(k);
  const pa = FACE_STATE_TABLE[a] || FACE_STATE_TABLE.binh_thuong;
  const pb = FACE_STATE_TABLE[b] || FACE_STATE_TABLE.binh_thuong;
  if (t >= 0.99 || a === b) return pb;
  if (t <= 0.01) return pa;
  return {
    mo: lerp(pa.mo, pb.mo, t),
    moP: lerp(pa.moP, pb.moP, t),
    browY: lerp(pa.browY, pb.browY, t),
    browTilt: lerp(pa.browTilt, pb.browTilt, t),
    co: lerp(pa.co, pb.co, t),
    blush: lerp(pa.blush, pb.blush, t),
    le: lerp(pa.le, pb.le, t),
    moHoi: lerp(pa.moHoi, pb.moHoi, t),
    brows: t < 0.5 ? pa.brows : pb.brows,
    mouth: t < 0.5 ? pa.mouth : pb.mouth,
    eyes: t < 0.5 ? pa.eyes : pb.eyes,
  };
}

const CANVAS_W = 1024;
const CANVAS_H = 1280;
const GROUND_Y = 1185;
const CENTER_X = 512;
const INK = TOI_OUTLINE_CSS;
const OUTER_INK = 5.4;
const INNER_INK = 3.0;
const PAPER_CREAM = "#f6eedd";

const SIDE_ARCHETYPE_RE = /\b(cho|cun|dog|puppy|meo|cat|vit|duck|xe do|xe xanh|xe dua|red car|blue car|thuy quai|quai vat bien|kraken|thuyen|tau nho|boat|ao vang|toc xoan|curly|dau gau|bully|dau troc|bald|hoodie|ao khoac xanh|ban nu|tai nghe|headphone|me|ba|mom|mother|grandma|co giao|thay giao|thay|chu nhiem|the duc|cao thu|vo thuat|vo dich|hoc sinh moi|chuyen truong|long|giao vien|teacher|bo|cha|dad|cuop|trom|trum|mafia|giam doc|ceo|tong tai|vest|hai tac|cuop bien|pirate|thuy thu|sailor|bac si|khoa hoc|doctor|canh sat|bao ve|police|em be|toddler|baby|be|be gai|be trai|be leo|be na|be bo|cau be yem|ao yem|overalls|chi|co|braid|toc tet|rock|ca si|van halen|david|singer|guitar|eddie|ngoi sao|dau bep|chef|cook|nha bep|ngan hang|banker|coltharp|buu dien|postal|thu thu|clerk|chu tau|shipowner|ty phu|mu chop|top hat|bates|nghi si|plimsoll|chinh tri|luat su|dai bieu|ban do|cartograph|linberg|agloe|cua hang|shopkeep|tap hoa|flannel|caro|ky thuat|stage crew|hivis|bao tri|cong nhan|phong vien|reporter|nha bao|press|tham phan|judge|chu toa|toa an|sheriff|cao boi|tham tu|detective|dieu tra)\b/;
const HERO_EXPLICIT_RE = /\b(narutoi|nhan vat chinh|main hero|main|co bap|toc vang gai|ao ba lo|spiky|muscle|muscular)\b/;
const HERO_NAME_KEYS = new Set(["bi", "nam", "minh", "hero", "main", "narutoi"]);

function stripKey(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function wrapPi(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function solveIK2D(ax, ay, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - ax;
  const dy = ty - ay;
  const maxD = Math.max(0.001, l1 + l2 - 0.5);
  const minD = Math.max(0.001, Math.abs(l1 - l2) + 0.5);
  const rawD = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(minD, Math.min(maxD, rawD));
  const ex = ax + (dx / rawD) * d;
  const ey = ay + (dy / rawD) * d;
  const baseAng = Math.atan2(dy, dx);
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const jAng = baseAng + bendDir * Math.acos(cosA);
  return { jx: ax + Math.cos(jAng) * l1, jy: ay + Math.sin(jAng) * l1, ex, ey };
}

export const TOI_ARCHETYPE_LABELS = [
  { key: "", label: "Tự động theo kịch bản" },
  { key: "nhan vat chinh", label: "NaruTOI Hero Cơ Bắp (Ảnh 2 — Tóc vàng 3 kim cương)" },
  { key: "dau troc, ao hoodie xanh", label: "Hoodie Xanh Đầu Trọc (Ảnh 1)" },
  { key: "em be", label: "Bé Bo Tóc Xoắn Áo Cam (Ảnh 1)" },
  { key: "me", label: "Mẹ Áo Len Cam (Ảnh 2/6)" },
  { key: "em be an banh", label: "Bé Léo Ăn Bánh Yếm Xanh (Ảnh 6)" },
  { key: "be gai toc hai chum", label: "Bé Gái Tóc Hai Chùm Tím (Ảnh 6)" },
  { key: "cau be ao yem", label: "Cậu Bé Áo Yếm Tai To (Ảnh 6)" },
  { key: "chi toc tet", label: "Chị Tóc Tết Cam Váy Xanh (Ảnh 6)" },
  { key: "co giao", label: "Cô Giáo Kính Tròn Vest" },
  { key: "thay giao", label: "Thầy Giáo Thể Dục (Còi & Kính)" },
  { key: "cao thu chuyen truong", label: "Long — Cao Thủ Võ Thuật Chuyển Trường" },
  { key: "ao vang toc xoan", label: "Bạn Áo Vàng Tóc Xoăn" },
  { key: "dau gau", label: "Đầu Gấu Áo Đỏ Sọc" },
  { key: "ban nu", label: "Bạn Nữ Mũ Len" },
  { key: "bo", label: "Bố Áo Xanh Than" },
  { key: "trum vest", label: "Trùm / CEO Vest Đen" },
  // Unified Story Shorts historical & narrative cast rendered in TOI Big-Head Cel-Shaded quality!
  { key: "rock_star_80s", label: "Rock Star 80s (Tóc vàng xoăn, Áo da & Khăn đỏ)" },
  { key: "chef_toque", label: "Đầu Bếp Hậu Trường (Mũ Toque & Áo bếp trắng)" },
  { key: "victorian_banker", label: "Chủ Ngân Hàng Cổ (Mũ quả dưa & Vest nâu đỏ)" },
  { key: "postal_clerk", label: "Nhân Viên Bưu Điện (Mũ lưỡi trai xanh lá)" },
  { key: "shipowner_tophat", label: "Chủ Tàu Thủy (Mũ chóp cao & Ria mép)" },
  { key: "angry_mp_glasses", label: "Nghị Sĩ Plimsoll (Kính tròn & Vest xanh than)" },
  { key: "cartographer_vest", label: "Nhà Bản Đồ (Kính tròn, Gilet xanh rêu & Bút chì)" },
  { key: "cartographer_curly", label: "Thợ Vẽ Bản Đồ (Tóc xoăn nâu, Nơ đỏ & Bút chì)" },
  { key: "flannel_shopkeeper", label: "Chủ Cửa Hàng (Áo caro đỏ đen Buffalo Plaid)" },
  { key: "sailor_striped", label: "Thủy Thủ (Áo sọc xanh trắng & Mũ hải quân)" },
  { key: "stage_crew_hivis", label: "Kỹ Thuật Sân Khấu (Áo phản quang Hi-Vis)" },
  { key: "press_reporter", label: "Phóng Viên (Mũ Fedora & Máy ảnh Flash)" },
  { key: "judge_wig", label: "Thẩm Phán / Chủ Tọa (Tóc giả trắng & Áo choàng)" },
  { key: "sheriff_western", label: "Cảnh Sát Trưởng (Mũ cao bồi & Sao vàng)" },
  { key: "detective_trench", label: "Thám Tử (Áo Trench nâu & Kính lúp)" },
];

export function renderRicksSpriteDataUrl(name, roleType = "", isPrimaryHero = false, poseName = "idle", emotion = "binh_thuong") {
  return renderToiSpriteDataUrl(name, roleType, isPrimaryHero, poseName, emotion, "lamp_cozy", "stickman_25d");
}

function resolveToiOutfit(name, roleType = "", isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleType);
  const combo = `${k} ${r}`;

  // Exact unified Story Shorts historical/narrative archetypes (rendered in crisp TOI Big-Head Cel-Shaded quality!)
  const STORY_OUTFITS = {
    rock_star_80s: {
      archetype: "rock_star_80s", hairStyle: "shaggy_rock",
      hair: "#e5b548", hairShade: "#b88224", hairHi: "#fff099",
      shirt: "#c8342e", shirtShade: "#8f1e1a", shirtHi: "#e0504a", shirtTrim: "#d62c38",
      jacket: "#1e1b24", jacketShade: "#121017", jacketAccent: "#c82838", scarf: "#d62c38",
      pants: "#222430", pantsShade: "#14161f", shoe: "#1c181c", shoeAcc: "#475569",
      sunglasses: "rock", headScale: 1.0, height: 1.0, isChild: false, muscular: false, noBlush: true,
    },
    chef_toque: {
      archetype: "chef_toque", hairStyle: "short_dark", hat: "chef_toque",
      hair: "#5c4030", hairShade: "#3d281c", hairHi: "#805a44",
      shirt: "#f6f4ef", shirtShade: "#d9d4cb", shirtHi: "#ffffff", shirtTrim: "#9ca3af",
      doubleBreasted: true,
      pants: "#3a3a42", pantsShade: "#26262c", shoe: "#252126", shoeAcc: "#4b5563",
      headScale: 1.0, height: 0.99, isChild: false, muscular: false,
    },
    victorian_banker: {
      archetype: "victorian_banker", hairStyle: "short_dark", hat: "bowler_hat", mustache: "big",
      hair: "#3a2d28", hairShade: "#241b18", hairHi: "#59463e",
      shirt: "#4d1f2b", shirtShade: "#33131b", shirtHi: "#6e2e3e", shirtInner: "#f5eee0", shirtTrim: "#c89a32",
      suit: true, vestColor: "#5c2532", buttonColor: "#d9b45a",
      pants: "#351a22", pantsShade: "#210f15", shoe: "#1e161a", shoeAcc: "#524149",
      headScale: 1.0, height: 1.01, isChild: false, muscular: false, noBlush: true,
    },
    postal_clerk: {
      archetype: "postal_clerk", hairStyle: "short_dark", hat: "green_visor_cap",
      hair: "#403228", hairShade: "#281e17", hairHi: "#665040",
      shirt: "#f4f2ec", shirtShade: "#d8d3c8", shirtHi: "#ffffff", shirtTrim: "#3d6346",
      vestColor: "#3d6346", bowTie: "#3d6346",
      pants: "#424840", pantsShade: "#2c302a", shoe: "#2a2420", shoeAcc: "#52473e",
      headScale: 1.0, height: 1.0, isChild: false, muscular: false,
    },
    shipowner_tophat: {
      archetype: "shipowner_tophat", hairStyle: "short_dark", hat: "top_hat_burgundy", mustache: "big",
      hair: "#3b2620", hairShade: "#241612", hairHi: "#614138",
      shirt: "#2b2638", shirtShade: "#1c1826", shirtHi: "#443d57", shirtInner: "#f7f2e8", shirtTrim: "#9c2f3a",
      suit: true, vestColor: "#684252", bowTie: "#9c2f3a", buttonColor: "#d9b45a",
      pants: "#23202e", pantsShade: "#15131c", shoe: "#1b161c", shoeAcc: "#473c4a",
      headScale: 1.0, height: 1.03, isChild: false, muscular: false, noBlush: true,
    },
    angry_mp_glasses: {
      archetype: "angry_mp_glasses", hairStyle: "short_dark", glasses: true, glassesColor: "#241b4b",
      hair: "#4a3122", hairShade: "#2e1d13", hairHi: "#704d37",
      shirt: "#2a3e59", shirtShade: "#1b293d", shirtHi: "#3f5a7d", shirtInner: "#f6f4ee", shirtTrim: "#c85a2e",
      suit: true,
      pants: "#202d40", pantsShade: "#131b26", shoe: "#1d191e", shoeAcc: "#4b5563",
      headScale: 1.0, height: 1.02, isChild: false, muscular: false, noBlush: true,
    },
    cartographer_vest: {
      archetype: "cartographer_vest", hairStyle: "short_dark", glasses: true, glassesColor: "#241b4b", earPencil: true,
      hair: "#2e282a", hairShade: "#1a1618", hairHi: "#50464a",
      shirt: "#f3ece0", shirtShade: "#d4cbbd", shirtHi: "#ffffff", shirtTrim: "#7c3e2a",
      vestColor: "#5f7842", tieColor: "#7c3e2a",
      pants: "#3e3834", pantsShade: "#292421", shoe: "#261e1a", shoeAcc: "#4d3e37",
      headScale: 1.0, height: 1.0, isChild: false, muscular: false,
    },
    cartographer_curly: {
      archetype: "cartographer_curly", hairStyle: "curly_afro", earPencil: true,
      hair: "#7e4b2b", hairShade: "#54301a", hairHi: "#a86b44",
      shirt: "#f5ead2", shirtShade: "#d6c8ac", shirtHi: "#fff7e8", shirtTrim: "#8c3332",
      vestColor: "#806645", bowTie: "#8c3332", buttonColor: "#3a2d1e",
      pants: "#463d34", pantsShade: "#2e2822", shoe: "#2a1f1a", shoeAcc: "#4f3b32",
      headScale: 1.0, height: 0.99, isChild: false, muscular: false,
    },
    flannel_shopkeeper: {
      archetype: "flannel_shopkeeper", hairStyle: "short_dark", mustache: "small",
      hair: "#553828", hairShade: "#362217", hairHi: "#7a533d",
      shirt: "#b8302a", shirtShade: "#821f1b", shirtHi: "#d44b44", plaid: true, apron: "#d6c5a2",
      pants: "#323a4a", pantsShade: "#202530", shoe: "#402b20", shoeAcc: "#694837",
      headScale: 1.0, height: 1.0, isChild: false, muscular: false,
    },
    sailor_striped: {
      archetype: "sailor_striped", hairStyle: "short_dark", hat: "sailor_cap",
      hair: "#423026", hairShade: "#291c15", hairHi: "#664c3d",
      shirt: "#f2efe8", shirtShade: "#d1cdc4", shirtHi: "#ffffff", shirtStripe: "#2b466a", shirtTrim: "#2b466a",
      pants: "#2b3c54", pantsShade: "#1b2636", shoe: "#221c1a", shoeAcc: "#475569",
      headScale: 1.0, height: 1.0, isChild: false, muscular: false,
    },
    stage_crew_hivis: {
      archetype: "stage_crew_hivis", hairStyle: "short_dark", hat: "green_visor_cap",
      hair: "#332826", hairShade: "#1e1716", hairHi: "#544340",
      shirt: "#343740", shirtShade: "#22242b", shirtHi: "#4f5461", shirtTrim: "#f8fafc",
      hivis: "#c8e032",
      pants: "#2c2e38", pantsShade: "#1b1c24", shoe: "#1e1b1f", shoeAcc: "#4b5563",
      headScale: 1.0, height: 1.0, isChild: false, muscular: false,
    },
    press_reporter: {
      archetype: "press_reporter", hairStyle: "short_dark", hat: "fedora_hat",
      hair: "#3a2c26", hairShade: "#241a16", hairHi: "#5c473e",
      shirt: "#6e655a", shirtShade: "#4f4840", shirtHi: "#8f8578", shirtInner: "#ede6d8", shirtTrim: "#8c302c",
      suit: true,
      pants: "#423c36", pantsShade: "#2b2723", shoe: "#221b18", shoeAcc: "#4a3e38",
      headScale: 1.0, height: 1.01, isChild: false, muscular: false,
    },
    judge_wig: {
      archetype: "judge_wig", hairStyle: "judge_wig", glasses: true, glassesColor: "#241b4b",
      hair: "#e8e4da", hairShade: "#c4beb0", hairHi: "#ffffff",
      shirt: "#1f1b24", shirtShade: "#121017", shirtHi: "#352f3d", shirtInner: "#f7f5f0", shirtTrim: "#f5f2eb",
      suit: true, bowTie: "#f5f2eb",
      pants: "#18151c", pantsShade: "#0e0c12", shoe: "#141016", shoeAcc: "#3f3845",
      headScale: 1.0, height: 1.03, isChild: false, muscular: false, noBlush: true,
    },
    sheriff_western: {
      archetype: "sheriff_western", hairStyle: "short_dark", hat: "cowboy_hat", mustache: "small",
      hair: "#4d3424", hairShade: "#302015", hairHi: "#734f38",
      shirt: "#c8a878", shirtShade: "#9e8156", shirtHi: "#dfc399", shirtTrim: "#d9b45a",
      vestColor: "#5c3d28", sheriffStar: true,
      pants: "#3c322a", pantsShade: "#261f1a", shoe: "#281c14", shoeAcc: "#4f3829",
      headScale: 1.0, height: 1.03, isChild: false, muscular: false, noBlush: true,
    },
    detective_trench: {
      archetype: "detective_trench", hairStyle: "short_dark", hat: "fedora_hat", glasses: true, glassesColor: "#241b4b",
      hair: "#2e2524", hairShade: "#1b1514", hairHi: "#4f4140",
      shirt: "#8f7452", shirtShade: "#695338", shirtHi: "#ad906a", shirtInner: "#f2ece0", shirtTrim: "#4a2a24",
      suit: true,
      pants: "#3e342c", pantsShade: "#26201b", shoe: "#221a16", shoeAcc: "#4a3b33",
      headScale: 1.0, height: 1.02, isChild: false, muscular: false, noBlush: true,
    },
  };
  if (STORY_OUTFITS[r]) return { ...STORY_OUTFITS[r] };
  if (STORY_OUTFITS[k]) return { ...STORY_OUTFITS[k] };
  if (/\b(rock|ca si|van halen|david|singer|guitar|eddie|ngoi sao)\b/.test(combo)) return { ...STORY_OUTFITS.rock_star_80s };
  if (/\b(dau bep|chef|cook|nha bep)\b/.test(combo)) return { ...STORY_OUTFITS.chef_toque };
  if (/\b(ngan hang|banker|coltharp)\b/.test(combo)) return { ...STORY_OUTFITS.victorian_banker };
  if (/\b(buu dien|postal|thu thu|nhan vien buu|clerk|giao hang)\b/.test(combo)) return { ...STORY_OUTFITS.postal_clerk };
  if (/\b(chu tau|shipowner|ty phu|mu chop|top hat|bates)\b/.test(combo)) return { ...STORY_OUTFITS.shipowner_tophat };
  if (/\b(nghi si|plimsoll|mp|chinh tri|luat su|dai bieu)\b/.test(combo)) return { ...STORY_OUTFITS.angry_mp_glasses };
  if (/\b(ban do|cartograph|linberg|agloe|ve ban do)\b/.test(combo)) {
    return { ...(combo.includes("xoan") || combo.includes("curly") || /\bal\b/.test(k) ? STORY_OUTFITS.cartographer_curly : STORY_OUTFITS.cartographer_vest) };
  }
  if (/\b(cua hang|shopkeep|tap hoa|flannel|caro)\b/.test(combo)) return { ...STORY_OUTFITS.flannel_shopkeeper };
  if (/\b(thuy thu|sailor|hai quan|thuyen vien)\b/.test(combo)) return { ...STORY_OUTFITS.sailor_striped };
  if (/\b(ky thuat|stage crew|hivis|bao tri|cong nhan)\b/.test(combo)) return { ...STORY_OUTFITS.stage_crew_hivis };
  if (/\b(phong vien|reporter|nha bao|press|chup anh)\b/.test(combo)) return { ...STORY_OUTFITS.press_reporter };
  if (/\b(tham phan|judge|chu toa|toa an)\b/.test(combo)) return { ...STORY_OUTFITS.judge_wig };
  if (/\b(sheriff|cao boi|canh sat|bao ve|police)\b/.test(combo)) return { ...STORY_OUTFITS.sheriff_western };
  if (/\b(tham tu|detective|dieu tra)\b/.test(combo)) return { ...STORY_OUTFITS.detective_trench };

  const isCookieBaby = /\b(an banh|yem xanh|be leo|cookie baby)\b/.test(combo) || (k === "leo" && /\b(em be|baby|toddler|be)\b/.test(combo));
  const isPigtailGirl = /\b(be gai|hai chum|pigtails|be na)\b/.test(combo);
  const isOverallsKid = /\b(ao yem|cau be yem|overalls|be ti)\b/.test(combo);
  const isTeacherMale = /\b(thay|thay giao|thay chu nhiem|giao vien the duc)\b/.test(combo);
  const isProdigy = k === "long" || /\b(cao thu|vo thuat|vo dich|hoc sinh moi|chuyen truong)\b/.test(combo);
  const isTeacher = !isTeacherMale && /\b(co giao|giao vien|teacher)\b/.test(combo);
  const isToddler = isCookieBaby || isPigtailGirl || /\b(em be|toddler|baby|be)\b/.test(combo) || k === "be" || /\b(be trai|be bo)\b/.test(combo);
  const isHoodieBald = /\b(dau troc|bald|hoodie xanh|ao hoodie xanh|ao khoac xanh|anh ao xanh)\b/.test(combo) || (combo.includes("hoodie") && !combo.includes("vang"));
  const isHero = !isToddler && !isOverallsKid && !isTeacher && !isTeacherMale && !isProdigy && !isHoodieBald && (
    HERO_EXPLICIT_RE.test(combo)
    || isPrimaryHero
    || (!SIDE_ARCHETYPE_RE.test(combo) && (r.includes("dau trang") || r.includes("stickman") || r.includes("ban nam") || r.includes("ao xanh") || HERO_NAME_KEYS.has(k) || k === "leo"))
  );

  if (isCookieBaby) {
    // Ảnh 6 left foreground baby: giant pear-cheeked head, double-leaf golden-brown tuft, pastel green bib, bare feet + cookie!
    return {
      archetype: "toddler_cookie",
      hairStyle: "double_sprout",
      hair: "#9e6231", hairShade: "#75441d", hairHi: "#cf8c4e",
      shirt: "#f0dfa8", shirtShade: "#d4c082", shirtBib: "#a5c882", shirtTrim: "#8eb36a",
      pants: "#8c6137", pantsShade: "#694523",
      shoe: "#f2ddd5", shoeAcc: "#f2ddd5", bareFeet: true, hasCookie: true,
      headScale: 1.0, height: 0.66, isChild: true, muscular: false,
    };
  }
  if (isPigtailGirl) {
    // Ảnh 6 center-right foreground girl: giant pear-cheeked head, twin dark-plum pigtails + yellow ties, purple romper!
    return {
      archetype: "toddler_pigtails",
      hairStyle: "twin_pigtails",
      hair: "#362040", hairShade: "#22122b", hairHi: "#5b3b6b",
      shirt: "#6e2e6f", shirtShade: "#4d1d4e", shirtTrim: "#f5c842",
      pants: "#6e2e6f", pantsShade: "#4d1d4e",
      shoe: "#e8b93a", shoeAcc: "#c9971c",
      headScale: 1.0, height: 0.66, isChild: true, isFemale: true, muscular: false,
    };
  }
  if (isOverallsKid) {
    // Ảnh 6 far-right boy: big round ears, spiky brown brush top, cream/yellow striped tee under orange overalls!
    return {
      archetype: "kid_overalls",
      hairStyle: "brush_brown",
      hair: "#6e4228", hairShade: "#4a2a18", hairHi: "#945f3e",
      shirt: "#f0e3bd", shirtShade: "#d6c596", overalls: "#d95b2b", overallsShade: "#a84019",
      pants: "#d95b2b", pantsShade: "#a84019",
      shoe: "#d95b2b", shoeAcc: "#f8fafc", bigEars: true,
      headScale: 1.02, height: 0.78, isChild: true, muscular: false,
    };
  }
  if (isHoodieBald) {
    return {
      archetype: "blue_hoodie_bald",
      hairStyle: "bald",
      shirt: "#0d5be1", shirtShade: "#0943b2", shirtHi: "#3b86ff", shirtTrim: "#4cc9f0",
      pants: "#141934", pantsShade: "#0d1124", pantsStripe: "#2a3663",
      shoe: "#2563eb", shoeAcc: "#2b6cd4",
      headScale: 1.03, height: 1.0, isChild: false, muscular: false, noBlush: true,
    };
  }
  if (isHero) {
    // Exact Ảnh 2 ("NaruTOI") Protagonist: pure white cel-shaded skin, 7-spike golden crown hair w/ 3 diamond highlights,
    // broad V-tapered muscular torso, sky-blue-piped royal-blue tank top, sculpted abs & 5-fingered cartoon hands!
    return {
      archetype: "hero_muscle",
      hairStyle: "spiky_blonde_hero",
      hair: "#ffc82c", hairShade: "#ea9615", hairHi: "#fff59e",
      shirt: "#0e7ce8", shirtShade: "#0a4fa8", shirtHi: "#339dff", shirtTrim: "#38adff",
      pants: "#171d34", pantsShade: "#0f1324", pantsStripe: "#2a365e",
      shoe: "#f8fafc", shoeAcc: "#38adff",
      pureWhiteSkin: true,
      headScale: 1.0, height: 1.0, isChild: false, muscular: true, noBlush: true,
    };
  }
  if (isToddler) {
    return {
      archetype: "toddler",
      hairStyle: "baby_swirl",
      hair: "#4c228a", hairHi: "#7d4cc9",
      shirt: "#ee8a3e", shirtShade: "#c96420", shirtTrim: "#fbd085", shirtInner: "#f8f4f6", shirtInnerStripe: "#2f2a4a",
      pants: "#ee8a3e", pantsShade: "#c96420",
      shoe: "#dc6d26", shoeAcc: "#b85517",
      headScale: 1.02, height: 0.65, isChild: true, muscular: false,
    };
  }
  if (isTeacherMale) {
    // Dedicated TOI Male PE / Homeroom Teacher: short dark hair, rectangular glasses, navy polo/shirt & silver whistle lanyard!
    return {
      archetype: "teacher_male",
      hairStyle: "short_dark",
      hair: "#2d2838", hairShade: "#1c1824", hairHi: "#4e465e",
      shirt: "#1d4e89", shirtShade: "#143761", shirtHi: "#3169ad", shirtTrim: "#f8fafc",
      pants: "#1e293b", pantsShade: "#0f172a", shoe: "#2a201c", shoeAcc: "#64748b",
      glasses: true, glassesColor: "#1f2937", whistleLanyard: true,
      headScale: 0.98, height: 1.04, isChild: false, isFemale: false, muscular: false, noBlush: true,
    };
  }
  if (isProdigy) {
    // Dedicated TOI Tall Martial Arts Prodigy Rival ("Long"): 1.08 height, sharp dark bangs, crisp navy blazer w/ rolled sleeves!
    return {
      archetype: "martial_prodigy",
      hairStyle: "sharp_prodigy",
      hair: "#171928", hairShade: "#0c0e18", hairHi: "#3b476e",
      shirt: "#1e2642", shirtShade: "#12172b", shirtHi: "#34416b", shirtInner: "#f8fafc", shirtTrim: "#e11d48",
      pants: "#1e2230", pantsShade: "#11131d", pantsStripe: "#475569", shoe: "#f1f5f9", shoeAcc: "#e11d48",
      suit: true, muscularForearms: true, sharpEyes: true,
      headScale: 0.97, height: 1.08, isChild: false, isFemale: false, muscular: false, noBlush: true,
    };
  }
  if (isTeacher) {
    return {
      archetype: "teacher_glasses",
      hairStyle: "top_bun",
      hair: "#5c3420", hairShade: "#3d2113", hairHi: "#875338",
      shirt: "#5e2f56", shirtShade: "#421e3c", shirtHi: "#7a4270", shirtInner: "#f5ebd6", shirtTrim: "#e5c15c",
      pants: "#32354f", pantsShade: "#202236", shoe: "#2a2232", shoeAcc: "#4d3e59",
      glasses: true, hairband: "#3d8274", cardigan: true, dressInner: true,
      headScale: 0.98, height: 1.02, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(toc tet|braid|chi|co)\b/.test(combo) || k === "mai" || k === "lan") {
    return {
      archetype: "braided_woman",
      hairStyle: "orange_braid",
      hair: "#d95f18", hairShade: "#ad420a", hairHi: "#f39249",
      shirt: "#1f6e4a", shirtShade: "#144b32", shirtTrim: "#e58a4f",
      pants: "#1f6e4a", pantsShade: "#144b32", shoe: "#6b3e26",
      dress: true, headScale: 0.98, height: 1.02, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(me|ba|mom|mother|grandma)\b/.test(combo)) {
    return {
      archetype: "mom_cardigan",
      hairStyle: "top_bun",
      hair: "#7c3e1b", hairShade: "#53260d", hairHi: "#a65f35",
      shirt: "#ea5b38", shirtShade: "#c44022", shirtHi: "#f57d5a", shirtInner: "#222b45", shirtTrim: "#f7a278",
      pants: "#222b45", pantsShade: "#161d31", shoe: "#763f24", shoeAcc: "#4d2715",
      earrings: true, cardigan: true, dressInner: true, headScale: 0.98, height: 1.01, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(ao vang|toc xoan|curly)\b/.test(combo) || k === "max") {
    return {
      archetype: "curly_yellow_hoodie",
      hairStyle: "curly_afro",
      hair: "#1f1836", hairShade: "#140f24", hairHi: "#3f3266",
      shirt: "#f0b429", shirtShade: "#c88d12", shirtHi: "#fcd34d", shirtTrim: "#f8fafc",
      pants: "#1e2640", pantsShade: "#13192c", shoe: "#f8fafc", shoeAcc: "#241b4b",
      hoodie: true, headScale: 1.0, height: 0.98, isChild: false, muscular: false,
    };
  }
  if (/\b(dau gau|bully)\b/.test(combo) || k === "hung" || k === "tuan") {
    return {
      archetype: "bully",
      hairStyle: "bowl_brown",
      hair: "#4c2f1f", hairShade: "#331e12", hairHi: "#6f4a35",
      shirt: "#c72d2d", shirtShade: "#961e1e", shirtHi: "#e04848", shirtStripe: "#f6ebd0", shirtTrim: "#7f1d1d",
      pants: "#23283d", pantsShade: "#151829", pantsStripe: "#384163", shoe: "#b91c1c", shoeAcc: "#f8fafc",
      headScale: 1.0, height: 1.03, isChild: false, muscular: false,
    };
  }
  if (/\b(ban nu|nu)\b/.test(combo) || k === "linh" || k === "hoa") {
    return {
      archetype: "girl_beanie",
      hairStyle: "bob_dark",
      hair: "#2b2440", hairShade: "#1b152c", hairHi: "#4c406b",
      shirt: "#ec4f82", shirtShade: "#be2a5b", shirtHi: "#f67aa2", shirtInner: "#fef08a", shirtTrim: "#f9a8d4",
      pants: "#32354f", pantsShade: "#202236", shoe: "#e11d48", shoeAcc: "#fdf2f8",
      beanie: true, beanieCol: "#f59e0b", headScale: 0.98, height: 0.96, isChild: false, isFemale: true, muscular: false,
    };
  }
  if (/\b(trum|mafia|ceo|khanh|vest)\b/.test(combo)) {
    return {
      archetype: "villain_suit",
      hairStyle: "slick_dark",
      hair: "#221a33", hairShade: "#140e20", hairHi: "#3f335c",
      shirt: "#2c2944", shirtShade: "#1c1930", shirtHi: "#433e63", shirtInner: "#f8fafc", shirtTrim: "#e11d48",
      pants: "#19172b", pantsShade: "#0e0c1a", shoe: "#161224", shoeAcc: "#475569",
      suit: true, headScale: 0.98, height: 1.04, isChild: false, muscular: false,
    };
  }
  if (/\b(bo|cha|dad)\b/.test(combo)) {
    return {
      archetype: "dad",
      hairStyle: "short_dark",
      hair: "#3c3245", hairShade: "#261f2e", hairHi: "#5e4f6b",
      shirt: "#45688c", shirtShade: "#2e4966", shirtHi: "#6186ad", shirtTrim: "#e2e8f0",
      pants: "#232c3d", pantsShade: "#161d29", shoe: "#453024", shoeAcc: "#cbd5e1",
      headScale: 0.98, height: 1.05, isChild: false, muscular: false,
    };
  }
  const palettes = [
    { shirt: "#0ea5e9", shade: "#0284c7", hi: "#7dd3fc", hair: "#2e233b" },
    { shirt: "#f59e0b", shade: "#d97706", hi: "#fde68a", hair: "#3c2718" },
    { shirt: "#8b5cf6", shade: "#6d28d9", hi: "#c4b5fd", hair: "#231b35" },
    { shirt: "#10b981", shade: "#059669", hi: "#6ee7b7", hair: "#4a2e1f" },
  ];
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
  const p = palettes[Math.abs(h) % palettes.length];
  return {
    archetype: "hoodie_default",
    hairStyle: "short_dark",
    hair: p.hair, hairShade: "#1b1426", hairHi: "#544769",
    shirt: p.shirt, shirtShade: p.shade, shirtHi: p.hi, shirtTrim: "#f8fafc",
    pants: "#212840", pantsShade: "#151a2c", shoe: "#f8fafc", shoeAcc: "#241b4b",
    hoodie: true, headScale: 1.0, height: 0.98, isChild: false, muscular: false,
  };
}

function getTonePalette(roomTone, visualStyle = "stickman_25d", st = null) {
  // Exact Ảnh 2 ("NaruTOI") pure crisp white porcelain skin + cool-lavender cel-shadow crescent!
  if (st && st.pureWhiteSkin && visualStyle !== "clay_stopmo_25d") {
    if (roomTone === "frozen") return { skinLit: "#f0f9ff", skinMid: "#e3f4ff", skinShade: "#b4dcf5", rim: "rgba(224,242,254,0.95)", ink: HERO_INK };
    if (roomTone === "night") return { skinLit: "#f5f8ff", skinMid: "#edf2fc", skinShade: "#c2cee6", rim: "rgba(255,255,255,0.65)", ink: HERO_INK };
    return { skinLit: "#ffffff", skinMid: "#fafcff", skinShade: "#d5e0f2", rim: "rgba(255,255,255,0.92)", ink: HERO_INK };
  }
  // Exact Ảnh 1 TOI warm porcelain heads with soft rose-lavender 2-tone cel-shadow crescent!
  let base;
  if (roomTone === "frozen") {
    base = { skinLit: "#e8f7ff", skinMid: "#d8effc", skinShade: "#b0d6ee", rim: "rgba(186,230,253,0.90)", ink: INK };
  } else if (roomTone === "night") {
    base = { skinLit: "#edf0fc", skinMid: "#e0e5f6", skinShade: "#bcc3df", rim: "rgba(255,240,204,0.50)", ink: INK };
  } else if (roomTone === "lamp_cozy") {
    base = { skinLit: "#fcf1f4", skinMid: "#f4e3ea", skinShade: "#dbc7da", rim: "rgba(255,224,180,0.72)", ink: INK };
  } else if (roomTone === "daylight") {
    base = { skinLit: "#fdf6f8", skinMid: "#f8edf2", skinShade: "#e0d2e2", rim: "rgba(255,255,255,0.82)", ink: INK };
  } else {
    base = { skinLit: "#fcf3f6", skinMid: "#f7eaf0", skinShade: "#dfd0e1", rim: "rgba(255,238,214,0.68)", ink: INK };
  }
  if (visualStyle === "clay_stopmo_25d") {
    return { skinLit: "#fae4d0", skinMid: "#eecdb5", skinShade: "#c99f8d", rim: "rgba(255,246,220,0.88)", ink: INK };
  }
  return base;
}

let SHARED_TOI_AO_DISC = null;
function getToiContactAO() {
  if (SHARED_TOI_AO_DISC) return SHARED_TOI_AO_DISC;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  g.addColorStop(0, "rgba(36,27,75,0.44)");
  g.addColorStop(0.55, "rgba(36,27,75,0.16)");
  g.addColorStop(1, "rgba(36,27,75,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  SHARED_TOI_AO_DISC = tex;
  return tex;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawBrassRivet(ctx, x, y, r = 5.5) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#e8c47a"; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = "#fff8dc"; ctx.fill();
  ctx.restore();
}

function drawTaperedClothSegment(ctx, x1, y1, x2, y2, r1, r2, fill, darkFill, opts = {}) {
  const { crease = false, hiBar = null, inkW = OUTER_INK, stripe = null, sideSign = 1 } = opts;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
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

  ctx.save();
  traceCapsule();
  ctx.clip();
  const sDir = sideSign >= 0 ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1 * sDir * 0.22, y1 + ny * r1 * sDir * 0.22);
  ctx.lineTo(x2 + nx * r2 * sDir * 0.22, y2 + ny * r2 * sDir * 0.22);
  ctx.lineTo(x2 + nx * r2 * sDir * 1.65, y2 + ny * r2 * sDir * 1.65);
  ctx.lineTo(x1 + nx * r1 * sDir * 1.65, y1 + ny * r1 * sDir * 1.65);
  ctx.closePath();
  ctx.fillStyle = darkFill;
  ctx.fill();

  if (stripe) {
    ctx.strokeStyle = stripe;
    ctx.lineWidth = Math.max(4, r1 * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1 - nx * r1 * 0.14, y1 - ny * r1 * 0.14);
    ctx.lineTo(x2 - nx * r2 * 0.14, y2 - ny * r2 * 0.14);
    ctx.stroke();
  }

  if (hiBar) {
    ctx.strokeStyle = hiBar;
    ctx.lineWidth = Math.max(4.5, r1 * 0.20);
    ctx.lineCap = "round";
    ctx.beginPath();
    const ox = -nx * r1 * 0.36 * sDir;
    const oy = -ny * r1 * 0.36 * sDir;
    ctx.moveTo(lerp(x1, x2, 0.18) + ox, lerp(y1, y2, 0.18) + oy);
    ctx.lineTo(lerp(x1, x2, 0.68) + ox, lerp(y1, y2, 0.68) + oy);
    ctx.stroke();
  }
  ctx.restore();

  traceCapsule();
  ctx.strokeStyle = INK;
  ctx.lineWidth = inkW;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  if (crease) {
    ctx.strokeStyle = "rgba(36,27,75,0.46)";
    ctx.lineWidth = INNER_INK;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x2 - nx * r2 * 0.44, y2 - ny * r2 * 0.44);
    ctx.lineTo(x2 + nx * r2 * 0.18, y2 + ny * r2 * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTaperedClothArm(ctx, sx, sy, hx, hy, l1, l2, bendDir, rSh, rEl, rWr, fill, shade, opts = {}) {
  const { cuffColor = null, hiBar = null, skinTone = null, handType = "relaxed", sideSign = 1, customJoint = null, paperRivets = false } = opts;
  let ik = customJoint
    ? { jx: customJoint[0], jy: customJoint[1], ex: hx, ey: hy }
    : solveIK2D(sx, sy, hx, hy, l1, l2, bendDir);
  if (!customJoint && hy >= sy + 6 && ik.jy < sy - 4) {
    const alt = solveIK2D(sx, sy, hx, hy, l1, l2, -bendDir);
    if (alt.jy > ik.jy) ik = alt;
  }
  const { jx, jy, ex, ey } = ik;

  const ux = jx - sx, uy = jy - sy;
  const uLen = Math.hypot(ux, uy) || 1;
  const unx = -uy / uLen, uny = ux / uLen;
  const fx = ex - jx, fy = ey - jy;
  const fLen = Math.hypot(fx, fy) || 1;
  const fnx = -fy / fLen, fny = fx / fLen;
  const cross = ux * fy - uy * fx;
  const sf = Math.abs(cross) < 40 ? sideSign : (cross >= 0 ? 1 : -1);
  const enx = (unx + fnx) * 0.5;
  const eny = (uny + fny) * 0.5;
  const eLen = Math.hypot(enx, eny) || 1;
  const enxn = enx / eLen;
  const enyn = eny / eLen;

  const pSOut = [sx - unx * sf * rSh, sy - uny * sf * rSh];
  const pEOut = [jx - enxn * sf * rEl * 1.06, jy - enyn * sf * rEl * 1.06];
  const pWOut = [ex - fnx * sf * rWr, ey - fny * sf * rWr];
  const pWIn = [ex + fnx * sf * rWr, ey + fny * sf * rWr];
  const pEIn = [jx + enxn * sf * rEl * 0.88, jy + enyn * sf * rEl * 0.88];
  const pSIn = [sx + unx * sf * rSh * 0.92, sy + uny * sf * rSh * 0.92];
  const sCapX = sx - (ux / uLen) * rSh * 0.72;
  const sCapY = sy - (uy / uLen) * rSh * 0.72;

  const traceSleeve = () => {
    ctx.beginPath();
    ctx.moveTo(pSIn[0], pSIn[1]);
    ctx.quadraticCurveTo(lerp(pSIn[0], pEIn[0], 0.5), lerp(pSIn[1], pEIn[1], 0.5), pEIn[0], pEIn[1]);
    ctx.quadraticCurveTo(lerp(pEIn[0], pWIn[0], 0.5), lerp(pEIn[1], pWIn[1], 0.5), pWIn[0], pWIn[1]);
    ctx.lineTo(pWOut[0], pWOut[1]);
    ctx.quadraticCurveTo(lerp(pWOut[0], pEOut[0], 0.5), lerp(pWOut[1], pEOut[1], 0.5), pEOut[0], pEOut[1]);
    ctx.quadraticCurveTo(lerp(pEOut[0], pSOut[0], 0.5), lerp(pEOut[1], pSOut[1], 0.5), pSOut[0], pSOut[1]);
    ctx.quadraticCurveTo(sCapX, sCapY, pSIn[0], pSIn[1]);
    ctx.closePath();
  };

  ctx.save();
  traceSleeve();
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  traceSleeve();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(pSIn[0] - unx * sf * 6, pSIn[1] - uny * sf * 6);
  ctx.lineTo(pEIn[0] - enxn * sf * 7, pEIn[1] - enyn * sf * 7);
  ctx.lineTo(pWIn[0] - fnx * sf * 6, pWIn[1] - fny * sf * 6);
  ctx.lineTo(pWIn[0] + fnx * sf * 36, pWIn[1] + fny * sf * 36);
  ctx.lineTo(pEIn[0] + enxn * sf * 36, pEIn[1] + enyn * sf * 36);
  ctx.lineTo(pSIn[0] + unx * sf * 36, pSIn[1] + uny * sf * 36);
  ctx.closePath();
  ctx.fill();
  if (hiBar) {
    ctx.strokeStyle = hiBar; ctx.lineWidth = 6.0; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(lerp(pSOut[0], pEOut[0], 0.24) + unx * sf * 8, lerp(pSOut[1], pEOut[1], 0.24) + uny * sf * 8);
    ctx.lineTo(lerp(pSOut[0], pEOut[0], 0.68) + unx * sf * 8, lerp(pSOut[1], pEOut[1], 0.68) + uny * sf * 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lerp(pEOut[0], pWOut[0], 0.28) + fnx * sf * 7, lerp(pEOut[1], pWOut[1], 0.28) + fny * sf * 7);
    ctx.lineTo(lerp(pEOut[0], pWOut[0], 0.56) + fnx * sf * 7, lerp(pEOut[1], pWOut[1], 0.56) + fny * sf * 7);
    ctx.stroke();
  }
  ctx.restore();

  traceSleeve();
  ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();

  ctx.strokeStyle = "rgba(36,27,75,0.46)"; ctx.lineWidth = INNER_INK; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pEIn[0], pEIn[1]);
  ctx.quadraticCurveTo(jx + enxn * sf * rEl * 0.26, jy + enyn * sf * rEl * 0.26, jx - enxn * sf * rEl * 0.14, jy - enyn * sf * rEl * 0.14);
  ctx.stroke();

  const ang2 = Math.atan2(ey - jy, ex - jx);
  if (cuffColor) {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang2);
    roundRectPath(ctx, -18, -rWr * 1.04, 22, rWr * 2.08, 7);
    ctx.fillStyle = cuffColor; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.strokeStyle = "rgba(36,27,75,0.38)"; ctx.lineWidth = 2.0;
    for (const ry of [-rWr * 0.45, 0, rWr * 0.45]) {
      ctx.beginPath(); ctx.moveTo(-14, ry); ctx.lineTo(1, ry); ctx.stroke();
    }
    ctx.restore();
  }
  if (paperRivets) {
    drawBrassRivet(ctx, sx, sy, 6.0);
    drawBrassRivet(ctx, jx, jy, 4.8);
  }
  ctx.restore();

  if (skinTone && handType !== "none") {
    drawToiHand(ctx, ex, ey, ang2, handType, skinTone, sideSign);
  }
  return { sx, sy, jx, jy, ex, ey, ang2 };
}

function drawMuscularArm(ctx, sx, sy, hx, hy, l1, l2, bendDir, tone, handType = "relaxed", sideSign = 1, customJoint = null, paperRivets = false) {
  // Gravity-natural elbow IK: keep elbow comfortably below shoulder whenever wrist isn't raised overhead
  let effBend = bendDir;
  let ik = customJoint
    ? { jx: customJoint[0], jy: customJoint[1], ex: hx, ey: hy }
    : solveIK2D(sx, sy, hx, hy, l1, l2, effBend);
  if (!customJoint && hy >= sy + 6 && ik.jy < sy - 4) {
    const alt = solveIK2D(sx, sy, hx, hy, l1, l2, -effBend);
    if (alt.jy > ik.jy) ik = alt;
  }
  const { jx, jy, ex, ey } = ik;
  const inkC = (tone && tone.ink) || HERO_INK;
  const baseCol = tone.skinLit;
  const shadeCol = tone.skinShade;
  const ux = jx - sx, uy = jy - sy;
  const uLen = Math.hypot(ux, uy) || 1;
  const unx = -uy / uLen, uny = ux / uLen;
  const fx = ex - jx, fy = ey - jy;
  const fLen = Math.hypot(fx, fy) || 1;
  const fnx = -fy / fLen, fny = fx / fLen;
  const midU = { x: sx + ux * 0.48, y: sy + uy * 0.48 };
  const midF = { x: jx + fx * 0.44, y: jy + fy * 0.44 };
  // Determine outer vs inner normal reliably using arm sideSign relative to body
  const cross = ux * fy - uy * fx;
  const sideFlip = Math.abs(cross) < 280 ? sideSign : (cross >= 0 ? 1 : -1);

  // Sculpted Ảnh 2 ("NaruTOI") heroic muscle radii (bold deltoid cap, peaking bicep, thick forearm)
  const rSh = 46;
  const rBi = 44;
  const rEl = 30;
  const rFo = 37;
  const rWr = 23;

  const pShOut = [sx - unx * sideFlip * rSh * 1.04, sy - uny * sideFlip * rSh * 1.04];
  const pBiOut = [midU.x - unx * sideFlip * rBi * 1.18, midU.y - uny * sideFlip * rBi * 1.18];
  const pElOut = [jx - (unx + fnx) * 0.5 * sideFlip * rEl * 1.24, jy - (uny + fny) * 0.5 * sideFlip * rEl * 1.24];
  const pFoOut = [midF.x - fnx * sideFlip * rFo * 1.12, midF.y - fny * sideFlip * rFo * 1.12];
  const pWrOut = [ex - fnx * sideFlip * rWr, ey - fny * sideFlip * rWr];
  const pWrIn  = [ex + fnx * sideFlip * rWr, ey + fny * sideFlip * rWr];
  const pFoIn  = [midF.x + fnx * sideFlip * rFo * 0.86, midF.y + fny * sideFlip * rFo * 0.86];
  const pElIn  = [jx + (unx + fnx) * 0.5 * sideFlip * rEl * 0.78, jy + (uny + fny) * 0.5 * sideFlip * rEl * 0.78];
  const pBiIn  = [midU.x + unx * sideFlip * rBi * 0.90, midU.y + uny * sideFlip * rBi * 0.90];
  const pShIn  = [sx + unx * sideFlip * rSh * 0.76, sy + uny * sideFlip * rSh * 0.76];

  const traceArmBody = () => {
    ctx.beginPath();
    ctx.moveTo(pShIn[0], pShIn[1]);
    ctx.quadraticCurveTo(pBiIn[0], pBiIn[1], pElIn[0], pElIn[1]);
    ctx.quadraticCurveTo(pFoIn[0], pFoIn[1], pWrIn[0], pWrIn[1]);
    ctx.lineTo(pWrOut[0], pWrOut[1]);
    ctx.quadraticCurveTo(pFoOut[0], pFoOut[1], pElOut[0], pElOut[1]);
    ctx.quadraticCurveTo(pBiOut[0], pBiOut[1], pShOut[0], pShOut[1]);
    ctx.quadraticCurveTo(sx - (ux / uLen) * 34, sy - (uy / uLen) * 34, pShIn[0], pShIn[1]);
    ctx.closePath();
  };

  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  traceArmBody();
  ctx.fillStyle = baseCol; ctx.fill();

  // Crisp 2-tone cool-lavender cel shadow along underside / right flank (light from upper-left like Ảnh 2!)
  ctx.save();
  traceArmBody();
  ctx.clip();
  ctx.fillStyle = shadeCol;
  ctx.beginPath();
  ctx.moveTo(pShIn[0] - unx * sideFlip * 10, pShIn[1] - uny * sideFlip * 10);
  ctx.quadraticCurveTo(midU.x + unx * sideFlip * 8, midU.y + uny * sideFlip * 8, pElIn[0] - unx * sideFlip * 8, pElIn[1] - uny * sideFlip * 8);
  ctx.quadraticCurveTo(midF.x + fnx * sideFlip * 10, midF.y + fny * sideFlip * 10, pWrIn[0] - fnx * sideFlip * 8, pWrIn[1] - fny * sideFlip * 8);
  ctx.lineTo(pWrIn[0] + fnx * sideFlip * 64, pWrIn[1] + fny * sideFlip * 64);
  ctx.lineTo(pElIn[0] + unx * sideFlip * 64, pElIn[1] + uny * sideFlip * 64);
  ctx.lineTo(pShIn[0] + unx * sideFlip * 64, pShIn[1] + uny * sideFlip * 64);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  traceArmBody();
  ctx.strokeStyle = inkC; ctx.lineWidth = 6.2; ctx.stroke();

  // Sculpted rounded Deltoid cap overlapping upper arm cleanly (outer contour bold, inner merges into bicep/chest!)
  const dAng = Math.atan2(uy, ux);
  const dCx = sx + (ux / uLen) * 4 - unx * sideFlip * 8;
  const dCy = sy + (uy / uLen) * 4 - uny * sideFlip * 8;
  ctx.save();
  ctx.translate(dCx, dCy);
  ctx.rotate(dAng);
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 49, 0, 0, Math.PI * 2);
  ctx.fillStyle = baseCol; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = shadeCol;
  ctx.beginPath(); ctx.ellipse(-4, sideFlip * 28, 56, 32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 49, 0, Math.PI * 0.58, Math.PI * 1.62);
  ctx.strokeStyle = inkC; ctx.lineWidth = 6.2; ctx.lineCap = "round"; ctx.stroke();
  ctx.restore();

  // Anatomical cel-linework: deltoid separation arc, bicep peak curve, forearm tendon
  ctx.strokeStyle = inkC; ctx.lineWidth = 4.2; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx + (ux / uLen) * 34 - unx * sideFlip * 28, sy + (uy / uLen) * 34 - uny * sideFlip * 28);
  ctx.quadraticCurveTo(sx + (ux / uLen) * 44, sy + (uy / uLen) * 44, sx + (ux / uLen) * 30 + unx * sideFlip * 28, sy + (uy / uLen) * 30 + uny * sideFlip * 28);
  ctx.stroke();
  ctx.strokeStyle = "rgba(27,25,71,0.72)"; ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(midU.x + unx * sideFlip * 12, midU.y + uny * sideFlip * 12);
  ctx.quadraticCurveTo(jx - (ux / uLen) * 14, jy - (uy / uLen) * 14, jx - (unx + fnx) * 0.5 * sideFlip * 10, jy - (uny + fny) * 0.5 * sideFlip * 10);
  ctx.moveTo(lerp(jx, midF.x, 0.25) - fnx * sideFlip * 6, lerp(jy, midF.y, 0.25) - fny * sideFlip * 6);
  ctx.lineTo(lerp(midF.x, ex, 0.22) - fnx * sideFlip * 4, lerp(midF.y, ey, 0.22) - fny * sideFlip * 4);
  ctx.stroke();

  if (paperRivets) {
    drawBrassRivet(ctx, sx, sy, 6.0);
    drawBrassRivet(ctx, jx, jy, 4.8);
  }
  ctx.restore();

  const ang2 = Math.atan2(ey - jy, ex - jx);
  if (handType !== "none") {
    const handAng = (handType === "splay_open" || handType === "wave")
      ? (ang2 + Math.PI * 0.5)
      : (handType === "thumbs_up" ? 0 : ang2);
    drawToiHand(ctx, ex, ey, handAng, handType, tone, sideSign);
  }
  return { sx, sy, jx, jy, ex, ey, ang2 };
}

function drawToiHand(ctx, x, y, ang, type, tone, sideSign = 1) {
  const inkC = (tone && tone.ink) || INK;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  if (type === "thumbs_up") {
    // Orient thumb naturally pointing inward toward body/cheek like Ảnh 2 ("NaruTOI")!
    ctx.scale(sideSign > 0 ? 1 : -1, 1);
  } else if (type === "splay_open" || type === "wave") {
    ctx.scale(sideSign > 0 ? 1 : -1, 1);
  } else if (type === "hold_phone" || type === "hold_cookie" || type === "hold_letter" || type === "inspect_map" || type === "flash_photo" || type === "hold_briefcase") {
    ctx.scale(1, 1);
  } else {
    ctx.scale(1, sideSign < 0 ? 1 : -1);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawFinger = (fx, fy, fw, fh, rot, shadeMe = false) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, Math.min(fw, fh) / 2);
    ctx.fillStyle = shadeMe ? tone.skinShade : tone.skinLit; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.restore();
  };

  if (type === "thumbs_up") {
    // Exact Ảnh 2 ("NaruTOI") Hero Thumbs-Up cartoon hand: sculpted palm, angled thumb pointing up-left, 4 stacked curled fingers!
    ctx.save();
    ctx.translate(6, -12);
    ctx.rotate(-0.18);
    // Bold upward articulated thumb
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.bezierCurveTo(-48, -42, -56, -86, -34, -92);
    ctx.bezierCurveTo(-16, -96, -8, -72, 2, -40);
    ctx.lineTo(14, -20);
    ctx.closePath();
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(-10, -48, 18, 34, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = inkC; ctx.lineWidth = 6.2; ctx.stroke();

    // Sculpted palm/fist block behind curled fingers
    roundRectPath(ctx, -32, -28, 72, 82, 26);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.fillRect(-34, 18, 78, 42);
    ctx.restore();
    ctx.strokeStyle = inkC; ctx.lineWidth = 6.2; ctx.stroke();

    // 4 stacked curled fingers with clean cel-shading & knuckle contours
    const rows = [
      [-18, -32, 54, 21],
      [-14, -13, 56, 20],
      [-10,   6, 54, 19],
      [ -4,  24, 46, 18],
    ];
    rows.forEach(([fx, fy, fw, fh], i) => {
      roundRectPath(ctx, fx, fy, fw, fh, fh * 0.48);
      ctx.fillStyle = i >= 2 ? tone.skinShade : tone.skinLit; ctx.fill();
      if (i < 2) {
        ctx.save(); ctx.clip();
        ctx.fillStyle = tone.skinShade;
        ctx.fillRect(fx + fw * 0.52, fy - 2, fw * 0.55, fh + 4);
        ctx.restore();
      }
      ctx.strokeStyle = inkC; ctx.lineWidth = 5.4; ctx.stroke();
    });
    // Subtle palm crease line
    ctx.strokeStyle = "rgba(27,25,71,0.52)"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-22, 10); ctx.quadraticCurveTo(-8, 22, -6, 40); ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (type === "hold_letter") {
    ctx.save();
    ctx.rotate(-0.45);
    roundRectPath(ctx, 2, -54, 68, 92, 6);
    ctx.fillStyle = "#faf3e0"; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.strokeStyle = "#8a7a64"; ctx.lineWidth = 3.2;
    for (let ly = -34; ly <= 18; ly += 14) {
      ctx.beginPath(); ctx.moveTo(14, ly); ctx.lineTo(58, ly); ctx.stroke();
    }
    ctx.fillStyle = "#c8342e";
    ctx.beginPath(); ctx.arc(46, 16, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    roundRectPath(ctx, -10, -18, 34, 38, 12);
    ctx.fillStyle = tone.skinLit; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    drawFinger(14, -8, 22, 12, 0.08);
    drawFinger(14, 6, 22, 12, 0.12);
    ctx.restore();
    return;
  }

  if (type === "write_map" || type === "pencil_in_hand") {
    ctx.save();
    ctx.rotate(0.28);
    roundRectPath(ctx, 4, -8, 66, 14, 4);
    ctx.fillStyle = "#f2c14e"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(70, -8); ctx.lineTo(88, -1); ctx.lineTo(70, 6); ctx.closePath();
    ctx.fillStyle = "#f5d6b0"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(81, -4); ctx.lineTo(88, -1); ctx.lineTo(81, 2); ctx.closePath();
    ctx.fillStyle = inkC; ctx.fill();
    ctx.restore();
    roundRectPath(ctx, -12, -18, 38, 36, 14);
    ctx.fillStyle = tone.skinLit; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    drawFinger(10, -10, 24, 12, 0.18);
    ctx.restore();
    return;
  }

  if (type === "inspect_map") {
    ctx.save();
    ctx.rotate(-0.18);
    roundRectPath(ctx, 4, -7, 38, 14, 5);
    ctx.fillStyle = "#6b4423"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.beginPath(); ctx.arc(62, 0, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(186,230,253,0.45)"; ctx.fill();
    ctx.strokeStyle = "#b88a3a"; ctx.lineWidth = 8.0; ctx.stroke();
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.restore();
    roundRectPath(ctx, -10, -18, 34, 36, 13);
    ctx.fillStyle = tone.skinLit; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "flash_photo") {
    ctx.save();
    roundRectPath(ctx, 2, -26, 58, 44, 7);
    ctx.fillStyle = "#2b2f38"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.beginPath(); ctx.arc(32, -4, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#93c5fd"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, -18, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#fef08a"; ctx.fill(); ctx.stroke();
    ctx.restore();
    roundRectPath(ctx, -10, -14, 30, 30, 11);
    ctx.fillStyle = tone.skinLit; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "hold_briefcase") {
    ctx.save();
    ctx.rotate(-ang);
    roundRectPath(ctx, -40, 8, 86, 62, 8);
    ctx.fillStyle = "#6e472b"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.2; ctx.stroke();
    roundRectPath(ctx, -14, -4, 34, 14, 6);
    ctx.strokeStyle = "#452916"; ctx.lineWidth = 6.0; ctx.stroke();
    ctx.fillStyle = "#d9b45a"; ctx.fillRect(-20, 34, 10, 8); ctx.fillRect(16, 34, 10, 8);
    ctx.restore();
    roundRectPath(ctx, -10, -16, 32, 34, 12);
    ctx.fillStyle = tone.skinLit; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "hold_cookie") {
    // Ảnh 6 foreground baby holding a yummy golden bitten chocolate-chip cookie!
    ctx.save();
    ctx.translate(18, -6);
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0.35, Math.PI * 1.92);
    ctx.quadraticCurveTo(6, 4, 24, 10);
    ctx.closePath();
    ctx.fillStyle = "#e0a95e"; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.fillStyle = "#5c341d";
    for (const [cx, cy, cr] of [[-8, -10, 4.5], [4, -14, 3.8], [-12, 8, 4.0], [2, 12, 3.5]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(4, 2, 20, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "hold_phone") {
    ctx.save();
    ctx.rotate(-1.26);
    roundRectPath(ctx, -20, -56, 46, 82, 9);
    ctx.fillStyle = "#283848"; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 5.2; ctx.stroke();
    roundRectPath(ctx, -14, -48, 34, 64, 6);
    ctx.fillStyle = "#4b6b78"; ctx.fill();
    roundRectPath(ctx, -11, -43, 28, 52, 4);
    ctx.fillStyle = "#88d4f7"; ctx.fill();
    ctx.restore();
    ctx.save(); ctx.scale(1.16, 1.16);
    drawFinger(-12, -2, 18, 30, -0.68);
    drawFinger(16, -21, 30, 15.2, 0.06);
    drawFinger(18, -7, 32, 15.2, 0.04);
    drawFinger(16, 7, 30, 15.0, 0.08);
    drawFinger(10, 20, 26, 14.0, 0.16);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (type === "splay_open" || type === "wave") {
    // Cohesive organic palm + 5 connected proportional fingers (scaled up TOI expressiveness!)
    ctx.save();
    ctx.scale(1.24, 1.24);
    drawFinger(-24, -16, 18, 35, -0.68);
    drawFinger(-12, -33, 17, 40, -0.24);
    drawFinger(3, -39, 17, 44, 0.02);
    drawFinger(18, -33, 16.5, 40, 0.28);
    drawFinger(29, -20, 15, 32, 0.56);
    ctx.beginPath(); ctx.ellipse(2, -4, 28, 25, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(8, 6, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(2, -4, 28, 25, 0, 0, Math.PI * 2);
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (type === "open_talk") {
    ctx.save(); ctx.scale(1.24, 1.24);
    drawFinger(20, -18, 32, 15, -0.34);
    drawFinger(28, -5, 36, 15.2, -0.05);
    drawFinger(26, 8, 34, 14.6, 0.22);
    drawFinger(18, 19, 28, 14.0, 0.42);
    ctx.beginPath(); ctx.ellipse(8, 0, 24, 22, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(12, 8, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(8, 0, 24, 22, 0, 0, Math.PI * 2);
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.8; ctx.stroke();
    drawFinger(8, -20, 25, 14.2, -0.92);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (type === "point") {
    ctx.save(); ctx.scale(1.22, 1.22);
    drawFinger(34, -8, 48, 15.2, 0.02);
    drawFinger(18, 6, 24, 13.5, 0.12, true);
    drawFinger(13, 17, 22, 13.0, 0.18, true);
    ctx.beginPath(); ctx.ellipse(8, 0, 22, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.8; ctx.stroke();
    drawFinger(2, -14, 20, 13.5, -0.65);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (type === "chest_curl" || type === "clasp") {
    drawFinger(18, -10, 19, 26, 0.26);
    drawFinger(22, 2, 19, 24, 0.34);
    drawFinger(18, 12, 18, 22, 0.42, true);
    ctx.beginPath(); ctx.ellipse(4, 2, 25, 21, -0.08, 0, Math.PI * 2);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(8, 8, 18, 13, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(4, 2, 25, 21, -0.08, 0, Math.PI * 2);
    ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    drawFinger(-10, -8, 17, 24, -0.62);
    ctx.restore();
    return;
  }

  if (type === "hold_mic") {
    ctx.save();
    ctx.rotate(-0.4);
    roundRectPath(ctx, -6, -42, 14, 58, 5);
    ctx.fillStyle = "#1e293b"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(1, -48, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#94a3b8"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-12, -48); ctx.lineTo(14, -48); ctx.moveTo(1, -62); ctx.lineTo(1, -34); ctx.stroke();
    ctx.restore();
    roundRectPath(ctx, -12, -16, 36, 34, 13);
    ctx.fillStyle = tone.skinLit; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.restore();
    return;
  }

  if (type === "fist") {
    // Cohesive curled 5-fingered cartoon fist (modeled on Ảnh 2 NaruTOI knuckle style!)
    roundRectPath(ctx, -10, -24, 48, 48, 16);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tone.skinShade;
    ctx.fillRect(-10, 4, 52, 24);
    ctx.restore();
    ctx.strokeStyle = inkC; ctx.lineWidth = 5.4; ctx.stroke();
    ctx.strokeStyle = inkC; ctx.lineWidth = 3.8;
    for (const fy of [-10, 1, 12]) {
      ctx.beginPath(); ctx.moveTo(10, fy); ctx.lineTo(35, fy); ctx.stroke();
    }
    roundRectPath(ctx, -8, -19, 30, 15, 7);
    ctx.fillStyle = tone.skinLit; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.stroke();
    ctx.restore();
    return;
  }

  // "relaxed" — Image 1 exact plump cohesive 4-fingered cartoon hand (short crisp dividers, zero skeleton gaps!)
  ctx.save();
  ctx.scale(1.24, 1.24);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  // 4 plump touching fingers drawn first (overlapping palm seamlessly)
  const fingers = [
    [22, -13, 28, 15.6, -0.14, false],
    [28,  -3, 31, 15.8, -0.02, false],
    [26,   7, 29, 15.4,  0.08, false],
    [20,  16, 24, 14.4,  0.22, true],
  ];
  for (const [fx, fy, fw, fh, frot, sh] of fingers) {
    ctx.save();
    ctx.translate(fx, fy); ctx.rotate(frot);
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, fh * 0.48);
    ctx.fillStyle = sh ? tone.skinShade : tone.skinLit; ctx.fill();
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.restore();
  }
  // Soft rounded palm base covering inner finger roots cleanly
  ctx.beginPath(); ctx.ellipse(9, 0, 26, 23, 0, 0, Math.PI * 2);
  ctx.fillStyle = tone.skinLit; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.beginPath(); ctx.ellipse(12, 11, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = inkC; ctx.lineWidth = 4.6; ctx.stroke();
  // Smooth inner palm cap hiding inner finger butt arcs while keeping crisp outer dividers!
  ctx.fillStyle = tone.skinLit;
  ctx.beginPath(); ctx.ellipse(12, -2, 20, 17, 0, 0, Math.PI * 2); ctx.fill();
  // Subtle rounded thumb tucked along upper edge
  drawFinger(4, -18, 22, 13.8, -0.68);
  ctx.restore();
  ctx.restore();
}

function drawInterlockedCradleHands(ctx, cx, cy, tone) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sx * 24, 2, 22, 25, sx * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = sx < 0 ? tone.skinLit : tone.skinMid; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
  }
  [-16, -5, 6, 17].forEach((ry, i) => {
    const ox = i % 2 === 0 ? -4 : 4;
    roundRectPath(ctx, -20 + ox, ry - 5.5, 40, 11.5, 5.8);
    ctx.fillStyle = i % 2 === 0 ? tone.skinLit : tone.skinMid; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
  });
  ctx.restore();
}

function drawShoe(ctx, x, y, facing, color, accent, isSlide = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (isSlide) {
    // Image 1 exact chunky white sole + cobalt-blue casual shoe + pale lavender-white toe box!
    roundRectPath(ctx, -32, -12, 72, 18, 8);
    ctx.fillStyle = "#f4f6fc"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-29, -8);
    ctx.quadraticCurveTo(-29, -28, -2, -26);
    ctx.lineTo(26, -15);
    ctx.quadraticCurveTo(38, -11, 37, -5);
    ctx.lineTo(-29, -5);
    ctx.closePath();
    ctx.fillStyle = "#2b6cd4"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    // Pale white toe cap stripe
    ctx.beginPath();
    ctx.moveTo(10, -21);
    ctx.lineTo(28, -14);
    ctx.quadraticCurveTo(36, -11, 35, -6);
    ctx.lineTo(6, -6);
    ctx.closePath();
    ctx.fillStyle = "#eef2fc"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-27, 2);
    ctx.quadraticCurveTo(-29, -24, 0, -24);
    ctx.lineTo(28, -13);
    ctx.quadraticCurveTo(44, -9, 42, 4);
    ctx.lineTo(-27, 4);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(-28, -4, 70, 9);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

// Chubby baby feet facing camera for sit_floor toddlers (Ảnh 6!)
function drawBabyFloorFoot(ctx, x, y, tone, isBare = false, shoeColor = "#e8b93a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 38, 0, 0, Math.PI * 2);
  ctx.fillStyle = isBare ? tone.skinLit : shoeColor; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.stroke();
  if (isBare) {
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath(); ctx.ellipse(0, 14, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
    for (const [tx, ty, tr] of [[-14, -18, 6], [-4, -22, 6.2], [7, -21, 5.8], [16, -16, 5]]) {
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinShade; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "rgba(36,27,75,0.35)"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 2, 18, 0.3, Math.PI - 0.3); ctx.stroke();
  }
  ctx.restore();
}

// Big-Head Low-Set TOI Facial Rig with 2D Gaze Tracking, 16 continuous expressions & phoneme mouthWidth!
function drawToiFace(ctx, hx, hy, rx, ry, view, face, mouthOpen, mouthWidth, blink, opts = {}) {
  if (view === "back" || view === "backQuarter") return;
  const { isChild = false, isPhonePose = false, isHero = false, isBaldHoodie = false, isFemale = false, hasCookieCrumb = false, glasses = false, tone = getTonePalette("warm_indoor"), lookX = 0, lookY = 0, t = 0 } = opts;

  const shiftX = view === "threeQuarter" ? 28 : view === "profile" ? 68 : 0;
  // Low-set chibi eyes leaving ~58% upper forehead dome (exact Image 1 & irlvsHaVVl4!)
  const eyeY = hy + ry * (isChild ? 0.21 : isBaldHoodie ? 0.17 : 0.18);
  const browY = eyeY - (isChild ? 38 : isBaldHoodie ? 41 : 40) + face.browY * 20;
  // Tucked chibi mouth close to the lower eye line
  const mouthY = eyeY + (isChild ? 36 : isBaldHoodie ? 46 : 42);
  const eyeSep = view === "threeQuarter" ? (isChild ? 44 : 46) : (isChild ? 56 : isBaldHoodie ? 54 : 52);
  const eyeSlots = view === "profile"
    ? [{ ex: hx + shiftX, scX: 0.78, idx: 0 }]
    : [
      { ex: hx + shiftX - eyeSep, scX: view === "threeQuarter" ? 0.88 : 1.0, idx: 0 },
      { ex: hx + shiftX + eyeSep * (view === "threeQuarter" ? 0.86 : 1.0), scX: 1.0, idx: 1 },
    ];

  // Gaze vector (auto-look down at phone in isPhonePose!)
  const gx = (lookX || 0) * 11;
  const gy = (isPhonePose ? Math.max(lookY || 0, 0.38) : (lookY || 0)) * 9;

  // Soft rosy airbrushed cheek blush (clipped inside head cranium)
  if (!opts.noBlush && face.blush > 0.04) {
    ctx.save();
    for (const sl of eyeSlots) {
      const bx = sl.ex + (sl.idx === 0 ? -24 : 24);
      const bg = ctx.createRadialGradient(bx, eyeY + 28, 2, bx, eyeY + 28, 28);
      bg.addColorStop(0, `rgba(244, 128, 144, ${face.blush})`);
      bg.addColorStop(1, "rgba(244, 128, 144, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(bx, eyeY + 28, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Expressive eyebrows (sculpted tapered V-brows on NaruTOI hero, thick rounded capsule brows on hoodie/TOI!)
  const inkC = (tone && tone.ink) || INK;
  ctx.save();
  if (isHero) {
    ctx.fillStyle = inkC;
    eyeSlots.forEach((sl) => {
      const s = sl.idx === 0 ? -1 : 1; // -1 = left eye (viewer left), +1 = right eye (viewer right)
      const bw = 34 * sl.scX;
      // Confident hero V-angle in neutral/happy/smug states; honors angry/worried/shock tilts too!
      let innerY = browY + 8;
      let outerY = browY - 12;
      if (face.brows === "worried") { innerY = browY - 10; outerY = browY + 8; }
      else if (face.brows === "angry") { innerY = browY + 14; outerY = browY - 14; }
      else if (face.brows === "raised_one" && sl.idx === 1) { innerY -= 12; outerY -= 16; }
      const ix = sl.ex - s * (bw * 0.62);
      const ox = sl.ex + s * (bw * 1.18);
      ctx.beginPath();
      ctx.moveTo(ix, innerY - 9);
      ctx.lineTo(ox, outerY - 5);
      ctx.quadraticCurveTo(ox + s * 6, outerY + 1, ox - s * 4, outerY + 6);
      ctx.lineTo(ix - s * 2, innerY + 8);
      ctx.quadraticCurveTo(ix - s * 9, innerY + 1, ix, innerY - 9);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    ctx.strokeStyle = inkC;
    ctx.lineWidth = isBaldHoodie ? 15.5 : isChild ? 10.2 : 10.8;
    ctx.lineCap = "round";
    eyeSlots.forEach((sl) => {
      const bw = (isChild ? 20 : isBaldHoodie ? 33 : 27) * sl.scX;
      let tilt = face.browTilt * 11 * (sl.idx === 0 ? 1 : -1);
      let dy = 0;
      if (face.brows === "raised_one" && sl.idx === 1) dy = -12;
      else if (face.brows === "smug") { dy = sl.idx === 1 ? -11 : 4; tilt = sl.idx === 0 ? 5 : -6; }
      else if (isBaldHoodie && Math.abs(face.browTilt) < 0.1) tilt = sl.idx === 0 ? -3.5 : 3.5;
      ctx.beginPath();
      ctx.moveTo(sl.ex - bw, browY + dy - tilt);
      ctx.quadraticCurveTo(sl.ex, browY + dy - (isChild ? 9 : isFemale ? 8 : 5), sl.ex + bw, browY + dy + tilt);
      ctx.stroke();
    });
  }
  ctx.restore();

  // Deep-indigo glossy oval eyes with 2D gaze, royal-blue/violet lower crescent, variable eyelids & eyelash flicks!
  eyeSlots.forEach((sl) => {
    const keepHeroOpen = isHero && face.eyes === "happy";
    const open = (blink || face.eyes === "closed") ? 0.02 : clamp01((keepHeroOpen ? 0.98 : face.mo) * (sl.idx === 1 ? (face.moP || 1) : 1) * (isPhonePose && face.eyes === "normal" ? 0.56 : 1.0));
    const erx = (isChild ? 21 : isHero ? 26 : isBaldHoodie ? 25 : 23) * sl.scX;
    const ery = (isChild ? 27 : isHero ? 33 : isBaldHoodie ? 30 : 30) * (face.eyes === "wide" ? 1.12 : 1.0);

    if (open <= 0.10) {
      ctx.strokeStyle = inkC; ctx.lineWidth = 9.4; ctx.lineCap = "round";
      ctx.beginPath();
      if (face.eyes === "happy" && !isHero) {
        ctx.arc(sl.ex, eyeY + 10, erx * 0.90, Math.PI * 1.12, Math.PI * 1.88);
      } else {
        ctx.moveTo(sl.ex - erx, eyeY + 2);
        ctx.quadraticCurveTo(sl.ex, eyeY + 12, sl.ex + erx, eyeY + 2);
      }
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.beginPath(); ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2); ctx.clip();
    const irisSc = face.co || 1.0;
    const ix = sl.ex + gx;
    const iy = eyeY + gy;
    ctx.fillStyle = isHero ? "#14173e" : "#221646";
    ctx.fillRect(sl.ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, ery * 2 + 4);
    if (irisSc < 0.85) {
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(sl.ex - erx - 2, eyeY - ery - 2, erx * 2 + 4, ery * 2 + 4);
      ctx.fillStyle = isHero ? "#14173e" : "#221646";
      ctx.beginPath(); ctx.ellipse(ix, iy, erx * irisSc, ery * irisSc, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Authentic TOI eye speculars: muted deep-violet lower tint & ONE crisp highlight on non-hero adults;
    // keep vivid violet glow & double sparkle dot on children & NaruTOI hero!
    if (isChild || isHero) {
      ctx.fillStyle = isHero ? "#2b56ad" : "#4d3c94";
      ctx.beginPath(); ctx.ellipse(ix, iy + ery * 0.66 * irisSc, erx * 0.86 * irisSc, ery * 0.42 * irisSc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(ix - erx * 0.30 * irisSc, iy - ery * 0.28 * irisSc, erx * 0.34 * irisSc, ery * 0.28 * irisSc, -0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ix + erx * 0.28 * irisSc, iy + ery * 0.22 * irisSc, Math.max(3.6, erx * 0.16 * irisSc), 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "rgba(72, 52, 138, 0.34)";
      ctx.beginPath(); ctx.ellipse(ix, iy + ery * 0.66 * irisSc, erx * 0.84 * irisSc, ery * 0.38 * irisSc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(ix - erx * 0.30 * irisSc, iy - ery * 0.28 * irisSc, erx * 0.33 * irisSc, ery * 0.26 * irisSc, -0.22, 0, Math.PI * 2); ctx.fill();
    }

    // Variable upper eyelid drop (half-lid / smug / phone gaze!)
    if (open < 0.78) {
      const lidY = eyeY - ery + 2 * ery * (1 - open) * 0.84;
      ctx.fillStyle = tone.skinMid;
      ctx.fillRect(sl.ex - erx - 4, eyeY - ery - 4, erx * 2 + 8, lidY - (eyeY - ery - 4));
      ctx.strokeStyle = INK; ctx.lineWidth = 10.5;
      ctx.beginPath();
      ctx.moveTo(sl.ex - erx - 4, lidY);
      ctx.lineTo(sl.ex + erx + 4, lidY + (face.eyes === "squint" ? 5 : 0));
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.ellipse(sl.ex, eyeY, erx, ery, 0, 0, Math.PI * 2); ctx.stroke();

    // Delicate outer eyelash flicks on female & pigtail toddler archetypes (Ảnh 6!)
    if (isFemale) {
      const sideDir = sl.idx === 0 ? -1 : 1;
      ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sl.ex + sideDir * (erx - 2), eyeY - ery * 0.35);
      ctx.lineTo(sl.ex + sideDir * (erx + 9), eyeY - ery * 0.65);
      ctx.moveTo(sl.ex + sideDir * erx, eyeY - ery * 0.05);
      ctx.lineTo(sl.ex + sideDir * (erx + 8), eyeY - ery * 0.22);
      ctx.stroke();
    }

    // Glossy tear streams (khoc / buon)
    if (face.le > 0.15) {
      const dropLen = 28 * face.le;
      ctx.save();
      ctx.fillStyle = "rgba(135, 218, 250, 0.85)";
      ctx.beginPath();
      ctx.moveTo(sl.ex - 5, eyeY + ery * 0.8);
      ctx.lineTo(sl.ex + 5, eyeY + ery * 0.8);
      ctx.lineTo(sl.ex + 8, eyeY + ery * 0.8 + dropLen);
      ctx.lineTo(sl.ex - 8, eyeY + ery * 0.8 + dropLen);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sl.ex, eyeY + ery * 0.8 + dropLen + 4, 8.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.strokeStyle = "#4886ab"; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    }
  });

  // Round gold/indigo glasses (Teacher / MP / Cartographer / Judge / Detective)
  if (glasses && !opts.rockSunglasses) {
    const gCol = opts.glassesColor || "#d9a940";
    ctx.save();
    eyeSlots.forEach((sl) => {
      const gr = 31 * sl.scX;
      ctx.beginPath(); ctx.arc(sl.ex, eyeY + 2, gr, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fill();
      ctx.save(); ctx.clip();
      const sw = ((t * 0.65) % 2.4) - 0.6;
      ctx.strokeStyle = "rgba(255,255,255,0.52)"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(sl.ex - gr + sw * gr * 1.4, eyeY + gr); ctx.lineTo(sl.ex - gr * 0.2 + sw * gr * 1.4, eyeY - gr); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = gCol; ctx.lineWidth = 5.4; ctx.stroke();
    });
    if (eyeSlots.length === 2) {
      ctx.strokeStyle = gCol; ctx.lineWidth = 5.0;
      ctx.beginPath(); ctx.moveTo(eyeSlots[0].ex + 31, eyeY); ctx.quadraticCurveTo(hx + shiftX, eyeY - 9, eyeSlots[1].ex - 31, eyeY); ctx.stroke();
    }
    ctx.restore();
  }
  // 80s Rock Star tinted sunglasses (slides off when angry/swiping bowl!)
  if (opts.rockSunglasses) {
    ctx.save();
    eyeSlots.forEach((sl) => {
      roundRectPath(ctx, sl.ex - 32, eyeY - 22, 64, 44, 12);
      ctx.fillStyle = "rgba(22,18,34,0.88)"; ctx.fill();
      ctx.strokeStyle = "#c89a32"; ctx.lineWidth = 5.2; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.42)"; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(sl.ex - 16, eyeY + 14); ctx.lineTo(sl.ex + 6, eyeY - 14); ctx.stroke();
    });
    if (eyeSlots.length === 2) {
      ctx.strokeStyle = "#c89a32"; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(eyeSlots[0].ex + 30, eyeY - 8); ctx.lineTo(eyeSlots[1].ex - 30, eyeY - 8); ctx.stroke();
    }
    ctx.restore();
  }
  // Character mustache (Banker / Shipowner / Shopkeeper / Sheriff)
  if (opts.mustache) {
    const isBig = opts.mustache === "big";
    ctx.save();
    ctx.fillStyle = opts.mustacheColor || "#362520";
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.2; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(hx + shiftX, mouthY - 18);
    ctx.bezierCurveTo(hx + shiftX - (isBig ? 28 : 20), mouthY - 30, hx + shiftX - (isBig ? 66 : 44), mouthY - 8, hx + shiftX - (isBig ? 62 : 40), mouthY + (isBig ? 8 : -2));
    ctx.quadraticCurveTo(hx + shiftX - (isBig ? 26 : 16), mouthY + (isBig ? 4 : -4), hx + shiftX, mouthY - 6);
    ctx.quadraticCurveTo(hx + shiftX + (isBig ? 26 : 16), mouthY + (isBig ? 4 : -4), hx + shiftX + (isBig ? 62 : 40), mouthY + (isBig ? 8 : -2));
    ctx.bezierCurveTo(hx + shiftX + (isBig ? 66 : 44), mouthY - 8, hx + shiftX + (isBig ? 28 : 20), mouthY - 30, hx + shiftX, mouthY - 18);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Temple sweat drop when anxious/shocked (soc / hoang / ngai)
  if (face.moHoi > 0.2) {
    ctx.save();
    const sx = hx + rx * 0.66;
    const sy = hy - ry * 0.06 + (face.moHoi * 8);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 24);
    ctx.quadraticCurveTo(sx + 18, sy + 6, sx, sy + 18);
    ctx.quadraticCurveTo(sx - 18, sy + 6, sx, sy - 24);
    ctx.fillStyle = "#b5e7fa"; ctx.fill();
    ctx.strokeStyle = "#3a6e91"; ctx.lineWidth = 3.8; ctx.stroke();
    ctx.restore();
  }

  // Crimson 4-arc anime anger vein (💢) on gian / het (learned from stickman-shorts draw.js!)
  if (opts.emotion === "gian" || opts.emotion === "het") {
    ctx.save();
    const vx = hx - rx * 0.48;
    const vy = hy - ry * 0.50;
    const vr = Math.max(8, rx * 0.08);
    ctx.strokeStyle = "#c3262e";
    ctx.lineWidth = 7.4;
    ctx.lineCap = "round";
    for (const [ax, ay, sa] of [[-1, -1, 0], [1, -1, Math.PI * 0.5], [1, 1, Math.PI], [-1, 1, Math.PI * 1.5]]) {
      ctx.beginPath();
      ctx.arc(vx + ax * vr * 1.32, vy + ay * vr * 1.32, vr, sa, sa + Math.PI * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Mouth / phoneme-modulated lip-sync D-mouth (sleeping 'ngu' keeps calm closed mouth!)
  if (opts.emotion === "ngu") mouthOpen = Math.min(mouthOpen, 0.08);
  const mx = hx + shiftX;
  const wMul = Math.max(0.62, Math.min(1.22, mouthWidth || 1.0));
  const keepFlatMood = (face.mouth === "flat" && mouthOpen < 0.34);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (mouthOpen > 0.14 && !keepFlatMood) {
    const mw = (20 + mouthOpen * 11) * wMul;
    const mh = 11 + mouthOpen * 18;
    const isSombre = ["flat", "sad", "sad_open", "sad_grit"].includes(face.mouth);
    if (isSombre) {
      ctx.beginPath();
      ctx.ellipse(mx, mouthY + 5, mw * 0.62, mh * 0.46, 0, 0, Math.PI * 2);
      ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "#e580b2";
      ctx.beginPath(); ctx.ellipse(mx, mouthY + 5 + mh * 0.34, mw * 0.44, mh * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.lineWidth = 4.6; ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mx - mw, mouthY - 3);
      ctx.lineTo(mx + mw, mouthY - 3);
      ctx.quadraticCurveTo(mx + mw * 0.85, mouthY + mh * 1.15, mx, mouthY + mh * 1.25);
      ctx.quadraticCurveTo(mx - mw * 0.85, mouthY + mh * 1.15, mx - mw, mouthY - 3);
      ctx.closePath();
      ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = "#e580b2";
      ctx.beginPath(); ctx.ellipse(mx, mouthY + mh * 0.88, mw * 0.68, mh * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.lineWidth = 5.0; ctx.stroke();
    }
  } else if (face.mouth === "smile_wide" || face.mouth === "laugh_open" || face.mouth === "shout") {
    const isShout = face.mouth === "shout";
    const mw = (isShout ? 28 : 24) * wMul;
    const mh = isShout ? 32 : 25;
    ctx.beginPath();
    ctx.moveTo(mx - mw, mouthY - 4);
    ctx.quadraticCurveTo(mx, mouthY + mh, mx + mw, mouthY - 4);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + mh * 0.58, mw * 0.62, mh * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    if (face.mouth === "laugh_open" || isShout) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(mx - mw, mouthY - 5, mw * 2, 7);
    }
    ctx.restore();
    ctx.lineWidth = 5.0; ctx.stroke();
  } else if (face.mouth === "o_shock") {
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 5, 13 * wMul, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = "#e580b2";
    ctx.beginPath(); ctx.ellipse(mx, mouthY + 14, 8 * wMul, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (face.mouth === "smirk") {
    ctx.beginPath();
    ctx.moveTo(mx - 18, mouthY + 2);
    ctx.quadraticCurveTo(mx + 4, mouthY + 5, mx + 22, mouthY - 9);
    ctx.stroke();
  } else if (face.mouth === "wavy_smile") {
    ctx.beginPath();
    ctx.moveTo(mx - 18, mouthY);
    ctx.quadraticCurveTo(mx - 9, mouthY + 6, mx, mouthY);
    ctx.quadraticCurveTo(mx + 9, mouthY - 6, mx + 18, mouthY);
    ctx.stroke();
  } else if (isHero && (face.mouth === "smile" || face.mouth === "smile_wide" || face.mouth === "smirk") && mouthOpen <= 0.14) {
    // Exact Ảnh 2 ("NaruTOI") confident upturned hero smirk with left cheek-dimple tick!
    ctx.lineWidth = 6.6;
    ctx.strokeStyle = inkC;
    ctx.beginPath();
    ctx.moveTo(mx - 30, mouthY - 8);
    ctx.quadraticCurveTo(mx - 2, mouthY + 14, mx + 28, mouthY + 2);
    ctx.stroke();
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(mx - 34, mouthY - 14);
    ctx.lineTo(mx - 26, mouthY - 2);
    ctx.stroke();
  } else if (face.mouth === "flat") {
    ctx.lineWidth = 10.2;
    ctx.beginPath(); ctx.moveTo(mx - 16, mouthY + 2); ctx.lineTo(mx + 16, mouthY + 2); ctx.stroke();
  } else if (face.mouth === "sad" || face.mouth === "sad_grit" || face.mouth === "sad_open") {
    ctx.beginPath(); ctx.arc(mx, mouthY + 18, 18, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(mx, mouthY - 12, 22, Math.PI * 0.24, Math.PI * 0.76); ctx.stroke();
  }
  ctx.restore();

  // Cute cookie crumb stuck near corner of mouth (Ảnh 6 baby eating cookie!)
  if (hasCookieCrumb) {
    ctx.fillStyle = "#d99d4e"; ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(mx + 22, mouthY + 8, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Image 1 exact golden-amber whistle held snugly right between lips!
  if (opts.whistleInMouth) {
    ctx.save();
    ctx.translate(mx + 2, mouthY + 2);
    ctx.rotate(0.14);
    ctx.fillStyle = "#f6ad3c"; ctx.strokeStyle = inkC; ctx.lineWidth = 5.0; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.arc(0, 10, 14.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, -8, -9, 24, 16, 6);
    ctx.fillStyle = "#e08e20"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-1, 10, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#b45309"; ctx.fill();
    ctx.restore();
  }
  // Cute cyan baby pacifier (irlvsHaVVl4 #02, #04!)
  if (opts.pacifier) {
    ctx.save();
    ctx.translate(mx, mouthY + 6);
    ctx.fillStyle = "#4cc9f0"; ctx.strokeStyle = inkC; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#88d4f7"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 12, 11, 0, Math.PI * 2);
    ctx.strokeStyle = "#4cc9f0"; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = inkC; ctx.lineWidth = 3.6; ctx.stroke();
    ctx.restore();
  }
}

// Exact Ảnh 2 ("NaruTOI") 7-spike golden crown hair with 3 crisp pale-lemon diamond facets & 5 sharp W-bangs!
function drawHeroSpikyHair(ctx, hx, hy, rx, ry, st, isBack, inkC = HERO_INK) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const traceHair = () => {
    ctx.beginPath();
    // Start at sharp left cheek sideburn tip
    ctx.moveTo(-rx * 0.90, 22);
    ctx.lineTo(-rx * 1.00, -14);
    ctx.lineTo(-rx * 1.24, -22);
    // Spike 1 (far-left outer wing)
    ctx.lineTo(-rx * 1.08, -64);
    ctx.lineTo(-rx * 1.38, -94);
    ctx.lineTo(-rx * 0.94, -106);
    // Spike 2 (upper-left)
    ctx.lineTo(-rx * 1.02, -162);
    ctx.lineTo(-rx * 0.44, -138);
    // Spike 3 (tall center crown peak — Iconic NaruTOI silhouette!)
    ctx.lineTo(0, -ry * 1.62);
    ctx.lineTo(rx * 0.44, -138);
    // Spike 4 (upper-right)
    ctx.lineTo(rx * 1.02, -162);
    ctx.lineTo(rx * 0.94, -106);
    // Spike 5 (far-right outer wing)
    ctx.lineTo(rx * 1.38, -94);
    ctx.lineTo(rx * 1.08, -64);
    ctx.lineTo(rx * 1.24, -22);
    ctx.lineTo(rx * 1.00, -14);
    // Sharp right cheek sideburn tip
    ctx.lineTo(rx * 0.90, 22);
    if (isBack) {
      ctx.quadraticCurveTo(0, ry * 0.72, -rx * 0.90, 22);
    } else {
      // 5 bold sharp W-shaped forehead bangs dipping right above the angled hero eyebrows!
      ctx.lineTo(rx * 0.74, -10);
      ctx.lineTo(rx * 0.56, -42);
      ctx.lineTo(rx * 0.34, 4);
      ctx.lineTo(rx * 0.14, -44);
      ctx.lineTo(-rx * 0.04, -2);
      ctx.lineTo(-rx * 0.24, -46);
      ctx.lineTo(-rx * 0.48, 2);
      ctx.lineTo(-rx * 0.62, -44);
      ctx.lineTo(-rx * 0.76, -12);
      ctx.lineTo(-rx * 0.90, 22);
    }
    ctx.closePath();
  };

  // Golden crown gradient fill
  traceHair();
  const hg = ctx.createLinearGradient(-rx * 0.4, -ry * 1.62, rx * 0.5, 16);
  hg.addColorStop(0, "#ffe452");
  hg.addColorStop(0.55, "#ffc82c");
  hg.addColorStop(1, "#f2a61c");
  ctx.fillStyle = hg; ctx.fill();

  ctx.save();
  traceHair();
  ctx.clip();
  // Warm amber-orange cel-shadow band hugging lower bangs, sideburns & right spike undersides
  ctx.fillStyle = "#ea9615";
  ctx.beginPath();
  ctx.moveTo(-rx * 1.45, -18);
  ctx.lineTo(-rx * 1.02, -48);
  ctx.lineTo(-rx * 0.54, -28);
  ctx.lineTo(-rx * 0.26, -54);
  ctx.lineTo(0, -26);
  ctx.lineTo(rx * 0.30, -56);
  ctx.lineTo(rx * 0.72, -32);
  ctx.lineTo(rx * 1.12, -88);
  ctx.lineTo(rx * 1.45, -95);
  ctx.lineTo(rx * 1.45, 40);
  ctx.lineTo(-rx * 1.45, 40);
  ctx.closePath();
  ctx.fill();

  // Upper bright yellow edge rim glow along top spikes
  ctx.fillStyle = "#ffec7d";
  ctx.beginPath();
  ctx.moveTo(-rx * 1.10, -162); ctx.lineTo(0, -ry * 1.62); ctx.lineTo(rx * 0.65, -125);
  ctx.lineTo(0, -ry * 1.38); ctx.lineTo(-rx * 0.76, -118); ctx.closePath();
  ctx.fill();

  // 3 Signature crisp pale-lemon geometric diamond/rhombus facets across the crown (Exact Ảnh 2!)
  ctx.fillStyle = "#fff59e";
  const diamonds = [
    [-rx * 0.58, -ry * 0.66, 30, 32],
    [         0, -ry * 0.76, 34, 36],
    [ rx * 0.58, -ry * 0.66, 30, 32],
  ];
  for (const [dx, dy, dw, dh] of diamonds) {
    ctx.beginPath();
    ctx.moveTo(dx, dy - dh);
    ctx.lineTo(dx + dw, dy);
    ctx.lineTo(dx, dy + dh);
    ctx.lineTo(dx - dw, dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  traceHair();
  ctx.strokeStyle = inkC; ctx.lineWidth = 6.8; ctx.stroke();
  ctx.restore();
}

function drawHeadAssembly(ctx, st, hx, hy, view, tone, face, mouthOpen, mouthWidth, blink, opts = {}) {
  const isChild = Boolean(st.isChild);
  const isHero = st.archetype === "hero_muscle";
  const isBaldHoodie = st.archetype === "blue_hoodie_bald";
  const isMom = st.archetype === "mom_cardigan";
  const isBack = view === "back" || view === "backQuarter";

  // TRUE BIG-HEAD CHIBI RADII (Image 1 wide cute mochi oval on bald hoodie!)
  const rx = (isChild ? (st.bigEars ? 156 : 166) : isBaldHoodie ? 158 : isHero ? 148 : 144) * st.headScale;
  const ry = (isChild ? 148 : isBaldHoodie ? 146 : isHero ? 140 : 138) * st.headScale;

  // Big cute round ears (Ảnh 6 overalls kid!)
  if (st.bigEars) {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(hx + sx * (rx + 18), hy + 18, 36, 40, sx * -0.1, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinMid; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(hx + sx * (rx + 18), hy + 20, 18, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinShade; ctx.fill();
    }
    ctx.restore();
  }

  // Mom's / Teacher's delicate ear + lavender-pearl stud & gold drop earring (Ảnh 2 right!)
  if (st.earrings) {
    ctx.save();
    const drawEarAndDrop = (ex, sideSign) => {
      ctx.beginPath(); ctx.ellipse(ex, hy + 16, 17, 24, sideSign * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = tone.skinMid; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ex - sideSign * 2, hy + 38, 9, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e0d8f5"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ex - sideSign * 4, hy + 58, 8.5, 13, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = "#f2b82e"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
    };
    if (view === "front" || view === "back") {
      drawEarAndDrop(hx - rx + 2, -1);
      drawEarAndDrop(hx + rx - 2, 1);
    } else {
      drawEarAndDrop(view === "backQuarter" ? hx - rx * 0.35 : hx - rx * 0.94, -1);
    }
    ctx.restore();
  }

  if (st.hairStyle === "curly_afro" && !isBack) {
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.beginPath(); ctx.arc(hx + Math.cos(a) * rx * 0.94, hy - 20 + Math.sin(a) * ry * 0.85, 42, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // Head silhouette with warm porcelain-peach gradient + clipped shadow crescent & warm rim
  const traceHead = (yOff = 0, pad = 0) => {
    const rpx = rx + pad;
    const rpy = ry + pad;
    const hyy = hy + yOff;
    ctx.beginPath();
    if (isChild && !st.bigEars) {
      // Adorable pear-cheeked giant baby head (Ảnh 2 & Ảnh 6!)
      ctx.moveTo(hx, hyy - rpy);
      ctx.bezierCurveTo(hx + rpx * 0.94, hyy - rpy, hx + rpx * 1.12, hyy + rpy * 0.18, hx + rpx * 0.96, hyy + rpy * 0.64);
      ctx.quadraticCurveTo(hx + rpx * 0.72, hyy + rpy * 1.03, hx, hyy + rpy * 1.01);
      ctx.quadraticCurveTo(hx - rpx * 0.72, hyy + rpy * 1.03, hx - rpx * 0.96, hyy + rpy * 0.64);
      ctx.bezierCurveTo(hx - rpx * 1.12, hyy + rpy * 0.18, hx - rpx * 0.94, hyy - rpy, hx, hyy - rpy);
    } else {
      ctx.ellipse(hx, hyy, rpx, rpy, 0, 0, Math.PI * 2);
    }
  };
  ctx.save();
  const inkC = (tone && tone.ink) || INK;
  // Shifted-ellipse tapered outline (slightly heavier under chin like TOI & stickman-shorts!)
  traceHead(2.4, (isHero ? 6.8 : OUTER_INK * 1.15) * 0.56);
  ctx.fillStyle = inkC; ctx.fill();

  traceHead(0, 0);
  const hg = ctx.createLinearGradient(hx - rx * 0.65, hy - ry * 0.75, hx + rx * 0.75, hy + ry * 0.85);
  hg.addColorStop(0, tone.skinLit); hg.addColorStop(0.68, tone.skinMid); hg.addColorStop(1, tone.skinMid);
  ctx.fillStyle = hg; ctx.fill();

  // Light from upper-left → soft 2-tone cel-shadow crescent on RIGHT cheek & jaw (Exact Ảnh 1 & Ảnh 2!)
  ctx.save();
  traceHead(0, 0);
  ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.fillRect(hx - rx - 10, hy - ry - 10, rx * 2 + 20, ry * 2 + 20);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(hx - rx * 0.14, hy - ry * 0.08, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  // Subtle forehead cast shadow right underneath NaruTOI jagged W-bangs!
  if (st.hairStyle === "spiky_blonde_hero" && !isBack) {
    ctx.fillStyle = tone.skinShade;
    ctx.beginPath();
    ctx.moveTo(hx - rx, hy - ry);
    ctx.lineTo(hx + rx, hy - ry);
    ctx.lineTo(hx + rx * 0.82, hy + 6);
    ctx.lineTo(hx + rx * 0.56, hy - 26);
    ctx.lineTo(hx + rx * 0.34, hy + 18);
    ctx.lineTo(hx + rx * 0.14, hy - 28);
    ctx.lineTo(hx - rx * 0.04, hy + 14);
    ctx.lineTo(hx - rx * 0.24, hy - 30);
    ctx.lineTo(hx - rx * 0.48, hy + 18);
    ctx.lineTo(hx - rx * 0.64, hy - 28);
    ctx.lineTo(hx - rx * 0.86, hy + 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = tone.rim; ctx.lineWidth = 8.0;
  ctx.beginPath(); ctx.arc(hx - 2, hy - 2, rx * 0.94, Math.PI * 0.92, Math.PI * 1.48); ctx.stroke();
  ctx.restore();

  traceHead(0, 0); ctx.strokeStyle = inkC; ctx.lineWidth = isHero ? 6.8 : OUTER_INK * 0.94; ctx.stroke();
  ctx.restore();

  drawToiFace(ctx, hx, hy, rx, ry, view, face, mouthOpen, mouthWidth, blink, {
    isChild, isHero, isBaldHoodie, isFemale: Boolean(st.isFemale), noBlush: st.noBlush,
    hasCookieCrumb: Boolean(st.hasCookie), glasses: Boolean(st.glasses), glassesColor: st.glassesColor,
    rockSunglasses: Boolean(st.sunglasses && !opts.sunglassesOff),
    mustache: st.mustache, mustacheColor: st.hair,
    whistleInMouth: Boolean(opts.whistleInMouth), pacifier: Boolean(opts.pacifier),
    tone, ...opts,
  });

  // Pencil tucked behind ear (Cartographers)
  if (st.earPencil && !isBack) {
    ctx.save();
    ctx.translate(hx + rx * 0.92, hy - 10);
    ctx.rotate(-0.48);
    roundRectPath(ctx, -6, -42, 12, 58, 3);
    ctx.fillStyle = "#f2c14e"; ctx.fill(); ctx.strokeStyle = inkC; ctx.lineWidth = 4.0; ctx.stroke();
    ctx.restore();
  }

  if (st.hairStyle === "bald") return;

  if (st.hairStyle === "spiky_blonde_hero") {
    drawHeroSpikyHair(ctx, hx, hy, rx, ry, st, isBack, inkC);
  } else if (st.hairStyle === "shaggy_rock") {
    // 80s Rock Star golden layered wavy mane in crisp TOI cel style!
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = inkC; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.15, hy + ry * 0.65);
    ctx.lineTo(hx - rx * 1.08, hy - 20);
    ctx.lineTo(hx - rx * 1.24, hy - 68);
    ctx.lineTo(hx - rx * 0.72, hy - ry * 1.16);
    ctx.lineTo(hx - rx * 0.12, hy - ry * 1.04);
    ctx.lineTo(hx + rx * 0.36, hy - ry * 1.18);
    ctx.lineTo(hx + rx * 0.96, hy - ry * 0.92);
    ctx.lineTo(hx + rx * 1.24, hy - 48);
    ctx.lineTo(hx + rx * 1.16, hy + ry * 0.65);
    if (isBack) {
      ctx.quadraticCurveTo(hx, hy + ry * 0.96, hx - rx * 1.15, hy + ry * 0.65);
    } else {
      ctx.quadraticCurveTo(hx + rx * 0.85, hy + 10, hx + rx * 0.76, hy - 36);
      ctx.lineTo(hx + rx * 0.42, hy - 66);
      ctx.lineTo(hx + 6, hy - 44);
      ctx.lineTo(hx - rx * 0.36, hy - 68);
      ctx.lineTo(hx - rx * 0.74, hy - 34);
      ctx.quadraticCurveTo(hx - rx * 0.88, hy + 14, hx - rx * 1.15, hy + ry * 0.65);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = st.hairHi; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(hx, hy - ry * 0.25, rx * 0.76, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "judge_wig") {
    // Classic curled white parliamentary judge wig
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = inkC; ctx.lineWidth = OUTER_INK;
    ctx.beginPath(); ctx.arc(hx, hy - 14, rx * 1.08, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(hx + rx * 0.65, hy - ry * 0.56, hx, hy - ry * 0.64);
    ctx.quadraticCurveTo(hx - rx * 0.65, hy - ry * 0.56, hx - rx * 1.08, hy - 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(hx + sx * (rx * 1.00), hy - 8 + i * 34, 30, 20, sx * 0.14, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  } else if (st.hairStyle === "sharp_prodigy") {
    // Tall Martial Arts Prodigy ("Long"): sharp layered blue-black anime bangs & swept crown!
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.fillStyle = st.hair; ctx.strokeStyle = inkC; ctx.lineWidth = OUTER_INK * 1.08;
    ctx.beginPath();
    ctx.moveTo(hx - rx * 1.02, hy + 18);
    ctx.lineTo(hx - rx * 1.12, hy - 36);
    ctx.lineTo(hx - rx * 0.86, hy - ry * 0.96);
    ctx.lineTo(hx - rx * 0.24, hy - ry * 1.16);
    ctx.lineTo(hx + rx * 0.22, hy - ry * 1.12);
    ctx.lineTo(hx + rx * 0.86, hy - ry * 0.92);
    ctx.lineTo(hx + rx * 1.14, hy - 32);
    ctx.lineTo(hx + rx * 1.02, hy + 18);
    if (isBack) {
      ctx.quadraticCurveTo(hx, hy + ry * 0.78, hx - rx * 1.02, hy + 18);
    } else {
      ctx.lineTo(hx + rx * 0.78, hy - 14);
      ctx.lineTo(hx + rx * 0.56, hy + 2);
      ctx.lineTo(hx + rx * 0.36, hy - 42);
      ctx.lineTo(hx + rx * 0.08, hy + 12);
      ctx.lineTo(hx - rx * 0.16, hy - 44);
      ctx.lineTo(hx - rx * 0.42, hy + 4);
      ctx.lineTo(hx - rx * 0.64, hy - 34);
      ctx.lineTo(hx - rx * 0.82, hy - 6);
      ctx.lineTo(hx - rx * 1.02, hy + 18);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = st.hairHi || "#3b476e"; ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(hx - rx * 0.58, hy - ry * 0.66);
    ctx.quadraticCurveTo(hx, hy - ry * 0.96, hx + rx * 0.64, hy - ry * 0.62);
    ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "double_sprout") {
    // Ảnh 6 foreground baby golden-brown double-leaf sprout hair tuft!
    ctx.save();
    ctx.translate(hx, hy - ry + 10);
    ctx.lineJoin = "round";
    for (const [ang, lx, ly, rw, rh] of [[-0.55, -24, -22, 22, 46], [0.22, 16, -34, 28, 56]]) {
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (st.hairStyle === "brush_brown") {
    // Ảnh 6 overalls kid spiky flat-top brown brush hair!
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(hx - rx * 0.86, hy - ry * 0.45);
    const spikes = 7;
    for (let i = 0; i <= spikes; i++) {
      const t = i / spikes;
      const sx = lerp(hx - rx * 0.86, hx + rx * 0.86, t);
      ctx.lineTo(sx, hy - ry * 1.06 - (i % 2 === 0 ? 18 : 2));
    }
    ctx.lineTo(hx + rx * 0.86, hy - ry * 0.45);
    ctx.quadraticCurveTo(hx, hy - ry * 0.72, hx - rx * 0.86, hy - ry * 0.45);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "top_bun") {
    // Mom / Teacher sweeping chestnut side-part bangs + 3-coil braided top-bun!
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const bunX = hx - 4;
    const bunY = hy - ry - 24;
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    ctx.beginPath(); ctx.ellipse(bunX - 24, bunY + 4, 30, 25, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bunX + 24, bunY + 4, 30, 25, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(bunX, bunY - 6, 42, 34, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (st.hairband) {
      ctx.strokeStyle = st.hairband; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(bunX, bunY + 18, 28, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    ctx.strokeStyle = st.hairShade; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(bunX, bunY - 6, 26, Math.PI * 0.2, Math.PI * 1.15); ctx.stroke();

    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 5, ry * 0.90, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 6, rx + 5, Math.PI * 0.96, Math.PI * 2.04);
      ctx.quadraticCurveTo(hx + rx * 0.72, hy - ry * 0.42, hx + 22, hy - ry * 0.56);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.34, hx - rx - 4, hy - 4);
      ctx.closePath();
    }
    ctx.fillStyle = st.hair; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.2;
    for (const [sx, sy, cx, cy, ex, ey] of [
      [22, -ry + 8, -22, -ry * 0.76, -rx * 0.78, -28],
      [24, -ry + 10, 4, -ry * 0.72, -rx * 0.42, -52],
      [28, -ry + 12, 64, -ry * 0.76, rx * 0.82, -28],
      [34, -ry + 14, 78, -ry * 0.60, rx * 0.92, -6],
    ]) {
      ctx.beginPath(); ctx.moveTo(hx + sx, hy + sy); ctx.quadraticCurveTo(hx + cx, hy + cy, hx + ex, hy + ey); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "baby_swirl") {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = inkC; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(hx, hy - ry + 8); ctx.bezierCurveTo(hx - 20, hy - ry - 64, hx + 58, hy - ry - 76, hx + 34, hy - ry - 20); ctx.stroke();
    ctx.strokeStyle = st.hair; ctx.lineWidth = 15; ctx.stroke();
    ctx.strokeStyle = st.hairHi || "#7d4cc9"; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(hx + 2, hy - ry - 8); ctx.bezierCurveTo(hx - 10, hy - ry - 52, hx + 44, hy - ry - 62, hx + 32, hy - ry - 28); ctx.stroke();
    ctx.restore();
  } else if (st.hairStyle === "twin_pigtails") {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(hx + sx * (rx * 0.98), hy - ry * 0.48, 42, 58, sx * -0.58, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + sx * (rx * 0.72), hy - ry * 0.62, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#f5c842"; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(hx, hy - 14, rx * 0.98, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath(); ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    // Cute pastel hair clip on right temple (Ảnh 6 girl!)
    if (!isBack) {
      ctx.save(); ctx.translate(hx + rx * 0.56, hy - ry * 0.54); ctx.rotate(0.45);
      roundRectPath(ctx, -18, -8, 36, 16, 5);
      ctx.fillStyle = "#f5c842"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (st.hairStyle === "orange_braid") {
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    // Side braid draped down shoulder (drawn slightly behind/beside crown)
    const bx = isBack ? hx : hx + rx * 0.78;
    const nSeg = isBack ? 6 : 4;
    for (let bi = 0; bi < nSeg; bi++) {
      const by = hy + (isBack ? 40 : 66) + bi * 32;
      ctx.beginPath(); ctx.ellipse(bx + (bi % 2 === 0 ? -4 : 4), by, 24 - bi * 1.6, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
    }
    roundRectPath(ctx, bx - 16, hy + (isBack ? 220 : 184), 32, 14, 6);
    ctx.fillStyle = "#e58a4f"; ctx.fill(); ctx.stroke();
    // Full top-crown coverage (matching top_bun — NO bald forehead dome!)
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 7, ry * 0.94, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 6, rx + 6, Math.PI * 0.94, Math.PI * 2.06);
      ctx.quadraticCurveTo(hx + rx * 0.65, hy - ry * 0.42, hx + 18, hy - ry * 0.56);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.34, hx - rx - 5, hy - 2);
      ctx.closePath();
    }
    ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    // Glossy sunlit hair strand highlights
    ctx.strokeStyle = st.hairHi || "#f5a55e"; ctx.lineWidth = 3.6;
    for (const [sx, sy, cx, cy, ex, ey] of [
      [18, -ry + 8, -28, -ry * 0.78, -rx * 0.78, -28],
      [24, -ry + 10, 62, -ry * 0.76, rx * 0.80, -28],
    ]) {
      ctx.beginPath(); ctx.moveTo(hx + sx, hy + sy); ctx.quadraticCurveTo(hx + cx, hy + cy, hx + ex, hy + ey); ctx.stroke();
    }
    ctx.restore();
  } else if (st.hairStyle === "curly_afro") {
    ctx.save();
    ctx.fillStyle = st.hair; ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    const puffs = [[-96, -86, 46], [-44, -118, 48], [22, -124, 52], [82, -96, 46], [-110, -32, 38], [108, -36, 38], [0, -86, 54]];
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = st.hairHi; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(hx + px, hy + py, pr * 0.56, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK;
    });
    ctx.restore();
  } else {
    ctx.save();
    ctx.beginPath();
    if (isBack) {
      ctx.ellipse(hx, hy - 14, rx + 6, ry * 0.88, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy - 10, rx + 4, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(hx + rx * 0.35, hy - ry * 0.44, hx, hy - ry * 0.52);
      ctx.quadraticCurveTo(hx - rx * 0.45, hy - ry * 0.42, hx - rx - 4, hy - 16);
    }
    ctx.fillStyle = st.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    if (st.beanie) {
      ctx.beginPath(); ctx.arc(hx, hy - 22, rx + 10, Math.PI * 1.04, Math.PI * 1.96);
      ctx.closePath(); ctx.fillStyle = st.beanieCol || "#f59e0b"; ctx.fill(); ctx.stroke();
      roundRectPath(ctx, hx - rx - 9, hy - 36, (rx + 9) * 2, 30, 12);
      ctx.fillStyle = "#fde68a"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Unified Story Hats (Chef Toque, Bowler, Top Hat, Green Visor, Sailor, Fedora, Cowboy!)
  if (st.hat) {
    ctx.save();
    ctx.strokeStyle = inkC; ctx.lineWidth = OUTER_INK; ctx.lineJoin = "round";
    if (st.hat === "chef_toque") {
      ctx.fillStyle = "#faf8f4";
      ctx.beginPath(); ctx.ellipse(hx - 54, hy - ry - 54, 48, 44, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(hx + 54, hy - ry - 54, 48, 44, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(hx, hy - ry - 76, 62, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRectPath(ctx, hx - rx * 0.72, hy - ry - 36, rx * 1.44, 52, 10);
      ctx.fillStyle = "#f2eee6"; ctx.fill(); ctx.stroke();
    } else if (st.hat === "bowler_hat") {
      ctx.fillStyle = "#2b2024";
      ctx.beginPath(); ctx.arc(hx, hy - ry * 0.56, rx * 0.80, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4d1f2b"; ctx.fillRect(hx - rx * 0.79, hy - ry * 0.68, rx * 1.58, 16);
      roundRectPath(ctx, hx - rx * 1.06, hy - ry * 0.56, rx * 2.12, 22, 11);
      ctx.fillStyle = "#24191c"; ctx.fill(); ctx.stroke();
    } else if (st.hat === "top_hat_burgundy") {
      roundRectPath(ctx, hx - rx * 0.72, hy - ry * 1.44, rx * 1.44, ry * 0.96, 10);
      ctx.fillStyle = "#2b2434"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7a2c38"; ctx.fillRect(hx - rx * 0.72, hy - ry * 0.68, rx * 1.44, 22);
      roundRectPath(ctx, hx - rx * 1.12, hy - ry * 0.54, rx * 2.24, 24, 12);
      ctx.fillStyle = "#1f1926"; ctx.fill(); ctx.stroke();
    } else if (st.hat === "green_visor_cap") {
      ctx.fillStyle = "#3d6346";
      ctx.beginPath(); ctx.arc(hx, hy - ry * 0.44, rx * 0.92, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2d7a52";
      ctx.beginPath(); ctx.ellipse(hx + 16, hy - ry * 0.36, rx * 0.98, 22, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (st.hat === "sailor_cap") {
      ctx.fillStyle = "#f7f5f0";
      ctx.beginPath(); ctx.ellipse(hx, hy - ry * 0.78, rx * 0.96, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRectPath(ctx, hx - rx * 0.76, hy - ry * 0.68, rx * 1.52, 24, 6);
      ctx.fillStyle = "#2b466a"; ctx.fill(); ctx.stroke();
    } else if (st.hat === "fedora_hat") {
      ctx.fillStyle = "#5c5349";
      ctx.beginPath(); ctx.moveTo(hx - rx * 0.72, hy - ry * 0.56); ctx.lineTo(hx - rx * 0.54, hy - ry * 1.16);
      ctx.quadraticCurveTo(hx, hy - ry * 1.02, hx + rx * 0.54, hy - ry * 1.16);
      ctx.lineTo(hx + rx * 0.72, hy - ry * 0.56); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2b2522"; ctx.fillRect(hx - rx * 0.70, hy - ry * 0.66, rx * 1.40, 16);
      roundRectPath(ctx, hx - rx * 1.10, hy - ry * 0.56, rx * 2.20, 20, 10);
      ctx.fillStyle = "#4d453d"; ctx.fill(); ctx.stroke();
    } else if (st.hat === "cowboy_hat") {
      ctx.fillStyle = "#8a5a36";
      ctx.beginPath(); ctx.moveTo(hx - rx * 0.66, hy - ry * 0.58); ctx.quadraticCurveTo(hx, hy - ry * 1.42, hx + rx * 0.66, hy - ry * 0.58);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(hx, hy - ry * 0.54, rx * 1.24, 24, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#704628"; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

// Exact Ảnh 2 ("NaruTOI") Broad V-Tapered Muscular Torso + Sky-Blue-Piped Royal-Blue Tank Top + Sculpted Pecs & 6-Pack Abs!
function drawMuscularTorso(ctx, st, tx, topY, botY, isBack, tone) {
  const inkC = (tone && tone.ink) || HERO_INK;
  ctx.save();
  ctx.translate(tx, botY);
  ctx.lineJoin = "round"; ctx.lineCap = "round";

  const h = Math.abs(botY - topY);
  // Broad muscular neck & upper trapezius flaring out to wide heroic shoulders
  const traceNeck = () => {
    ctx.beginPath();
    ctx.moveTo(-102, -h + 4);
    ctx.quadraticCurveTo(-56, -h - 14, -42, -h - 40);
    ctx.lineTo(42, -h - 40);
    ctx.quadraticCurveTo(56, -h - 14, 102, -h + 4);
    ctx.lineTo(96, -h + 52);
    ctx.lineTo(-96, -h + 52);
    ctx.closePath();
  };
  traceNeck(); ctx.fillStyle = tone.skinLit; ctx.fill();
  ctx.save(); traceNeck(); ctx.clip();
  ctx.fillStyle = tone.skinShade;
  ctx.fillRect(-46, -h - 44, 92, 24); // chin cast shadow
  ctx.fillRect(18, -h - 44, 90, 96);  // right-side cel shadow
  ctx.restore();
  traceNeck(); ctx.strokeStyle = inkC; ctx.lineWidth = 6.4; ctx.stroke();

  if (!isBack) {
    // Crisp clavicle & neck sternocleidomastoid lines (exact Ảnh 2 detail!)
    ctx.strokeStyle = inkC; ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-26, -h - 32); ctx.lineTo(-10, -h - 4);
    ctx.moveTo(26, -h - 32); ctx.lineTo(10, -h - 4);
    ctx.moveTo(-64, -h + 8); ctx.quadraticCurveTo(-30, -h + 16, -8, -h + 4);
    ctx.moveTo(64, -h + 8); ctx.quadraticCurveTo(30, -h + 16, 8, -h + 4);
    ctx.stroke();
  }

  // Broad V-tapered tank top (chest ±112 tapering to athletic waist ±76!)
  const traceTank = () => {
    ctx.beginPath();
    ctx.moveTo(-98, -h + 2);
    ctx.lineTo(-52, -h + 2);
    ctx.quadraticCurveTo(0, isBack ? (-h + 26) : (-h + 58), 52, -h + 2);
    ctx.lineTo(98, -h + 2);
    ctx.quadraticCurveTo(92, -h + 62, 114, -h + 74);
    ctx.lineTo(78, 12);
    ctx.quadraticCurveTo(0, 22, -78, 12);
    ctx.lineTo(-114, -h + 74);
    ctx.quadraticCurveTo(-92, -h + 62, -98, -h + 2);
    ctx.closePath();
  };
  traceTank();
  const tg = ctx.createLinearGradient(-114, -h, 114, 20);
  tg.addColorStop(0, "#1c92ff");
  tg.addColorStop(0.55, st.shirt || "#0e7ce8");
  tg.addColorStop(1, st.shirtShade || "#0a4fa8");
  ctx.fillStyle = tg; ctx.fill();

  ctx.save(); traceTank(); ctx.clip();
  // Deep right-side torso shadow plane (light from upper-left!)
  ctx.fillStyle = "#0a4fa8";
  ctx.beginPath();
  ctx.moveTo(46, -h); ctx.lineTo(130, -h); ctx.lineTo(120, 30); ctx.lineTo(28, 30);
  ctx.quadraticCurveTo(56, -h * 0.45, 46, -h); ctx.closePath(); ctx.fill();

  // Bright sky-blue scoop collar & armhole piping bands
  const drawPipe = (fn) => {
    ctx.strokeStyle = inkC; ctx.lineWidth = 21; fn(); ctx.stroke();
    ctx.strokeStyle = st.shirtTrim || "#38adff"; ctx.lineWidth = 11.5; fn(); ctx.stroke();
  };
  drawPipe(() => { ctx.beginPath(); ctx.moveTo(-52, -h + 0); ctx.quadraticCurveTo(0, isBack ? (-h + 26) : (-h + 58), 52, -h + 0); });
  drawPipe(() => { ctx.beginPath(); ctx.moveTo(-98, -h + 0); ctx.quadraticCurveTo(-92, -h + 62, -116, -h + 76); });
  drawPipe(() => { ctx.beginPath(); ctx.moveTo(98, -h + 0); ctx.quadraticCurveTo(92, -h + 62, 116, -h + 76); });

  if (!isBack) {
    // Upper-left pectoral glossy rim highlight
    ctx.fillStyle = "rgba(102,196,255,0.44)";
    ctx.beginPath(); ctx.ellipse(-44, -h + 74, 34, 18, -0.18, 0, Math.PI * 2); ctx.fill();

    // Sculpted under-pectoral shadow plates
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#0a4fa8";
      ctx.beginPath();
      ctx.moveTo(side * 4, -h + 100);
      ctx.quadraticCurveTo(side * 46, -h + 108, side * 88, -h + 86);
      ctx.lineTo(side * 82, -h + 106);
      ctx.quadraticCurveTo(side * 42, -h + 122, side * 4, -h + 114);
      ctx.closePath(); ctx.fill();
    }

    // Connected anatomical 2x3 six-pack abs (NO detached floating capsules!)
    const abTop = -h + 118;
    const abH = 26;
    ctx.fillStyle = "#0a4fa8";
    roundRectPath(ctx, -46, abTop - 4, 92, abH * 3 + 12, 18);
    ctx.fill();
    for (let r = 0; r < 3; r++) {
      const ay = abTop + r * (abH + 2);
      const aw = r === 2 ? 32 : 38;
      for (const side of [-1, 1]) {
        const bx = side < 0 ? -aw - 3 : 3;
        roundRectPath(ctx, bx, ay, aw, abH - 3, 10);
        ctx.fillStyle = "#1882ea"; ctx.fill();
        ctx.fillStyle = "rgba(102,196,255,0.34)";
        roundRectPath(ctx, bx + 4, ay + 2, aw - 8, (abH - 6) * 0.42, 6); ctx.fill();
        ctx.strokeStyle = "#122463"; ctx.lineWidth = 3.8;
        roundRectPath(ctx, bx, ay, aw, abH - 3, 10); ctx.stroke();
      }
    }

    // Crisp sternum cleft + pectoral underline + obliques
    ctx.strokeStyle = inkC; ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, -h + 62); ctx.lineTo(0, -h + 108);
    ctx.moveTo(-4, -h + 100); ctx.quadraticCurveTo(-48, -h + 110, -86, -h + 84);
    ctx.moveTo(4, -h + 100); ctx.quadraticCurveTo(48, -h + 110, 86, -h + 84);
    ctx.stroke();
    ctx.strokeStyle = "rgba(18,36,99,0.68)"; ctx.lineWidth = 3.2;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 66, -h + 122); ctx.lineTo(side * 54, -h + 146); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(side * 60, -h + 156); ctx.lineTo(side * 50, -h + 178); ctx.stroke();
    }
  }
  ctx.restore();

  traceTank(); ctx.strokeStyle = inkC; ctx.lineWidth = 6.6; ctx.stroke();
  ctx.restore();
}

function drawTorso(ctx, st, tx, topY, botY, view, tone, isChairSit) {
  const isBack = view === "back" || view === "backQuarter";
  if (st.muscular) {
    drawMuscularTorso(ctx, st, tx, topY, botY, isBack, tone);
    return;
  }

  const w = st.isChild ? 156 : 196;
  const hw = w * 0.5;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";

  if (st.dress) {
    const hemY = isChairSit ? -72 : -56;
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.68, topY); ctx.lineTo(tx + hw * 0.68, topY);
    ctx.lineTo(tx + hw * 1.18, hemY); ctx.quadraticCurveTo(tx, hemY + 18, tx - hw * 1.18, hemY); ctx.closePath();
    ctx.fillStyle = st.shirt; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
    roundRectPath(ctx, tx - hw * 0.72, topY + 96, w * 0.72, 20, 8);
    ctx.fillStyle = st.shirtTrim; ctx.fill(); ctx.stroke();
    ctx.restore();
    return;
  }

  if (st.cardigan && st.dressInner) {
    const hemY = isChairSit ? -78 : -60;
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.72, topY + 6); ctx.lineTo(tx + hw * 0.72, topY + 6);
    if (isChairSit) {
      ctx.lineTo(tx + hw * 0.86, botY + 8);
      ctx.quadraticCurveTo(tx + hw * 1.10, botY + 38, tx + hw * 1.04, botY + 68);
      ctx.lineTo(tx + hw * 1.00 + 10, hemY);
      ctx.quadraticCurveTo(tx + 4, hemY + 14, tx - hw * 0.94 + 6, hemY);
      ctx.lineTo(tx - hw * 0.90, botY + 64);
      ctx.quadraticCurveTo(tx - hw * 0.94, botY + 34, tx - hw * 0.78, botY + 8);
    } else {
      ctx.lineTo(tx + hw * 1.00, hemY); ctx.quadraticCurveTo(tx, hemY + 14, tx - hw * 1.00, hemY);
    }
    ctx.closePath();
    ctx.fillStyle = st.pants; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = st.pantsShade; ctx.fillRect(tx - hw * 1.2, botY + 10, hw * 2.6, 22); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    ctx.strokeStyle = "rgba(10,14,28,0.55)"; ctx.lineWidth = 2.8;
    for (const ox of [-40, -14, 14, 40]) {
      ctx.beginPath(); ctx.moveTo(tx + ox, botY + 14);
      if (isChairSit) ctx.quadraticCurveTo(tx + ox * 1.1 + 6, botY + 64, tx + ox * 1.06 + 8, hemY - 2);
      else ctx.lineTo(tx + ox * 1.08, hemY - 2);
      ctx.stroke();
    }

    const traceCardigan = () => {
      ctx.beginPath();
      ctx.moveTo(tx - hw * 0.64, topY + 2); ctx.lineTo(tx + hw * 0.64, topY + 2);
      ctx.quadraticCurveTo(tx + hw * 0.92, topY + 8, tx + hw * 0.94, topY + 38);
      ctx.lineTo(tx + hw * 0.92, botY + 24);
      ctx.quadraticCurveTo(tx, botY + 30, tx - hw * 0.92, botY + 24);
      ctx.lineTo(tx - hw * 0.94, topY + 38);
      ctx.quadraticCurveTo(tx - hw * 0.92, topY + 8, tx - hw * 0.64, topY + 2); ctx.closePath();
    };
    traceCardigan(); ctx.fillStyle = st.shirt; ctx.fill();
    ctx.save(); traceCardigan(); ctx.clip(); ctx.fillStyle = st.shirtShade; ctx.fillRect(tx - hw - 4, topY, 36, botY - topY + 40); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

    if (!isBack) {
      ctx.fillStyle = st.shirtInner || st.pants;
      ctx.beginPath(); ctx.moveTo(tx - 24, topY + 2); ctx.lineTo(tx + 24, topY + 2);
      ctx.lineTo(tx + 16, botY + 26); ctx.lineTo(tx - 16, botY + 26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
      roundRectPath(ctx, tx - hw * 0.78, botY - 46, 36, 44, 7);
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(tx + 34, botY - 12, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = st.glasses ? st.shirtTrim : "#fde68a"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.0; ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Pullover Hoodie / Overalls / Baby Romper / Sweater / Suit
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(tx - hw * 0.80, topY);
    ctx.quadraticCurveTo(tx, topY - 10, tx + hw * 0.80, topY);
    ctx.lineTo(tx + hw * 0.96, botY + 12);
    ctx.quadraticCurveTo(tx, botY + 24, tx - hw * 0.96, botY + 12);
    ctx.closePath();
  };
  traceBody();
  const bg = ctx.createLinearGradient(tx - hw, topY, tx + hw, botY);
  bg.addColorStop(0, st.shirtHi || st.shirt); bg.addColorStop(0.55, st.shirt); bg.addColorStop(1, st.shirtShade || st.shirt);
  ctx.fillStyle = bg; ctx.fill();

  ctx.save(); traceBody(); ctx.clip();
  ctx.fillStyle = st.shirtShade || st.shirt; ctx.fillRect(tx - hw - 6, topY, 34, botY - topY + 30);
  if (st.shirtStripe) {
    ctx.fillStyle = st.shirtStripe;
    ctx.fillRect(tx - hw - 4, topY + 54, w + 8, 26); ctx.fillRect(tx - hw - 4, topY + 114, w + 8, 26);
  }
  if (st.overalls && !isBack) {
    ctx.fillStyle = "#e8c448";
    ctx.fillRect(tx - hw - 4, topY + 42, w + 8, 22);
    ctx.fillStyle = st.overalls;
    ctx.fillRect(tx - hw * 0.72, topY + 62, w * 0.72, botY - topY);
    ctx.fillRect(tx - hw * 0.62, topY, 24, 68);
    ctx.fillRect(tx + hw * 0.62 - 24, topY, 24, 68);
    ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    for (const bx of [tx - hw * 0.50, tx + hw * 0.50]) {
      ctx.beginPath(); ctx.arc(bx, topY + 68, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  if (st.shirtBib && !isBack) {
    // Ảnh 6 baby pastel green bib!
    ctx.beginPath(); ctx.ellipse(tx, topY + 58, hw * 0.68, 52, 0, 0, Math.PI * 2);
    ctx.fillStyle = st.shirtBib; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
  }
  if (st.shirtInnerStripe && st.shirtInner && !isBack) {
    // Ảnh 1 sleeping toddler striped tee peeking out beneath orange cardigan!
    ctx.fillStyle = st.shirtInner;
    ctx.fillRect(tx - 38, topY - 2, 76, botY - topY + 26);
    ctx.fillStyle = st.shirtInnerStripe;
    for (let sy = topY + 18; sy < botY + 22; sy += 26) ctx.fillRect(tx - 38, sy, 76, 10);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(tx - 38, topY - 2); ctx.lineTo(tx - 38, botY + 24);
    ctx.moveTo(tx + 38, topY - 2); ctx.lineTo(tx + 38, botY + 24);
    ctx.stroke();
  }
  if (st.plaid) {
    ctx.fillStyle = "rgba(25,18,22,0.45)";
    for (let py = topY + 24; py < botY + 16; py += 44) ctx.fillRect(tx - hw - 4, py, w + 8, 16);
    for (let px = tx - hw + 18; px < tx + hw; px += 46) ctx.fillRect(px, topY - 4, 14, botY - topY + 28);
  }
  if (st.vestColor && !st.suit && !isBack) {
    ctx.fillStyle = st.vestColor;
    ctx.fillRect(tx - hw + 14, topY + 2, w - 28, botY - topY + 20);
    ctx.fillStyle = st.shirt;
    ctx.beginPath(); ctx.moveTo(tx - 30, topY); ctx.lineTo(tx, topY + 62); ctx.lineTo(tx + 30, topY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
    if (st.buttonColor) {
      ctx.fillStyle = st.buttonColor;
      for (const by of [topY + 84, topY + 118, topY + 152]) {
        ctx.beginPath(); ctx.arc(tx, by, 6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (st.doubleBreasted && !isBack) {
    ctx.strokeStyle = "rgba(35,25,85,0.28)"; ctx.lineWidth = 4.0;
    ctx.beginPath(); ctx.moveTo(tx - 24, topY + 8); ctx.lineTo(tx - 16, botY + 16); ctx.stroke();
    ctx.fillStyle = "#374151";
    for (const bx of [tx - 32, tx + 24]) {
      for (const by of [topY + 66, topY + 108, topY + 150]) {
        ctx.beginPath(); ctx.arc(bx, by, 6.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (st.apron && !isBack) {
    ctx.fillStyle = st.apron;
    ctx.fillRect(tx - hw * 0.78, topY + 68, w * 0.78, botY - topY);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.0;
    ctx.strokeRect(tx - hw * 0.78, topY + 68, w * 0.78, botY - topY);
  }
  if (st.hivis) {
    ctx.fillStyle = st.hivis;
    ctx.fillRect(tx - hw + 8, topY + 8, w - 16, botY - topY + 12);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(tx - hw + 6, topY + 88, w - 12, 22);
    ctx.fillRect(tx - hw + 6, topY + 140, w - 12, 22);
    ctx.fillRect(tx - 48, topY + 8, 18, botY - topY + 12);
    ctx.fillRect(tx + 30, topY + 8, 18, botY - topY + 12);
  }
  if (st.sheriffStar && !isBack) {
    ctx.fillStyle = "#f2c14e"; ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? 18 : 8;
      if (i === 0) ctx.moveTo(tx - 38 + Math.cos(a) * rr, topY + 76 + Math.sin(a) * rr);
      else ctx.lineTo(tx - 38 + Math.cos(a) * rr, topY + 76 + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (st.bowTie && !isBack) {
    ctx.fillStyle = st.bowTie; ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(tx, topY + 26); ctx.lineTo(tx - 24, topY + 12); ctx.lineTo(tx - 24, topY + 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, topY + 26); ctx.lineTo(tx + 24, topY + 12); ctx.lineTo(tx + 24, topY + 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (st.tieColor && !isBack) {
    ctx.fillStyle = st.tieColor; ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(tx - 10, topY + 16); ctx.lineTo(tx + 10, topY + 16); ctx.lineTo(tx + 14, topY + 96); ctx.lineTo(tx, topY + 114); ctx.lineTo(tx - 14, topY + 96); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (st.jacket && !isBack) {
    ctx.fillStyle = st.jacket;
    ctx.fillRect(tx - hw - 2, topY - 2, hw * 0.62, botY - topY + 22);
    ctx.fillRect(tx + hw * 0.38, topY - 2, hw * 0.64, botY - topY + 22);
    if (st.jacketAccent) {
      ctx.fillStyle = st.jacketAccent;
      ctx.fillRect(tx - hw + 14, topY + 12, 16, botY - topY);
    }
  }
  if (st.scarf && !isBack) {
    ctx.fillStyle = st.scarf; ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
    roundRectPath(ctx, tx - 56, topY - 6, 112, 34, 14); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, tx - 30, topY + 18, 28, 128, 10); ctx.fill(); ctx.stroke();
  }
  if (st.archetype === "toddler_pigtails" && !isBack) {
    // Yellow V-collar trim on purple romper (Ảnh 6 girl!)
    ctx.beginPath(); ctx.moveTo(tx - 46, topY + 2); ctx.lineTo(tx, topY + 48); ctx.lineTo(tx + 46, topY + 2);
    ctx.closePath(); ctx.fillStyle = st.shirtTrim; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
  }
  ctx.restore();

  traceBody(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();

  if (st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie) {
    if (!isBack) {
      // Ribbed bottom hoodie waistband hem with subtle vertical ticks (Image 1!)
      roundRectPath(ctx, tx - hw * 0.96, botY - 8, w * 0.96, 26, 8);
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.strokeStyle = "rgba(35,25,85,0.34)"; ctx.lineWidth = 2.2;
      for (let rx = tx - hw * 0.72; rx <= tx + hw * 0.72; rx += 22) {
        ctx.beginPath(); ctx.moveTo(rx, botY - 4); ctx.lineTo(rx, botY + 14); ctx.stroke();
      }
      // Rounded trapezoid kangaroo pouch pocket w/ slanted side openings
      ctx.beginPath();
      ctx.moveTo(tx - 54, botY - 62); ctx.lineTo(tx + 54, botY - 62);
      ctx.lineTo(tx + 68, botY - 10); ctx.lineTo(tx - 68, botY - 10); ctx.closePath();
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.stroke();
      // Subtle blue vertical specular pill highlight bars on hoodie torso
      ctx.strokeStyle = "rgba(96,175,255,0.62)"; ctx.lineWidth = 6.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tx - hw * 0.66, topY + 56); ctx.lineTo(tx - hw * 0.72, botY - 48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx + hw * 0.66, topY + 58); ctx.lineTo(tx + hw * 0.72, botY - 68); ctx.stroke();
    } else {
      // Rear draped hood pouch with center seam & soft fold lines (irlvsHaVVl4 seq3!)
      ctx.beginPath();
      ctx.moveTo(tx - hw * 0.72, topY + 2);
      ctx.quadraticCurveTo(tx, topY - 12, tx + hw * 0.72, topY + 2);
      ctx.quadraticCurveTo(tx + hw * 0.48, topY + 86, tx, topY + 94);
      ctx.quadraticCurveTo(tx - hw * 0.48, topY + 86, tx - hw * 0.72, topY + 2);
      ctx.closePath();
      ctx.fillStyle = st.shirtShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
      ctx.strokeStyle = "rgba(35,25,85,0.38)"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(tx, topY + 6); ctx.lineTo(tx, topY + 90); ctx.stroke();
    }
  } else if (st.suit && !isBack) {
    ctx.beginPath(); ctx.moveTo(tx - 24, topY); ctx.lineTo(tx, topY + 82); ctx.lineTo(tx + 24, topY); ctx.closePath();
    ctx.fillStyle = st.shirtInner; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.0; ctx.stroke();
    ctx.fillStyle = st.shirtTrim;
    ctx.beginPath(); ctx.moveTo(tx - 8, topY + 12); ctx.lineTo(tx + 8, topY + 12); ctx.lineTo(tx, topY + 80); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (st.whistleLanyard && !isBack) {
    // Red neck lanyard + gleaming silver PE whistle on Teacher's chest!
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 7.0; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tx - 32, topY + 4); ctx.lineTo(tx, topY + 96); ctx.lineTo(tx + 32, topY + 4); ctx.stroke();
    ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = INK; ctx.lineWidth = 4.0;
    ctx.beginPath(); ctx.arc(tx, topY + 106, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    roundRectPath(ctx, tx - 4, topY + 92, 22, 11, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#475569"; ctx.beginPath(); ctx.arc(tx, topY + 106, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawOpenHoodCollar(ctx, st, hx, topY) {
  if (!(st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie)) return;
  const cy = topY - 10;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.beginPath(); ctx.ellipse(hx, cy, 138, 66, 0, 0, Math.PI * 2);
  ctx.fillStyle = st.shirt; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = "#083a88";
  ctx.beginPath(); ctx.ellipse(hx, cy - 8, 114, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(hx, cy, 138, 66, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK; ctx.lineWidth = OUTER_INK; ctx.stroke();
  ctx.restore();
}

// Image 1 exact front-wrapping hoodie collar lapels hugging bottom chin curve + wavy cyan drawstrings & aglets!
function drawFrontHoodChinLapel(ctx, st, hx, topY, view) {
  if (!(st.archetype === "blue_hoodie_bald" || st.archetype === "curly_yellow_hoodie" || st.hoodie)) return;
  if (view === "back" || view === "backQuarter") return;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const sxOff = view === "threeQuarter" ? 14 : view === "profile" ? 28 : 0;
  const cy = topY + 2;
  // Two soft overlapping collar flaps hugging chin/neck
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + sxOff + s * 88, cy - 12);
    ctx.quadraticCurveTo(hx + sxOff + s * 54, cy + 36, hx + sxOff + s * 6, cy + 30);
    ctx.quadraticCurveTo(hx + sxOff + s * 18, cy + 2, hx + sxOff + s * 64, cy - 16);
    ctx.closePath();
    ctx.fillStyle = s < 0 ? st.shirt : st.shirtShade; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.8; ctx.stroke();
  }
  // Stitched eyelets & thick wavy #4CC9F0 drawstrings with trapezoid aglets!
  for (const s of [-1, 1]) {
    const ex = hx + sxOff + s * 24;
    ctx.fillStyle = "#083a88";
    ctx.beginPath(); ctx.arc(ex, cy + 20, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 16.0;
    ctx.beginPath(); ctx.moveTo(ex, cy + 22);
    ctx.bezierCurveTo(ex + s * 28, cy + 56, ex - s * 18, cy + 88, ex + s * 8, cy + 122); ctx.stroke();
    ctx.strokeStyle = st.shirtTrim || "#4cc9f0"; ctx.lineWidth = 9.2; ctx.stroke();
    // Trapezoid cyan aglet tip
    roundRectPath(ctx, ex + s * 8 - 8.5, cy + 118, 17, 26, 5);
    ctx.fillStyle = st.shirtTrim || "#4cc9f0"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke();
  }
  ctx.restore();
}

function drawCradledBabyInArms(ctx, bx, by, tone, opts = {}) {
  const bFace = FACE_STATE_TABLE[opts.babyEmotion || "binh_thuong"] || FACE_STATE_TABLE.binh_thuong;
  const mouthOpen = opts.babyMouthOpen || 0;
  const blink = Boolean(opts.babyBlink);
  const babyHair = "#4d2778";
  const onesie = "#ee8a3e";
  const onesieShade = "#c96420";

  ctx.save();
  ctx.translate(bx, by);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  for (const sx of [-1, 1]) {
    drawTaperedClothSegment(ctx, sx * 24, 152, sx * 36, 196, 22, 18, onesie, onesieShade, { inkW: 4.6, sideSign: sx });
    ctx.beginPath(); ctx.ellipse(sx * 42, 204, 23, 14, sx * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = onesieShade; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(0, 116, 56, 62, 0, 0, Math.PI * 2);
  ctx.fillStyle = onesie; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = onesieShade; ctx.beginPath(); ctx.ellipse(-18, 128, 44, 54, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 116, 56, 62, 0, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();

  const rx = 98; const ry = 90;
  const traceBabyHead = () => {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.94, -ry, rx * 1.12, ry * 0.16, rx * 0.96, ry * 0.62);
    ctx.quadraticCurveTo(rx * 0.72, ry * 1.03, 0, ry * 1.01);
    ctx.quadraticCurveTo(-rx * 0.72, ry * 1.03, -rx * 0.96, ry * 0.62);
    ctx.bezierCurveTo(-rx * 1.12, ry * 0.16, -rx * 0.94, -ry, 0, -ry);
  };
  traceBabyHead();
  const bhg = ctx.createLinearGradient(rx * 0.5, -ry * 0.7, -rx * 0.6, ry * 0.8);
  bhg.addColorStop(0, tone.skinLit); bhg.addColorStop(1, tone.skinMid);
  ctx.fillStyle = bhg; ctx.fill();
  ctx.save(); traceBabyHead(); ctx.clip();
  ctx.fillStyle = tone.skinShade; ctx.beginPath(); ctx.ellipse(-rx * 0.24, ry * 0.16, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bhg; ctx.beginPath(); ctx.ellipse(rx * 0.10, -ry * 0.08, rx * 0.92, ry * 0.90, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  traceBabyHead(); ctx.strokeStyle = INK; ctx.lineWidth = 5.0; ctx.stroke();

  ctx.strokeStyle = INK; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(-2, -ry + 8); ctx.bezierCurveTo(-18, -ry - 48, 40, -ry - 56, 26, -ry - 16); ctx.stroke();
  ctx.strokeStyle = babyHair; ctx.lineWidth = 9.5; ctx.stroke();

  ctx.save(); ctx.translate(0, 6); ctx.scale(0.68, 0.68);
  drawToiFace(ctx, 0, 0, 120, 110, "front", bFace, mouthOpen, 1.0, blink, { isChild: true, tone });
  ctx.restore();
  ctx.restore();
}

function renderToiPuppet(ctx, st, view, flipX, poseName, opts, tone) {
  const {
    t = 0, u = 0, emotion = "binh_thuong", prevEmotion = emotion, emoBlend = 1.0,
    mouthOpen = 0, mouthWidth = 1.0, blink = false, seed = 0, cradleBaby = false,
    visualStyle = "stickman_25d", lookX = 0, lookY = 0,
    duckBoxers = false, mudFace = false, goldenAura = false,
  } = opts;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const isPaper = visualStyle === "paper_cut_25d";
  const isChild = Boolean(st.isChild);
  const isPhone = poseName === "use_phone" || poseName === "phone";
  const isFloorSit = poseName === "sit_floor" || poseName === "kneel_smile" || poseName === "fake_belly_roll";
  const isChairSit = poseName === "sit" || isPhone || poseName === "cradle_baby";
  const isCradling = poseName === "cradle_baby" && st.archetype === "mom_cardigan" && cradleBaby;
  const idle = computeIdleLayer(seed, t, mouthOpen, poseName === "talk" || mouthOpen > 0.08, false);
  const pop = anticipationCurve(u, 0.10, 0.40);
  const face = blendFaceParams(prevEmotion, emotion, emoBlend);

  // Offscreen draw first when paper_cut_25d so we can paint a solid die-cut #F6EEDD cream halo cleanly!
  const targetCanvas = isPaper ? document.createElement("canvas") : null;
  if (isPaper) { targetCanvas.width = CANVAS_W; targetCanvas.height = CANVAS_H; }
  const d = isPaper ? targetCanvas.getContext("2d") : ctx;

  d.save();
  d.translate(CENTER_X, GROUND_Y);

  // Radiant golden ki aura glow behind Bi during VÔ CỰC awakening!
  if (goldenAura) {
    d.save();
    const gr = d.createRadialGradient(0, -340, 40, 0, -340, 390);
    gr.addColorStop(0, "rgba(254, 240, 138, 0.72)");
    gr.addColorStop(0.5, "rgba(250, 204, 21, 0.34)");
    gr.addColorStop(1, "rgba(250, 204, 21, 0)");
    d.fillStyle = gr;
    d.beginPath(); d.arc(0, -340, 390, 0, Math.PI * 2); d.fill();
    d.strokeStyle = "rgba(254, 249, 195, 0.85)";
    d.lineWidth = 6.5; d.lineCap = "round";
    for (let si = 0; si < 8; si++) {
      const ang = (si / 8) * Math.PI * 2 + t * 2.1;
      const r0 = 215 + Math.sin(t * 7 + si) * 20;
      const r1 = r0 + 70 + (si % 2) * 35;
      d.beginPath();
      d.moveTo(Math.cos(ang) * r0, -340 + Math.sin(ang) * r0 * 1.15);
      d.lineTo(Math.cos(ang) * r1, -340 + Math.sin(ang) * r1 * 1.15);
      d.stroke();
    }
    d.restore();
  }

  let bodyRot = 0;
  let bodyYOff = 0;
  if (poseName === "slip_trash") {
    if (u < 0.20) { const k = clamp01(u / 0.20); bodyRot = -0.68 * k * k; bodyYOff = -36 * k; }
    else if (u < 0.46) { const k = clamp01((u - 0.20) / 0.26); bodyRot = lerp(-0.68, 1.38, smoothstep(0, 1, k)); bodyYOff = lerp(-36, -64, k); }
    else { const p = clamp01((u - 0.46) / 0.54); bodyRot = 1.44 + Math.exp(-p * 5) * Math.sin(p * 24) * 0.12; bodyYOff = -58; }
  } else if (poseName === "fall" || poseName === "ko_flat") {
    const k = poseName === "ko_flat" ? 1.0 : snappyOvershoot(clamp01(u * 2.0));
    bodyRot = 1.44 * clamp01(k);
    bodyYOff = -54 * clamp01(k);
  } else if (poseName === "faceplant_mud") {
    bodyRot = 1.46;
    bodyYOff = -46;
  } else if (poseName === "pushup_collapse") {
    const rep = u < 0.72 ? Math.abs(Math.sin(u * Math.PI * 3.0)) : 0;
    bodyRot = 1.24 + (1 - rep) * 0.18;
    bodyYOff = -52 - rep * 48;
  } else if (poseName === "fake_belly_roll") {
    bodyRot = Math.sin(t * 7.5) * 0.34;
    bodyYOff = -24;
  } else if (poseName === "dodge_roll") {
    bodyRot = Math.sin(u * Math.PI) * 1.15;
    bodyYOff = -Math.sin(u * Math.PI) * 90;
  } else if (poseName === "sprint_arrow") {
    bodyRot = 0.28;
  } else if (poseName === "jog_heavy") {
    bodyRot = 0.16 + Math.sin(t * 5.2 + seed) * 0.04;
    bodyYOff = Math.abs(Math.sin(t * 5.2 + seed)) * -18;
  } else if (poseName === "ground_press" || poseName === "kneel_pant") {
    bodyRot = 0.26;
    bodyYOff = poseName === "ground_press" ? 42 : 28;
  } else if (poseName === "bow_90") {
    bodyRot = 0.85 * clamp01(smoothstep(0, 0.35, u));
    bodyYOff = 38 * clamp01(smoothstep(0, 0.35, u));
  } else if (poseName === "peek_divider") {
    bodyRot = 0.14 + Math.sin(t * 2.2 + seed) * 0.04;
    bodyYOff = Math.sin(t * 2.2 + seed) * 6;
  } else if (poseName === "crawl_floor") {
    bodyRot = 0.42;
    bodyYOff = 48 + Math.abs(Math.sin(t * 6.5 + seed)) * -10;
  } else if (poseName === "climb_steps") {
    bodyRot = 0.10;
    bodyYOff = Math.abs(Math.sin(t * 9.0 + seed)) * -20;
  }
  d.translate(0, bodyYOff);
  d.rotate(bodyRot);
  d.scale(flipX * idle.breathScaleX, idle.breathScaleY);

  const charScale = isChild ? (st.bigEars ? 0.90 : 0.82) : 1.0;
  d.scale(charScale, charScale);

  // TRUE BIG-HEAD CHIBI PROPORTIONS (~1:2.45 adults, ~1:1.65 toddlers!)
  const hipY = isChild
    ? (isFloorSit ? -88 : isChairSit ? -205 : -124)
    : (isFloorSit ? -160 : isChairSit ? -335 : st.muscular ? -235 : -245);
  const torsoH = isChild ? 148 : (st.muscular ? 198 : 210);
  const topY = hipY - torsoH;
  const hunchDrop = (isPhone && st.archetype === "blue_hoodie_bald") ? 26 : 0;
  const headY = topY - (isChild ? 116 : 122) + hunchDrop + idle.headBobPitch * 32;
  const walkS = (poseName === "walk" || poseName === "walk_out") ? Math.sin(t * 7.8 + seed)
    : (poseName === "run" || poseName === "sprint_arrow") ? Math.sin(t * 15 + seed)
    : poseName === "jog_heavy" ? Math.sin(t * 5.2 + seed) * 0.72 : 0;

  // --- 1. LEGS & SHOES ---
  const legSpread = isChild ? 44 : 48;
  const isSlide = st.archetype === "blue_hoodie_bald";
  if (isChairSit && !st.dress && !st.cardigan) {
    for (const sx of [-1, 1]) {
      const kneeX = sx * (legSpread + 14);
      const kneeY = hipY + 68;
      const ankleX = sx * (legSpread + 20);
      const ankleY = -18;
      drawTaperedClothSegment(d, sx * legSpread, hipY + 6, kneeX, kneeY, 42, 41, st.pantsShade, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawTaperedClothSegment(d, kneeX, kneeY, ankleX, ankleY, 41, 33, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: sx });
      drawShoe(d, ankleX, 0, 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (isFloorSit && isChild) {
    // Ảnh 6 cute splayed toddler legs & rounded soles facing camera on the play-rug!
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(d, sx * 44, hipY + 18, sx * 76, -38, 38, 34, st.pants, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawBabyFloorFoot(d, sx * 80, -38, tone, Boolean(st.bareFeet), st.shoe);
    }
  } else if (isFloorSit) {
    // Authentic irlvsHaVVl4 #03/#07 bent-knee floor-sit: raised knees & sneakers planted flat on rug!
    roundRectPath(d, -legSpread - 40, hipY - 14, (legSpread + 40) * 2, 74, 24);
    d.fillStyle = st.pantsShade; d.fill(); d.strokeStyle = INK; d.lineWidth = OUTER_INK; d.stroke();
    for (const sx of [-1, 1]) {
      const kX = sx * (legSpread + 32);
      const kY = hipY - 46;
      const aX = sx * (legSpread + 66);
      drawTaperedClothSegment(d, sx * legSpread, hipY + 12, kX, kY, 41, 39, st.pants, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawTaperedClothSegment(d, kX, kY, aX, -18, 39, 34, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: sx });
      drawShoe(d, aX, 0, view === "front" ? sx : 1, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    }
  } else if (poseName === "crawl_floor") {
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(d, sx * 36, hipY + 8, sx * 76, -24, 34, 28, st.pants, st.pantsShade, { inkW: OUTER_INK, sideSign: sx });
      drawShoe(d, sx * 88, -8, 1, st.shoe, st.shoeAcc || st.pantsShade, false);
    }
  } else if (!st.dress && !st.cardigan) {
    // Connected full-cut navy trouser bridge (zero stick-leg gap, matches Image 1!)
    const stride = poseName === "climb_steps" ? Math.sin(t * 9.0 + seed) * 38 : walkS * 66;
    const footLiftL = poseName === "climb_steps" ? Math.max(0, Math.sin(t * 9.0 + seed)) * -42 : 0;
    const footLiftR = poseName === "climb_steps" ? Math.max(0, -Math.sin(t * 9.0 + seed)) * -42 : 0;
    roundRectPath(d, -legSpread - 38, hipY - 12, (legSpread + 38) * 2, 68, 18);
    d.fillStyle = st.pants; d.fill(); d.strokeStyle = INK; d.lineWidth = OUTER_INK; d.stroke();
    const fL = view === "front" && Math.abs(stride) < 6 ? -1 : 1;
    const fR = view === "front" && Math.abs(stride) < 6 ? 1 : 1;
    drawTaperedClothSegment(d, -legSpread, hipY + 8, -legSpread - stride, -18 + footLiftL, 44, 36, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: -1 });
    drawShoe(d, -legSpread - stride, footLiftL, fL, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
    drawTaperedClothSegment(d, legSpread, hipY + 8, legSpread + stride, -18 + footLiftR, 44, 36, st.pants, st.pantsShade, { crease: true, inkW: OUTER_INK, stripe: st.pantsStripe, sideSign: 1 });
    drawShoe(d, legSpread + stride, footLiftR, fR, st.shoe, st.shoeAcc || st.pantsShade, isSlide);
  } else {
    for (const sx of [-1, 1]) {
      drawTaperedClothSegment(d, sx * 38, -88, sx * 38, -16, 18, 15, tone.skinMid, tone.skinShade, { inkW: 4.8, sideSign: sx });
      drawShoe(d, sx * 38, 0, 1, st.shoe, st.shoeAcc || st.shirtTrim, false);
    }
  }

  // --- 2. HOOD COLLAR ---
  if (!st.muscular) {
    drawOpenHoodCollar(d, st, 0, topY + (isPhone ? 24 : 14));
  }

  // --- 3. TORSO ---
  drawTorso(d, st, 0, topY, hipY, view, tone, isChairSit);

  // Bright yellow rubber-ducky boxers peaking above torn gym track pants (Stadium comeback!)
  if (duckBoxers && !isChild) {
    d.save();
    roundRectPath(d, -82, hipY - 12, 164, 96, 16);
    d.fillStyle = "#facc15"; d.fill();
    d.strokeStyle = INK; d.lineWidth = OUTER_INK; d.stroke();
    // Waistband stripe
    d.fillStyle = "#ca8a04"; d.fillRect(-80, hipY - 10, 160, 18);
    // Cute tiny yellow-orange duck motifs printed on boxers
    for (const [dx, dy] of [[-46, hipY + 34], [6, hipY + 26], [48, hipY + 42], [-18, hipY + 58]]) {
      d.fillStyle = "#fef08a"; d.strokeStyle = "#854d0e"; d.lineWidth = 3.2;
      d.beginPath(); d.ellipse(dx, dy, 13, 10, 0, 0, Math.PI * 2); d.fill(); d.stroke();
      d.beginPath(); d.arc(dx + 8, dy - 8, 7.5, 0, Math.PI * 2); d.fill(); d.stroke();
      d.fillStyle = "#f97316";
      d.beginPath(); d.moveTo(dx + 14, dy - 8); d.lineTo(dx + 22, dy - 5); d.lineTo(dx + 14, dy - 3); d.closePath(); d.fill();
    }
    // Jagged torn gym-pant edges underneath boxers
    d.fillStyle = st.pants || "#171d34";
    d.strokeStyle = INK; d.lineWidth = 4.6;
    d.beginPath();
    d.moveTo(-84, hipY + 76);
    for (let zx = -60; zx <= 84; zx += 24) d.lineTo(zx, hipY + (Math.abs(zx / 24) % 2 === 1 ? 94 : 74));
    d.lineTo(84, hipY + 108); d.lineTo(-84, hipY + 108); d.closePath();
    d.fill(); d.stroke();
    d.restore();
  }

  // --- 4. HEAD ---
  drawHeadAssembly(d, st, 0, headY, view, tone, face, mouthOpen, mouthWidth, blink, {
    isPhonePose: isPhone, lookX, lookY, t, emotion, sunglassesOff: Boolean(opts.sunglassesOff),
    whistleInMouth: Boolean(opts.whistleInMouth || poseName === "blow_whistle"),
    pacifier: Boolean(opts.pacifier || (st.archetype === "toddler" && (emotion === "ngu" || poseName === "crawl_floor"))),
  });

  // Front-wrapping hoodie chin lapel & wavy #4CC9F0 cyan drawstrings drawn OVER bottom edge of head!
  if (!st.muscular) {
    drawFrontHoodChinLapel(d, st, 0, topY + (isPhone ? 24 : 14), view);
  }

  // Trackside black mud splatter across cheeks/forehead rim (keeping eyes crystal clear!)
  if (mudFace) {
    d.save();
    d.fillStyle = "#4b321e";
    d.strokeStyle = "#2b1b0f";
    d.lineWidth = 3.2;
    for (const [mx, my, mrx, mry] of [[-92, headY + 34, 24, 14], [88, headY + 42, 20, 12], [-38, headY + 96, 20, 10], [54, headY + 88, 16, 9]]) {
      d.beginPath(); d.ellipse(mx, my, mrx, mry, 0.25, 0, Math.PI * 2); d.fill(); d.stroke();
    }
    d.restore();
  }

  // --- 5. ARMS & HANDS ---
  const shY = topY + (isChild ? 34 : (st.muscular ? 38 : 40));
  const shX = isChild ? 58 : (st.muscular ? 114 : 82);
  const l1 = isChild ? 78 : (st.muscular ? 114 : 108);
  const l2 = isChild ? 72 : (st.muscular ? 110 : 102);
  const cuffCol = (!st.muscular && !st.isChild && (st.archetype === "blue_hoodie_bald" || st.cardigan || st.hoodie)) ? st.shirtShade : null;
  const sleeveHi = (st.archetype === "blue_hoodie_bald" || st.hoodie) ? "rgba(186,230,253,0.58)" : null;
  const mMode = opts.motionMode || poseName;
  let probeL = null;
  let probeR = null;
  const faceTouchPose = poseName === "hold_head" || poseName === "cover_mouth" || poseName === "think_chin";

  if (isCradling) {
    probeR = drawTaperedClothArm(d, shX - 6, shY + 10, 114, topY + 144, 0, 0, 1, 29, 25, 22, st.shirtShade, st.shirtShade, {
      cuffColor: st.shirtShade, skinTone: tone, handType: "none", sideSign: 1, customJoint: [shX + 70, topY + 110], paperRivets: isPaper,
    });
    d.save(); d.translate(82, topY + 10); if (flipX < 0) d.scale(-1, 1);
    drawCradledBabyInArms(d, 0, 0, tone, opts); d.restore();
    probeL = drawTaperedClothArm(d, -shX + 6, shY + 10, 62, topY + 146, 0, 0, -1, 31, 28, 24, st.shirt, st.shirtShade, {
      cuffColor: st.shirtShade, skinTone: tone, handType: "none", sideSign: -1, customJoint: [-52, topY + 148], paperRivets: isPaper,
    });
    drawInterlockedCradleHands(d, 88, topY + 146, tone);
  } else {
    let armL = [-shX - 24, shY + 190, "relaxed", [-shX - 30, shY + 98]];
    let armR = [shX + 24, shY + 190, "relaxed", [shX + 30, shY + 98]];
    if (st.muscular && (poseName === "thumbs_up" || poseName === "tu_tin" || (poseName === "idle" && (emotion === "cuoi" || emotion === "nua" || emotion === "tu_tin")))) {
      // Exact Ảnh 2 ("NaruTOI") signature Hero Pose: left hand on hip, right arm flexing & flashing thumbs-up!
      const bob = Math.sin(t * 2.8 + seed) * 6;
      armL = [-shX - 36, shY + 178, "fist", [-shX - 88, shY + 96]];
      armR = [shX + 106, shY - 20 + bob, "thumbs_up", [shX + 126, shY + 90]];
    } else if (mMode === "thumbs_up" || poseName === "thumbs_up") {
      armR = [shX + 98, shY - 14 + Math.sin(t * 3.0) * 6, "thumbs_up", [shX + 114, shY + 86]];
      armL = [-shX - 26, shY + 184, "relaxed", [-shX - 42, shY + 96]];
    } else if (mMode === "swipe_bowl") {
      const k = clamp01((u - 0.08) / 0.48);
      const swX = lerp(-20, shX + 152, smoothstep(0, 1, k));
      armR = [swX, shY + 62, "splay_open", [shX + 86, shY + 104]];
      armL = [-shX - 42, shY + 132, "open_talk", [-shX - 66, shY + 92]];
    } else if (mMode === "pick_candy" || mMode === "peer_bowl") {
      const pick = Math.sin(t * 5.2 + seed) * 18;
      armR = [shX + 74, shY + 112 + pick, "open_talk", [shX + 68, shY + 72]];
      armL = [-shX - 28, shY + 168, "relaxed", [-shX - 40, shY + 92]];
    } else if (mMode === "hold_letter") {
      armR = [shX + 38, shY + 116 + Math.sin(t * 2.4) * 5, "hold_letter", [shX + 72, shY + 102]];
      armL = [-shX - 22, shY + 182, "relaxed", [-shX - 36, shY + 96]];
    } else if (mMode === "write_map" || mMode === "pencil_in_hand") {
      const scrib = Math.sin(t * 8.5 + seed) * 14;
      armR = [shX + 68 + scrib, shY + 108 + Math.cos(t * 7.2) * 6, "write_map", [shX + 82, shY + 96]];
      armL = [-shX - 22, shY + 174, "relaxed", [-shX - 34, shY + 94]];
    } else if (mMode === "inspect_map") {
      armR = [shX + 104, shY + 58 + Math.sin(t * 2.8) * 8, "inspect_map", [shX + 84, shY + 96]];
      armL = [-shX - 22, shY + 180, "relaxed", [-shX - 34, shY + 94]];
    } else if (mMode === "weigh_parcel") {
      const wg = Math.sin(t * 3.6) * 12;
      armR = [shX + 74, shY + 102 + wg, "open_talk", [shX + 74, shY + 88]];
      armL = [-shX - 42, shY + 114 - wg, "open_talk", [-shX - 58, shY + 90]];
    } else if (mMode === "point_at_map" || mMode === "point_at_wall_map") {
      armR = [shX + 148, shY + (mMode === "point_at_wall_map" ? -28 : 24), "point", [shX + 86, shY + 68]];
      armL = [-shX - 22, shY + 180, "relaxed", [-shX - 36, shY + 96]];
    } else if (mMode === "flash_photo") {
      armR = [shX + 108, shY + 38, "flash_photo", [shX + 92, shY + 92]];
      armL = [-shX - 26, shY + 176, "relaxed", [-shX - 42, shY + 98]];
    } else if (mMode === "hold_briefcase") {
      armR = [shX + 26, shY + 188, "hold_briefcase", [shX + 38, shY + 98]];
      armL = [-shX - 24, shY + 188, "relaxed", [-shX - 36, shY + 98]];
    } else if (mMode === "startle_pulse") {
      const jolt = Math.exp(-u * 6.0) * 32;
      armL = [-shX - 48 - jolt, shY + 142 - jolt * 0.5, "open_talk", [-shX - 66, shY + 92]];
      armR = [shX + 48 + jolt, shY + 142 - jolt * 0.5, "open_talk", [shX + 66, shY + 92]];
    } else if (st.hasCookie && (isFloorSit || poseName === "idle" || poseName === "eat_cookie")) {
      armL = [-shX - 18, shY + 128, "relaxed", [-shX - 38, shY + 72]];
      armR = [30, shY + 74, "hold_cookie", [shX + 42, shY + 92]];
    } else if (isPhone && view !== "back" && view !== "backQuarter") {
      armL = [-14, shY + 114, "hold_phone", [-shX - 36, shY + 118]];
      armR = [56, hipY + 66, "relaxed", [shX + 40, shY + 118]];
    } else if (isPhone && (view === "back" || view === "backQuarter")) {
      // Rear turnaround view: keep arms tucked gently at sides so rear draped hood stays crisp & unobstructed!
      armL = [-shX - 20, shY + 176, "relaxed", [-shX - 28, shY + 98]];
      armR = [shX + 20, shY + 176, "relaxed", [shX + 28, shY + 98]];
    } else if (poseName === "cradle_baby") {
      armL = [38, shY + 118, "clasp", [-48, shY + 120]];
      armR = [66, shY + 122, "clasp", [shX + 40, shY + 110]];
    } else if (poseName === "wave_hand") {
      const wv = Math.sin(t * 10) * 32;
      armR = [shX + 108 + wv, shY - 122, "wave", [shX + 118, shY + 6]];
    } else if (poseName === "talk" || poseName === "point") {
      const g = Math.sin(t * 4.2 + seed) * 16;
      armR = [shX + (st.muscular ? 116 : 112) * clamp01(pop), shY + (st.muscular ? 18 : 34) + g, poseName === "point" ? "point" : (st.muscular ? "thumbs_up" : "open_talk"), [shX + (st.muscular ? 96 : 52), shY + 92]];
      armL = [-shX - (st.muscular ? 34 : 20), shY + 174 - g * 0.5, st.muscular ? "fist" : "open_talk", [-shX - (st.muscular ? 68 : 34), shY + 96]];
    } else if (poseName === "wake_up" || poseName === "celebrate" || poseName === "shout") {
      armL = [-shX - 102, shY - 82, "splay_open", [-shX - 118, shY + 12]];
      armR = [shX + 102, shY - 82, "splay_open", [shX + 118, shY + 12]];
    } else if (poseName === "hold_head" || poseName === "cover_mouth") {
      armL = [-54, headY + 28, "clasp", [-shX - 64, shY + 28]];
      armR = [54, headY + 28, "clasp", [shX + 64, shY + 28]];
    } else if (poseName === "peek_divider") {
      armL = [-shX - 24, shY + 128, "open_talk", [-shX - 54, shY + 90]];
      armR = [shX + 42, shY + 116, "relaxed", [shX + 54, shY + 88]];
    } else if (poseName === "crawl_floor") {
      const cr = Math.sin(t * 6.5 + seed) * 28;
      armL = [-shX + 12, shY + 172 + cr, "splay_open", [-shX - 18, shY + 96]];
      armR = [shX + 36, shY + 172 - cr, "splay_open", [shX + 48, shY + 96]];
    } else if (poseName === "climb_steps") {
      const cl = Math.sin(t * 9.0 + seed) * 32;
      armL = [-shX - 38, shY + 72 - cl, "open_talk", [-shX - 68, shY + 86]];
      armR = [shX + 38, shY + 72 + cl, "open_talk", [shX + 68, shY + 86]];
    } else if (poseName === "walk" || poseName === "run" || poseName === "jog_heavy" || poseName === "sprint_arrow" || poseName === "walk_out") {
      armL = [-shX - 28 + walkS * 58, shY + 178, poseName === "sprint_arrow" ? "fist" : "relaxed", [-shX - 38, shY + 92]];
      armR = [shX + 28 - walkS * 58, shY + 178, poseName === "sprint_arrow" ? "fist" : "relaxed", [shX + 38, shY + 92]];
    } else if (poseName === "one_finger_block") {
      // Iconic calm VÔ CỰC block: left hand relaxed on hip, right arm straight horizontal extending ONE index finger!
      armL = [-shX - 34, shY + 172, "fist", [-shX - 78, shY + 96]];
      armR = [shX + 188, shY + 14, "point", [shX + 94, shY + 26]];
    } else if (poseName === "forehead_flick") {
      const flickK = clamp01((u - 0.18) / 0.35);
      armL = [-shX - 28, shY + 178, "relaxed", [-shX - 58, shY + 96]];
      armR = [shX + lerp(110, 192, flickK), shY - 12 + Math.sin(flickK * Math.PI) * -18, "point", [shX + 96, shY + 38]];
    } else if (poseName === "hold_mic") {
      armR = [shX + 76, shY + 46 + Math.sin(t * 3.0) * 6, "hold_mic", [shX + 78, shY + 100]];
      armL = [-shX - 24, shY + 182, "relaxed", [-shX - 40, shY + 96]];
    } else if (poseName === "snap_fingers") {
      armR = [shX + 132, shY - 46, "point", [shX + 104, shY + 46]];
      armL = [-shX - 28, shY + 180, "relaxed", [-shX - 42, shY + 96]];
    } else if (poseName === "kungfu_pose") {
      armL = [-shX - 118, shY - 72, "splay_open", [-shX - 104, shY + 16]];
      armR = [shX + 118, shY - 72, "splay_open", [shX + 104, shY + 16]];
    } else if (poseName === "ground_press" || poseName === "desk_slam") {
      const press = poseName === "desk_slam" ? snappyOvershoot(clamp01(u * 2.5)) : 1;
      armR = [shX + 68, shY + 186 * press, "splay_open", [shX + 86, shY + 92]];
      armL = [-shX - 26, shY + 184, "relaxed", [-shX - 42, shY + 96]];
    } else if (poseName === "snap_pencil" || poseName === "crush_jar") {
      armL = [-34, shY + 108, "write_map", [-shX - 54, shY + 102]];
      armR = [38, shY + 108, "clasp", [shX + 54, shY + 102]];
    } else if (poseName === "write_board") {
      const wr = Math.sin(t * 7.5) * 18;
      armR = [shX + 128 + wr, shY - 22 + Math.cos(t * 6.0) * 10, "write_map", [shX + 94, shY + 44]];
      armL = [-shX - 24, shY + 180, "relaxed", [-shX - 38, shY + 96]];
    } else if (poseName === "sweep_kick") {
      armL = [-shX - 96, shY + 44, "fist", [-shX - 66, shY + 76]];
      armR = [shX + 118, shY + 34, "fist", [shX + 74, shY + 62]];
    } else if (poseName === "fake_belly_roll") {
      armL = [-18, shY + 148, "clasp", [-shX - 52, shY + 104]];
      armR = [18, shY + 148, "clasp", [shX + 52, shY + 104]];
    } else if (poseName === "bow_90") {
      armL = [-shX - 22, shY + 190, "relaxed", [-shX - 32, shY + 96]];
      armR = [shX + 22, shY + 190, "relaxed", [shX + 32, shY + 96]];
    } else if (poseName === "punch") {
      const ext = snappyOvershoot(clamp01(u * 2.2));
      armR = [shX + 178 * ext, shY + 12, "fist", [shX + 82, shY + 26]];
      armL = [-shX + 12, shY + 98, "fist", [-shX - 40, shY + 68]];
    } else if (poseName === "flinch_back" || poseName === "surprised_back" || poseName === "dodge") {
      armL = [-shX - 106, shY - 32, "splay_open", [-shX - 72, shY + 46]];
      armR = [shX + 106, shY - 32, "splay_open", [shX + 72, shY + 46]];
    } else if (poseName === "hug") {
      armL = [42, shY + 82, "open_talk", [-shX - 26, shY + 72]];
      armR = [-42, shY + 82, "open_talk", [shX + 26, shY + 72]];
    } else if (poseName === "think_chin") {
      armR = [22, headY + 94, "chest_curl", [shX + 48, shY + 84]];
    } else if (poseName === "cross_arms") {
      armL = [52, shY + 92, "clasp", [-shX - 28, shY + 80]];
      armR = [-52, shY + 92, "clasp", [shX + 28, shY + 80]];
    } else if (isChairSit) {
      armL = [-shX + 14, hipY + 66, "relaxed", [-shX - 26, shY + 98]];
      armR = [shX - 14, hipY + 66, "relaxed", [shX + 26, shY + 98]];
    }

    // Lesson L001 anti-overlap hand clamp for non-face-touching poses
    const hRx = (isChild ? (st.bigEars ? 156 : 166) : st.archetype === "blue_hoodie_bald" ? 152 : st.muscular ? 148 : 144) * st.headScale;
    const hRy = (isChild ? 148 : st.archetype === "blue_hoodie_bald" ? 158 : st.muscular ? 140 : 138) * st.headScale;
    if (!faceTouchPose) {
      const safeBottom = headY + hRy + 18;
      const clampArm = (arm, sgn) => {
        if (arm[1] < safeBottom && Math.abs(arm[0]) < hRx + 34) {
          arm[0] = sgn * Math.max(Math.abs(arm[0]), hRx + 34);
        }
      };
      clampArm(armL, -1);
      clampArm(armR, 1);
    }

    if (st.muscular) {
      probeL = drawMuscularArm(d, -shX, shY, armL[0], armL[1], l1, l2, -1, tone, armL[2], -1, armL[3], isPaper);
      probeR = drawMuscularArm(d, shX, shY, armR[0], armR[1], l1, l2, 1, tone, armR[2], 1, armR[3], isPaper);
    } else {
      probeL = drawTaperedClothArm(d, -shX, shY, armL[0], armL[1], l1, l2, -1, isChild ? 26 : 34, isChild ? 24 : 30, isChild ? 20 : 26, st.shirt, st.shirtShade, {
        cuffColor: cuffCol, hiBar: sleeveHi, skinTone: tone, handType: armL[2], sideSign: -1, customJoint: armL[3], paperRivets: isPaper,
      });
      probeR = drawTaperedClothArm(d, shX, shY, armR[0], armR[1], l1, l2, 1, isChild ? 26 : 34, isChild ? 24 : 30, isChild ? 20 : 26, st.shirt, st.shirtShade, {
        cuffColor: cuffCol, hiBar: sleeveHi, skinTone: tone, handType: armR[2], sideSign: 1, customJoint: armR[3], paperRivets: isPaper,
      });
    }
  }
  d.restore();

  const hRxProbe = (isChild ? (st.bigEars ? 156 : 166) : st.archetype === "blue_hoodie_bald" ? 152 : st.muscular ? 148 : 144) * st.headScale;
  const lastRigProbe = {
    R: hRxProbe,
    headCX: 0,
    headCY: headY,
    handOverHead: faceTouchPose,
    front: probeR ? { sx: probeR.sx, sy: probeR.sy, ex: probeR.jx, ey: probeR.jy, hx: probeR.ex, hy: probeR.ey } : null,
    back: probeL ? { sx: probeL.sx, sy: probeL.sy, ex: probeL.jx, ey: probeL.jy, hx: probeL.ex, hy: probeL.ey } : null,
  };

  // Tactile die-cut cream paper halo for paper_cut_25d style (roi-giay.js)!
  if (isPaper && targetCanvas) {
    const borderC = document.createElement("canvas");
    borderC.width = CANVAS_W; borderC.height = CANVAS_H;
    const bx = borderC.getContext("2d");
    bx.drawImage(targetCanvas, 0, 0);
    bx.globalCompositeOperation = "source-in";
    bx.fillStyle = PAPER_CREAM;
    bx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const pad = 12;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.drawImage(borderC, Math.cos(a) * pad, Math.sin(a) * pad);
    }
    ctx.drawImage(targetCanvas, 0, 0);
  }
  return lastRigProbe;
}

// Standalone PNG sprite exporter for 1-click Blender 2.5D Scene Pack!
export function renderToiSpriteDataUrl(name, roleType = "", isPrimaryHero = false, poseName = "idle", emotion = "binh_thuong", roomTone = "lamp_cozy", visualStyle = "stickman_25d") {
  const st = resolveToiOutfit(name, roleType, isPrimaryHero);
  const c = document.createElement("canvas");
  c.width = 512; c.height = 640;
  const full = document.createElement("canvas");
  full.width = CANVAS_W; full.height = CANVAS_H;
  renderToiPuppet(full.getContext("2d"), st, "front", 1, poseName, {
    t: 0, u: 0.5, emotion, prevEmotion: emotion, emoBlend: 1.0,
    mouthOpen: poseName === "talk" ? 0.55 : 0, mouthWidth: 1.0, blink: false,
    seed: charHashSeed(name), cradleBaby: poseName === "cradle_baby", visualStyle,
  }, getTonePalette(roomTone, visualStyle, st));
  const ctx = c.getContext("2d");
  ctx.drawImage(full, 0, 0, 512, 640);
  return c.toDataURL("image/png");
}

export function createToiCharacter3D(name, roleType = "", isPrimaryHero = false) {
  const st = resolveToiOutfit(name, roleType, isPrimaryHero);
  const seed = charHashSeed(name);

  const root = new THREE.Group();
  const body = new THREE.Group();
  const pelvis = new THREE.Group();
  const torso = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32 * st.height, 0);
  body.add(pelvis, headGroup);
  pelvis.add(torso);
  root.add(body);

  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0 * (st.isChild ? 0.72 : 1.0), 0.56 * (st.isChild ? 0.72 : 1.0)),
    new THREE.MeshBasicMaterial({ map: getToiContactAO(), transparent: true, depthWrite: false })
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.012;
  contactAO.userData.noDepthFX = true;
  root.add(contactAO);

  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W; canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;

  const EMISSIVE_SHARE = 0.80;
  const planeW = 1.82;
  const planeH = 2.18;
  const puppetMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(1 - EMISSIVE_SHARE, 1 - EMISSIVE_SHARE, 1 - EMISSIVE_SHARE),
    emissive: new THREE.Color(EMISSIVE_SHARE, EMISSIVE_SHARE, EMISSIVE_SHARE),
    emissiveMap: tex,
    map: tex,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
  });
  const tiltUniforms = { uTiltOn: { value: 0 }, uUpright: { value: new THREE.Matrix4() } };
  puppetMat.customProgramCacheKey = () => "toi-billboard-tilt-v5";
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
  const puppetMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), puppetMat);
  const footLift = ((CANVAS_H - GROUND_Y) / CANVAS_H) * planeH;
  puppetMesh.position.y = planeH * 0.5 - footLift;
  puppetMesh.rotation.order = "YXZ";
  puppetMesh.castShadow = true;
  puppetMesh.receiveShadow = false;
  puppetMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.42,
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

  renderToiPuppet(ctx, st, "front", 1, "idle", { t: 0, u: 0, emotion: "binh_thuong", mouthOpen: 0, blink: false, seed, visualStyle: "stickman_25d" }, getTonePalette("warm_indoor", "stickman_25d", st));
  tex.needsUpdate = true;

  const ch = {
    name,
    isToi3D: true,
    seed,
    st,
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
    visualStyle: "stickman_25d",
    lastPoseOpts: {
      pose: "idle", emotion: "binh_thuong", prevEmotion: "binh_thuong", emoBlend: 1.0,
      mouthOpen: 0, mouthWidth: 1.0, blink: false, t: 0, u: 0, frozen: false,
      cradleBaby: false, babyEmotion: "binh_thuong", babyMouthOpen: 0, babyBlink: false,
      lookX: 0, lookY: 0, duckBoxers: false, mudFace: false, goldenAura: false,
    },
    curView: "front",
    curFlipX: 1,
    curTone: "warm_indoor",
    lastDrawKey: "",
    setVisualStyle(mode) {
      ch.visualStyle = (mode === "paper_cut_25d" || mode === "clay_stopmo_25d") ? mode : "stickman_25d";
      ch.lastDrawKey = "";
    },
    setStasisAura({ frozen = false }) {
      ch.lastPoseOpts.frozen = Boolean(frozen);
    },
    updateViewForCamera(camera, envOpts = {}) {
      if (!camera) return;
      const wp = new THREE.Vector3();
      root.getWorldPosition(wp);
      const dx = camera.position.x - wp.x;
      const dz = camera.position.z - wp.z;
      const dy = camera.position.y - (wp.y + 0.92 * st.height);
      const horizD = Math.max(0.01, Math.hypot(dx, dz));
      const camAzimuth = Math.atan2(dx, dz);
      puppetMesh.rotation.y = camAzimuth - root.rotation.y;

      // Billboard tilt for high / top-down cameras (stickman-shorts 35° → 75°, max 45°)
      const elev = Math.atan2(dy, horizD);
      const tStart = 35 * Math.PI / 180;
      const tFull = 75 * Math.PI / 180;
      const tu = Math.max(0, Math.min(1, (elev - tStart) / (tFull - tStart)));
      _curTilt = (45 * Math.PI / 180) * tu * tu * (3 - 2 * tu);
      puppetMesh.rotation.x = _curTilt > 1e-4 ? -_curTilt : 0;
      if (contactAO) contactAO.rotation.z = -(camAzimuth - root.rotation.y);

      const relYaw = wrapPi(root.rotation.y - camAzimuth);
      const absY = Math.abs(relYaw);
      let view = "front";
      let flipX = 1;
      if (absY < 0.38) { view = "front"; flipX = 1; }
      else if (absY < 1.38) { view = "threeQuarter"; flipX = relYaw >= 0 ? 1 : -1; }
      else if (absY < 2.02) { view = "profile"; flipX = relYaw >= 0 ? 1 : -1; }
      else if (absY < 2.72) { view = "backQuarter"; flipX = relYaw >= 0 ? 1 : -1; }
      else { view = "back"; flipX = 1; }

      let tone = "warm_indoor";
      if (envOpts.isFrozen || ch.lastPoseOpts.frozen) tone = "frozen";
      else if (envOpts.timeOfDay === "toi") tone = "night";
      else if (envOpts.location === "phong_khach") tone = "lamp_cozy";
      else if (envOpts.location === "san_truong" || envOpts.location === "hien_nha" || envOpts.timeOfDay === "sang") tone = "daylight";

      ch.curView = view;
      ch.curFlipX = flipX;
      ch.curTone = tone;
      ch._redrawIfNeeded();
    },
    _redrawIfNeeded() {
      const o = ch.lastPoseOpts;
      const isClay = ch.visualStyle === "clay_stopmo_25d";
      const fpsQ = isClay ? 12 : 24;
      const tQ = Math.floor((o.t || 0) * fpsQ);
      const uQ = Math.floor(clamp01(o.u || 0) * (isClay ? 12 : 24));
      const mQ = Math.round(clamp01(o.mouthOpen || 0) * 8);
      const mwQ = Math.round((o.mouthWidth || 1.0) * 5);
      const bmQ = Math.round(clamp01(o.babyMouthOpen || 0) * 8);
      const key = `${ch.visualStyle}|${ch.curView}|${ch.curFlipX}|${ch.curTone}|${o.pose}|${o.motionMode || ""}|${o.emotion}|${o.prevEmotion}|${Math.round((o.emoBlend ?? 1) * 5)}|${mQ}|${mwQ}|${o.blink ? 1 : 0}|${o.cradleBaby ? 1 : 0}|${o.babyEmotion || ""}|${bmQ}|${o.babyBlink ? 1 : 0}|${o.whistleInMouth ? 1 : 0}|${o.pacifier ? 1 : 0}|${o.sunglassesOff ? 1 : 0}|${o.duckBoxers ? 1 : 0}|${o.mudFace ? 1 : 0}|${o.goldenAura ? 1 : 0}|${Math.round((o.lookX || 0) * 8)}|${Math.round((o.lookY || 0) * 8)}|${tQ}|${uQ}`;
      if (key === ch.lastDrawKey) return;
      ch.lastDrawKey = key;
      const tUse = isClay ? (tQ / 12) : (o.t || 0);
      const uUse = isClay ? (uQ / 12) : (o.u || 0);
      ch.lastRigProbe = renderToiPuppet(ctx, st, ch.curView, ch.curFlipX, o.pose || "idle", {
        ...o, t: tUse, u: uUse, seed, visualStyle: ch.visualStyle,
      }, getTonePalette(ch.curTone, ch.visualStyle, st));
      tex.needsUpdate = true;
    },
  };
  return ch;
}

export function computeToiPoseState(c, opts = {}) {
  const { pose = "idle", u = 0, t = 0, frozen = false, emotion = "binh_thuong", mouthOpen = 0, mouthWidth = 1.0, lookX = 0, lookY = 0 } = opts;
  const idle = computeIdleLayer(c.seed, t, mouthOpen, pose === "talk" || mouthOpen > 0.08, frozen);
  const babyIdle = computeIdleLayer(c.seed + 7.1, t, opts.babyMouthOpen || 0, (opts.babyMouthOpen || 0) > 0.08, frozen);
  return {
    pose, u, t, emotion, mouthOpen, mouthWidth,
    blink: idle.blink,
    frozen: Boolean(frozen),
    cradleBaby: Boolean(opts.cradleBaby),
    babyEmotion: opts.babyEmotion || "binh_thuong",
    babyMouthOpen: opts.babyMouthOpen || 0,
    babyBlink: babyIdle.blink,
    lookX, lookY,
  };
}

export function applyToiPoseState(c, st, opts = {}) {
  const pose = opts.pose || st.pose || "idle";
  const isChairSit = pose === "sit" || pose === "use_phone" || pose === "phone" || pose === "cradle_baby";
  const isFloorSit = pose === "sit_floor";
  const isFall = pose === "fall" || pose === "slip_trash";
  const h = (c.st && c.st.height) || 1.0;

  const headY = isFall ? 0.42 : isFloorSit ? 0.68 * h : isChairSit ? 1.20 * h : 1.32 * h;
  c.headGroup.position.set(0, headY, 0);

  c.lastPoseOpts = {
    pose,
    motionMode: opts.motionMode || st.motionMode || pose,
    sunglassesOff: Boolean(opts.sunglassesOff),
    emotion: opts.emotion || st.emotion || "binh_thuong",
    prevEmotion: opts.prevEmotion || opts.emotion || st.emotion || "binh_thuong",
    emoBlend: opts.emoBlend !== undefined ? opts.emoBlend : 1.0,
    mouthOpen: opts.mouthOpen !== undefined ? opts.mouthOpen : (st.mouthOpen || 0),
    mouthWidth: opts.mouthWidth !== undefined ? opts.mouthWidth : (st.mouthWidth || 1.0),
    blink: Boolean(st.blink),
    t: opts.t !== undefined ? opts.t : (st.t || 0),
    u: opts.u !== undefined ? opts.u : (st.u || 0),
    frozen: Boolean(opts.frozen || st.frozen),
    cradleBaby: opts.cradleBaby !== undefined ? Boolean(opts.cradleBaby) : Boolean(st.cradleBaby),
    babyEmotion: opts.babyEmotion || st.babyEmotion || "binh_thuong",
    babyMouthOpen: opts.babyMouthOpen !== undefined ? opts.babyMouthOpen : (st.babyMouthOpen || 0),
    babyBlink: Boolean(st.babyBlink),
    lookX: opts.lookX !== undefined ? opts.lookX : (st.lookX || 0),
    lookY: opts.lookY !== undefined ? opts.lookY : (st.lookY || 0),
    whistleInMouth: Boolean(opts.whistleInMouth || st.whistleInMouth),
    pacifier: Boolean(opts.pacifier || st.pacifier),
    duckBoxers: Boolean(opts.duckBoxers || st.duckBoxers),
    mudFace: Boolean(opts.mudFace || st.mudFace),
    goldenAura: Boolean(opts.goldenAura || st.goldenAura),
  };
  c._redrawIfNeeded();
}

export function applyToiBlendedPose(c, sA, sB, blend, opts = {}) {
  applyToiPoseState(c, sB, {
    ...opts,
    prevEmotion: sA ? sA.emotion : sB.emotion,
    emoBlend: smoothstep(0, 1, blend),
  });
}
