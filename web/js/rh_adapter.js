// Pure-ES Adapter wrapping the EXACT roundhead-soft3d-stories engine inside Studio3D (v11.0.0)
// ZERO Node.js / bundler required: runs directly on Three.js WebGL2 + RoomEnvironment in Chrome!
// Features:
//   - 32-tap Screen-Space Contact AO + 40-tap Bokeh DoF + ACES + Bloom + Vignette (stage.js)
//   - Per-pixel Depth-Tested 2D Vector Puppet Composite Shader (no halos, real 3D occlusion!)
//   - Continuous 0..2pi Spherical Yaw 2D Characters (rig.js, cast.js) + optional fighter_boy
//   - Exact 3D seat anchors (sofa / armchair / table chairs / yard bench) — ZERO floating air-sits!
//   - Camera grammar (wide, medium, close-up DoF, OTS, low-angle) + bigHand macro inserts + day() labels
//   - ALL 31 rich soft-lit 3D worlds (bedroom, kitchen, cottage, home, shop, bakery, court, radio,
//     dentist, pizzeria, yard x3 seasons, road, farm, river x3 modes, hillroad, outside x9 worlds!)
import { Stage } from "../rh_engine/stage.js";
import { CAST } from "../rh_engine/cast.js";
import { FACE as F, POSE as P, ease, clamp, lerp, blink } from "../rh_engine/anim.js";
import { bigHand, rain, snowfall } from "../rh_engine/items.js";
import { gab, day, TINT } from "../rh_engine/kit.js";

// Register optional fighter_boy variant (matches spiky dark hair + cheek bandage + red varsity jacket)
// Keeps bald `kobi` locked as the default hero per roundhead-soft3d-stories SKILL.md.
if (!CAST.fighter_boy) {
  CAST.fighter_boy = {
    ...CAST.kobi,
    name: "Fighter Boy",
    hair: "crop",
    hairCol: "#231b3a",
    bandage: true,
    outfit: "bomber",
    top: "#c92323",
    sleeve: "#c92323",
    trim: "#f5ead6",
    sleeveBand: "#f5ead6",
    collar: "#f5ead6",
    cuff: "#f5ead6",
    pants: "#23304d",
    pantCuff: "#485d87",
    shoe: "#e8402f",
    sole: "#ffffff",
  };
}

// Exact 3D seat coordinates derived from rh_engine/sets.js and rh_engine/sets_house.js
const SET_SEATS = {
  home: [
    // Sofa at (-3.2, 0, -1.2), rot.y = 0.9 rad -> facing (+0.78, 0, +0.62)
    { pos: [-3.28, 0, -0.69], yaw: 0.9, seat: 0.44, focus: [-2.95, 1.05, -0.95] },
    { pos: [-2.72, 0, -1.41], yaw: 0.9, seat: 0.44, focus: [-2.95, 1.05, -0.95] },
  ],
  cottage: [
    // Armchair at (-3.05, 0, -0.35), rot.y = 0.75 rad; table chairs at (-2.0, 0, 0.8) & (0.55, 0, 0.8)
    { pos: [-2.88, 0, -0.18], yaw: 0.75, seat: 0.46, focus: [-2.6, 1.05, -0.1] },
    { pos: [-1.92, 0, 0.8], yaw: 1.35, seat: 0.46, focus: [-0.85, 1.05, 0.75] },
    { pos: [0.48, 0, 0.8], yaw: -1.35, seat: 0.46, focus: [-0.85, 1.05, 0.75] },
  ],
  yard: [
    // Bench at (-3.4, 0, 0.9), rot.y = 0.18 rad
    { pos: [-3.82, 0, 0.98], yaw: 0.18, seat: 0.44, focus: [-3.4, 1.02, 0.9] },
    { pos: [-2.98, 0, 0.82], yaw: 0.18, seat: 0.44, focus: [-3.4, 1.02, 0.9] },
  ],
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

const CAST_POOL = [
  "mina", "zuri", "noor", "baba", "grandma", "milo", "teacher", "rosa",
  "omar", "tom", "tim", "brakk", "pizzaman", "postman", "captain", "explorer", "astronaut",
];

function mapRoleToRhKey(name, roleMeta = {}, index = 0, isPrimaryHero = false) {
  const k = stripKey(name);
  const r = stripKey(roleMeta.roleType || "");
  const combo = `${k} ${r}`;
  if (/\b(fighter|vo si|toc den|bang keo|bilal|boxing|karate|dau si)\b/.test(combo)) return "fighter_boy";
  if (isPrimaryHero || /\b(kobi|bi|hero|main|nhan vat chinh|dau troc|hoodie)\b/.test(combo)) return "kobi";
  if (/\b(em be|baby|toddler|be bo|be leo)\b/.test(combo)) return "kid2";
  if (/\b(be gai|sister|em gai|mina)\b/.test(combo)) return "mina";
  if (/\b(ba|grandma|grandmother|ngoai|noi)\b/.test(combo)) return "grandma";
  if (/\b(ong|baba|grandpa|grandfather)\b/.test(combo)) return "baba";
  if (/\b(me|mom|mother|noor)\b/.test(combo)) return "noor";
  if (/\b(ban|friend|zuri|linh|hoa)\b/.test(combo)) return "zuri";
  if (/\b(dau gau|bully|rival|doi thu|cao thu|long|brakk|hung)\b/.test(combo)) return "brakk";
  if (/\b(co giao|thay giao|giao vien|teacher)\b/.test(combo)) return "teacher";
  if (/\b(bao ve|canh sat|giam doc|hieu truong|cuop|trum|milo|police|guard)\b/.test(combo)) return "milo";
  if (/\b(dau bep|banh|bakery|baker|rosa|chef)\b/.test(combo)) return "rosa";
  if (/\b(nong dan|farmer|omar)\b/.test(combo)) return "omar";
  if (/\b(pizza|pizzaman)\b/.test(combo)) return "pizzaman";
  if (/\b(buu dien|thu|postman|mail)\b/.test(combo)) return "postman";
  if (/\b(thuyen|tau|captain|hai tac|sailor)\b/.test(combo)) return "captain";
  if (/\b(phi hanh|vu tru|astronaut|space)\b/.test(combo)) return "astronaut";
  if (/\b(de|goat)\b/.test(combo)) return "goatling";
  if (/\b(bo|cha|dad)\b/.test(combo)) return "tom";
  return CAST_POOL[index % CAST_POOL.length];
}

function mapEventToRhSet(ev) {
  const loc = String(ev.location || "").toLowerCase();
  const txt = stripKey(`${ev.text || ""} ${ev.sceneTitle || ""}`);
  const isNight = ev.timeOfDay === "toi" || /\b(dem|toi|midnight|night)\b/.test(txt);

  let place = null;
  if (/\b(tuyet|snow|dong|winter)\b/.test(txt)) place = isNight ? "snownight" : "snow";
  else if (/\b(sa mac|desert|cat)\b/.test(txt)) place = isNight ? "desertnight" : "desert";
  else if (/\b(bien|dao|sea|ocean|island)\b/.test(txt)) place = "sea";
  else if (/\b(rung|jungle|forest)\b/.test(txt)) place = "jungle";
  else if (/\b(mat trang|moon|vu tru)\b/.test(txt)) place = "moon";
  else if (/\b(ga tau|tau hoa|station|railway)\b/.test(txt)) place = "station";

  if (loc === "phong_ngu" || /\b(phong ngu|giuong|bedroom)\b/.test(txt)) {
    return { set: "bedroom", setOpts: { night: isNight, hour: isNight ? 22 : 8, min: 0 } };
  }
  if (/\b(bep|nau|kitchen)\b/.test(txt)) return { set: "kitchen", setOpts: {} };
  if (/\b(tiem banh|banh mi|bakery)\b/.test(txt)) return { set: "bakery", setOpts: {} };
  if (/\b(pizza|pizzeria)\b/.test(txt)) return { set: "pizzeria", setOpts: {} };
  if (/\b(nha khoa|rang|dentist)\b/.test(txt)) return { set: "dentist", setOpts: {} };
  if (/\b(toa an|tham phan|court)\b/.test(txt) || loc === "nghi_vien") return { set: "court", setOpts: {} };
  if (/\b(radio|phong thu|micro|phat thanh)\b/.test(txt) || loc === "hau_truong") return { set: "radio", setOpts: { night: isNight } };
  if (/\b(sieu thi|cua hang|shop|market)\b/.test(txt) || loc === "trung_tam_thuong_mai" || loc === "sieu_thi_dien_may") {
    return { set: "shop", setOpts: {} };
  }
  if (/\b(trang trai|nong trai|farm)\b/.test(txt)) return { set: "farm", setOpts: {} };
  if (/\b(song|cau|river|lu|flood)\b/.test(txt)) {
    return { set: "river", setOpts: { mode: /\b(lu|flood)\b/.test(txt) ? "flood" : (/\b(mua|rain)\b/.test(txt) ? "rain" : undefined) } };
  }
  if (/\b(vuon|san sau|yard|gieng)\b/.test(txt) || loc === "cong_vien") {
    const season = /\b(thu|autumn)\b/.test(txt) ? "autumn" : (/\b(he|green|xanh)\b/.test(txt) ? "green" : "blossom");
    return { set: "yard", setOpts: { season } };
  }
  if (/\b(duong|pho|road|street)\b/.test(txt) || loc === "duong_pho" || loc === "duong_dua") {
    return { set: "road", setOpts: {} };
  }
  if (/\b(ngoai cua|ben ngoai|ra ngoai|san nha|outside|hien nha|hien)\b/.test(txt) || loc === "hien_nha") {
    return { set: "outside", setOpts: place ? { place } : {} };
  }
  if (loc === "nha_tre" || loc === "lop_hoc" || loc === "van_phong") {
    return { set: "cottage", setOpts: { ...(place ? { place } : {}), night: isNight } };
  }
  if (loc === "phong_khach") {
    return { set: "home", setOpts: {} };
  }
  if (place) {
    return { set: "cottage", setOpts: { place, night: isNight } };
  }
  return { set: "yard", setOpts: { season: "blossom" } };
}

function mapEmotionToRhFace(emo = "binh_thuong") {
  const e = stripKey(emo);
  if (e === "cuoi" || e === "vui") return F.happy;
  if (e === "haha" || e === "hao_hung") return F.joy;
  if (e === "ngac_nhien" || e === "soc") return F.wide;
  if (e === "gian" || e === "het" || e === "tuc") return F.annoyed;
  if (e === "lo" || e === "buon" || e === "khoc" || e === "so") return F.worried;
  if (e === "hoang" || e === "gang") return F.effort;
  if (e === "ngu" || e === "met") return F.sleepy;
  if (e === "nghi" || e === "khinh" || e === "lanh") return F.suspicious;
  if (e === "nua" || e === "tu_tin") return F.smug;
  return F.deadpan;
}

function pickShortLabel(ev, idx, prevSceneIdx) {
  const txt = String(ev.text || "");
  const mDay = txt.match(/\b(Thứ\s+(?:Hai|Ba|Tư|Năm|Sáu|Bảy)|Chủ\s+Nhật|Ngày\s+\d+|Tuổi\s+\d+|Age\s+\d+|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Day\s+\d+)\b/i);
  if (mDay) return mDay[1];
  if (idx === 0 || (prevSceneIdx !== ev.sceneIndex && ev.sceneIndex != null)) {
    const tod = ev.timeOfDay === "toi" ? "Buổi tối" : ev.timeOfDay === "chieu" ? "Buổi chiều" : ev.timeOfDay === "trua" ? "Buổi trưa" : "";
    if (tod) return tod;
  }
  return "";
}

function detectMacroHand(ev, txt) {
  if (/\b(dong ho deo tay|tren co tay|co tay|wrist|watch)\b/.test(txt) || (ev.type === "closeup" && /\b(dong ho)\b/.test(txt))) {
    return { shape: "open", watch: true, readout: "10:10" };
  }
  if (/\b(bam nut|nhan nut|an nut|press|button)\b/.test(txt)) return { shape: "point", watch: false };
  if (/\b(nam dam|siet tay|dam manh|clench|fist)\b/.test(txt)) return { shape: "fist", watch: false };
  if (ev.type === "closeup" && /\b(ban tay|tay|hand)\b/.test(txt)) return { shape: "open", watch: false };
  return null;
}

export class RoundheadSoft3DAdapter {
  constructor() {
    this.stage = null;
    this.canvas = null;
    this.width = 1280;
    this.height = 720;
    this.roleMap = new Map();
  }

  init(width, height) {
    this.width = width;
    this.height = height;
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.stage = new Stage(this.canvas, width, height, {
      shadow: Math.max(width, height) > 1000 ? 2048 : 1024,
    });
  }

  resize(width, height) {
    if (this.width === width && this.height === height && this.stage) return;
    this.init(width, height);
  }

  ensureRoles(parsed, primaryHeroName) {
    this.roleMap.clear();
    const names = new Set(Object.keys((parsed && parsed.roles) || {}));
    for (const s of (parsed && parsed.scenes) || []) (s.cast || []).forEach((n) => names.add(n));
    let idx = 0;
    for (const nm of names) {
      const meta = (parsed && parsed.roles && parsed.roles[nm]) || {};
      const key = mapRoleToRhKey(nm, meta, idx++, nm === primaryHeroName);
      this.roleMap.set(nm, key);
    }
  }

  getRhCanvas() {
    return this.canvas;
  }

  renderBeat(ev, idx, u, t, timeline, parsed, primaryHeroName) {
    if (!this.stage) this.init(this.width, this.height);
    if (!this.roleMap.size) this.ensureRoles(parsed, primaryHeroName);

    const { set, setOpts } = mapEventToRhSet(ev);
    const castNames = (ev.cast && ev.cast.length ? ev.cast : [primaryHeroName || "Bi"]).slice(0, 5);
    const isDialogue = ev.type === "dialogue";
    const speaker = ev.speaker || "";
    const txt = stripKey(ev.text || "");
    const dur = Math.max(0.5, ev.dur || 2.5);
    const isNight = ev.timeOfDay === "toi" || Boolean(setOpts.night);
    const prevEv = timeline && timeline.events && idx > 0 ? timeline.events[idx - 1] : null;
    const labelText = pickShortLabel(ev, idx, prevEv ? prevEv.sceneIndex : null);

    // Macro airbrushed hand insert (classic Opus 5.6 signature shot!)
    const macroHand = detectMacroHand(ev, txt);
    if (macroHand) {
      const actorName = speaker || ev.activeActor || castNames[0];
      const rhKey = this.roleMap.get(actorName) || "kobi";
      const shot = {
        dur,
        set,
        setOpts,
        dof: 30,
        focus: 0.72,
        tint: isNight ? TINT.indoorNight : "#ffffff",
        cam: {
          from: { p: [-0.3, 1.5, 3.6], t: [-0.4, 1.15, -0.5], fov: 34 },
          to: { p: [-0.15, 1.48, 3.2], t: [-0.4, 1.15, -0.5], fov: 32 },
        },
        chars: () => [{
          insert: (ctx, W, H) => bigHand(ctx, W, H, {
            who: rhKey,
            shape: macroHand.shape,
            watch: macroHand.watch,
            readout: macroHand.readout || null,
            sweep: u * 0.15,
            px: 0.5,
            py: (macroHand.watch ? 0.72 : 0.80) + 0.015 * Math.sin(t * 3),
            size: macroHand.watch ? 0.48 : 0.52,
          }),
        }],
        label: labelText ? day(labelText) : undefined,
      };
      this.stage.render(shot, u * dur);
      return;
    }

    // Determine who genuinely sits on a REAL 3D seat (never floating air-squats!)
    const seatPool = SET_SEATS[set] || [];
    const globalWantSit = /\b(ngoi|sofa|ghe|chair|bench|sit)\b/.test(txt);
    let anySeated = false;
    let seatFocus = null;

    const baseChars = castNames.map((nm, i) => {
      const rhKey = this.roleMap.get(nm) || (i === 0 ? "kobi" : CAST_POOL[i % CAST_POOL.length]);
      const chSpec = CAST[rhKey] || CAST.kobi;
      const n = castNames.length;
      const spread = n === 1 ? 0 : (n === 2 ? 1.1 : 0.94);

      // Standing default anchors safely on flat floor/rug per set
      let x = n === 1 ? 0 : (i - (n - 1) / 2) * spread;
      let y = 0;
      let z = set === "outside" ? 1.35 : (set === "cottage" ? -0.35 : (set === "home" ? 0.1 : (set === "yard" ? 1.65 : 0.2)));
      if (set === "home") x += 0.35; // center on the round rug
      if (set === "radio" && i === 0) { x = -0.15; y = 0.26; z = -0.55; } // behind radio desk
      let yaw = n === 1 ? 0.08 : (i < n / 2 ? 0.55 : -0.55);

      const isActive = nm === speaker || nm === ev.activeActor;
      const wantWalk = (ev.inferredPose === "walk" || ev.inferredPose === "run" || /\b(di toi|buoc|chay|walk|run)\b/.test(txt)) && isActive;
      const wantFloorSit = ev.inferredPose === "sit_floor" || /\b(ngoi san|ngoi bet|floor)\b/.test(txt);
      const wantSitHere = !wantWalk && !wantFloorSit && seatPool.length > 0 && (
        (globalWantSit && i < seatPool.length) ||
        (ev.inferredPose === "sit" && isActive && i < seatPool.length)
      );

      const fBase = isActive ? mapEmotionToRhFace(ev.emotion) : F.deadpan;
      const mouthOpen = (isDialogue && nm === speaker) ? Math.abs(Math.sin(t * 14.5)) * 0.72 + 0.12 : 0;
      const faceObj = {
        ...fBase,
        eyes: (fBase.eyes ?? 0.44) * (fBase.happy ? 1 : blink(t, i * 1.7 + 0.3)),
        mouthOpen,
      };

      let poseObj = {};
      if (wantWalk) {
        x = lerp(x - 1.1, x + 0.85, clamp(u));
        yaw = 1.12;
        poseObj = P.walk(rhKey, t, { yaw, run: /\b(chay|run)\b/.test(txt) });
      } else if (wantFloorSit) {
        poseObj = P.floorSit(rhKey);
      } else if (wantSitHere) {
        const seat = seatPool[i];
        x = seat.pos[0];
        z = seat.pos[2];
        yaw = seat.yaw;
        anySeated = true;
        seatFocus = seat.focus;
        poseObj = P.sit(rhKey, { yaw, seat: seat.seat });
        if (isDialogue && nm === speaker) {
          poseObj.hands = [
            gab({ x: -chSpec.shoulderW * 1.15, y: -chSpec.legH - chSpec.torsoH * 0.38, shape: "open", rot: -2.1 }, t, mouthOpen, i),
            gab({ x: chSpec.shoulderW * 1.15, y: -chSpec.legH - chSpec.torsoH * 0.44, shape: "open", rot: -0.78 }, t, mouthOpen, i + 1),
          ];
        }
      } else if (isDialogue && nm === speaker) {
        poseObj = {
          hands: [
            gab({ x: -chSpec.shoulderW * 1.25, y: -chSpec.legH - chSpec.torsoH * 0.42, shape: "open", rot: -2.2 }, t, mouthOpen, i),
            gab({ x: chSpec.shoulderW * 1.25, y: -chSpec.legH - chSpec.torsoH * 0.48, shape: "open", rot: -0.75 }, t, mouthOpen, i + 1),
          ],
        };
      } else if (ev.inferredPose === "point" && isActive) {
        poseObj = { hands: [{}, { x: chSpec.shoulderW * 1.55, y: -chSpec.legH - chSpec.torsoH * 0.72, shape: "point", rot: -0.1 }] };
      } else if (ev.inferredPose === "thumbs_up" && isActive) {
        poseObj = { hands: [{}, { x: chSpec.shoulderW * 1.32, y: -chSpec.legH - chSpec.torsoH * 0.85, shape: "thumb", rot: -1.2 }] };
      }

      return {
        who: rhKey,
        pos: [x, y, z],
        yaw,
        ...poseObj,
        ...faceObj,
        t,
      };
    });

    // Camera choreography rotating wide / medium / close-up DoF / OTS / low-angle
    const shotMode = idx % 5; // 0 wide, 1 medium, 2 close-up, 3 ots/side, 4 low-angle
    const isWide = shotMode === 0 || set === "outside" || set === "river" || set === "road";
    const isClose = !isWide && (shotMode === 2 || (isDialogue && dur < 3.4));
    const isLow = !isWide && !isClose && shotMode === 4;

    let cFrom = { p: [-0.8, 1.55, 5.2], t: [0.0, 1.15, -0.4], fov: 38 };
    let cTo = { p: [-0.55, 1.48, 4.5], t: [0.0, 1.15, -0.4], fov: 36 };

    if (anySeated && seatFocus && set === "home") {
      // Frame straight into the orange sofa at (-3.2, 0, -1.2) from the rug side!
      cFrom = isClose
        ? { p: [-0.95, 1.28, 0.55], t: seatFocus, fov: 33 }
        : { p: [-0.15, 1.38, 1.45], t: seatFocus, fov: 38 };
      cTo = isClose
        ? { p: [-1.18, 1.26, 0.35], t: seatFocus, fov: 31 }
        : { p: [-0.45, 1.35, 1.05], t: seatFocus, fov: 36 };
    } else if (anySeated && seatFocus && set === "yard") {
      cFrom = { p: [-2.4, 1.32, 4.25], t: seatFocus, fov: 36 };
      cTo = { p: [-2.65, 1.28, 3.65], t: seatFocus, fov: 34 };
    } else if (set === "home") {
      cFrom = isClose ? { p: [0.15, 1.38, 3.2], t: [0.35, 1.12, 0.1], fov: 30 }
        : isLow ? { p: [-0.35, 0.92, 3.85], t: [0.35, 1.18, 0.1], fov: 40 }
          : { p: [-0.75, 1.54, 4.85], t: [0.25, 1.08, -0.35], fov: 38 };
      cTo = isClose ? { p: [0.22, 1.36, 2.75], t: [0.35, 1.12, 0.1], fov: 29 }
        : isLow ? { p: [-0.15, 0.98, 3.45], t: [0.35, 1.18, 0.1], fov: 38 }
          : { p: [-0.32, 1.46, 4.1], t: [0.25, 1.08, -0.35], fov: 36 };
    } else if (set === "cottage") {
      cFrom = anySeated && seatFocus
        ? { p: [-0.55, 1.38, 3.55], t: seatFocus, fov: 38 }
        : isClose ? { p: [0.3, 1.42, 2.6], t: [0.1, 1.15, -0.5], fov: 31 }
          : shotMode === 3 ? { p: [1.35, 1.48, 3.2], t: [-0.25, 1.12, -0.4], fov: 36 }
            : { p: [-0.3, 1.55, 4.4], t: [0.2, 1.1, -1.0], fov: 40 };
      cTo = anySeated && seatFocus
        ? { p: [-0.7, 1.32, 3.1], t: seatFocus, fov: 36 }
        : isClose ? { p: [0.25, 1.42, 2.25], t: [0.1, 1.15, -0.5], fov: 30 }
          : shotMode === 3 ? { p: [0.95, 1.46, 2.8], t: [-0.25, 1.12, -0.4], fov: 34 }
            : { p: [0.2, 1.5, 3.5], t: [0.25, 1.12, -1.2], fov: 38 };
    } else if (set === "outside") {
      cFrom = { p: [1.4, 1.65, 6.2], t: [0, 1.35, 0.2], fov: 38 };
      cTo = { p: [2.2, 2.65, 11.2], t: [0, 1.55, -0.4], fov: 40 };
    } else if (set === "yard") {
      cFrom = isClose ? { p: [-0.8, 1.35, 4.8], t: [0.0, 1.1, 1.5], fov: 31 }
        : isLow ? { p: [0.85, 0.92, 5.2], t: [0.0, 1.25, 1.4], fov: 40 }
          : { p: [-1.2, 1.65, 7.6], t: [0.0, 1.35, 0.2], fov: 38 };
      cTo = isClose ? { p: [-0.55, 1.32, 4.2], t: [0.0, 1.1, 1.5], fov: 30 }
        : isLow ? { p: [0.55, 1.0, 4.6], t: [0.0, 1.22, 1.4], fov: 38 }
          : { p: [-0.4, 1.55, 6.4], t: [0.0, 1.3, 0.2], fov: 36 };
    } else if (set === "bedroom") {
      cFrom = isClose ? { p: [0.95, 1.42, 2.55], t: [-0.15, 1.1, -0.15], fov: 32 } : { p: [1.6, 1.55, 3.6], t: [-0.35, 1.05, -0.8], fov: 38 };
      cTo = isClose ? { p: [0.75, 1.4, 2.15], t: [-0.15, 1.1, -0.15], fov: 30 } : { p: [1.2, 1.48, 3.0], t: [-0.35, 1.05, -0.8], fov: 36 };
    } else if (set === "radio" || set === "court" || set === "bakery" || set === "pizzeria" || set === "shop" || set === "dentist") {
      cFrom = isLow ? { p: [-0.45, 0.95, 3.9], t: [0.0, 1.22, -0.5], fov: 40 } : { p: [-0.6, 1.48, 4.8], t: [0.0, 1.18, -0.8], fov: 38 };
      cTo = isLow ? { p: [0.1, 1.02, 3.5], t: [0.0, 1.22, -0.5], fov: 38 } : { p: [0.2, 1.42, 3.9], t: [0.0, 1.18, -0.8], fov: 36 };
    }

    const INDOOR_SETS = new Set(["home", "cottage", "bedroom", "kitchen", "bakery", "pizzeria", "dentist", "court", "radio", "shop"]);
    const inserts = [];
    if (!INDOOR_SETS.has(set) && (setOpts.place === "snow" || setOpts.place === "snownight")) {
      inserts.push({ insert: snowfall(t, 0.85, 0.4) });
    } else if (!INDOOR_SETS.has(set) && (setOpts.mode === "rain" || /\b(mua|rain)\b/.test(txt))) {
      inserts.push({ insert: rain(t, 0.9) });
    }

    const shot = {
      dur,
      set,
      setOpts,
      cam: { from: cFrom, to: cTo },
      camEase: isWide && set === "outside" ? ease.out : ease.io,
      dof: isClose ? 22 : (isWide ? 4 : 11),
      tint: isNight ? (set === "outside" ? TINT.night : TINT.indoorNight) : "#ffffff",
      expo: isNight ? 0.95 : 1.0,
      label: labelText ? day(labelText) : undefined,
      chars: () => [...baseChars, ...inserts],
      update: ({ s }) => {
        if (s.clock) s.clock(isNight ? 23 : 9, 15);
        if (s.leaf && /\b(mo cua|open)\b/.test(txt)) s.leaf(clamp(u * 1.6));
      },
    };

    this.stage.render(shot, u * dur);
  }
}
