# -*- coding: utf-8 -*-
"""Fast cached multilingual screenplay translator for 3D Story Video Studio.

Translates titles, narration, dialogue, thoughts, milestones, ending cards,
and social posts WITHOUT touching any 3D choreography, scenes, or timing cues.
"""
from __future__ import annotations

import hashlib
import json
import urllib.parse
import urllib.request
from pathlib import Path

DELIM = "<<<S3D_SEP_99>>>"
SUPPORTED_LANGS = {"vi", "en", "ko", "ja", "zh"}


def _norm_lang(lang: str) -> str:
    s = str(lang or "vi").lower().strip()[:2]
    return s if s in SUPPORTED_LANGS else "vi"


def _translate_chunk(text: str, tl: str) -> str:
    if not text.strip():
        return text
    q = urllib.parse.quote(text)
    url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl={tl}&dt=t&q={q}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read().decode("utf-8"))
    if isinstance(data, list) and data and isinstance(data[0], list):
        return "".join(seg[0] for seg in data[0] if isinstance(seg, list) and seg and seg[0])
    return text


def translate_lines(texts: list[str], target_lang: str, cache_dir: Path | None = None) -> list[str]:
    tl = _norm_lang(target_lang)
    if tl == "vi" or not texts:
        return list(texts)

    # Check disk cache first
    key_src = json.dumps({"tl": tl, "texts": texts}, ensure_ascii=False)
    digest = hashlib.sha256(key_src.encode("utf-8")).hexdigest()[:24]
    cache_file = (cache_dir / f"tr_{tl}_{digest}.json") if cache_dir else None
    if cache_file and cache_file.is_file():
        try:
            cached = json.loads(cache_file.read_text(encoding="utf-8"))
            if isinstance(cached, list) and len(cached) == len(texts):
                return cached
        except Exception:
            pass

    results = list(texts)
    # Batch in groups up to ~2200 chars to keep URL short & fast
    batch_indices: list[int] = []
    batch_texts: list[str] = []
    batch_len = 0

    def flush() -> None:
        nonlocal batch_indices, batch_texts, batch_len
        if not batch_texts:
            return
        joined = f"\n{DELIM}\n".join(batch_texts)
        try:
            tr_joined = _translate_chunk(joined, tl)
            parts = [p.strip() for p in tr_joined.split(DELIM)]
            if len(parts) == len(batch_texts):
                for idx, val in zip(batch_indices, parts):
                    results[idx] = val or texts[idx]
            else:
                # Fallback per-line if delimiter got mangled
                for idx, orig in zip(batch_indices, batch_texts):
                    try:
                        results[idx] = _translate_chunk(orig, tl).strip() or orig
                    except Exception:
                        results[idx] = orig
        except Exception:
            for idx, orig in zip(batch_indices, batch_texts):
                results[idx] = orig
        batch_indices = []
        batch_texts = []
        batch_len = 0

    for i, t in enumerate(texts):
        s = str(t or "")
        if not s.strip():
            continue
        if batch_len + len(s) > 2000:
            flush()
        batch_indices.append(i)
        batch_texts.append(s)
        batch_len += len(s) + len(DELIM) + 2
    flush()

    if cache_file:
        try:
            cache_file.parent.mkdir(parents=True, exist_ok=True)
            cache_file.write_text(json.dumps(results, ensure_ascii=False), encoding="utf-8")
        except Exception:
            pass
    return results


def translate_timeline_texts(
    events: list[dict],
    title: str,
    social: dict | None,
    target_lang: str,
    cache_dir: Path | None = None,
) -> dict:
    tl = _norm_lang(target_lang)
    if tl == "vi":
        return {"lang": "vi", "title": title, "events": [], "social": social or {}}

    flat: list[str] = [title or ""]
    ev_slots: list[dict] = []
    for ev in events:
        slot: dict = {"id": ev.get("id")}
        slot["text_idx"] = len(flat)
        flat.append(str(ev.get("text") or ""))

        ms = ev.get("milestones") or []
        slot["ms_pairs"] = []
        for m in ms:
            li = len(flat); flat.append(str(m.get("label") or ""))
            vi = len(flat); flat.append(str(m.get("value") or ""))
            slot["ms_pairs"].append((li, vi))

        ep = ev.get("endingParts") or []
        slot["ep_idxs"] = []
        for p in ep:
            slot["ep_idxs"].append(len(flat))
            flat.append(str(p or ""))
        ev_slots.append(slot)

    soc_keys = ["coverText", "facebook", "tiktok", "youtube", "pinnedComment", "source"]
    soc_idxs: dict[str, int] = {}
    for k in soc_keys:
        val = str((social or {}).get(k) or "")
        if val.strip():
            soc_idxs[k] = len(flat)
            flat.append(val)

    translated = translate_lines(flat, tl, cache_dir=cache_dir)

    out_events = []
    for slot in ev_slots:
        item: dict = {"id": slot["id"], "text": translated[slot["text_idx"]]}
        if slot["ms_pairs"]:
            item["milestones"] = [
                {"label": translated[li], "value": translated[vi]}
                for li, vi in slot["ms_pairs"]
            ]
        if slot["ep_idxs"]:
            item["endingParts"] = [translated[idx] for idx in slot["ep_idxs"]]
        out_events.append(item)

    out_social = dict(social or {})
    for k, idx in soc_idxs.items():
        out_social[k] = translated[idx]

    return {
        "lang": tl,
        "title": translated[0] if translated else title,
        "events": out_events,
        "social": out_social,
    }
