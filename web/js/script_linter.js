// Script Hook & Pacing Linter + Auto-Polisher (v4.0.0)
// Inspired by youtube-machine voice_lint.mjs (30s opening hook rules, TTS breath limits, emotional rhythm).

const GREETING_RE = /\b(xin chao|chao cac ban|chao mung|hello everyone|hello guys|hi everyone|hom nay minh se|trong video nay|dau tien hay)\b/i;
const HOOK_CURIOSITY_RE = /(\?|\bnếu\b|\btại sao\b|\bvì sao\b|\bbí mật\b|\bkhông ngờ\b|\bbất ngờ\b|\bsốc\b|\bđột nhiên\b|\bđiều gì\b|\bkhông thể\b|\btưởng chừng\b|\bif\b|\bsecret\b|\bsuddenly\b|\bshock\b)/i;

function stripVi(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function countWords(s) {
  return String(s || "")
    .replace(/[*_]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function detectEmotionForDialogue(text) {
  const raw = String(text || "");
  const plain = stripVi(raw);
  if (/(ha ha|haha|hihi|buon cuoi|cuoi lon|cuoi pha)/.test(plain)) return "haha";
  if (/(khong the nao|troi oi|soc|dung hinh|gi co|cai quai)/.test(plain) || /!\?|\?!/.test(raw)) return "soc";
  if (/(cuu voi|hoang|chay mau|nguy hiem|chet roi|bom|ban roi)/.test(plain)) return "hoang";
  if (/(dung lai|cam ngay|bien di|cut|tao giet|do khon|het len)/.test(plain) || (raw.includes("!") && /(tao|may|im|cut|ban)/.test(plain))) return "het";
  if (/(khoc|nuoc mat|huhuhu|xin dung|dau qua|khong bo)/.test(plain)) return "khoc";
  if (/(buon|co don|that vong|tiec qua|met moi|het hy vong)/.test(plain)) return "buon";
  if (/(tuc|gian|buc|kho chiu|ghet|lam gi day)/.test(plain)) return "gian";
  if (/(ngac nhien|that a|sao lai|khoan da|o\b|sao co the)/.test(plain)) return "ngac_nhien";
  if (/(ngai|xau ho|do mat|ngung|co gi dau)/.test(plain)) return "ngai";
  if (/(lo lang|so qua|khong on|nguy roi|co van de|het hoi)/.test(plain)) return "lo";
  if (/(khinh|do ga|yeu ot|chuyen nho|tuong sao|do ngoc)/.test(plain)) return "khinh";
  if (/(lanh lung|ke di|khong quan tam|mac ke|im lang)/.test(plain)) return "lanh";
  if (/(cuoi nhech|he he|nham hiem|bep|biet ngay ma)/.test(plain)) return "nua";
  if (/(suy nghi|co le|hay la|chac la|khoan da|hinh nhu)/.test(plain)) return "nghi";
  if (/(vui|tuyet|cam on|dinh qua|hay qua|yeu|thich|hanh phuc|san sang)/.test(plain)) return "cuoi";
  return "";
}

function splitLongNarration(body, maxWords = 26) {
  const clean = String(body || "").trim();
  if (countWords(clean) <= maxWords) return [clean];
  // Prefer splitting on sentence terminators first
  const parts = clean
    .split(/(?<=[.!?…;])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const out = [];
    let buf = "";
    for (const p of parts) {
      if (!buf) buf = p;
      else if (countWords(buf + " " + p) <= maxWords) buf += " " + p;
      else { out.push(buf); buf = p; }
    }
    if (buf) out.push(buf);
    return out.flatMap((seg) => countWords(seg) > maxWords + 4 ? splitByCommaOrMid(seg, maxWords) : [seg]);
  }
  return splitByCommaOrMid(clean, maxWords);
}

function splitByCommaOrMid(text, maxWords = 26) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return [text];
  // Try comma closest to midpoint
  const commas = [];
  for (let i = 0; i < words.length; i++) {
    if (words[i].endsWith(",") || words[i].endsWith(":")) commas.push(i + 1);
  }
  const mid = Math.floor(words.length / 2);
  let cut = mid;
  if (commas.length) {
    commas.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    if (commas[0] >= 6 && commas[0] <= words.length - 5) cut = commas[0];
  }
  const left = words.slice(0, cut).join(" ").trim();
  const right = words.slice(cut).join(" ").trim();
  const out = [];
  if (left) out.push(...(countWords(left) > maxWords + 4 ? splitByCommaOrMid(left, maxWords) : [left]));
  if (right) out.push(...(countWords(right) > maxWords + 4 ? splitByCommaOrMid(right, maxWords) : [right]));
  return out;
}

export function auditScreenplay(rawText, parsed = null, timeline = null) {
  const text = String(rawText || "");
  const lines = text.split(/\r?\n/);
  const issues = [];

  let score = 100;
  let hasCoverText = false;
  let hasGreeting = false;
  let hasCuriosityHook = false;
  let openingWords = 0;
  let longOpeningCount = 0;
  let longTtsCount = 0;
  let curNarrRun = 0;
  let maxNarrationRun = 0;

  // Estimate opening 30s either via timeline events or ~78 spoken words
  const openingTextParts = [];
  if (timeline && Array.isArray(timeline.events) && timeline.events.length) {
    for (const ev of timeline.events) {
      if (ev.t0 > 30) break;
      if (ev.type === "narration" || ev.type === "dialogue" || ev.type === "thought") {
        openingTextParts.push(String(ev.text || ""));
      }
    }
  } else {
    let wAcc = 0;
    for (const raw of lines) {
      const m = raw.trim().match(/^(?:KỂ|KE|NGHĨ|NGHI|[^:\[\]]{1,24})\s*:\s*(.+)$/i);
      if (!m) continue;
      if (/^(TÊN|TEN|NHẠC|NHAC|GIỌNG|GIONG|VAI|PHẦN|PHAN|CẢNH|CANH|CHỮ BÌA|CHU BIA|BÀI|BAI|MỐC|MOC|ĐẾM|DEM|CẤP|CAP|TUỔI|TUOI|SỐ|SO|GÓC|GOC|TĨNH|TINH)/i.test(raw.trim())) continue;
      openingTextParts.push(m[1]);
      wAcc += countWords(m[1]);
      if (wAcc >= 78) break;
    }
  }

  const openingJoined = openingTextParts.join(" ");
  openingWords = countWords(openingJoined);
  hasGreeting = GREETING_RE.test(stripVi(openingJoined));
  hasCuriosityHook = HOOK_CURIOSITY_RE.test(openingJoined);

  for (const part of openingTextParts) {
    const sents = part.split(/[.!?…]+/).map((x) => x.trim()).filter(Boolean);
    for (const s of sents) {
      if (countWords(s) >= 18) longOpeningCount++;
    }
  }

  if (hasGreeting) {
    score -= 16;
    issues.push({
      severity: "err",
      rule: "hook_greeting",
      msg: "30 giây đầu dính câu chào sáo rỗng ('Xin chào/Chào mừng'). Hãy vào thẳng xung đột hoặc nghịch lý!",
      lineHint: "Mở đầu",
    });
  }
  if (longOpeningCount > 0) {
    score -= Math.min(18, longOpeningCount * 6);
    issues.push({
      severity: "warn",
      rule: "hook_long_sentence",
      msg: `Có ${longOpeningCount} câu >= 18 chữ trong 30 giây đầu. Nên ngắt gọn để giữ chân người xem.`,
      lineHint: "00:00 – 00:30",
    });
  }
  if (!hasCuriosityHook) {
    score -= 12;
    issues.push({
      severity: "warn",
      rule: "hook_curiosity",
      msg: "30 giây đầu thiếu câu hỏi tò mò hoặc cú ngoặt ('?', 'nếu', 'bí mật', 'bất ngờ').",
      lineHint: "00:00 – 00:30",
    });
  }

  lines.forEach((raw, idx) => {
    const ln = raw.trim();
    if (!ln) return;
    if (/^(CHỮ BÌA|CHU BIA)\s*:/i.test(ln)) {
      const val = ln.split(":").slice(1).join(":").trim();
      if (val) hasCoverText = true;
      return;
    }
    if (/^(\[|CẢNH:|CANH:|PHẦN:|PHAN:|CẬN:|CAN:|GÓC:|GOC:|TĨNH|TINH|MỐC:|MOC:|\*)/i.test(ln)) {
      if (/^\[/.test(ln) || /^(CẬN|CAN|GÓC|GOC|TĨNH|TINH)/i.test(ln)) curNarrRun = 0;
      return;
    }
    if (/^(TÊN|TEN|NHẠC|NHAC|GIỌNG|GIONG|VAI|BÀI|BAI|BÌNH LUẬN|NGUỒN|NGUON|ĐẾM|DEM|CẤP|CAP|TUỔI|TUOI|SỐ|SO|KẾT|KET)\b/i.test(ln)) {
      return;
    }
    const narrM = ln.match(/^(?:KỂ|KE)\s*:\s*(.+)$/i);
    if (narrM) {
      curNarrRun++;
      if (curNarrRun > maxNarrationRun) maxNarrationRun = curNarrRun;
      const wc = countWords(narrM[1]);
      if (wc > 28) {
        longTtsCount++;
        if (longTtsCount <= 5) {
          issues.push({
            severity: "warn",
            rule: "tts_long_line",
            msg: `Dòng ${idx + 1}: Câu KỂ quá dài (${wc} chữ > 28). Dễ hụt hơi khi đọc TTS.`,
            lineHint: `Dòng ${idx + 1}`,
          });
        }
      }
      return;
    }
    const dlgM = ln.match(/^([^:()\[\]]{1,26})(?:\s*\([^)]*\))?\s*:\s*(.+)$/);
    if (dlgM) {
      curNarrRun = 0;
      const wc = countWords(dlgM[2]);
      if (wc > 28) {
        longTtsCount++;
        if (longTtsCount <= 5) {
          issues.push({
            severity: "warn",
            rule: "tts_long_dlg",
            msg: `Dòng ${idx + 1}: Thoại '${dlgM[1].trim()}' dài ${wc} chữ (> 28). Nên tách câu.`,
            lineHint: `Dòng ${idx + 1}`,
          });
        }
      }
    }
  });

  if (longTtsCount > 0) {
    score -= Math.min(20, longTtsCount * 4);
    if (longTtsCount > 5) {
      issues.push({
        severity: "warn",
        rule: "tts_long_more",
        msg: `…và thêm ${longTtsCount - 5} câu khác vượt quá 28 chữ. Bấm 'Tối Ưu Nhịp AI' để tách tự động.`,
        lineHint: "Toàn bài",
      });
    }
  }
  if (maxNarrationRun >= 5) {
    score -= 12;
    issues.push({
      severity: "warn",
      rule: "pacing_narr_run",
      msg: `Có ${maxNarrationRun} dòng KỂ liên tiếp không có [Hành động] hoặc lời thoại. Nên xen động tác để hình đỡ đứng!`,
      lineHint: "Nhịp dựng",
    });
  }
  if (!hasCoverText) {
    score -= 8;
    issues.push({
      severity: "warn",
      rule: "missing_cover_text",
      msg: "Thiếu dòng CHỮ BÌA: để tạo Thumbnail YouTube tự động.",
      lineHint: "Cuối kịch bản",
    });
  }
  if (issues.length === 0) {
    issues.push({
      severity: "ok",
      rule: "all_good",
      msg: "Hook 30s sắc gọn, nhịp đọc TTS đẹp, đủ CHỮ BÌA. Sẵn sàng render!",
      lineHint: "Đạt chuẩn",
    });
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  return {
    score,
    hookStats: {
      openingWords,
      longOpeningCount,
      hasGreeting,
      hasCuriosityHook,
      longTtsCount,
      maxNarrationRun,
      hasCoverText,
      sceneCount: parsed && parsed.scenes ? parsed.scenes.length : 0,
    },
    issues,
  };
}

export function autoPolishScreenplay(rawText) {
  const lines = String(rawText || "").split(/\r?\n/);
  const out = [];
  const changes = [];
  let title = "";
  let hasCover = false;
  let splitCount = 0;
  let taggedCount = 0;

  for (const raw of lines) {
    const ln = raw.trim();
    if (!ln) { out.push(""); continue; }

    const tM = ln.match(/^(?:TÊN|TEN)\s*:\s*(.+)$/i);
    if (tM) { title = tM[1].trim(); out.push(raw); continue; }
    if (/^(CHỮ BÌA|CHU BIA)\s*:/i.test(ln)) { hasCover = true; out.push(raw); continue; }

    // Split overly long KỂ: lines (> 28 words) cleanly
    const narrM = ln.match(/^((?:KỂ|KE)\s*:\s*)(.+)$/i);
    if (narrM) {
      const body = narrM[2].trim();
      if (countWords(body) > 28) {
        const pieces = splitLongNarration(body, 24);
        if (pieces.length > 1) {
          splitCount += pieces.length - 1;
          pieces.forEach((p) => out.push(`KỂ: ${p}`));
          continue;
        }
      }
      out.push(raw);
      continue;
    }

    // Auto-tag unlabelled emotional dialogue lines from the 15-expression set
    const isMeta = /^(\[|CẢNH:|CANH:|PHẦN:|PHAN:|CẬN:|CAN:|GÓC:|GOC:|TĨNH|TINH|MỐC:|MOC:|NGHĨ|NGHI|TÊN|TEN|NHẠC|NHAC|GIỌNG|GIONG|VAI|BÀI|BAI|BÌNH LUẬN|NGUỒN|NGUON|ĐẾM|DEM|CẤP|CAP|TUỔI|TUOI|SỐ|SO|KẾT|KET|\*)/i.test(ln);
    if (!isMeta) {
      const dlgPlain = ln.match(/^([^:()\[\]]{1,24})\s*:\s*(.+)$/);
      if (dlgPlain && !dlgPlain[1].includes("(")) {
        const spk = dlgPlain[1].trim();
        const body = dlgPlain[2].trim();
        const emo = detectEmotionForDialogue(body);
        if (emo) {
          taggedCount++;
          out.push(`${spk} (${emo}): ${body}`);
          continue;
        }
      }
    }
    out.push(raw);
  }

  if (splitCount > 0) changes.push(`Đã tách gọn ${splitCount} câu KỂ dài (>28 chữ)`);
  if (taggedCount > 0) changes.push(`Đã gắn biểu cảm tự động cho ${taggedCount} câu thoại`);

  if (!hasCover) {
    const words = (title || "Cú Lật Bất Ngờ").split(/\s+/).filter(Boolean);
    const shortTitle = words.slice(0, 6).join(" ");
    out.push("");
    out.push(`CHỮ BÌA: ${shortTitle}`);
    changes.push(`Đã thêm CHỮ BÌA: "${shortTitle}"`);
  }

  return {
    text: out.join("\n"),
    changes: changes.length ? changes : ["Kịch bản đã gọn và đúng chuẩn nhịp!"],
  };
}
