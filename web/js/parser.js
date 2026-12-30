// Pure ES module: Screenplay Parser, Auto-Choreography Annotator & Timeline Compiler
// Shared identically between Live Browser Preview and Headless Chrome MP4 Renderer.
import { Studio3DExtensions } from "./custom_extensions.js";

function stripNorm(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function slugKey(raw) {
  return stripNorm(raw).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_item";
}

export function normalizeLocationInfo(raw) {
  const s = stripNorm(raw);
  if (!s) return { key: "lop_hoc", matched: true, custom: false };
  // Native v8.0.0 authentic @engine/kit & TOI 2.5D/3D sets ALWAYS take priority over dynamic custom extensions
  if (s.includes("san van dong") || s.includes("khan dai") || s.includes("stadium")) return { key: "san_van_dong", matched: true, custom: false, context: "school_stadium" };
  if (s.includes("nha tre") || s.includes("mam non") || s.includes("mau giao") || s.includes("lop mam") || s.includes("phong tre") || s.includes("phong choi") || s.includes("nursery") || s.includes("kindergarten") || s.includes("daycare") || s.includes("playroom")) return { key: "nha_tre", matched: true, custom: false, context: "nursery_playroom" };
  if (s.includes("san truong") || s.includes("ngoai san") || s.includes("duong chay") || s.includes("cong truong")) return { key: "san_truong", matched: true, custom: false, context: "school_track" };
  if (s.includes("lop hoc") || s.includes("phong hoc") || s.includes("truong hoc")) return { key: "lop_hoc", matched: true, custom: false, context: "classroom" };
  if (s.includes("phong ngu") || s.includes("nha rieng") || s.includes("phong tro")) return { key: "phong_ngu", matched: true, custom: false, context: "bedroom" };
  if (s.includes("phong khach") || s.includes("nha khach") || s.includes("trong nha")) return { key: "phong_khach", matched: true, custom: false, context: "living_room" };
  if (s.includes("cong vien") || s.includes("park")) return { key: "cong_vien", matched: true, custom: false, context: "park" };
  if (s.includes("hanh lang") || s.includes("tu do") || s.includes("locker") || s.includes("hallway")) return { key: "hanh_lang", matched: true, custom: false, context: "hallway" };
  if (s.includes("cang tin") || s.includes("nha an") || s.includes("quan an")) return { key: "cang_tin", matched: true, custom: false, context: "canteen" };
  if (s.includes("nga tu agloe") || s.includes("cua hang agloe") || s.includes("agloe general") || s.includes("tram xang agloe") || s.includes("crossroads")) return { key: "nga_tu_agloe", matched: true, custom: false, context: "country_crossroads" };
  if (s.includes("sieu thi dien may") || s.includes("cua hang dien may") || s.includes("may hut bui") || s.includes("hoover") || s.includes("appliance store")) return { key: "sieu_thi_dien_may", matched: true, custom: false, context: "appliance_store" };
  if (s.includes("phong ban do") || s.includes("ban ve") || s.includes("drafting") || s.includes("agloe")) return { key: "phong_ban_do", matched: true, custom: false, context: "drafting_office" };
  if (s.includes("hau truong") || s.includes("backstage") || s.includes("dressing room") || s.includes("phong hoa trang")) return { key: "hau_truong", matched: true, custom: false, context: "backstage" };
  if (s.includes("buu dien") || s.includes("post office") || s.includes("parcel post")) return { key: "buu_dien", matched: true, custom: false, context: "post_office" };
  if (s.includes("ngan hang co") || s.includes("bank of vernal") || s.includes("pho tay") || s.includes("western street") || s.includes("ngan hang gach")) return { key: "ngan_hang_co", matched: true, custom: false, context: "western_street" };
  if (s.includes("cang bien") || s.includes("ben cang") || s.includes("harbour") || s.includes("harbor") || s.includes("ben tau")) return { key: "cang_bien", matched: true, custom: false, context: "harbour" };
  if (s.includes("nghi vien") || s.includes("quoc hoi") || s.includes("parliament") || s.includes("phien toa")) return { key: "nghi_vien", matched: true, custom: false, context: "parliament" };
  if (s.includes("nha tu") || s.includes("trai giam") || s.includes("phong giam") || s.includes("prison") || s.includes("jail")) return { key: "nha_tu", matched: true, custom: false, context: "prison" };
  const extKey = Studio3DExtensions.matchLocation(s);
  if (extKey) return { key: extKey, matched: true, custom: true };
  if (s.includes("hien nha") || s.includes("cua nha") || s.includes("truoc nha") || s.includes("san truoc") || s.includes("truoc cua") || s.includes("porch") || s.includes("doorway") || s.includes("front door")) return { key: "hien_nha", matched: true, custom: false };
  if (s.includes("phong gym") || s.includes("may chay bo") || s.includes("phong tap") || s.includes("treadmill") || s.includes("gym")) return { key: "phong_gym", matched: true, custom: false };
  if (s.includes("toa thap") || s.includes("toa nha") || s.includes("cao oc") || s.includes("cong ty lon") || s.includes("skyscraper") || s.includes("tower")) return { key: "toa_thap", matched: true, custom: false };
  if (s.includes("hai dang") || s.includes("bien dem") || s.includes("bo bien") || s.includes("lighthouse")) return { key: "hai_dang", matched: true, custom: false };
  if (s.includes("duong dua") || s.includes("truong dua") || s.includes("vach dich") || s.includes("race track") || s.includes("finish line")) return { key: "duong_dua", matched: true, custom: false };
  if (s.includes("boong tau") || s.includes("tau hai tac") || s.includes("tren tau") || s.includes("bien caribe") || s.includes("pirate ship")) return { key: "boong_tau", matched: true, custom: false };
  if (s.includes("rung dem") || s.includes("khu rung") || s.includes("canh cay") || s.includes("forest") || s === "rung") return { key: "rung_dem", matched: true, custom: false };
  if (s.includes("lang que") || s.includes("dong co") || s.includes("canh dong") || s.includes("meadow")) return { key: "lang_que", matched: true, custom: false };
  if (s.includes("hanh tinh") || s.includes("vu tru") || s.includes("than khi") || s.includes("thien ha") || s.includes("planet")) return { key: "hanh_tinh", matched: true, custom: false };
  if (s.includes("thanh pho co") || s.includes("co dai") || s.includes("vuong quoc") || s.includes("quang truong") || s.includes("lau dai") || s.includes("dau truong") || s.includes("de che")) return { key: "thanh_pho_co", matched: true, custom: false };
  if (s.includes("nha tre") || s.includes("mam non") || s.includes("mau giao") || s.includes("lop mam") || s.includes("phong tre") || s.includes("phong choi") || s.includes("nursery") || s.includes("kindergarten") || s.includes("daycare") || s.includes("playroom")) return { key: "nha_tre", matched: true, custom: false, context: "nursery_playroom" };
  if (s.includes("hanh lang") || s.includes("tu do") || s.includes("locker") || s.includes("hallway")) return { key: "hanh_lang", matched: true, custom: false };
  if (s.includes("lop hoc") || s.includes("phong hoc") || s.includes("truong hoc")) return { key: "lop_hoc", matched: true, custom: false };
  if (s.includes("phong ngu") || s.includes("nha rieng") || s.includes("phong tro")) return { key: "phong_ngu", matched: true, custom: false };
  if (s.includes("cang tin") || s.includes("nha an") || s.includes("quan an")) return { key: "cang_tin", matched: true, custom: false };
  if (s.includes("san truong") || s.includes("ngoai san")) return { key: "san_truong", matched: true, custom: false };
  if (s.includes("trung tam") || s.includes("sieu thi") || s.includes("tttm") || s.includes("thuong mai") || s.includes("cua hang")) {
    return { key: "trung_tam_thuong_mai", matched: true, custom: false };
  }
  if (s.includes("ca phe") || s.includes("coffee") || s.includes("cafe") || s.includes("quan nuoc")) return { key: "quan_ca_phe", matched: true, custom: false };
  if (s.includes("cong vien") || s.includes("park")) return { key: "cong_vien", matched: true, custom: false };
  if (s.includes("phong khach") || s.includes("nha khach") || s.includes("trong nha")) return { key: "phong_khach", matched: true, custom: false };
  if (/(^|\s)(duong|pho|hem|ngo)(\s|$)/.test(s) || s.includes("duong pho") || s.includes("con hem") || s.includes("ngo pho")) return { key: "duong_pho", matched: true, custom: false };
  if (s.includes("van phong") || s.includes("cong ty")) return { key: "van_phong", matched: true, custom: false };
  return { key: "custom_" + slugKey(raw), matched: false, custom: false };
}

export function normalizeLocation(raw) {
  return normalizeLocationInfo(raw).key;
}

export function normalizeTimeOfDay(raw) {
  const s = stripNorm(raw);
  if (s.includes("toi") || s.includes("dem") || s.includes("khuya")) return "toi";
  if (s.includes("hoang hon") || s.includes("sunset") || s.includes("chieu ta")) return "hoang_hon";
  if (s.includes("chieu")) return "chieu";
  if (s.includes("trua")) return "trua";
  return "sang";
}

export function normalizePropInfo(raw) {
  const s = stripNorm(raw);
  if (!s) return { key: "", matched: true, custom: false };
  // Overhead numbers are rendered natively by _drawOverheadNumber — NEVER treat as a missing prop!
  if (/^(?:con\s+)?so\b|so\s+tren\s+dau|trao\s+doi\s+so|hoan\s+doi\s+so/.test(s)) {
    return { key: "overhead_number_focus", matched: true, custom: false };
  }
  // Native v8.0.0 diegetic hologram system panels & macro finger contact take priority over custom extensions!
  if (s.includes("bang thong bao")) {
    if (s.includes("do") || s.includes("canh bao")) return { key: "bang_thong_bao_do", matched: true, custom: false };
    if (s.includes("tim") || s.includes("cap do")) return { key: "bang_thong_bao_tim", matched: true, custom: false };
    return { key: "bang_thong_bao_vang", matched: true, custom: false };
  }
  if (s.includes("ngon tay") || s.includes("mot ngon")) return { key: "ngon_tay", matched: true, custom: false };
  // Native v5.0.0 tabletop macro props take priority over dynamic custom extensions
  if (s.includes("ban do") || s.includes("road map") || s.includes("tam ban do") || s.includes("agloe")) return { key: "ban_do", matched: true, custom: false };
  if (s.includes("kinh lup") || s.includes("magnif")) return { key: "kinh_lup", matched: true, custom: false };
  if (s.includes("bat keo") || s.includes("m&m") || s.includes("keo nau") || s.includes("candy bowl")) return { key: "bat_keo", matched: true, custom: false };
  if (s.includes("to bao") || s.includes("bao chi") || s.includes("newspaper")) return { key: "to_bao", matched: true, custom: false };
  if (s.includes("hop dong") || s.includes("dieu khoan") || s.includes("contract") || s.includes("rider")) return { key: "hop_dong", matched: true, custom: false };
  if (s.includes("can buu pham") || s.includes("buu pham") || s.includes("parcel scale")) return { key: "can_buu_pham", matched: true, custom: false };
  if (s.includes("vach tau") || s.includes("plimsoll") || s.includes("load line")) return { key: "vach_tau", matched: true, custom: false };
  const extKey = Studio3DExtensions.matchProp2D(s);
  if (extKey) return { key: extKey, matched: true, custom: true };
  if (s.includes("cuc tay") || s.includes("gom") || s.includes("eraser")) return { key: "cuc_tay", matched: true, custom: false };
  if (s.includes("day giay") || s.includes("giay") || s.includes("shoelace")) return { key: "day_giay", matched: true, custom: false };
  if (s.includes("mat na") || s.includes("mask")) return { key: "mat_na", matched: true, custom: false };
  if (s.includes("cay choi") || s.includes("choi") || s.includes("broom") || s.includes("mop")) return { key: "cay_choi", matched: true, custom: false };
  if (s.includes("dong ho bom") || s.includes("qua bom") || s.includes("bom")) return { key: "dong_ho_bom", matched: true, custom: false };
  if (s.includes("bong bay") || s.includes("balloon")) return { key: "bong_bay", matched: true, custom: false };
  if (s.includes("tia lua") || s.includes("vu no") || s.includes("spark")) return { key: "tia_lua", matched: true, custom: false };
  if (s.includes("chau hoa") || s.includes("chau cay")) return { key: "chau_hoa", matched: true, custom: false };
  if (s.includes("sung") || s.includes("pistol")) return { key: "sung", matched: true, custom: false };
  if (s.includes("vien dan") || s.includes("dan")) return { key: "vien_dan", matched: true, custom: false };
  if (s.includes("khay") || s.includes("canh")) return { key: "khay_com", matched: true, custom: false };
  if (s.includes("dien thoai")) return { key: "dien_thoai", matched: true, custom: false };
  if (s.includes("bai thi") || s.includes("to giay")) return { key: "bai_thi", matched: true, custom: false };
  if (s.includes("kiem") || s.includes("than khi") || s.includes("sword")) return { key: "kiem", matched: true, custom: false };
  if (s.includes("binh bay") || s.includes("chiec binh") || s.includes("binh co hep") || s.includes("cai binh") || s.includes("bay khi")) return { key: "binh_bay", matched: true, custom: false };
  if (s.includes("vot bat") || s.includes("cay vot") || s === "vot") return { key: "vot_bat", matched: true, custom: false };
  if (s.includes("day thung") || s.includes("cuon day")) return { key: "day_thung", matched: true, custom: false };
  if (s.includes("tien do") || s.includes("to tien") || s.includes("xap tien") || s.includes("do la") || s.includes("tien mat") || s.includes("dollar") || s.includes("cash")) return { key: "tien_do", matched: true, custom: false };
  if (s.includes("tui tien") || s.includes("bao tien") || s.includes("vali tien")) return { key: "tui_tien", matched: true, custom: false };
  if (s.includes("day xich") || s.includes("day dat cho") || s.includes("leash")) return { key: "day_xich", matched: true, custom: false };
  if (s.includes("ba lo") || s.includes("balo") || s.includes("cap sach")) return { key: "balo", matched: true, custom: false };
  if (s.includes("vali") || s.includes("cap tap") || s.includes("suitcase") || s.includes("briefcase")) return { key: "vali", matched: true, custom: false };
  if (s.includes("ban ve") || s.includes("so tay") || s.includes("ve toa thap") || s.includes("notebook") || s.includes("tower drawing")) return { key: "ban_ve_thap", matched: true, custom: false };
  if (s.includes("hop banh") || s.includes("cake box")) return { key: "hop_banh_dong", matched: true, custom: false };
  if (s.includes("nen tat") || s.includes("thoi nen") || s.includes("blown candle")) return { key: "nen_tat", matched: true, custom: false };
  if (s.includes("banh sinh nhat") || s.includes("nen chay") || s.includes("banh kem") || s.includes("birthday cake")) return { key: "banh_sinh_nhat", matched: true, custom: false };
  if (s.includes("que diem") || s.includes("anh diem") || s.includes("match")) return { key: "que_diem", matched: true, custom: false };
  if (s.includes("den hai dang") || s.includes("ngon den") || s.includes("den dau") || s.includes("lamp")) return { key: "den_hai_dang", matched: true, custom: false };
  if (s.includes("canh dieu") || s.includes("day dieu") || s.includes("con dieu") || s.includes("kite")) return { key: "canh_dieu", matched: true, custom: false };
  if (s.includes("ruong kho bau") || s.includes("kho bau") || s.includes("treasure chest")) return { key: "ruong_kho_bau", matched: true, custom: false };
  if (s.includes("luoi") || s.includes("ban luoi") || s.includes("net")) return { key: "luoi_bat", matched: true, custom: false };
  if (s.includes("bang tot nghiep") || s.includes("mu tot nghiep") || s.includes("graduation")) return { key: "bang_cap", matched: true, custom: false };
  if (s.includes("the den") || s.includes("black card") || s.includes("the vip")) return { key: "the_den", matched: true, custom: false };
  if (s.includes("thung rac") || s.includes("trash can")) return { key: "thung_rac", matched: true, custom: false };
  if (s.includes("guong") || s.includes("mirror")) return { key: "guong", matched: true, custom: false };
  return { key: slugKey(raw), matched: false, custom: false };
}

export function normalizePropKey(raw) {
  return normalizePropInfo(raw).key;
}

export function normalizeEmotion(raw) {
  const s = stripNorm(raw);
  if (s.includes("cuoi lon") || s.includes("haha") || s.includes("pha len") || s.includes("laugh")) return "haha";
  if (s.includes("cuoi khay") || s.includes("khinh") || s.includes("smug")) return "khinh";
  if (s.includes("nua mieng") || s.includes("nhech mep") || s.includes("nghi ngo") || s.includes("nua")) return "nua";
  if (s.includes("lanh lung") || s.includes("vo cam") || s.includes("lanh") || s.includes("do mat") || s.includes("nghiem")) return "lanh";
  if (s.includes("chet lang") || s.includes("choang") || s.includes("soc") || s.includes("shock")) return "soc";
  if (s.includes("hoang loan") || s.includes("hoang") || s.includes("run ray") || s.includes("kinh hai") || s.includes("so hai")) return "hoang";
  if (s.includes("gao") || s.includes("het") || s.includes("shout")) return "het";
  if (s.includes("xau ho") || s.includes("ngai") || s.includes("nguong") || s.includes("shy")) return "ngai";
  if (s.includes("suy nghi") || s.includes("dan do") || s.includes("nghi") || s.includes("think")) return "nghi";
  if (/\bngu\b/.test(s) || s.includes("buon ngu") || s.includes("ngu ngon") || s.includes("nham mat") || s.includes("calm") || s.includes("sleep")) return "ngu";
  if (s.includes("tu tin") || s.includes("nhay mat") || s.includes("nua mieng") || s.includes("smirk") || s.includes("confident")) return "nua";
  if (s.includes("that vong") || s.includes("buon") || s.includes("sad")) return "buon";
  if (s.includes("khoc") || s.includes("nuoc mat") || s.includes("cry")) return "khoc";
  if (s.includes("cuoi") || s.includes("vui") || s.includes("mung") || s.includes("happy")) return "cuoi";
  if (s.includes("gian") || s.includes("tuc") || s.includes("cau") || s.includes("quat") || s.includes("angry")) return "gian";
  if (s.includes("ngac nhien") || s.includes("bat ngo") || /\bo\b/.test(s)) return "ngac_nhien";
  if (s.includes("lo") || s.includes("cang thang") || s.includes("so")) return "lo";
  return "binh_thuong";
}

export function normalizeActionInfo(raw) {
  const s = stripNorm(raw);
  if (!s) return { key: "", matched: true, custom: false };
  // Native v8.0.0 realistic physical human poses take priority over dynamic extensions!
  if (s.includes("chay bo")) return { key: "jog_heavy", matched: true, custom: false };
  if (s.includes("tho doc") || s.includes("kiet suc")) return { key: "kneel_pant", matched: true, custom: false };
  if (s.includes("cam but") || s.includes("be gay but")) return { key: "snap_pencil", matched: true, custom: false };
  if (s.includes("cam lo") || s.includes("mo nap")) return { key: "crush_jar", matched: true, custom: false };
  if (s.includes("tap luyen")) return { key: "park_train", matched: true, custom: false };
  if (s.includes("nhin bi") || s.includes("khoa chat")) return { key: "glare_lock", matched: true, custom: false };
  if (s.includes("cam micro")) return { key: "hold_mic", matched: true, custom: false };
  if (s.includes("ne don")) return { key: "dodge_roll", matched: true, custom: false };
  if (s.includes("dung day")) return { key: "hero_rise", matched: true, custom: false };
  if (s.includes("di ra")) return { key: "walk_out", matched: true, custom: false };
  const extKey = Studio3DExtensions.matchAction2D(s);
  if (extKey) return { key: extKey, matched: true, custom: true };
  if (s.includes("gio ngon cai") || s.includes("ngon cai") || s.includes("like") || s.includes("thumbs_up") || s.includes("thumbs up") || s.includes("tu tin")) return { key: "thumbs_up", matched: true, custom: false };
  if (s.includes("hat bat keo") || s.includes("gat bat keo") || s.includes("do bat keo") || s.includes("swipe_bowl") || s.includes("sweep bowl")) return { key: "swipe_bowl", matched: true, custom: false };
  if (s.includes("nhat keo") || s.includes("chon keo") || s.includes("tach keo") || s.includes("pick_candy")) return { key: "pick_candy", matched: true, custom: false };
  if (s.includes("soi bat keo") || s.includes("nhin bat keo") || s.includes("peer_bowl")) return { key: "peer_bowl", matched: true, custom: false };
  if (s.includes("viet ten") || s.includes("cham but") || s.includes("write_map")) return { key: "write_map", matched: true, custom: false };
  if (s.includes("can gach") || s.includes("can kien hang") || s.includes("weigh_parcel")) return { key: "weigh_parcel", matched: true, custom: false };
  if (s.includes("soi ban do") || s.includes("inspect_map") || s.includes("xem ban do")) return { key: "inspect_map", matched: true, custom: false };
  if (s.includes("chi ban do") || s.includes("point_at_map")) return { key: "point_at_map", matched: true, custom: false };
  if (s.includes("cam thu") || s.includes("cam hop dong") || s.includes("hold_letter")) return { key: "hold_letter", matched: true, custom: false };
  if (s.includes("chup anh") || s.includes("flash_photo") || s.includes("nhay den flash")) return { key: "flash_photo", matched: true, custom: false };
  if (s.includes("thuc day") || s.includes("tinh day") || s.includes("vuon vai") || s.includes("ngap") || s.includes("wake_up")) return { key: "wake_up", matched: true, custom: false };
  if (s.includes("soi guong") || s.includes("nhin guong") || s.includes("trong guong") || s.includes("look_mirror")) return { key: "look_mirror", matched: true, custom: false };
  if (s.includes("tum co") || s.includes("ep vao tuong") || s.includes("grab")) return { key: "grab_collar", matched: true, custom: false };
  if (s.includes("bi ep") || s.includes("pinned")) return { key: "pinned", matched: true, custom: false };
  if (s.includes("chong nanh")) return { key: "hands_on_hips", matched: true, custom: false };
  if (s.includes("chi tay") || s.includes("point")) return { key: "point", matched: true, custom: false };
  if (s.includes("thoi bong")) return { key: "blow_balloon", matched: true, custom: false };
  if (s.includes("ngam mat")) return { key: "dunk_face", matched: true, custom: false };
  if (s.includes("tap boi") || s.includes("boi")) return { key: "swim_practice", matched: true, custom: false };
  if (s.includes("dien thoai") || s.includes("goi dien") || s.includes("nhan tin")) return { key: "phone", matched: true, custom: false };
  if (s.includes("doc sach") || s.includes("xem bai") || s.includes("doc")) return { key: "read", matched: true, custom: false };
  if (s.includes("quet") || s.includes("lau nha")) return { key: "sweep", matched: true, custom: false };
  if (s.includes("vo tay")) return { key: "clap", matched: true, custom: false };
  if (s.includes("bam dien thoai") || s.includes("xem dien thoai") || s.includes("luot dien thoai") || s.includes("cam dien thoai") || s.includes("use_phone")) return { key: "use_phone", matched: true, custom: false };
  if (s.includes("be em be") || s.includes("om con") || s.includes("be con") || s.includes("cradle")) return { key: "cradle_baby", matched: true, custom: false };
  if (s.includes("be ") || s.includes("om ")) return { key: "carry", matched: true, custom: false };
  if (s.includes("nem do") || s.includes("nem")) return { key: "throw", matched: true, custom: false };
  if (s.includes("ngoi san") || s.includes("ngoi bet") || s.includes("ngoi choi") || s.includes("sit_floor")) return { key: "sit_floor", matched: true, custom: false };
  if (s.includes("an banh") || s.includes("cam banh") || s.includes("eat_cookie")) return { key: "eat_cookie", matched: true, custom: false };
  if (s.includes("vay tay") || s.includes("chao") || s.includes("wave")) return { key: "wave_hand", matched: true, custom: false };
  if (s.includes("ngoi")) return { key: "sit", matched: true, custom: false };
  if (s.includes("di lai") || s.includes("di dao")) return { key: "walk_around", matched: true, custom: false };
  if (s.includes("di toi") || s.includes("buoc toi")) return { key: "walk_in", matched: true, custom: false };
  if (s.includes("di vao") || s.includes("xong vao")) return { key: "enter", matched: true, custom: false };
  if (s.includes("di bo")) return { key: "walk", matched: true, custom: false };
  if (s.includes("chay toi") || s.includes("lao toi") || s.includes("chay")) return { key: "run", matched: true, custom: false };
  if (s.includes("truot chan") || s.includes("truot dai") || s.includes("dap mat vao thung rac") || s.includes("dam vao thung rac") || s.includes("truot chan dap thung rac")) return { key: "slip_trash", matched: true, custom: false };
  if (s.includes("quy sup") || s.includes("quy xuong") || s.includes("quy goi")) return { key: "kneel_pant", matched: true, custom: false };
  if (s.includes("om co") || s.includes("om co hong") || s.includes("nghet tho")) return { key: "clutch_throat", matched: true, custom: false };
  if (s.includes("om cham") || s.includes("om lay")) return { key: "hug", matched: true, custom: false };
  if (s.includes("bi troi") || s.includes("bit mieng")) return { key: "tied", matched: true, custom: false };
  if (/\b(vap nga|te nga|nga nhao|nga lan|nga sap|bi nga)\b/.test(s) || s === "nga") return { key: "fall", matched: true, custom: false };
  if (s.includes("bop co") || s.includes("ban")) return { key: "shoot", matched: true, custom: false };
  if (s.includes("het len") || s.includes("het")) return { key: "shout", matched: true, custom: false };
  if (s.includes("thuc tinh") || s.includes("phong toi") || s.includes("vung kiem") || s.includes("lao len") || s.includes("jump_lunge")) return { key: "jump_lunge", matched: true, custom: false };
  if (s.includes("tho tay") || s.includes("nam chat") || s.includes("mac ket") || s.includes("reach_trap")) return { key: "reach_trap", matched: true, custom: false };
  if (s.includes("buong tay") || s.includes("mo ban tay") || s.includes("tha ra") || s.includes("let_go")) return { key: "let_go", matched: true, custom: false };
  if (s.includes("cam vot") || s.includes("rinh") || s.includes("hold_net")) return { key: "hold_net", matched: true, custom: false };
  if (s.includes("dau tren canh") || s.includes("treo cay")) return { key: "sit", matched: true, custom: false };
  if (s.includes("rut tien") || s.includes("cam tien") || s.includes("khoe tien") || s.includes("moc tui") || s.includes("dua tien") || s.includes("show_cash")) return { key: "show_cash", matched: true, custom: false };
  if (s.includes("chay may") || s.includes("may chay bo") || s.includes("treadmill") || s.includes("run_treadmill")) return { key: "run_treadmill", matched: true, custom: false };
  if (s.includes("kiet suc") || s.includes("tho doc") || s.includes("met la") || s.includes("exhausted")) return { key: "exhausted", matched: true, custom: false };
  if (s.includes("an mung") || s.includes("nhay cang") || s.includes("reo ho") || s.includes("celebrate")) return { key: "celebrate", matched: true, custom: false };
  if (s.includes("nhun vai") || s.includes("xoe tay") || s.includes("shrug")) return { key: "shrug", matched: true, custom: false };
  if (s.includes("ve thap") || s.includes("ve tranh") || s.includes("ghi chep") || s.includes("draw")) return { key: "draw_notebook", matched: true, custom: false };
  if (s.includes("xach vali") || s.includes("cam vali") || s.includes("nhac vali") || s.includes("lift_case") || s.includes("carry_suitcase")) return { key: "carry_suitcase", matched: true, custom: false };
  if (s.includes("be banh") || s.includes("cam hop banh") || s.includes("mang banh") || s.includes("carry_cake")) return { key: "carry_cake", matched: true, custom: false };
  if (s.includes("giu hop") || s.includes("thang bang") || s.includes("suyt roi") || s.includes("steady_box")) return { key: "steady_box", matched: true, custom: false };
  if (s.includes("thoi nen") || s.includes("uoc nguyen") || s.includes("blow_candle")) return { key: "blow_candle", matched: true, custom: false };
  if (s.includes("cham diem") || s.includes("quet diem") || s.includes("thap den") || s.includes("light_match")) return { key: "light_match", matched: true, custom: false };
  if (s.includes("duoi dieu") || s.includes("tha dieu") || s.includes("chase_kite")) return { key: "chase_kite", matched: true, custom: false };
  if (s.includes("nhay vo") || s.includes("bat lay") || s.includes("nhay ghe") || s.includes("leap_grab")) return { key: "leap_grab", matched: true, custom: false };
  if (s.includes("dau kiem") || s.includes("tranh kho bau") || s.includes("duel")) return { key: "pirate_duel", matched: true, custom: false };
  if (s.includes("ban luoi") || s.includes("quang luoi") || s.includes("fire_net")) return { key: "fire_net", matched: true, custom: false };
  if (s.includes("phong ngang") || s.includes("lao ngang") || s.includes("cat ngang") || s.includes("dart_across")) return { key: "dart_across", matched: true, custom: false };
  if (s.includes("dua xe") || s.includes("vuot len") || s.includes("lai xe") || s.includes("overtake") || s.includes("race_drive")) return { key: "race_drive", matched: true, custom: false };
  if (s.includes("quay lai giup") || s.includes("cuu doi thu") || s.includes("race_help")) return { key: "race_help", matched: true, custom: false };
  if (s.includes("cuoi")) return { key: "laugh", matched: true, custom: false };
  if (s.includes("khoc")) return { key: "cry", matched: true, custom: false };
  if (s.includes("dam") || s.includes("danh")) return { key: "fight", matched: true, custom: false };
  if (s.includes("dung") || s.includes("ngac nhien") || s.includes("soc") || s.includes("im lang")) return { key: "idle", matched: true, custom: false };
  return { key: slugKey(raw), matched: false, custom: false };
}

export function normalizeAction(raw) {
  return normalizeActionInfo(raw).key;
}

export function extractSpans(rawText) {
  const clean = [];
  const spans = [];
  const re = /\*([^*]+)\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(rawText)) !== null) {
    if (m.index > last) {
      const seg = rawText.slice(last, m.index);
      spans.push({ text: seg, hi: false });
      clean.push(seg);
    }
    spans.push({ text: m[1], hi: true });
    clean.push(m[1]);
    last = re.lastIndex;
  }
  if (last < rawText.length) {
    const tail = rawText.slice(last);
    spans.push({ text: tail, hi: false });
    clean.push(tail);
  }
  return { plain: clean.join("").replace(/\s+/g, " ").trim(), spans };
}

export function normalizeAgeScale(raw) {
  const s = stripNorm(raw);
  if (!s) return null;
  if (s.includes("nho") || s.includes("tre em") || s.includes("con nit") || s.includes("be ") || s === "be" || s.includes("child") || s.includes("kid")) return 0.72;
  if (s.includes("thieu nien") || s.includes("cap 2") || s.includes("cap 3") || s.includes("teen")) return 0.86;
  if (s.includes("lon") || s.includes("truong thanh") || s.includes("nguoi lon") || s.includes("adult") || s.includes("grown")) return 1.0;
  const num = parseFloat(s);
  if (Number.isFinite(num) && num >= 0.45 && num <= 1.35) return num;
  return null;
}

export function normalizeCamOverride(raw) {
  const s = stripNorm(raw);
  if (!s) return "";
  if (s.includes("tren cao") || s.includes("tu tren") || s.includes("overhead") || s.includes("top down") || s.includes("top_down")) return "top_down";
  if (s.includes("can tay") || s.includes("ban tay") || s.includes("closeup_hand") || s.includes("hand")) return "closeup_hand";
  if (s.includes("nho truoc cua") || s.includes("cua lon") || s.includes("tiny_in_doorway") || s.includes("doorway")) return "tiny_in_doorway";
  if (s.includes("toan canh") || s.includes("wide")) return "wide";
  if (s.includes("can mat") || s.includes("can canh") || s.includes("closeup")) return "closeup_speaker";
  if (s.includes("qua vai") || s.includes("ots")) return "ots_confront";
  if (s.includes("flycam") || s.includes("keo cao") || s.includes("pullback")) return "flycam_pullback";
  return "";
}

export function estimateDuration(text, type, silentDur = 0) {
  if (type === "chapter") return 2.4;
  if (type === "ending") return 4.6;
  if (type === "silent") return Math.max(0.8, Math.min(12.0, Number(silentDur) || 2.6));
  const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  const punct = (String(text || "").match(/[.!?…]/g) || []).length;
  const commas = (String(text || "").match(/[,:;]/g) || []).length;
  const base = words * 0.30 + punct * 0.25 + commas * 0.12 + 0.55;
  return Math.max(1.9, Math.min(11.0, base));
}

export function parseScript(scriptText) {
  const rawLines = String(scriptText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const parsed = {
    title: "Video 3D Kể Chuyện",
    music: "kich_tinh",
    narratorVoice: "",
    roles: {},
    customModels: {},
    beats: [],
    scenes: [],
    chapters: [],
    social: {
      coverText: "",
      facebook: "",
      tiktok: "",
      youtube: "",
      pinnedComment: "",
      source: "",
    },
  };

  let curScene = {
    index: 0,
    locationRaw: "lớp học",
    location: "lop_hoc",
    timeOfDayRaw: "sáng",
    timeOfDay: "sang",
    cast: [],
    chapter: "",
  };
  let curChapter = "";
  let pendingActions = [];
  let pendingProp = null;
  let pendingMilestones = null;
  let pendingTableMeta = null;
  let pendingCounter = null;
  let pendingTagUpdate = null;
  let pendingAgeUpdate = null;
  let pendingStatusBadge = null;
  let pendingCamOverride = "";
  let pendingOverheadUpdates = [];
  let inMilestones = false;
  let socialMode = "";
  let modelMode = null;

  const missingScenesMap = new Map();
  const missingPropsMap = new Map();
  const missingActionsMap = new Map();

  const ensureScene = () => {
    if (parsed.scenes.length === 0) {
      parsed.scenes.push({ ...curScene });
    }
  };

  const pushBeat = (beat) => {
    ensureScene();
    const id = parsed.beats.length;
    const item = {
      id,
      sceneIndex: curScene.index,
      location: curScene.location,
      locationRaw: curScene.locationRaw,
      timeOfDay: curScene.timeOfDay,
      cast: [...curScene.cast],
      chapter: curChapter,
      actions: pendingActions.length ? [...pendingActions] : [],
      prop: pendingProp ? { ...pendingProp } : null,
      milestones: pendingMilestones ? [...pendingMilestones] : null,
      tableMeta: pendingTableMeta ? { ...pendingTableMeta } : null,
      counterRaw: pendingCounter !== null ? pendingCounter : "",
      tagUpdate: pendingTagUpdate ? { ...pendingTagUpdate } : null,
      ageUpdate: pendingAgeUpdate ? { ...pendingAgeUpdate } : null,
      statusRaw: pendingStatusBadge !== null ? pendingStatusBadge : null,
      camOverride: pendingCamOverride || "",
      overheadUpdates: pendingOverheadUpdates.length ? [...pendingOverheadUpdates] : [],
      ...beat,
    };
    parsed.beats.push(item);
    pendingActions = [];
    pendingProp = null;
    pendingMilestones = null;
    pendingTableMeta = null;
    pendingCounter = null;
    pendingTagUpdate = null;
    pendingAgeUpdate = null;
    pendingStatusBadge = null;
    pendingCamOverride = "";
    pendingOverheadUpdates = [];
  };

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const line = raw.trim();

    // Multi-line custom Sculta model block
    if (modelMode) {
      if (!line || /^(CẢNH|PHẦN|KỂ|NGHĨ|CẬN|MỐC|KẾT|TĨNH|CẢNH TĨNH|IM LẶNG|TUỔI|CẤP|TRẠNG THÁI|GÓC|\[)/i.test(line)) {
        parsed.customModels[modelMode.key] = modelMode.lines.join("\n").trim();
        modelMode = null;
      } else {
        modelMode.lines.push(raw);
        continue;
      }
    }

    // Social metadata collection
    if (socialMode) {
      const hdr = line.match(/^(CHỮ BÌA|BÀI FACEBOOK|BÀI TIKTOK|BÀI YOUTUBE|BÌNH LUẬN GHIM|NGUỒN)\s*:\s*(.*)$/i);
      if (hdr) {
        const key = stripNorm(hdr[1]);
        socialMode =
          key.includes("chu bia") ? "coverText" :
          key.includes("facebook") ? "facebook" :
          key.includes("tiktok") ? "tiktok" :
          key.includes("youtube") ? "youtube" :
          key.includes("binh luan") ? "pinnedComment" : "source";
        if (hdr[2]) parsed.social[socialMode] = hdr[2].trim();
        continue;
      }
      if (socialMode === "coverText" || socialMode === "pinnedComment" || socialMode === "source") {
        if (line) parsed.social[socialMode] = (parsed.social[socialMode] ? parsed.social[socialMode] + "\n" : "") + raw.trim();
      } else {
        parsed.social[socialMode] = (parsed.social[socialMode] ? parsed.social[socialMode] + "\n" : "") + raw;
      }
      continue;
    }

    if (!line) {
      inMilestones = false;
      continue;
    }

    // Skip decorative separator banners (====, ----, ****) and GIAI ĐOẠN headers so TTS never reads them aloud
    if (/^[=\-*_~]{4,}$/.test(line)) {
      continue;
    }
    if (/^GIAI\s*(?:ĐOẠN|DOAN)\s*\d*\s*[:–-]\s*(.+)$/i.test(line)) {
      continue;
    }

    // Check start of social section
    const socMatch = line.match(/^(CHỮ BÌA|BÀI FACEBOOK|BÀI TIKTOK|BÀI YOUTUBE|BÌNH LUẬN GHIM|NGUỒN)\s*:\s*(.*)$/i);
    if (socMatch) {
      const key = stripNorm(socMatch[1]);
      socialMode =
        key.includes("chu bia") ? "coverText" :
        key.includes("facebook") ? "facebook" :
        key.includes("tiktok") ? "tiktok" :
        key.includes("youtube") ? "youtube" :
        key.includes("binh luan") ? "pinnedComment" : "source";
      if (socMatch[2]) parsed.social[socialMode] = socMatch[2].trim();
      continue;
    }

    // Custom 3D Sculta model block: `MÔ HÌNH <tên>:`
    const modMatch = line.match(/^MÔ HÌNH\s+([^:]+)\s*:\s*(.*)$/i);
    if (modMatch) {
      const key = normalizePropKey(modMatch[1]);
      modelMode = { key, name: modMatch[1].trim(), lines: modMatch[2] ? [modMatch[2]] : [] };
      continue;
    }

    // Header tags
    let m;
    if ((m = line.match(/^TÊN\s*:\s*(.+)$/i))) {
      parsed.title = m[1].trim();
      continue;
    }
    if ((m = line.match(/^NHẠC\s*:\s*(.+)$/i))) {
      const mv = stripNorm(m[1]);
      if (mv.includes("kich tinh") || mv.includes("cang thang") || mv.includes("hanh dong")) parsed.music = "kich_tinh";
      else if (mv.includes("tram") || mv.includes("buon")) parsed.music = "tram";
      else if (mv.includes("tuoi") || mv.includes("vui")) parsed.music = "tuoi";
      else if (mv.includes("tat") || mv.includes("khong")) parsed.music = "tat";
      else parsed.music = "nhe";
      continue;
    }
    if ((m = line.match(/^GIỌNG KỂ\s*:\s*(.+)$/i))) {
      parsed.narratorVoice = m[1].trim();
      continue;
    }
    if ((m = line.match(/^VAI\s*:\s*([^=]+)=\s*(.+)$/i))) {
      const name = m[1].trim();
      const rest = m[2].trim();
      const gMatch = rest.match(/giọng\s+([^,;]+)/i);
      const tMatch = rest.match(/(?:biệt danh|nhãn)\s*(?:"([^"]+)"|'([^']+)'|([^,;]+))/i);
      const tag = tMatch ? (tMatch[1] || tMatch[2] || tMatch[3] || "").trim() : "";
      const roleType = rest
        .replace(/,?\s*giọng\s+[^,;]+/i, "")
        .replace(/,?\s*(?:biệt danh|nhãn)\s*(?:"[^"]+"|'[^']+'|[^,;]+)/i, "")
        .trim();
      const inlineAge = normalizeAgeScale(roleType);
      parsed.roles[name] = {
        name,
        roleType: stripNorm(roleType),
        voiceHint: gMatch ? gMatch[1].trim() : "",
        tag,
        ageScale: inlineAge !== null ? inlineAge : 1.0,
      };
      continue;
    }

    // Age / scale progression directive: TUỔI: Nam = nhỏ | thiếu niên | lớn
    if ((m = line.match(/^TUỔI\s*:\s*([^=]+)=\s*(.+)$/i))) {
      const who = m[1].trim();
      const sc = normalizeAgeScale(m[2].trim()) ?? 1.0;
      if (!parsed.roles[who]) parsed.roles[who] = { name: who, roleType: stripNorm(who), voiceHint: "", tag: "", ageScale: sc };
      else if (parsed.beats.length === 0) parsed.roles[who].ageScale = sc;
      pendingAgeUpdate = { who, ageScale: sc };
      continue;
    }

    // TOI Status / Level badge directive: CẤP: Lv.1 Kẻ Yếu | TRẠNG THÁI: Trùm Ngầm
    if ((m = line.match(/^(?:CẤP|TRẠNG THÁI)\s*:\s*(.+)$/i))) {
      const val = m[1].trim();
      const low = stripNorm(val);
      pendingStatusBadge = (low === "tat" || low === "none" || low === "off") ? "" : val;
      continue;
    }

    // Editorial camera override directive: GÓC: trên cao | cận tay | nhỏ trước cửa lớn | toàn cảnh | cận mặt | qua vai
    if ((m = line.match(/^GÓC\s*:\s*(.+)$/i))) {
      pendingCamOverride = normalizeCamOverride(m[1].trim());
      continue;
    }

    // Dialogue-free silent visual storytelling beat:
    // TĨNH (2.5s): mô tả...  OR  CẢNH TĨNH: ...  OR  IM LẶNG (3s): ...
    if ((m = line.match(/^(?:TĨNH|CẢNH TĨNH|IM LẶNG)\s*(?:\(\s*([\d.,]+)\s*s?\s*\))?\s*:\s*(.*)$/i))) {
      const durNum = m[1] ? parseFloat(m[1].replace(",", ".")) : 2.6;
      const desc = (m[2] || "").trim();
      const { plain, spans } = extractSpans(desc);
      pushBeat({
        type: "silent",
        speaker: "",
        emotion: "binh_thuong",
        rawText: desc,
        text: plain,
        spans,
        silentDur: Number.isFinite(durNum) ? Math.max(0.8, Math.min(12.0, durNum)) : 2.6,
        impact: false,
      });
      continue;
    }
    if ((m = line.match(/^\[(?:IM LẶNG|TĨNH)\s*:\s*([\d.,]+)\s*s?(?:\s*,\s*([^\]]+))?\]$/i))) {
      const durNum = parseFloat(m[1].replace(",", "."));
      const desc = (m[2] || "").trim();
      pushBeat({
        type: "silent",
        speaker: "",
        emotion: "binh_thuong",
        rawText: desc,
        text: desc,
        spans: [{ text: desc, hi: false }],
        silentDur: Number.isFinite(durNum) ? Math.max(0.8, Math.min(12.0, durNum)) : 2.6,
        impact: false,
      });
      continue;
    }

    // Overhead character nickname tag directive: NHÃN: Max = Tia Chớp
    if ((m = line.match(/^NHÃN\s*:\s*([^=]+)=\s*(.+)$/i))) {
      const who = m[1].trim();
      const lbl = m[2].trim().replace(/^["']|["']$/g, "");
      if (!parsed.roles[who]) parsed.roles[who] = { name: who, roleType: stripNorm(who), voiceHint: "", tag: lbl };
      else parsed.roles[who].tag = lbl;
      pendingTagUpdate = { who, label: lbl };
      continue;
    }

    // Gamified money / step counter directive: ĐẾM: $1,250  (aliases TIỀN:, BƯỚC:)
    if ((m = line.match(/^(?:ĐẾM|TIỀN|BƯỚC)\s*:\s*(.+)$/i))) {
      pendingCounter = m[1].trim();
      continue;
    }

    // Glowing overhead number directive: SỐ TRÊN ĐẦU: Bi = 100 | Khánh = 9999  OR  SỐ: 100
    if ((m = line.match(/^(?:SỐ TRÊN ĐẦU|SỐ ĐẦU|CON SỐ|ĐẾM ĐẦU)\s*:\s*(.+)$/i))) {
      const body = m[1].trim();
      const bodyLow = stripNorm(body);
      if (bodyLow === "tat" || bodyLow === "off" || bodyLow === "none") {
        pendingOverheadUpdates.push({ clear: true });
      } else {
        const parts = body.split(/[,|]/).map((x) => x.trim()).filter(Boolean);
        for (const pt of parts) {
          const eqIdx = pt.indexOf("=");
          if (eqIdx > 0) {
            pendingOverheadUpdates.push({ who: pt.slice(0, eqIdx).trim(), value: pt.slice(eqIdx + 1).trim() });
          } else {
            pendingOverheadUpdates.push({ who: "__HERO__", value: pt });
          }
        }
      }
      continue;
    }

    // Milestones & Table blocks (MỐC: and BẢNG: <title> | ghi chú: <note>)
    if ((m = line.match(/^BẢNG\s*:\s*(.+)$/i))) {
      const segs = m[1].split("|").map((x) => x.trim()).filter(Boolean);
      const tTitle = segs[0] || "Bảng";
      let tNote = "";
      for (let si = 1; si < segs.length; si++) {
        const nm = segs[si].match(/^ghi\s*ch[uú]\s*:\s*(.+)$/i);
        tNote = nm ? nm[1].trim() : segs[si];
      }
      inMilestones = true;
      pendingMilestones = pendingMilestones || [];
      pendingTableMeta = { title: tTitle, note: tNote };
      continue;
    }
    if (/^MỐC\s*:?\s*$/i.test(line)) {
      inMilestones = true;
      pendingMilestones = pendingMilestones || [];
      continue;
    }
    if (inMilestones || (/^[\*\+\-•]\s+/.test(line) && line.includes("="))) {
      const bm = line.match(/^[\*\+\-•]\s*([^=]+)=\s*(.+)$/);
      if (bm) {
        inMilestones = true;
        pendingMilestones = pendingMilestones || [];
        let lbl = bm[1].trim();
        let val = bm[2].trim();
        const isHi = lbl.startsWith("*") || val.startsWith("*");
        lbl = lbl.replace(/^\*+|\*+$/g, "").trim();
        val = val.replace(/^\*+|\*+$/g, "").trim();
        pendingMilestones.push({ label: lbl, value: val, hi: isHi });
        continue;
      }
    }
    inMilestones = false;

    // Chapter marker (stored for UI jump chips only — NO in-video black title card, keeping video seamless!)
    if ((m = line.match(/^(?:PHẦN|CHƯƠNG|HỒI)(?:\s+\d+)?\s*[-–:]\s*(.+)$/i))) {
      curChapter = m[1].trim();
      parsed.chapters.push({ title: curChapter, beatIndex: parsed.beats.length });
      continue;
    }

    // Scene switch
    if ((m = line.match(/^CẢNH\s*:\s*([^|]+)(?:\|\s*(.+))?$/i))) {
      // Flush standalone trailing CẬN: prop directive in the previous scene so it doesn't leak!
      if (pendingProp) {
        pushBeat({
          type: "silent",
          speaker: "Người kể",
          emotion: "binh_thuong",
          rawText: "",
          text: "",
          spans: [],
          silentDur: 2.2,
          impact: false,
        });
      }
      const left = m[1].split(",").map((x) => x.trim()).filter(Boolean);
      const locRaw = left[0] || "lớp học";
      const todRaw = left[1] || "sáng";
      const castList = m[2] ? m[2].split(",").map((x) => x.trim()).filter(Boolean) : [];
      const locInfo = normalizeLocationInfo(locRaw);
      if (!locInfo.matched && !missingScenesMap.has(locInfo.key)) {
        missingScenesMap.set(locInfo.key, { key: locInfo.key, raw: locRaw, timeOfDay: normalizeTimeOfDay(todRaw) });
      }
      curScene = {
        index: parsed.scenes.length,
        locationRaw: locRaw,
        location: locInfo.key,
        locationMatched: locInfo.matched,
        timeOfDayRaw: todRaw,
        timeOfDay: normalizeTimeOfDay(todRaw),
        cast: castList,
        chapter: curChapter,
      };
      parsed.scenes.push({ ...curScene });
      // Auto-register any cast members missing from VAI:
      for (const c of castList) {
        if (!parsed.roles[c]) {
          parsed.roles[c] = { name: c, roleType: stripNorm(c), voiceHint: "" };
        }
      }
      continue;
    }

    // Action bracket: [Bi: ngồi] or [Hùng: ném đồ, giận]
    if ((m = line.match(/^\[([^:\]]+)\s*:\s*([^\]]+)\]$/))) {
      const parts = m[2].split(",").map((x) => x.trim());
      const actInfo = normalizeActionInfo(parts[0]);
      if (!actInfo.matched && actInfo.key && !missingActionsMap.has(actInfo.key)) {
        missingActionsMap.set(actInfo.key, { key: actInfo.key, raw: parts[0], who: m[1].trim() });
      }
      pendingActions.push({
        who: m[1].trim(),
        raw: m[2].trim(),
        action: actInfo.key,
        emotion: parts[1] ? normalizeEmotion(parts[1]) : "",
      });
      continue;
    }

    // Close-up 3D prop directive: CẬN: cục tẩy
    if ((m = line.match(/^CẬN\s*:\s*(.+)$/i))) {
      // Flush previous pendingProp so consecutive CẬN: lines each get their own macro beat!
      if (pendingProp) {
        pushBeat({
          type: "silent",
          speaker: "Người kể",
          emotion: "binh_thuong",
          rawText: "",
          text: "",
          spans: [],
          silentDur: 2.2,
          impact: false,
        });
      }
      const propInfo = normalizePropInfo(m[1].trim());
      if (!propInfo.matched && propInfo.key && !missingPropsMap.has(propInfo.key)) {
        missingPropsMap.set(propInfo.key, { key: propInfo.key, raw: m[1].trim() });
      }
      pendingProp = {
        raw: m[1].trim(),
        key: propInfo.key,
      };
      continue;
    }

    // Ending card: KẾT: a | b | c
    if ((m = line.match(/^KẾT\s*:\s*(.+)$/i))) {
      const parts = m[1].split("|").map((x) => x.trim()).filter(Boolean);
      const { plain, spans } = extractSpans(parts.join(" "));
      pushBeat({
        type: "ending",
        speaker: "Người kể",
        emotion: "binh_thuong",
        rawText: m[1].trim(),
        text: plain,
        spans,
        endingParts: parts,
        impact: true,
      });
      continue;
    }

    // Thought bubble: NGHĨ (Bi): ...
    if ((m = line.match(/^NGHĨ\s*\(([^)]+)\)\s*:\s*(.+)$/i))) {
      const who = m[1].trim();
      const { plain, spans } = extractSpans(m[2].trim());
      pushBeat({
        type: "thought",
        speaker: who,
        emotion: "ngac_nhien",
        rawText: m[2].trim(),
        text: plain,
        spans,
        impact: false,
      });
      continue;
    }

    // Narrator: KỂ: ...
    if ((m = line.match(/^KỂ\s*:\s*(.+)$/i))) {
      const { plain, spans } = extractSpans(m[1].trim());
      pushBeat({
        type: "narrate",
        speaker: "Người kể",
        emotion: "binh_thuong",
        rawText: m[1].trim(),
        text: plain,
        spans,
        impact: false,
      });
      continue;
    }

    // Dialogue: Hùng (cười, chốt): ...
    if ((m = line.match(/^([^:(]{1,28}?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/))) {
      const who = m[1].trim();
      const meta = (m[2] || "").trim();
      const metaNorm = stripNorm(meta);
      const impact = metaNorm.includes("chot");
      const emo = normalizeEmotion(meta);
      const { plain, spans } = extractSpans(m[3].trim());
      if (!parsed.roles[who] && who !== "Người kể") {
        parsed.roles[who] = { name: who, roleType: stripNorm(who), voiceHint: "" };
      }
      pushBeat({
        type: "dialogue",
        speaker: who,
        emotion: emo,
        rawText: m[3].trim(),
        text: plain,
        spans,
        impact,
      });
      continue;
    }
  }

  if (pendingProp) {
    pushBeat({
      type: "silent",
      speaker: "Người kể",
      emotion: "binh_thuong",
      rawText: "",
      text: "",
      spans: [],
      silentDur: 2.2,
      impact: false,
    });
  }

  if (modelMode) {
    parsed.customModels[modelMode.key] = modelMode.lines.join("\n").trim();
  }

  // Filter out custom Sculta model keys from missing props
  for (const ck of Object.keys(parsed.customModels || {})) {
    missingPropsMap.delete(ck);
  }
  const missingScenes = [...missingScenesMap.values()];
  const missingProps = [...missingPropsMap.values()];
  const missingActions = [...missingActionsMap.values()];
  parsed.missingVisuals = {
    scenes: missingScenes,
    props: missingProps,
    actions: missingActions,
    totalCount: missingScenes.length + missingProps.length + missingActions.length,
  };

  // Clean trailing blank lines from social posts
  for (const k of Object.keys(parsed.social)) {
    parsed.social[k] = String(parsed.social[k] || "").trim();
  }

  annotateBeats(parsed);
  assignCinematicCameras(parsed);
  return parsed;
}

function parseCounterNumeric(str) {
  const s = String(str || "").trim();
  if (!s) return null;
  const low = stripNorm(s);
  const m = s.match(/([0-9][0-9.,]*)/);
  if (!m) return null;
  let numStr = m[1].replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  let val = parseFloat(numStr);
  if (!Number.isFinite(val)) return null;
  if (low.includes("trieu") || low.includes("million")) val *= 1e6;
  else if (low.includes("ty") || low.includes("billion")) val *= 1e9;
  else if (low.includes("nghin") || low.includes("ngan") || /\bk\b/.test(low)) val *= 1e3;
  return val;
}

function findPrimaryHeroInRoles(parsed) {
  const names = Object.keys(parsed.roles || {});
  if (!names.length) return "";
  for (const nm of names) {
    const combo = `${stripNorm(nm)} ${stripNorm(parsed.roles[nm]?.roleType || "")}`;
    if (/nhan vat chinh|toc vang gai|co bap|spiky|muscle/.test(combo)) return nm;
  }
  for (const nm of names) {
    const k = stripNorm(nm);
    if (["bi", "leo", "nam", "minh", "hero", "main"].includes(k)) return nm;
  }
  for (const nm of names) {
    const rt = stripNorm(parsed.roles[nm]?.roleType || "");
    if (rt.includes("ban nam") || rt.includes("dau trang") || rt.includes("stickman")) return nm;
  }
  return names[0];
}

function parseViWordNumberTokens(tokens) {
  const digits = { khong: 0, mot: 1, mốt: 1, hai: 2, ba: 3, bon: 4, nam: 5, lam: 5, nham: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
  let total = 0;
  let current = 0;
  let lastUnit = 0;
  let matched = false;
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk === "tu") {
      // Only treat "tu" as 4 when following "muoi" / "tram" / "nghin" / "ngan" / "trieu" (so "ba từ" = 3, NOT 34!)
      if (matched && lastUnit >= 10 && tokens[i - 1] !== "linh" && tokens[i - 1] !== "le") {
        // Distinguish "ba từ" (words) vs "hai mươi tư" (24): raw accented check handled by caller when available
        current += 4;
        lastUnit = 1;
      } else {
        break;
      }
    } else if (tk in digits) {
      current += digits[tk];
      lastUnit = 1;
      matched = true;
    } else if (tk === "muoi") {
      if (current === 0) current = 10;
      else if (current % 100 !== 0) {
        const baseHundreds = Math.floor(current / 100) * 100;
        const ones = current % 10;
        current = baseHundreds + ones * 10;
      } else {
        current += 10;
      }
      lastUnit = 10;
      matched = true;
    } else if (tk === "tram") {
      if (current === 0) current = 100;
      else {
        const rem = current % 1000;
        current = current - rem + rem * 100;
      }
      lastUnit = 100;
      matched = true;
    } else if (tk === "nghin" || tk === "ngan") {
      total += (current || 1) * 1000;
      current = 0;
      lastUnit = 1000;
      matched = true;
    } else if (tk === "trieu") {
      total += (current || 1) * 1000000;
      current = 0;
      lastUnit = 1000000;
      matched = true;
    } else if (tk === "linh" || tk === "le") {
      if (!matched) break;
      lastUnit = 1;
    } else {
      break;
    }
  }
  return matched ? total + current : null;
}

function parseViNumberPhrase(raw) {
  const sRaw = String(raw || "").trim();
  if (!sRaw) return null;
  const lowRaw = sRaw.toLowerCase();
  const s = stripNorm(sRaw);
  if (/vo cuc|khong gioi han|∞/.test(s)) return "∞";

  // 1. Arabic digits first (handles 100, 999.999, 999,999)
  const dm = sRaw.match(/([0-9][0-9.,]*)/);
  if (dm) {
    const cleaned = dm[1].replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(",", ".");
    if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
      const n = Number(cleaned);
      if (Number.isFinite(n)) return Math.round(n);
    }
  }

  // 2. Vietnamese word-number phrase (preserve diacritic "từ" vs "tư" so "ba từ" = 3!)
  const rawWords = lowRaw.replace(/[.,!?;:"'()…]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const normWords = rawWords.map((w) => (w === "từ" ? "__WORD_TU__" : stripNorm(w)));
  for (let start = 0; start < normWords.length; start++) {
    const tk = normWords[start];
    if (["khong", "mot", "hai", "ba", "bon", "nam", "lam", "sau", "bay", "tam", "chin", "muoi", "tram"].includes(tk)) {
      const val = parseViWordNumberTokens(normWords.slice(start));
      if (val !== null) return val;
    }
  }
  return null;
}

function parseAllViNumbersInPhrase(raw) {
  const out = [];
  const segs = String(raw || "").split(/(?:\.{2,}|…|,|;)/).map((x) => x.trim()).filter(Boolean);
  for (const seg of segs) {
    const v = parseViNumberPhrase(seg);
    if (typeof v === "number") out.push(v);
  }
  return out;
}

function parseOverheadValue(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const low = stripNorm(s);
  if (low.includes("vo cuc") || low.includes("khong gioi han") || s === "∞") return "∞";
  if (/^\?+$/.test(s)) return s;
  const parsed = parseViNumberPhrase(s);
  if (parsed !== null) return parsed;
  return s;
}

function annotateBeats(parsed) {
  let timeMode = "normal";
  let lastScene = -1;
  let lastChapter = "";
  let heldSeconds = "";
  let inBombSequence = false;
  let curCounterText = "";
  let curCounterNum = 0;
  let curStatusHud = "";
  const runningAges = {};
  for (const [nm, meta] of Object.entries(parsed.roles || {})) {
    runningAges[nm] = typeof meta.ageScale === "number" ? meta.ageScale : 1.0;
  }
  const titleNorm = stripNorm(parsed.title || "");
  const fullStoryNorm = stripNorm(
    (parsed.title || "") +
      " " +
      (parsed.chapters || []).map((c) => c.title || "").join(" ") +
      " " +
      (parsed.beats || []).map((x) => x.text || "").join(" ")
  );
  const isMoneyStory = /\$|do la|trieu do|tien|buoc chan|step/i.test(fullStoryNorm);

  // Automatic glowing overhead number / word-quota detection (strict: require "tren dau" or "tu moi ngay"!)
  const primaryHero = findPrimaryHeroInRoles(parsed);
  const hasExplicitOverhead = (parsed.beats || []).some((x) => x.overheadUpdates && x.overheadUpdates.length > 0);
  const isOverheadNumberStory =
    hasExplicitOverhead ||
    /(?:con so|chu so|bo dem|dong ho)[^.\n]{0,45}(?:phat sang|lo lung|hien|nhap nhay)?[^.\n]{0,25}tren dau/.test(fullStoryNorm) ||
    /chi co\s+[0-9][0-9.,]*\s+(?:tu|chu)\s+moi ngay/.test(fullStoryNorm);
  const isWordQuotaStory =
    /[0-9]+\s*(?:tu|chu)\s+moi ngay/.test(fullStoryNorm) ||
    /(?:moi tu|moi chu|so tu con lai|het tu|mat them.*tu)/.test(fullStoryNorm);

  let initialHeroNum = 100;
  const initMatch =
    titleNorm.match(/chi co\s+([0-9][0-9.,]*)\s+(?:tu|chu|giay|phut|buoc|diem)/) ||
    titleNorm.match(/(?:con so|so)\s+([0-9][0-9.,]*)/) ||
    fullStoryNorm.match(/chi co\s+([0-9][0-9.,]*)\s+(?:tu|chu)\s+moi ngay/) ||
    fullStoryNorm.match(/(?:con so|so)\s+([0-9][0-9.,]*)\s+(?:phat sang|lo lung)?\s*tren dau/);
  if (initMatch) {
    const pv = parseOverheadValue(initMatch[1]);
    if (typeof pv === "number" && pv >= 0) initialHeroNum = pv;
  }

  let runningOverhead = {};
  const runningOverheadThemes = {};
  let powerSwapped = false;
  let pendingOtherOverheadHint = null;
  if (isOverheadNumberStory && primaryHero) {
    runningOverhead[primaryHero] = initialHeroNum;
  }

  // State flags for the NaruTOI "Sức mạnh ×2" story choreography (stateless per beat)
  const isX2Story = fullStoryNorm.includes("coi thuong") && fullStoryNorm.includes("chia doi");
  let x2InMathClass = false;
  let x2MathSceneIdx = -1;
  let x2PowerLabel = "×1";
  let x2MudFace = false;
  let x2DuckBoxers = false;
  let x2GoldenAura = false;
  let x2StadiumStage = "";
  let x2PrevScene = -1;

  for (const b of parsed.beats) {
    const rawText = String(b.text || "");
    const rawLow = rawText.toLowerCase();
    const low = stripNorm(rawText);
    const prevMode = timeMode;
    b.sfx = [];
    b.choreo = "";
    b.sysPanel = null;
    b.mudFace = false;
    b.duckBoxers = false;
    b.goldenAura = false;
    b.cameraHint = "medium";
    b.breathHud = "";
    b.shockwave = false;
    b.rewindEffect = false;
    b.flashWhite = false;
    b.bombClock = "";
    b.scoreBadge = "";
    b.timeTransition = "";
    b.overheadSwap = null;

    if (b.sceneIndex !== x2PrevScene) {
      x2PrevScene = b.sceneIndex;
      if (b.sceneIndex !== x2MathSceneIdx) x2InMathClass = false;
    }

    if (b.ageUpdate && b.ageUpdate.who) {
      runningAges[b.ageUpdate.who] = b.ageUpdate.ageScale;
    }
    b.charAges = { ...runningAges };
    if (b.statusRaw !== null && b.statusRaw !== undefined) {
      curStatusHud = b.statusRaw;
    }
    b.statusHud = curStatusHud;

    // Update glowing overhead numbers per beat (ONE exact number per eligible character!)
    b.prevOverheadNumbers = { ...runningOverhead };
    const propIsOverhead = b.prop && b.prop.key === "overhead_number_focus";
    const propNum = propIsOverhead ? parseViNumberPhrase(b.prop.raw) : null;

    if (b.overheadUpdates && b.overheadUpdates.length) {
      for (const up of b.overheadUpdates) {
        if (up.clear) {
          runningOverhead = {};
          continue;
        }
        const targetName = up.who === "__HERO__" ? primaryHero : up.who;
        if (targetName) {
          const val = parseOverheadValue(up.value);
          if (val !== "") runningOverhead[targetName] = val;
        }
      }
    } else if (isOverheadNumberStory && b.type !== "chapter" && b.type !== "ending") {
      const allNames = [...new Set([...Object.keys(parsed.roles || {}), ...(b.cast || [])])];

      // 1. New-day reset (before any permanent power swap)
      const explicitReset = /(?:hoi lai ve|reset ve|tu dong hoi lai|tro ve mot tram|ve lai\s*(?:100|mot tram))/.test(low) && !low.includes("khong");
      const newDayOpener = /^(?:hom sau|sang hom sau|sang thu\s+(?:hai|ba|tu|nam|sau|bay|chu nhat|\d+)|qua ngay moi|buoc sang ngay moi)\b/.test(low);
      if (primaryHero && !powerSwapped && (explicitReset || (newDayOpener && typeof runningOverhead[primaryHero] === "number" && runningOverhead[primaryHero] < initialHeroNum))) {
        runningOverhead[primaryHero] = initialHeroNum;
      }

      // 2. Spoken word subtraction using ORIGINAL screenplay word count
      if (isWordQuotaStory && b.type === "dialogue" && typeof runningOverhead[b.speaker] === "number") {
        const wCount = rawText.trim().split(/\s+/).filter(Boolean).length;
        if (wCount > 0) {
          runningOverhead[b.speaker] = Math.max(0, runningOverhead[b.speaker] - wCount);
        }
      }

      // 3. Detect dramatic power-number swap climax ("bay thẳng sang đầu tôi", "nhập thẳng vào đầu Khánh")
      if (primaryHero && !powerSwapped && /(?:bay thang sang dau toi|sang dau toi|nhap thang vao dau|hoan doi con so|trao doi con so)/.test(low)) {
        const otherSwap = allNames.find((nm) => nm !== primaryHero && (low.includes(stripNorm(nm)) || typeof runningOverhead[nm] === "number"));
        if (otherSwap) {
          const prevOther = typeof runningOverhead[otherSwap] === "number" && runningOverhead[otherSwap] > 0 ? runningOverhead[otherSwap] : 999999;
          runningOverhead[primaryHero] = prevOther;
          runningOverhead[otherSwap] = 0;
          powerSwapped = true;
          b.overheadSwap = { from: otherSwap, to: primaryHero };
        }
      }

      // 4. Detect assigning a number to another character (e.g., Khánh = 999.999)
      let mentionedOtherWithNum = false;
      if (!powerSwapped) {
        if (propIsOverhead && typeof propNum === "number" && propNum >= 1000) {
          pendingOtherOverheadHint = propNum;
        }
        for (const cName of allNames) {
          if (cName === primaryHero) continue;
          const cNorm = stripNorm(cName);
          if (cNorm.length < 2 || !low.includes(cNorm)) continue;
          if (/tren dau/.test(low) || /con so/.test(low)) {
            const afterOther = rawLow.slice(Math.max(0, stripNorm(rawLow).indexOf(cNorm)));
            const mWord = afterOther.match(/(?:ma la|la|con so|so|tren dau[^.!?,;\n]{0,20})\s*[:=]?\s*(.+)$/);
            const parsedOther = (mWord && parseViNumberPhrase(mWord[1])) ?? pendingOtherOverheadHint;
            if (typeof parsedOther === "number" && parsedOther >= 0) {
              runningOverhead[cName] = parsedOther;
              if (parsedOther >= 500000) runningOverheadThemes[cName] = "villain";
              pendingOtherOverheadHint = null;
              mentionedOtherWithNum = true;
            }
          }
        }
      }

      // 5. Dialogue speaker explicitly stating hero's remaining count (e.g. Khánh: "còn bao nhiêu từ? Tám mươi?")
      if (primaryHero && b.type === "dialogue" && b.speaker !== primaryHero) {
        const mAsk = rawLow.match(/(?:c[oò]n\s+bao\s+nhi[eê]u\s+t[uừ]\??|c[oò]n\s+l[aạ]i\s*:?)\s*([^.!?\n]+)/i);
        if (mAsk) {
          const pv = parseViNumberPhrase(mAsk[1]);
          if (typeof pv === "number" && pv >= 0 && pv <= initialHeroNum) {
            runningOverhead[primaryHero] = pv;
          }
        }
      }

      // 6. Hero remaining number sync from narration / thought (supports Vietnamese words + multi-step drops!)
      if (primaryHero && !mentionedOtherWithNum && !b.overheadSwap && b.type !== "dialogue") {
        // Explicit "CẬN: con số 3" or "CẬN: con số 100" when not a rival's large number
        if (propIsOverhead && typeof propNum === "number" && propNum <= initialHeroNum && !/nhin dau|tren dau (?!toi\b)/.test(low)) {
          runningOverhead[primaryHero] = propNum;
        }
        // Multi-step countdown drop ("tụt không phanh: bảy mươi... năm mươi... ba mươi...")
        const mMulti = rawLow.match(/(?:tụt không phanh|tụt nhanh|tut khong phanh|tut nhanh)\s*[:=-]?\s*(.+)$/i);
        if (mMulti) {
          const nums = parseAllViNumbersInPhrase(mMulti[1]);
          if (nums.length > 0) runningOverhead[primaryHero] = nums[nums.length - 1];
        } else {
          // Single sync cue ("nhảy xuống chín mươi", "tụt xuống còn bảy mươi mốt", "giảm xuống sáu mươi lăm", "số từ còn lại: tám mươi lăm", "chỉ còn đúng ba từ", "chạm về không")
          const cueRe = /(?:nhảy xuống(?:\s+còn)?|tụt xuống(?:\s+còn)?|giảm xuống(?:\s+còn)?|số từ còn lại\s*[:=-]?|chỉ còn đúng|chỉ còn|chạm về|chạm mốc|phát sáng\s*[:=-])\s*([^.!?,;\n]+)/i;
          const mCue = rawLow.match(cueRe);
          if (mCue) {
            // Avoid matching "chỉ còn ba từ nữa là mình mất giọng" incorrectly? Actually that IS 3!
            // Avoid matching rival's "chạm về không" sentence!
            const mentionsOtherAsSubject = allNames.some((nm) => nm !== primaryHero && new RegExp("(?:^|\\s)" + stripNorm(nm) + "\\s+(?:ha mieng|da cham|cham moc)").test(low));
            if (!mentionsOtherAsSubject) {
              const pv = parseViNumberPhrase(mCue[1]);
              if (typeof pv === "number" && pv >= 0 && pv <= 10000000) {
                if (!(pv === 0 && low.includes("neu so tren dau"))) {
                  runningOverhead[primaryHero] = pv;
                }
              }
            }
          }
        }
      }

      // 7. Midnight crimson theme cue ("con số trên đầu tôi đột nhiên chuyển sang màu đỏ rực")
      if (primaryHero && /chuyen sang mau do|do ruc/.test(low) && /con so/.test(low)) {
        runningOverheadThemes[primaryHero] = "crimson";
      }
    }
    b.overheadNumbers = { ...runningOverhead };
    b.overheadThemes = { ...runningOverheadThemes };

    if (b.chapter && b.chapter !== lastChapter) {
      lastChapter = b.chapter;
      inBombSequence = false;
      if (!low.includes("van dong bang") && !low.includes("da dong bang")) {
        timeMode = "normal";
      }
    }

    if (b.type === "ending") {
      timeMode = "normal";
      b.timeMode = "normal";
      b.sfx.push("chot_hit");
      continue;
    }

    if (b.sceneIndex !== lastScene) {
      lastScene = b.sceneIndex;
      // Keep frozen only if scene explicitly continues mid-freeze
      if (!low.includes("van dong bang") && !low.includes("da dong bang")) {
        timeMode = "normal";
      }
    }

    // Detect time transitions
    const triggersRewind =
      low.includes("tho hat toan bo") ||
      low.includes("tho can phoi") ||
      low.includes("chay nguoc") ||
      low.includes("tua nguoc") ||
      low.includes("nhay nguoc");
    const triggersResume =
      low.includes("tho hat ra mot cai") ||
      low.includes("tho phao") ||
      low.includes("lui lai tho ra") ||
      low.includes("buoc phai tho ra") ||
      low.includes("thoi gian chay lai") ||
      low.includes("cung het hoi") ||
      low.includes("khi thoi gian chay lai");
    const triggersFreeze =
      low.includes("ca the gioi tat tieng") ||
      low.includes("hoa trang den") ||
      low.includes("ca toa nha dong bang") ||
      low.includes("thoi gian lai dong bang") ||
      low.includes("lap tuc nin tho") ||
      low.includes("lap tuc hit hoi dung") ||
      low.includes("toi nin tho,") ||
      low.includes("hit mot hoi sau, dung day") ||
      low.includes("hit mot hoi that sau. khi thoi gian") ||
      low.includes("bi troi gon");

    if (triggersRewind) {
      timeMode = "rewind";
      b.rewindEffect = true;
      if (prevMode !== "rewind") {
        b.timeTransition = "rewind";
        b.sfx.push("time_rewind");
      }
    } else if (triggersResume) {
      timeMode = "normal";
      if (prevMode !== "normal") {
        b.timeTransition = "resume";
        b.sfx.push("time_resume");
      }
    } else if (triggersFreeze) {
      timeMode = "freeze";
      b.shockwave = true;
      if (prevMode !== "freeze") {
        b.timeTransition = "freeze";
        b.sfx.push("time_freeze");
      }
    }

    b.timeMode = timeMode;

    // --- NaruTOI "Sức mạnh ×2 mỗi khi bị coi thường" deterministic 3D choreography ---
    if (isX2Story && b.type !== "chapter" && b.type !== "ending") {
      const propKey = b.prop ? b.prop.key : "";
      const hasAct = (k) => (b.actions || []).some((a) => a.action === k);

      // Day 2 Scene 3 auto-cut from school gate into classroom for "1 + 1 = 3" chalkboard beats!
      if (b.location === "san_truong" && low.includes("vao den tiet toan")) {
        x2InMathClass = true;
        x2MathSceneIdx = b.sceneIndex;
      }
      if (x2InMathClass && b.sceneIndex === x2MathSceneIdx) {
        b.location = "lop_hoc";
        b.locationRaw = "lớp học (tiết toán)";
      }

      // Golden / Red / Purple Diegetic System Notification Panels
      if (propKey === "bang_thong_bao_vang" || low.includes("bang thong bao mau vang") || (low.includes("ting") && (low.includes("nhan doi") || low.includes("nhan bon") || low.includes("nhan tam") || low.includes("muoi sau") || low.includes("ba muoi hai") || low.includes("vo cuc")))) {
        let badge = "×2";
        let body = "Bạn vừa bị coi thường. Sức mạnh hiện tại: ×2!";
        if (low.includes("vo cuc") || low.includes("1.000 nguoi")) {
          badge = "VÔ CỰC!";
          body = "1.000 người coi thường cùng lúc! HỆ THỐNG QUÁ TẢI!";
          x2PowerLabel = "∞";
          b.shockwave = true;
        } else if (low.includes("ba muoi hai")) {
          badge = "×32"; body = "Sức mạnh hiện tại: ×32!"; x2PowerLabel = "×32";
        } else if (low.includes("muoi sau")) {
          badge = "×16"; body = "Sức mạnh hiện tại: ×16!"; x2PowerLabel = "×16";
        } else if (low.includes("nhan tam")) {
          badge = "×8"; body = "Sức mạnh hiện tại: ×8!"; x2PowerLabel = "×8";
        } else if (low.includes("nhan bon")) {
          badge = "×4"; body = "Sức mạnh hiện tại: ×4!"; x2PowerLabel = "×4";
        } else {
          badge = "×2"; body = "Bạn vừa bị coi thường. Sức mạnh hiện tại: ×2!"; x2PowerLabel = "×2";
        }
        b.sysPanel = { theme: "gold", title: "⚡ HỆ THỐNG THỨC TỈNH", body, badge };
        b.sfx.push("ting");
      } else if (propKey === "bang_thong_bao_do" || low.includes("bang canh bao mau do") || (low.includes("bip") && (low.includes("512") || low.includes("256") || low.includes("64") || low.includes("chia doi")))) {
        let badge = "CHIA ĐÔI";
        let body = "Khen ngợi & Tôn trọng chân thành → CHIA ĐÔI!";
        if (low.includes("512") && low.includes("256")) { badge = "512 → 256"; x2PowerLabel = "×256"; }
        else if (low.includes("1.024") || low.includes("512")) { badge = "1.024 → 512"; x2PowerLabel = "×512"; }
        else if (b.location === "san_van_dong" || low.includes("rut sach") || low.includes("xuong dung 1")) { badge = "SỨC MẠNH: 1"; body = "256 → 64 → 8 → 1! Năng lượng rút sạch!"; x2PowerLabel = "×1"; }
        b.sysPanel = { theme: "red", title: "⚠ CẢNH BÁO LUẬT ẨN", body, badge };
        b.sfx.push("alarm_beep");
      } else if (propKey === "bang_thong_bao_tim" || low.includes("muoi hai gio dem") || low.includes("bang thong bao mau tim") || low.includes("chuc mung ban da pha vo gioi han")) {
        b.sysPanel = {
          theme: "purple",
          title: "✦ PHÁ VỠ GIỚI HẠN — CẤP ĐỘ 2",
          body: "Mỗi khi ai đó GHÉT BẠN → Mở khóa 1 SIÊU NĂNG LỰC MỚI!",
          badge: "LV.2 MỞ KHÓA",
        };
        b.sfx.push("ting", "chot_hit");
      }

      if (b.location === "san_truong") {
        if (low.includes("chong day dung hai cai")) {
          b.choreo = "pe_pushup_collapse"; b.cameraHint = "low_angle_power"; b.sfx.push("fall_crash");
        } else if (low.includes("con kien bo") || low.includes("cuoi o len") || low.includes("dau gau khet tieng")) {
          b.choreo = "pe_mock_laugh"; b.cameraHint = "diagonal_two_shot"; b.sfx.push("crowd_laugh");
        } else if (propKey === "bang_thong_bao_vang" || low.includes("bang thong bao mau vang")) {
          b.choreo = "sys_panel_gold"; b.cameraHint = "closeup_panel";
        } else if (low.includes("lun sau xuong nen dat cung")) {
          b.choreo = "pe_ground_sink"; b.cameraHint = "low_angle_power"; b.sfx.push("stamp");
        } else if (low.includes("lao vut di nhu mot mui ten") || low.includes("thoi bay ca chiec mu") || low.includes("chay nuoc rut kieu gi") || low.includes("vua bay qua mat tao")) {
          b.choreo = "pe_supersonic_sprint"; b.cameraHint = "action_track"; b.sfx.push("whoosh"); b.shockwave = true;
        } else if (low.includes("buoc hut chan") || low.includes("vap vao chinh day giay") || hasAct("fall") || low.includes("sach vo trong cap bay tung toe") || low.includes("tu nga dap mat") || low.includes("dat bang") || low.includes("nam duoi dat") || low.includes("dua vo dung")) {
          b.choreo = "gate_fake_trip"; b.cameraHint = low.includes("tu nga") ? "diagonal_two_shot" : "action_track";
          if (hasAct("fall") || low.includes("sach vo")) b.sfx.push("fall_crash");
          if (low.includes("ha ha ha") || low.includes("vo dung")) b.sfx.push("crowd_laugh");
        } else if (b.sceneIndex === 0) {
          b.choreo = "pe_exhausted_jog";
        } else {
          b.choreo = "gate_walk";
        }
      } else if (b.location === "lop_hoc") {
        if (x2InMathClass && b.sceneIndex === x2MathSceneIdx) {
          b.choreo = "class_math_board";
          if (low.includes("cuoi o len") || low.includes("dot the")) b.sfx.push("crowd_laugh");
          if (low.includes("ting! ting! ting!")) b.sfx.push("ting");
        } else if (low.includes("dap manh tay xuong mat ban") || low.includes("an gian di duong tat")) {
          b.choreo = "class_desk_slam"; b.sfx.push("stamp");
        } else if (hasAct("snap_pencil") || low.includes("be gay ca but") || low.includes("cay but gay lam doi") || low.includes("cay but nay bi muc") || low.includes("giau hai ban tay")) {
          b.choreo = "class_snap_pencil";
          if (low.includes("rac!") || low.includes("gay lam doi")) b.sfx.push("crack");
        } else if (low.includes("nha vo dich vo thuat") && (low.includes("cuoi gap nguoi") || low.includes("chin muoi do"))) {
          b.choreo = "class_bow_90";
        } else if (low.includes("xin chao tien boi")) {
          b.choreo = "class_bow_90";
        } else if (propKey === "bang_thong_bao_do" || low.includes("bang canh bao mau do") || (low.includes("1.024") && low.includes("512")) || low.includes("khen ngoi thi bi chia doi")) {
          b.choreo = "sys_panel_red"; b.cameraHint = "closeup_panel";
        } else if (low.includes("thay chu nhiem dan vao lop") || low.includes("hoc sinh moi chuyen truong") || low.includes("ban long") || low.includes("cao gan mot met tam") || low.includes("rut co lai")) {
          b.choreo = "class_transfer_intro";
        } else if (hasAct("glare_lock") || low.includes("khoa chat vao toi") || low.includes("manh thu dang rinh rap") || low.includes("sai buoc tien thang toi ban toi")) {
          b.choreo = "class_transfer_glare";
        } else if (b.sceneIndex === 1 && !b.sysPanel) {
          b.choreo = "class_noon_sit";
        }
      } else if (b.location === "phong_ngu") {
        if (low.includes("dap tay xuong ban") || low.includes("nut toac lam doi") || low.includes("cai ban hoc cua minh")) {
          b.choreo = "bedroom_desk_split"; b.sfx.push("stamp", "wood_crack");
        } else if (low.includes("bang dinh dan tam")) {
          b.choreo = "bedroom_desk_tape";
        } else if (low.includes("muoi hai gio dem") || low.includes("bang thong bao mau tim") || propKey === "bang_thong_bao_tim" || low.includes("mo khoa cap do hai") || low.includes("co bao nhieu dua dang ghet") || low.includes("sieu nang luc moi a")) {
          b.choreo = "bedroom_midnight_purple";
          if (propKey === "bang_thong_bao_tim") b.cameraHint = "closeup_panel";
        } else if (low.includes("nam dai tren giuong") || low.includes("cuoc song binh yen") || low.includes("nham mat chuan bi ngu") || low.includes("chi can song khiem ton")) {
          b.choreo = "bedroom_rest_bed";
        } else {
          b.choreo = "bedroom_calc_desk";
        }
      } else if (b.location === "phong_khach") {
        if (hasAct("crush_jar") || low.includes("vo vun thanh bot min") || low.includes("cai lo nay bi nut") || low.includes("lo thuy tinh dom")) {
          b.choreo = "living_jar_shatter";
          if (low.includes("rac!") || low.includes("vo vun")) b.sfx.push("glass_shatter");
        } else if (low.includes("tay nam cua phong ngu") || low.includes("bat tung khoi ban le") || low.includes("dong dat a") || low.includes("ban le bi moi an") || low.includes("sap luon cai nha")) {
          b.choreo = "living_door_rip";
          if (low.includes("ram!") || low.includes("bat tung")) b.sfx.push("stamp", "wood_crack");
        } else {
          b.choreo = "living_jar_handover";
        }
      } else if (b.location === "cong_vien") {
        if (low.includes("nhay nhe mot cai") || low.includes("ngang ngon cay co thu")) {
          b.choreo = "park_super_jump"; b.cameraHint = "action_track"; b.sfx.push("whoosh");
        } else if (low.includes("dam gio mot cai") || low.includes("ap suat khong khi") || low.includes("vong tron sach bong")) {
          b.choreo = "park_air_punch"; b.cameraHint = "low_angle_power"; b.sfx.push("boom"); b.shockwave = true;
        } else if (low.includes("canh cay cao cach do nam muoi met") || low.includes("bong den dang cam dien thoai")) {
          b.choreo = "park_tree_spy"; b.cameraHint = "high_angle_drama";
        } else {
          b.choreo = "park_leaf_control";
        }
      } else if (b.location === "hanh_lang") {
        if (low.includes("gio chiec dien thoai") || low.includes("chieu doan video") || low.includes("mot nghin hoc sinh")) {
          b.choreo = "hallway_show_phone";
        } else if (hasAct("walk_out")) {
          b.choreo = "hallway_walk_out";
        } else {
          b.choreo = "hallway_pull_confront";
        }
      } else if (b.location === "san_van_dong") {
        if (low.includes("bung tay mot cai") || low.includes("man hinh led khong lo")) {
          b.choreo = "stadium_led_video"; b.sfx.push("pop"); x2StadiumStage = "led_replay";
        } else if (low.includes("bip! bip! bip!") || low.includes("hang nghin hoc sinh dong loat dung bat day") || low.includes("sieu nhan bi") || low.includes("bay duoc that kia") || low.includes("dinh qua bi oi") || low.includes("rut sach khong con mot giot") || low.includes("tro ve lam thang bi yeu ot") || b.milestones) {
          b.choreo = "stadium_crowd_praise_drain"; b.sfx.push("crowd_cheer");
        } else if (low.includes("cu dam cua long giang truot") || low.includes("ho sau hoam") || hasAct("dodge_roll") || low.includes("lan sang mot ben") || low.includes("lao toi voi toc do kinh hoang")) {
          b.choreo = "stadium_crater_dodge"; b.sfx.push("boom"); x2StadiumStage = "crater";
        } else if (low.includes("da quet cuc manh") || low.includes("hat vang ra xa nam met") || low.includes("nam tho hon hen") || low.includes("khong the thang noi muoi nghin")) {
          b.choreo = "stadium_sweep_tumble"; b.sfx.push("punch", "fall_crash");
        } else if (low.includes("vo anh cuoc") || low.includes("tao dang vo su") || low.includes("can than")) {
          b.choreo = "stadium_kungfu_pose";
        } else if (low.includes("ngang manh vao chan phai") || low.includes("up mat thang xuong vung bun") || low.includes("rach toac mot duong dai") || low.includes("quan dui hinh con vit") || low.includes("che lang dung mot giay") || hasAct("fall")) {
          b.choreo = "stadium_self_trip_mud_ducks";
          x2MudFace = true;
          x2DuckBoxers = true;
          if (low.includes("bich!") || hasAct("fall")) b.sfx.push("fall_crash");
        } else if (low.includes("cuoi pha len") || low.includes("do lua dao") || low.includes("om bung cuoi") || propKey === "bang_thong_bao_vang" || low.includes("1.000 nguoi coi thuong")) {
          b.choreo = "stadium_crowd_mock_overload";
          b.sfx.push(propKey === "bang_thong_bao_vang" ? "ting" : "crowd_laugh");
          if (low.includes("1.000 nguoi")) x2GoldenAura = true;
        } else if (low.includes("khi ap mau vang kim") || low.includes("thoi bay sach toan bo bun dat") || low.includes("phanh gap lai") || low.includes("mat cat khong con mot giot mau") || low.includes("co tinh tu lam nhuc") || low.includes("tap hop du mot nghin khan gia")) {
          b.choreo = "stadium_golden_awakening";
          x2MudFace = false;
          x2DuckBoxers = true;
          x2GoldenAura = true;
          if (low.includes("bung phat")) { b.sfx.push("boom", "ting"); b.shockwave = true; }
        } else if (low.includes("gio dung mot ngon tay tro") || propKey === "ngon_tay" || low.includes("cham thang vao dau ngon tay toi") || low.includes("xung kich khong lo") || low.includes("chan dung muoi nghin lan") || low.includes("lan bui tan di")) {
          b.choreo = "stadium_one_finger_block";
          x2DuckBoxers = true;
          x2GoldenAura = true;
          b.cameraHint = propKey === "ngon_tay" ? "closeup_finger" : "low_angle_power";
          if (low.includes("bum!")) { b.sfx.push("boom"); b.shockwave = true; }
        } else if (low.includes("bung nhe vao tran long") || low.includes("coc!") || low.includes("ngat lim") || low.includes("bao tai bong") || (b.sceneIndex >= 10 && hasAct("fall") && (b.actions || []).some((a) => a.who === "Long"))) {
          b.choreo = "stadium_forehead_flick";
          x2DuckBoxers = true;
          x2GoldenAura = true;
          if (low.includes("coc!")) b.sfx.push("coc");
        } else if (low.includes("om chat lay bung") || low.includes("dau bung qua") || low.includes("say nang tu ngat")) {
          b.choreo = "stadium_fake_bellyache";
          x2DuckBoxers = true;
        } else if (low.includes("linh chay voi tu khan dai") || low.includes("quy xuong ben canh") || low.includes("thay het roi day nhe") || low.includes("suyt! noi nho thoi") || low.includes("do ngoc mac quan dui con vit") || low.includes("vui den the")) {
          b.choreo = "stadium_linh_kneel";
          x2DuckBoxers = true;
          if (low.includes("ting!")) b.sfx.push("ting");
        } else if (low.includes("cham rai buoc toi") || low.includes("vi than thuc su") || low.includes("chieu manh nhat cua tao") || low.includes("nghe nay long")) {
          b.choreo = "stadium_god_walk";
          x2DuckBoxers = true;
          x2GoldenAura = true;
        } else if (low.includes("con kien the nao") || hasAct("rush_in") || low.includes("don nhan suc manh muoi nghin")) {
          b.choreo = "stadium_crater_dodge";
          b.sfx.push("whoosh");
        } else {
          b.choreo = "stadium_mic_intro";
        }
        b.mudFace = x2MudFace;
        b.duckBoxers = x2DuckBoxers;
        b.goldenAura = x2GoldenAura;
        b.stadiumStage = x2StadiumStage;
      }
    }

    // Choreographies & dramatic SFX (skip legacy breath story rules if already mapped by x2 story)
    if (b.choreo) {
      // Keep explicit x2 choreography
    } else if (low.includes("nem cuc tay")) {
      b.choreo = "throw_eraser";
      b.cameraHint = "wide";
      b.sfx.push("throw");
    } else if (b.actions.some((a) => a.action === "throw")) {
      b.choreo = "throw_eraser";
      b.sfx.push("whoosh");
    } else if (low.includes("cuc tay lo lung")) {
      b.choreo = "eraser_freeze";
      b.cameraHint = "closeup_prop";
    } else if (low.includes("bay suot qua tai")) {
      b.choreo = "eraser_pass";
      b.cameraHint = "action";
      b.sfx.push("whoosh");
    } else if (low.includes("tap boi") || low.includes("thoi bong bay") || low.includes("ngam mat")) {
      b.choreo = "training_montage";
      b.cameraHint = "medium";
    } else if (b.milestones) {
      b.choreo = "training";
      b.cameraHint = "wide";
      b.sfx.push("whoosh");
    } else if (low.includes("muoi tam giay")) {
      b.choreo = "hold_breath_weak";
      b.breathHud = "00:18 MAX";
    } else if (low.includes("ba phut ruoi")) {
      b.choreo = "training_done";
      b.breathHud = "03:30 MAX";
      b.sfx.push("chot_hit");
    } else if (low.includes("xem bai lop truong") || low.includes("muoi diem")) {
      b.choreo = "exam_walk";
      b.cameraHint = "wide";
      if (low.includes("muoi diem")) {
        b.scoreBadge = "10 / 10";
        b.sfx.push("chot_hit");
      }
    } else if (low.includes("day giay") || low.includes("doi khay canh") || low.includes("buoc hai day giay")) {
      b.choreo = "cafeteria_tie";
      b.cameraHint = "closeup_prop";
    } else if (
      b.actions.some((a) => a.action === "slip_trash") ||
      ((low.includes("truot") || low.includes("tron nhu")) && (low.includes("thung rac") || low.includes("dap mat") || low.includes("dam vao")))
    ) {
      b.choreo = "slip_trash";
      b.cameraHint = "action";
      b.sfx.push("whoosh", "fall_crash");
    } else if (
      (b.location === "cang_tin" || low.includes("cang tin") || low.includes("khay canh") || low.includes("day giay")) &&
      (b.actions.some((a) => a.action === "fall") || low.includes("cuoi o len"))
    ) {
      b.choreo = "cafeteria_fall";
      b.cameraHint = "action";
      if (b.actions.some((a) => a.action === "fall")) b.sfx.push("fall_crash");
    } else if (b.actions.some((a) => a.action === "fall")) {
      b.sfx.push("fall_crash");
    } else if (low.includes("chau hoa roi") || low.includes("be linh sang mot ben")) {
      b.choreo = "flowerpot_rescue";
      b.cameraHint = "action";
      b.sfx.push(low.includes("be linh") ? "whoosh" : "fall_crash");
    } else if (low.includes("cuop") && low.includes("xong vao")) {
      b.choreo = "mall_robbery";
      b.cameraHint = "wide";
    } else if (low.includes("chia thang sung") || low.includes("khoi tu nong sung")) {
      b.choreo = "gun_aim_freeze";
      b.cameraHint = "action";
    } else if (low.includes("mat na") || low.includes("quay dau lai") || low.includes("cung dang nin tho")) {
      b.choreo = "robber_reveal";
      b.cameraHint = "closeup_robber";
      b.sfx.push("whoosh");
    } else if (low.includes("danh nhau khong tieng dong") || low.includes("han co vo")) {
      b.choreo = "frozen_fight";
      b.cameraHint = "action";
      b.breathHud = "03:10 / 03:30";
      b.sfx.push("punch");
    } else if (low.includes("ba phut muoi giay")) {
      b.choreo = "frozen_fight";
      b.breathHud = "03:10 / 03:30";
    } else if (b.actions.some((a) => a.action === "shoot")) {
      b.choreo = "robber_shoot";
      b.cameraHint = "action";
      b.sfx.push("gunshot");
    } else if (low.includes("vien dan vua bay")) {
      b.choreo = "bullet_freeze";
      b.cameraHint = "closeup_bullet";
    } else if (low.includes("cam cay choi") || low.includes("gat vien dan") || low.includes("cu dam ha guc")) {
      b.choreo = "dad_swat_bullet";
      b.cameraHint = "action";
      if (low.includes("cu dam") || low.includes("ha guc")) b.sfx.push("punch");
      else b.sfx.push("whoosh");
    } else if (low.includes("ngã lan bat tinh") || low.includes("nga lan bat tinh")) {
      b.choreo = "robber_ko";
      b.sfx.push("fall_crash");
    } else if (low.includes("dong ho bom") || low.includes("bom hen gio") || low.includes("chi con ba giay") || low.includes("ba giay")) {
      inBombSequence = true;
      b.choreo = "bomb_countdown";
      b.bombClock = "00:03";
      b.cameraHint = "closeup_prop";
      b.sfx.push("bomb_beep");
    } else if (low.includes("hop kinh chong dan")) {
      inBombSequence = true;
      b.choreo = "bomb_glass";
      b.bombClock = "00:02";
    } else if (low.includes("mot giay") && inBombSequence) {
      b.choreo = "bomb_countdown";
      b.bombClock = "00:01";
      b.sfx.push("bomb_beep");
    } else if (low.includes("phat no") || low.includes("tia sang choi loa")) {
      b.choreo = "bomb_explode";
      b.flashWhite = true;
      b.bombClock = "00:00";
      b.sfx.push("explosion");
    } else if (low.includes("tia lua") || low.includes("khoi thu ve") || low.includes("dong ho nhay nguoc")) {
      b.choreo = "bomb_rewind";
      b.bombClock = low.includes("mot phut") ? "01:00" : "00:15";
      b.cameraHint = "closeup_prop";
      b.rewindEffect = true;
    } else if (low.includes("troi gon thanh mot dong")) {
      b.choreo = "robbers_tied";
      b.cameraHint = "wide";
      b.sfx.push("whoosh");
    } else if (low.includes("vo tay ran ran")) {
      b.choreo = "crowd_applause";
      b.cameraHint = "wide";
      b.sfx.push("applause");
    }

    if (b.prop && b.cameraHint === "medium") {
      b.cameraHint = "closeup_prop";
    }
    if (b.impact && !b.sfx.includes("chot_hit")) {
      b.sfx.push("chot_hit");
    }
    if (heldSeconds && !b.breathHud) {
      b.breathHud = heldSeconds;
    }
    if (timeMode === "freeze" && !b.breathHud && b.type !== "dialogue") {
      b.breathHud = "⏸ ĐANG NÍN THỞ";
    }
    if (timeMode === "rewind") {
      b.breathHud = "⏪ TUA NGƯỢC 20s";
    }

    // Track rolling gamified money / step counter across beats!
    const prevCounterNum = curCounterNum;
    if (b.counterRaw) {
      curCounterText = b.counterRaw;
      const pv = parseCounterNumeric(b.counterRaw);
      if (pv !== null) curCounterNum = pv;
    } else if (isMoneyStory) {
      const dm = String(b.text || "").match(/\$\s*([0-9][0-9.,]*\s*(?:k|m|triệu|nghìn|ngàn|tỷ)?)/i)
        || String(b.text || "").match(/([0-9][0-9.,]*)\s*(?:đô la|đô|usd)/i);
      if (dm) {
        const pv = parseCounterNumeric(dm[1]);
        if (pv !== null && pv >= curCounterNum) {
          curCounterNum = pv;
          curCounterText = `$${Math.round(pv).toLocaleString("en-US")}`;
        }
      }
    }
    b.prevCounterNum = prevCounterNum;
    b.counterNum = curCounterNum;
    b.counterText = curCounterText;
    b.counterHud = curCounterText;

    if (low.includes("duong dua") || low.includes("vuot len") || low.includes("dua xe") || low.includes("vach dich") || b.actions.some((a) => a.action === "race_drive" || a.action === "race_help")) {
      b.sfx.push("car_engine");
    } else if (low.includes("thuy quai") || low.includes("quai vat bien") || low.includes("ban luoi") || b.actions.some((a) => a.action === "fire_net")) {
      b.sfx.push("splash");
    } else if (low.includes("cham diem") || low.includes("quet diem") || low.includes("que diem") || b.actions.some((a) => a.action === "light_match")) {
      b.sfx.push("match_strike");
    }

    // Generic semantic beat inference for ANY script (works with any character names & locations!)
    inferGenericBeat(b, parsed);
    if (b.camOverride) {
      b.cameraHint = b.camOverride;
    }
  }

  // Detect vivid physical story beats that don't yet have built-in choreography or custom choreos2d
  const storyBeats = [];
  const PHYSICAL_UNBUILT_RE = /\b(nhay qua|leo len|dap vo|vo nat|choang nhau|dam vao|va cham|bay len|roi xuong|cuoi xe|lai xe|bop co|nem manh|keo le|day nga|vat lon|mo cua|dong sam|no tung|boc chay|chay xe|cuoi ngua|cheo thuyen|boi ra|bay ngang|bien hinh|hoa phep|ban tia|set danh|dong dat|nuot chung|giam dap|xo nga|da vang|tung cu da|tat manh|giat phang)\b/;
  for (const b of parsed.beats) {
    if (storyBeats.length >= 6) break;
    if (b.type !== "narrate" && b.type !== "dialogue") continue;
    if (b.choreo) continue;
    if (Studio3DExtensions.findChoreoForBeat(b, stripNorm(parsed.title || ""))) continue;
    const low = stripNorm(b.text);
    if (PHYSICAL_UNBUILT_RE.test(low) && b.inferredPose !== "slip_trash") {
      storyBeats.push({
        beatId: b.id,
        sceneIndex: b.sceneIndex,
        location: b.locationRaw,
        cast: b.cast,
        text: b.text.slice(0, 140),
      });
    }
  }
  parsed.missingVisuals.storyBeats = storyBeats;
  parsed.missingVisuals.totalCount =
    (parsed.missingVisuals.scenes?.length || 0) +
    (parsed.missingVisuals.props?.length || 0) +
    (parsed.missingVisuals.actions?.length || 0) +
    storyBeats.length;
}

function assignCinematicCameras(parsed) {
  const CINEMA_CYCLE = [
    "diagonal_two_shot",
    "ots_left",
    "closeup_emotion",
    "thirds_right",
    "ots_right",
    "low_angle_power",
    "thirds_left",
    "high_angle_drama",
  ];
  let lastScene = -1;
  let lastCam = "";
  let cyc = 0;

  for (const b of parsed.beats) {
    const isNewScene = b.sceneIndex !== lastScene;
    lastScene = b.sceneIndex;
    if (b.camOverride) {
      b.cameraHint = b.camOverride;
      lastCam = b.cameraHint;
      continue;
    }
    if (b.choreo === "slip_trash") {
      b.cameraHint = "action_track";
      lastCam = b.cameraHint;
      continue;
    }
      if (b.prop && b.prop.key === "overhead_number_focus") {
        b.cameraHint = "closeup_emotion";
        lastCam = b.cameraHint;
        continue;
      }
      if (b.choreo === "stadium_one_finger_block" && b.prop && b.prop.key === "ngon_tay") {
        b.cameraHint = "closeup_finger";
        lastCam = b.cameraHint;
        continue;
      }
      if (b.choreo === "sys_panel_gold" || b.choreo === "sys_panel_red" || (b.sysPanel && b.prop && b.prop.key && b.prop.key.startsWith("bang_thong_bao"))) {
        b.cameraHint = "closeup_panel";
        lastCam = b.cameraHint;
        continue;
      }
      // Rotate camera framing continuously even on choreographed beats (except macro lock-offs!)
      if (b.choreo && !b.choreo.startsWith("pe_") && !b.choreo.startsWith("class_") && !b.choreo.startsWith("bedroom_") && !b.choreo.startsWith("gate_") && !b.choreo.startsWith("living_") && !b.choreo.startsWith("park_") && !b.choreo.startsWith("hallway_") && !b.choreo.startsWith("stadium_")) {
        lastCam = b.cameraHint;
        continue;
      }
      if (b.prop && b.prop.key && b.prop.key !== "overhead_number_focus" && !b.prop.key.startsWith("bang_thong_bao") && b.prop.key !== "ngon_tay") {
        lastCam = b.cameraHint;
        continue;
      }

    let pick = "";
    const low = stripNorm(b.text);
    const p = b.inferredPose || "";
    const mt = b.motionTrack || "";

    if (isNewScene && b.type !== "ending") {
      pick = "establish_crane";
    } else if (mt === "rush_in" || mt === "approach" || mt === "retreat" || mt === "slip_fall") {
      pick = "action_track";
    } else if (mt === "attack_lunge" || p === "grab_collar" || p === "punch" || p === "fight") {
      pick = lastCam === "dutch_tension" ? "low_angle_power" : "dutch_tension";
    } else if (mt === "collapse_down" || p === "kneel_pant" || p === "exhausted" || p === "cry" || p === "hold_head") {
      pick = "high_angle_drama";
    } else if (p === "jump_lunge" || p === "shout" || p === "celebrate" || p === "snap_fingers" || b.impact) {
      pick = lastCam === "low_angle_power" ? "dutch_tension" : "low_angle_power";
    } else if (b.type === "thought" || low.includes("guong") || p === "clutch_throat" || p === "cover_mouth") {
      pick = "closeup_emotion";
    } else if (b.type === "dialogue" && b.cast && b.cast.length >= 2) {
      pick = (b.id % 2 === 0) ? "ots_left" : "ots_right";
    } else {
      pick = CINEMA_CYCLE[cyc % CINEMA_CYCLE.length];
      cyc++;
    }

    if (pick === lastCam) {
      for (const alt of CINEMA_CYCLE) {
        if (alt !== lastCam) {
          pick = alt;
          break;
        }
      }
    }
    b.cameraHint = pick;
    lastCam = pick;
  }
}

function inferGenericBeat(b, parsed) {
  const low = stripNorm(b.text);
  const cast = b.cast && b.cast.length ? b.cast : Object.keys(parsed.roles || {});
  const act0 = b.actions && b.actions[0];

  // Clause-aware active actor & target resolution (supports Vietnamese pronouns & subject-verb order!)
  let actor = "";
  const heroName = findPrimaryHeroInRoles(parsed) || cast[0] || "";
  if (b.choreo === "slip_trash") {
    const fallAct = (b.actions || []).find((a) => a.action === "fall" || a.action === "slip_trash");
    if (fallAct && fallAct.who) {
      actor = fallAct.who;
    } else {
      for (const cName of cast) {
        const cn = stripNorm(cName);
        if (new RegExp(`(?:^|\\s)${cn}\\s+(?:truot|nga|dap mat|dam vao)`).test(low)) {
          actor = cName;
          break;
        }
      }
      if (!actor && cast.length > 1) {
        actor = cast.find((n) => stripNorm(n) !== "bi") || cast[1];
      }
    }
  } else if (b.type === "dialogue" || b.type === "thought") {
    actor = b.speaker;
  } else if (act0 && act0.who) {
    actor = act0.who;
  } else {
    // Prefer character name appearing earliest before an action verb
    let bestIdx = 9999;
    for (const cName of cast) {
      const cn = stripNorm(cName);
      const idx = low.indexOf(cn);
      if (idx >= 0 && idx < bestIdx) {
        bestIdx = idx;
        actor = cName;
      }
    }
    if (!actor && /\b(toi|minh)\b/.test(low) && heroName) {
      actor = heroName;
    } else if (!actor && /\b(han|ga|no|thang)\b/.test(low)) {
      actor = cast.find((n) => n !== heroName) || "";
    }
  }
  if (!actor && cast.length) actor = cast[0];

  // Target actor (other cast member for facing / confrontation / motion trajectories!)
  let target = "";
  for (const cName of cast) {
    if (cName !== actor && low.includes(stripNorm(cName))) { target = cName; break; }
  }
  if (!target) target = cast.find((x) => x !== actor) || "";

  // Natural everyday human motionTrack & targetReactionPose
  let motionTrack = "";
  let targetReactionPose = "";
  if (b.choreo === "slip_trash") {
    motionTrack = "slip_fall";
    targetReactionPose = "surprised_back";
  } else if (/\b(lao toi|chay toi|xong vao|nhao toi|duoi theo|phong toi)\b/.test(low)) {
    motionTrack = "rush_in";
    targetReactionPose = "surprised_back";
  } else if (/\b(buoc toi|di toi|tien lai|ghe sat|di ve phia|buoc vao|tien toi)\b/.test(low)) {
    motionTrack = "approach";
    targetReactionPose = "listen_nod";
  } else if (/\b(lui lai|buoc lui|ne sang|tranh sang|bo chay|quay lung|roi khoi|chay thoat)\b/.test(low)) {
    motionTrack = "retreat";
  } else if (/\b(vung tay dinh dam|tung cu dam|dam thang|day manh|xo nga|tat manh|dap manh|dinh dam)\b/.test(low)) {
    motionTrack = "attack_lunge";
    targetReactionPose = "flinch_back";
  } else if (/\b(dua cho|trao cho|chia ra|nhat len|cam lay|mo hop|dua tay ra|trao tay)\b/.test(low)) {
    motionTrack = "handover";
    targetReactionPose = "receive_item";
  } else if (/\b(om cham|om lay|do day|khoac vai)\b/.test(low)) {
    motionTrack = "embrace";
    targetReactionPose = "hug";
  } else if (/\b(quy sup|quy xuong|khuyu goi|guc xuong)\b/.test(low)) {
    motionTrack = "collapse_down";
  } else if (/\b(truot chan|vap nga|nga nhao|nga lan|nga sap)\b/.test(low)) {
    motionTrack = "slip_fall";
    targetReactionPose = "surprised_back";
  } else if (/\b(di qua di lai|lo lang di lai|buoc qua buoc lai)\b/.test(low)) {
    motionTrack = "pace_think";
  }

  // Inferred pose from explicit [Tên: ...] tag OR narration keywords OR dialogue
  let pose = b.choreo === "slip_trash" ? "slip_trash" : ((act0 && act0.action) || "");
  if (!pose) {
    if (low.includes("tum co") || low.includes("ep vao tuong") || low.includes("day vao tu")) pose = "grab_collar";
    else if (low.includes("thuc day") || low.includes("tinh day") || low.includes("vuon vai")) pose = "wake_up";
    else if (low.includes("soi guong") || low.includes("nhin vao guong")) pose = "look_mirror";
    else if (low.includes("chong nanh") || low.includes("chan ngang")) pose = "hands_on_hips";
    else if (low.includes("chi tay") || low.includes("chi vao")) pose = "point";
    else if (low.includes("thoi bong bay")) pose = "blow_balloon";
    else if (low.includes("ngam mat")) pose = "dunk_face";
    else if (low.includes("tap boi")) pose = "swim_practice";
    else if (low.includes("dien thoai") || low.includes("goi dien") || low.includes("nhan tin")) pose = "phone";
    else if (low.includes("quet") || low.includes("lau nha")) pose = "sweep";
    else if (low.includes("vo tay")) pose = "clap";
    else if (low.includes("quy sup") || low.includes("quy xuong") || low.includes("khuyu goi") || low.includes("guc xuong")) pose = "kneel_pant";
    else if (low.includes("om co hong") || low.includes("om co") || low.includes("nghen u") || low.includes("nghet tho")) pose = "clutch_throat";
    else if (low.includes("bit mieng") || low.includes("che mieng") || low.includes("ha hoc")) pose = "cover_mouth";
    else if (low.includes("om dau") || low.includes("vo dau") || low.includes("bat luc")) pose = "hold_head";
    else if (low.includes("khoanh tay") || low.includes("lanh lung") || low.includes("cuoi khay")) pose = "cross_arms";
    else if (low.includes("bung tay")) pose = "snap_fingers";
    else if (low.includes("vay tay") || low.includes("xua tay") || low.includes("lac dau")) pose = "wave_hand";
    else if (low.includes("suy nghi") || low.includes("chong cam") || low.includes("nhiu may") || b.type === "thought") pose = "think_chin";
    else if (motionTrack === "handover") pose = "give_item";
    else if (motionTrack === "attack_lunge" || low.includes("vung tay dinh dam") || low.includes("lao toi dinh dam")) pose = "punch";
    else if (motionTrack === "retreat") pose = "dodge";
    else if (motionTrack === "embrace" || low.includes("om cham lay")) pose = "hug";
    else if (low.includes("bi troi") || low.includes("bi bit mieng")) pose = "tied";
    else if (/\b(nga lan|nga nhao|nga sap|vap nga|truot nga)\b/.test(low)) pose = "fall";
    else if (motionTrack === "rush_in" || low.includes("chay")) pose = "run";
    else if (motionTrack === "approach" || motionTrack === "pace_think" || low.includes("di bo") || low.includes("di dao") || low.includes("buoc vao") || low.includes("di toi")) pose = "walk";
    else if (low.includes("bam dien thoai") || low.includes("xem dien thoai") || low.includes("luot dien thoai") || low.includes("cam dien thoai")) pose = "use_phone";
    else if (low.includes("be em be") || low.includes("om con") || low.includes("be con")) pose = "cradle_baby";
    else if (low.includes("ngoi")) pose = "sit";
    else if (/\b(te nga|bi nga|nga xuong|nga guc)\b/.test(low)) pose = "fall";
    else if (low.includes("khoc")) pose = "cry";
    else if (low.includes("het len")) pose = "shout";
    else if (low.includes("thuc tinh") || low.includes("phong toi") || low.includes("vung kiem") || low.includes("lao len") || low.includes("but pha")) pose = "jump_lunge";
    else if (low.includes("tho tay") || low.includes("nam chat") || low.includes("mac ket")) pose = "reach_trap";
    else if (low.includes("buong tay") || low.includes("mo ban tay") || low.includes("thoat")) pose = "let_go";
    else if (low.includes("rut tien") || low.includes("xap tien") || low.includes("to tien") || low.includes("do la") || low.includes("moc tui") || low.includes("khoe tien")) pose = "show_cash";
    else if (low.includes("may chay")) pose = "run_treadmill";
    else if (low.includes("kiet suc") || low.includes("tho doc") || low.includes("met la")) pose = "exhausted";
    else if (low.includes("an mung") || low.includes("nhay cang") || low.includes("reo ho")) pose = "celebrate";
    else if (low.includes("nhun vai") || low.includes("xoe tay")) pose = "shrug";
    else if (low.includes("ve toa thap") || low.includes("ve thap") || low.includes("so tay")) pose = "draw_notebook";
    else if (low.includes("xach vali") || low.includes("nhac vali") || low.includes("cam vali") || low.includes("vali")) pose = "carry_suitcase";
    else if (low.includes("giu hop") || low.includes("suyt roi") || low.includes("thang bang")) pose = "steady_box";
    else if (low.includes("hop banh") || low.includes("mang banh") || low.includes("be banh")) pose = "carry_cake";
    else if (low.includes("thoi nen") || low.includes("nen tat")) pose = "blow_candle";
    else if (low.includes("cham diem") || low.includes("quet diem") || low.includes("thap den") || low.includes("que diem")) pose = "light_match";
    else if (low.includes("nhay vo") || low.includes("nhay len ghe") || low.includes("bat lay day")) pose = "leap_grab";
    else if (low.includes("duoi dieu") || low.includes("canh dieu") || low.includes("tha dieu")) pose = "chase_kite";
    else if (low.includes("dau kiem") || low.includes("tranh kho bau")) pose = "pirate_duel";
    else if (low.includes("ban luoi") || low.includes("quang luoi")) pose = "fire_net";
    else if (low.includes("phong ngang") || low.includes("lao ngang")) pose = "dart_across";
    else if (low.includes("quay lai giup") || low.includes("cuu doi thu")) pose = "race_help";
    else if (low.includes("dua xe") || low.includes("vuot len") || low.includes("lai xe")) pose = "race_drive";
    else if (low.includes("danh nhau") || low.includes("dam")) pose = "fight";
    else if (low.includes("doc sach") || low.includes("xem bai")) pose = "read";
    else if (b.type === "dialogue") pose = "talk";
    else if (b.type === "narrate" && (b.emotion === "ngac_nhien" || b.emotion === "lo")) pose = "surprised_back";
    else pose = "listen_nod";
  }

  // Fallback natural listener reaction if not explicitly set
  if (!targetReactionPose && target) {
    if (b.emotion === "gian" || pose === "shout" || pose === "point") targetReactionPose = "flinch_back";
    else if (pose === "laugh" || pose === "celebrate") targetReactionPose = "listen_nod";
    else if (b.type === "dialogue") targetReactionPose = "listen_nod";
  }

  // Auto-detect prop mentioned in CẬN: or narration
  let autoProp = b.prop ? b.prop.key : "";
  if (!autoProp) {
    if (low.includes("dien thoai")) autoProp = "dien_thoai";
    else if (low.includes("bong bay")) autoProp = "bong_bay";
    else if (low.includes("bai thi")) autoProp = "bai_thi";
    else if (low.includes("cay choi")) autoProp = "cay_choi";
    else if (low.includes("sung")) autoProp = "sung";
    else if (low.includes("vung kiem") || low.includes("rut kiem")) autoProp = "kiem";
    else if (low.includes("binh bay") || low.includes("chiec binh") || low.includes("cai binh") || low.includes("bay")) autoProp = "binh_bay";
    else if (low.includes("vot")) autoProp = "vot_bat";
    else if (low.includes("day thung")) autoProp = "day_thung";
    else if (low.includes("tui tien") || low.includes("bao tien") || low.includes("vali tien")) autoProp = "tui_tien";
    else if (low.includes("to tien") || low.includes("xap tien") || low.includes("rut tien") || low.includes("do la") || low.includes("tien mat")) autoProp = "tien_do";
    else if (low.includes("day xich") || low.includes("day dat")) autoProp = "day_xich";
    else if (low.includes("ba lo") || low.includes("balo")) autoProp = "balo";
    else if (low.includes("vali") || low.includes("cap tap")) autoProp = "vali";
    else if (low.includes("ban ve") || low.includes("ve toa thap") || low.includes("so tay")) autoProp = "ban_ve_thap";
    else if (low.includes("nen tat") || low.includes("thoi nen")) autoProp = "nen_tat";
    else if (low.includes("banh sinh nhat") || low.includes("nen chay") || low.includes("banh kem")) autoProp = "banh_sinh_nhat";
    else if (low.includes("hop banh")) autoProp = "hop_banh_dong";
    else if (low.includes("que diem") || low.includes("cham diem") || low.includes("quet diem")) autoProp = "que_diem";
    else if (low.includes("den hai dang") || low.includes("ngon den") || low.includes("thap den")) autoProp = "den_hai_dang";
    else if (low.includes("canh dieu") || low.includes("day dieu") || low.includes("con dieu")) autoProp = "canh_dieu";
    else if (low.includes("ruong kho bau") || low.includes("kho bau")) autoProp = "ruong_kho_bau";
    else if (low.includes("luoi")) autoProp = "luoi_bat";
    else if (low.includes("the den") || low.includes("the vip")) autoProp = "the_den";
    else if (low.includes("bang tot nghiep")) autoProp = "bang_cap";
  }

  // Rotate camera framing cleanly across consecutive beats in generic scenes (close & cinematic!)
  if (b.camOverride) {
    b.cameraHint = b.camOverride;
  } else if (b.prop && b.prop.key === "overhead_number_focus") {
    b.cameraHint = "closeup_speaker";
  } else if (b.cameraHint === "medium") {
    const cycle = ["two_shot", "closeup_speaker", "ots_confront", "medium_close"];
    if (pose === "grab_collar") b.cameraHint = "ots_confront";
    else if (pose === "jump_lunge" || pose === "shout") b.cameraHint = "hero_low_dutch";
    else if (b.location === "duong_dua" && (low.includes("tren cao") || low.includes("khuc cua"))) b.cameraHint = "top_down";
    else if (b.location === "toa_thap" && (low.includes("nho be") || low.includes("truoc cua"))) b.cameraHint = "tiny_in_doorway";
    else if (b.type === "dialogue" && b.id % 2 === 1) b.cameraHint = "closeup_speaker";
    else b.cameraHint = cycle[b.id % cycle.length];
  }

    const isX2Beat = b.choreo && /^(pe_|class_|bedroom_|gate_|living_|park_|hallway_|stadium_|sys_panel_)/.test(b.choreo);
    if (isX2Beat) {
      // Avoid bogus auto-prop spawning inside NaruTOI x2 story when props are rendered natively in 3D sets
      if (b.prop && b.prop.key) autoProp = b.prop.key;
      else autoProp = "";
    }
    b.activeActor = actor;
  b.targetActor = target;
  b.inferredPose = pose;
  b.motionTrack = motionTrack;
  b.targetReactionPose = targetReactionPose;
  b.autoProp = autoProp;
}

export function buildTimeline(parsed, durationsSec = null, lipSyncEnvelopes = null) {
  let t = 0;
  const events = [];
  const sfxEvents = [];
  let beatPos = 0;

  for (let i = 0; i < parsed.beats.length; i++) {
    const b = parsed.beats[i];
    const isSpoken = b.type === "narrate" || b.type === "dialogue" || b.type === "thought";
    let dur;
    if (durationsSec && typeof durationsSec[i] === "number" && durationsSec[i] > 0.1) {
      dur = b.type === "silent"
        ? durationsSec[i]
        : durationsSec[i] + (b.impact ? 0.55 : b.timeTransition ? 0.45 : 0.25);
    } else {
      dur = estimateDuration(b.text, b.type, b.silentDur);
    }
    const env = lipSyncEnvelopes && Array.isArray(lipSyncEnvelopes[i]) ? lipSyncEnvelopes[i] : null;
    const ev = {
      ...b,
      t0: Number(t.toFixed(3)),
      t1: Number((t + dur).toFixed(3)),
      dur: Number(dur.toFixed(3)),
      lipSync: env,
    };
    events.push(ev);

    for (const sfx of b.sfx) {
      let at = ev.t0 + 0.08;
      if (sfx === "time_freeze" || sfx === "time_resume" || sfx === "time_rewind") at = ev.t0 + Math.min(0.45, dur * 0.25);
      if (sfx === "bomb_beep") {
        sfxEvents.push({ sfx: "bomb_beep", t: Number((ev.t0 + 0.2).toFixed(3)) });
        sfxEvents.push({ sfx: "bomb_beep", t: Number((ev.t0 + 0.95).toFixed(3)) });
        sfxEvents.push({ sfx: "bomb_beep", t: Number((ev.t0 + 1.55).toFixed(3)) });
        continue;
      }
      sfxEvents.push({ sfx, t: Number(at.toFixed(3)) });
    }
    t += dur;
    if (isSpoken) beatPos++;
  }

  return {
    title: parsed.title,
    music: parsed.music,
    totalDuration: Number(Math.max(1, t).toFixed(3)),
    events,
    sfxEvents,
    spokenCount: beatPos,
    scenes: parsed.scenes,
    chapters: parsed.chapters,
    roles: parsed.roles,
    social: parsed.social,
    missingVisuals: parsed.missingVisuals || { scenes: [], props: [], actions: [], totalCount: 0 },
  };
}
