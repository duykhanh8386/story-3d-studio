// Pure ES module: Screenplay Parser, Auto-Choreography Annotator & Timeline Compiler
// Shared identically between Live Browser Preview and Headless Chrome MP4 Renderer.

function stripNorm(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function normalizeLocation(raw) {
  const s = stripNorm(raw);
  if (s.includes("hien nha") || s.includes("cua nha") || s.includes("truoc nha") || s.includes("san truoc") || s.includes("truoc cua") || s.includes("porch") || s.includes("doorway") || s.includes("front door")) return "hien_nha";
  if (s.includes("phong gym") || s.includes("may chay bo") || s.includes("phong tap") || s.includes("treadmill") || s.includes("gym")) return "phong_gym";
  if (s.includes("rung dem") || s.includes("khu rung") || s.includes("canh cay") || s.includes("forest") || s === "rung") return "rung_dem";
  if (s.includes("lang que") || s.includes("dong co") || s.includes("canh dong") || s.includes("meadow")) return "lang_que";
  if (s.includes("hanh tinh") || s.includes("vu tru") || s.includes("than khi") || s.includes("thien ha") || s.includes("planet")) return "hanh_tinh";
  if (s.includes("thanh pho co") || s.includes("co dai") || s.includes("vuong quoc") || s.includes("quang truong") || s.includes("lau dai") || s.includes("dau truong") || s.includes("de che")) return "thanh_pho_co";
  if (s.includes("hanh lang") || s.includes("tu do") || s.includes("locker") || s.includes("hallway")) return "hanh_lang";
  if (s.includes("lop hoc") || s.includes("phong hoc") || s.includes("truong hoc")) return "lop_hoc";
  if (s.includes("phong ngu") || s.includes("nha rieng") || s.includes("phong tro")) return "phong_ngu";
  if (s.includes("cang tin") || s.includes("nha an") || s.includes("quan an")) return "cang_tin";
  if (s.includes("san truong") || s.includes("ngoai san")) return "san_truong";
  if (s.includes("trung tam") || s.includes("sieu thi") || s.includes("tttm") || s.includes("thuong mai") || s.includes("cua hang")) {
    return "trung_tam_thuong_mai";
  }
  if (s.includes("ca phe") || s.includes("coffee") || s.includes("cafe") || s.includes("quan nuoc")) return "quan_ca_phe";
  if (s.includes("cong vien") || s.includes("park")) return "cong_vien";
  if (s.includes("phong khach") || s.includes("nha khach") || s.includes("trong nha")) return "phong_khach";
  if (s.includes("duong") || s.includes("pho") || s.includes("hem") || s.includes("ngo")) return "duong_pho";
  if (s.includes("van phong") || s.includes("cong ty")) return "van_phong";
  return "lop_hoc";
}

export function normalizeTimeOfDay(raw) {
  const s = stripNorm(raw);
  if (s.includes("toi") || s.includes("dem") || s.includes("khuya")) return "toi";
  if (s.includes("chieu") || s.includes("hoang hon")) return "chieu";
  if (s.includes("trua")) return "trua";
  return "sang";
}

export function normalizePropKey(raw) {
  const s = stripNorm(raw);
  if (!s) return "";
  if (s.includes("cuc tay") || s.includes("gom") || s.includes("eraser")) return "cuc_tay";
  if (s.includes("day giay") || s.includes("giay") || s.includes("shoelace")) return "day_giay";
  if (s.includes("mat na") || s.includes("mask")) return "mat_na";
  if (s.includes("cay choi") || s.includes("choi") || s.includes("broom") || s.includes("mop")) return "cay_choi";
  if (s.includes("dong ho bom") || s.includes("qua bom") || s.includes("bom")) return "dong_ho_bom";
  if (s.includes("bong bay") || s.includes("balloon")) return "bong_bay";
  if (s.includes("tia lua") || s.includes("vu no") || s.includes("spark")) return "tia_lua";
  if (s.includes("chau hoa") || s.includes("chau cay")) return "chau_hoa";
  if (s.includes("sung") || s.includes("pistol")) return "sung";
  if (s.includes("vien dan") || s.includes("dan")) return "vien_dan";
  if (s.includes("khay") || s.includes("canh")) return "khay_com";
  if (s.includes("dien thoai")) return "dien_thoai";
  if (s.includes("bai thi") || s.includes("to giay")) return "bai_thi";
  if (s.includes("kiem") || s.includes("than khi") || s.includes("sword")) return "kiem";
  if (s.includes("binh bay") || s.includes("chiec binh") || s.includes("binh co hep") || s.includes("cai binh") || s.includes("bay khi")) return "binh_bay";
  if (s.includes("vot bat") || s.includes("cay vot") || s === "vot") return "vot_bat";
  if (s.includes("day thung") || s.includes("cuon day")) return "day_thung";
  if (s.includes("tien do") || s.includes("to tien") || s.includes("xap tien") || s.includes("do la") || s.includes("tien mat") || s.includes("dollar") || s.includes("cash")) return "tien_do";
  if (s.includes("tui tien") || s.includes("bao tien") || s.includes("vali tien")) return "tui_tien";
  if (s.includes("day xich") || s.includes("day dat cho") || s.includes("leash")) return "day_xich";
  if (s.includes("ba lo") || s.includes("balo") || s.includes("cap sach")) return "balo";
  return s.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function normalizeEmotion(raw) {
  const s = stripNorm(raw);
  if (s.includes("cuoi") || s.includes("vui") || s.includes("mung")) return "cuoi";
  if (s.includes("gian") || s.includes("tuc") || s.includes("cau") || s.includes("quat")) return "gian";
  if (s.includes("ngac nhien") || s.includes("bat ngo") || s.includes("soc") || s.includes("het")) return "ngac_nhien";
  if (s.includes("lo") || s.includes("so") || s.includes("hoang")) return "lo";
  if (s.includes("khoc") || s.includes("buon")) return "khoc";
  return "binh_thuong";
}

export function normalizeAction(raw) {
  const s = stripNorm(raw);
  if (!s) return "";
  if (s.includes("tum co") || s.includes("ep vao tuong") || s.includes("grab")) return "grab_collar";
  if (s.includes("bi ep") || s.includes("pinned")) return "pinned";
  if (s.includes("chong nanh")) return "hands_on_hips";
  if (s.includes("chi tay") || s.includes("point")) return "point";
  if (s.includes("thoi bong")) return "blow_balloon";
  if (s.includes("ngam mat")) return "dunk_face";
  if (s.includes("tap boi") || s.includes("boi")) return "swim_practice";
  if (s.includes("dien thoai") || s.includes("goi dien") || s.includes("nhan tin")) return "phone";
  if (s.includes("doc sach") || s.includes("xem bai") || s.includes("doc")) return "read";
  if (s.includes("quet") || s.includes("lau nha")) return "sweep";
  if (s.includes("vo tay")) return "clap";
  if (s.includes("be ") || s.includes("om ")) return "carry";
  if (s.includes("nem do") || s.includes("nem")) return "throw";
  if (s.includes("ngoi")) return "sit";
  if (s.includes("di lai") || s.includes("di dao")) return "walk_around";
  if (s.includes("di toi") || s.includes("buoc toi")) return "walk_in";
  if (s.includes("di vao") || s.includes("xong vao")) return "enter";
  if (s.includes("di bo")) return "walk";
  if (s.includes("chay toi") || s.includes("lao toi") || s.includes("chay")) return "run";
  if (s.includes("nga")) return "fall";
  if (s.includes("bop co") || s.includes("ban")) return "shoot";
  if (s.includes("het len") || s.includes("het")) return "shout";
  if (s.includes("thuc tinh") || s.includes("phong toi") || s.includes("vung kiem") || s.includes("lao len") || s.includes("jump_lunge")) return "jump_lunge";
  if (s.includes("tho tay") || s.includes("nam chat") || s.includes("mac ket") || s.includes("reach_trap")) return "reach_trap";
  if (s.includes("buong tay") || s.includes("mo ban tay") || s.includes("tha ra") || s.includes("let_go")) return "let_go";
  if (s.includes("cam vot") || s.includes("rinh") || s.includes("hold_net")) return "hold_net";
  if (s.includes("dau tren canh") || s.includes("treo cay")) return "sit";
  if (s.includes("rut tien") || s.includes("cam tien") || s.includes("khoe tien") || s.includes("moc tui") || s.includes("dua tien") || s.includes("show_cash")) return "show_cash";
  if (s.includes("chay may") || s.includes("may chay bo") || s.includes("treadmill") || s.includes("run_treadmill")) return "run_treadmill";
  if (s.includes("kiet suc") || s.includes("tho doc") || s.includes("met la") || s.includes("exhausted")) return "exhausted";
  if (s.includes("an mung") || s.includes("nhay cang") || s.includes("reo ho") || s.includes("celebrate")) return "celebrate";
  if (s.includes("nhun vai") || s.includes("xoe tay") || s.includes("shrug")) return "shrug";
  if (s.includes("cuoi")) return "laugh";
  if (s.includes("khoc")) return "cry";
  if (s.includes("dam") || s.includes("danh")) return "fight";
  if (s.includes("dung")) return "idle";
  return s.replace(/[^a-z0-9]+/g, "_");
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

export function estimateDuration(text, type) {
  if (type === "chapter") return 2.4;
  if (type === "ending") return 4.6;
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
  let pendingCounter = null;
  let pendingTagUpdate = null;
  let inMilestones = false;
  let socialMode = "";
  let modelMode = null;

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
      counterRaw: pendingCounter !== null ? pendingCounter : "",
      tagUpdate: pendingTagUpdate ? { ...pendingTagUpdate } : null,
      ...beat,
    };
    parsed.beats.push(item);
    pendingActions = [];
    pendingProp = null;
    pendingMilestones = null;
    pendingCounter = null;
    pendingTagUpdate = null;
  };

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const line = raw.trim();

    // Multi-line custom Sculta model block
    if (modelMode) {
      if (!line || /^(CẢNH|PHẦN|KỂ|NGHĨ|CẬN|MỐC|KẾT|\[)/i.test(line)) {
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
      parsed.roles[name] = {
        name,
        roleType: stripNorm(roleType),
        voiceHint: gMatch ? gMatch[1].trim() : "",
        tag,
      };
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

    // Milestones block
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
        pendingMilestones.push({ label: bm[1].trim(), value: bm[2].trim() });
        continue;
      }
    }
    inMilestones = false;

    // Chapter card
    if ((m = line.match(/^PHẦN\s*:\s*(.+)$/i))) {
      curChapter = m[1].trim();
      parsed.chapters.push({ title: curChapter, beatIndex: parsed.beats.length });
      pushBeat({
        type: "chapter",
        speaker: "",
        emotion: "binh_thuong",
        rawText: curChapter,
        text: curChapter,
        spans: [{ text: curChapter, hi: false }],
        impact: false,
      });
      continue;
    }

    // Scene switch
    if ((m = line.match(/^CẢNH\s*:\s*([^|]+)(?:\|\s*(.+))?$/i))) {
      const left = m[1].split(",").map((x) => x.trim()).filter(Boolean);
      const locRaw = left[0] || "lớp học";
      const todRaw = left[1] || "sáng";
      const castList = m[2] ? m[2].split(",").map((x) => x.trim()).filter(Boolean) : [];
      curScene = {
        index: parsed.scenes.length,
        locationRaw: locRaw,
        location: normalizeLocation(locRaw),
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
      pendingActions.push({
        who: m[1].trim(),
        raw: m[2].trim(),
        action: normalizeAction(parts[0]),
        emotion: parts[1] ? normalizeEmotion(parts[1]) : "",
      });
      continue;
    }

    // Close-up 3D prop directive: CẬN: cục tẩy
    if ((m = line.match(/^CẬN\s*:\s*(.+)$/i))) {
      pendingProp = {
        raw: m[1].trim(),
        key: normalizePropKey(m[1]),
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

  if (modelMode) {
    parsed.customModels[modelMode.key] = modelMode.lines.join("\n").trim();
  }

  // Clean trailing blank lines from social posts
  for (const k of Object.keys(parsed.social)) {
    parsed.social[k] = String(parsed.social[k] || "").trim();
  }

  annotateBeats(parsed);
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

function annotateBeats(parsed) {
  let timeMode = "normal";
  let lastScene = -1;
  let heldSeconds = "";
  let inBombSequence = false;
  let curCounterText = "";
  let curCounterNum = 0;
  const isMoneyStory = /\$|do la|trieu do|tien|buoc chan|step/i.test(stripNorm((parsed.title || "") + " " + parsed.beats.map((x) => x.text || "").join(" ")));

  for (const b of parsed.beats) {
    const low = stripNorm(b.text);
    const prevMode = timeMode;
    b.sfx = [];
    b.choreo = "";
    b.cameraHint = "medium";
    b.breathHud = "";
    b.shockwave = false;
    b.rewindEffect = false;
    b.flashWhite = false;
    b.bombClock = "";
    b.scoreBadge = "";
    b.timeTransition = "";

    if (b.type === "chapter") {
      timeMode = "normal";
      inBombSequence = false;
      b.timeMode = "normal";
      b.sfx.push("chapter_hit");
      continue;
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

    // Choreographies & dramatic SFX
    if (low.includes("nem cuc tay")) {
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
    } else if (b.actions.some((a) => a.action === "fall") || low.includes("cuoi o len")) {
      b.choreo = "cafeteria_fall";
      b.cameraHint = "action";
      if (b.actions.some((a) => a.action === "fall")) b.sfx.push("fall_crash");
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

    // Generic semantic beat inference for ANY script (works with any character names & locations!)
    inferGenericBeat(b, parsed);
  }
}

function inferGenericBeat(b, parsed) {
  const low = stripNorm(b.text);
  const cast = b.cast && b.cast.length ? b.cast : Object.keys(parsed.roles || {});
  const act0 = b.actions && b.actions[0];

  // Active actor
  let actor = "";
  if (b.type === "dialogue" || b.type === "thought") actor = b.speaker;
  else if (act0 && act0.who) actor = act0.who;
  else {
    for (const cName of cast) {
      if (low.includes(stripNorm(cName))) { actor = cName; break; }
    }
  }
  if (!actor && cast.length) actor = cast[0];

  // Target actor (other cast member for facing / confrontation)
  let target = "";
  for (const cName of cast) {
    if (cName !== actor && low.includes(stripNorm(cName))) { target = cName; break; }
  }
  if (!target) target = cast.find((x) => x !== actor) || "";

  // Inferred pose from explicit [Tên: ...] tag OR narration keywords OR dialogue
  let pose = (act0 && act0.action) || "";
  if (!pose) {
    if (low.includes("tum co") || low.includes("ep vao tuong") || low.includes("day vao tu")) pose = "grab_collar";
    else if (low.includes("chong nanh") || low.includes("chan ngang")) pose = "hands_on_hips";
    else if (low.includes("chi tay") || low.includes("chi vao")) pose = "point";
    else if (low.includes("thoi bong bay")) pose = "blow_balloon";
    else if (low.includes("ngam mat")) pose = "dunk_face";
    else if (low.includes("tap boi")) pose = "swim_practice";
    else if (low.includes("dien thoai") || low.includes("goi dien") || low.includes("nhan tin")) pose = "phone";
    else if (low.includes("quet") || low.includes("lau nha")) pose = "sweep";
    else if (low.includes("vo tay")) pose = "clap";
    else if (low.includes("chay")) pose = "run";
    else if (low.includes("di bo") || low.includes("di dao") || low.includes("buoc vao") || low.includes("di toi")) pose = "walk";
    else if (low.includes("ngoi")) pose = "sit";
    else if (low.includes("nga")) pose = "fall";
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
    else if (low.includes("danh nhau") || low.includes("dam")) pose = "fight";
    else if (low.includes("doc sach") || low.includes("xem bai")) pose = "read";
    else if (b.type === "dialogue") pose = "talk";
    else pose = "idle";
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
  }

  // Rotate camera framing cleanly across consecutive beats in generic scenes
  if (b.cameraHint === "medium") {
    const cycle = ["wide_establish", "two_shot", "closeup_speaker", "ots_confront"];
    if (pose === "grab_collar") b.cameraHint = "ots_confront";
    else if (pose === "jump_lunge" || pose === "shout") b.cameraHint = "hero_low_dutch";
    else if (b.type === "dialogue" && b.id % 2 === 1) b.cameraHint = "closeup_speaker";
    else b.cameraHint = cycle[b.id % cycle.length];
  }

  b.activeActor = actor;
  b.targetActor = target;
  b.inferredPose = pose;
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
      dur = durationsSec[i] + (b.impact ? 0.55 : b.timeTransition ? 0.45 : 0.25);
    } else {
      dur = estimateDuration(b.text, b.type);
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
  };
}
