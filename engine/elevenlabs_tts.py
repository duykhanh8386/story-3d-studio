# -*- coding: utf-8 -*-
"""Multilingual ElevenLabs & CapCut TTS client for AI Video Studio (zero extra pip deps).

Supports:
- English (EN - Adam & US/UK voices)
- Korean (KO - Chang wook, KKC RADIO, Adam Multilingual, CapCut KO)
- Japanese (JA - Otani, Ishibashi, Adam Multilingual, CapCut JA)
- Vietnamese (VI - CapCut native fast voices + Adam Multilingual)
- Chinese (ZH - ElevenLabs Mandarin)

Uses:
1. Optional direct ElevenLabs REST API when ELEVENLABS_API_KEY env var is set (for 11labs voices).
2. Built-in zero-API-key CapCut/11Labs signed protocol using pure-Python RSA-2048 PKCS#1 v1.5.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import random
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import wave

HERE = os.path.dirname(os.path.abspath(__file__))
CATALOG_PATH = os.path.join(HERE, "voice_catalog.json")

CAPCUT_API_ORIGIN = "https://editor-api-sg.capcutapi.com"
CAPCUT_APP_VERSION = "8.7.0"
CAPCUT_APP_ID = "359289"
CAPCUT_RSA_E = 65537
CAPCUT_RSA_N = int(
    "0x993777e0bc386fb22e95d49787fcd808c95af884dd186e53796cfa69df8ec927"
    "78afe22b638e40a2aad8531850d9d97eef3fa2eebff9bc46bcaebdfd0587c1f0"
    "018c40b99903c1e6829581b2aae7fd5e9d69400b90a9e42dbef4167df60898a0"
    "22e197018ab151d1ae237e34682fb4bf912cde9b89b07cb37f4d7f01e944e027"
    "5ce9b66142b01224b061f11dc1413a180a59835520d4424dbca3cb25fe0b8067"
    "89f7d37563fba4a2bf51dac8f09d57a9295559cc0401b8fae9946f01a69f5df6"
    "3777e0a732daac51775f25a64b5ce10ff274ee233facff060cef48b241cd1ddd"
    "a986b3b41ba2b3adc1409d30478d5bfe8420447f337f9e8dc5340f40b82dfa9b",
    16,
)

BABI_PARAM = {
    "feature_entrance": "editor",
    "feature_entrance_detail": "editor-feature-text_to_speech",
    "feature_key": "text_to_speech",
    "scenario": "video_editor",
}

XML_LANG_MAP = {
    "en": "en-US",
    "ko": "ko-KR",
    "ja": "ja-JP",
    "vi": "vi-VN",
    "zh": "zh-CN",
}

SUPPORTED_LANGS = tuple(XML_LANG_MAP.keys())
DEFAULT_ADAM_ID = "elevenlabs:adam:pNInz6obpgDQGcFmaJgB"

FEMALE_HINTS = {
    "đoan trang", "ngọc huyền", "trúc ly", "ngọc linh", "quỳnh anh", "mai anh",
    "ngọc trân", "thùy dung", "thục đoan", "mỹ duyên", "kim thanh", "nữ", "auto:nu",
    "mẹ", "bà", "cô", "chị", "em gái", "vợ", "con gái", "bạn nữ", "cô giáo", "nữ chính",
    "tiểu thư", "hoàng hậu", "công chúa", "dì ghẻ", "tấm", "cám", "bảo mẫu", "cô tám",
    "lan", "hà", "linh", "hoa", "trang", "vy", "my", "nhi", "yến", "thảo", "anh thư",
}

_CATALOG = None
_LAST_CREATE_AT = 0.0
_DEVICE = None
_BURST_COUNT = 0

RATE_LIMIT_BACKOFFS = (15, 25, 40, 60)
TRANSIENT_BACKOFFS = (3, 6, 12)
MIN_CREATE_INTERVAL = 1.6
PROACTIVE_EVERY = 45
PROACTIVE_SLEEP = 14.0
CHUNK_CHAR_LIMIT = 380


def load_catalog() -> dict:
    global _CATALOG
    if _CATALOG is None:
        with open(CATALOG_PATH, encoding="utf-8") as f:
            _CATALOG = json.load(f)
    return _CATALOG


def list_voices(language: str | None = None) -> list[dict]:
    vs = load_catalog().get("voices", [])
    if language and language.lower() in XML_LANG_MAP:
        code = language.lower()
        return [v for v in vs if v.get("language") == code]
    return list(vs)


def is_cloud_voice(voice_id: str | None) -> bool:
    s = str(voice_id or "").strip().lower()
    return s.startswith(("elevenlabs:", "capcut:", "auto_11labs:", "11labs:"))


def is_auto_preset(voice_id: str | None) -> bool:
    return str(voice_id or "").strip().lower().startswith("auto_11labs:")


def parse_preset_lang(voice_id: str | None) -> str:
    s = str(voice_id or "").strip().lower()
    if s.startswith("auto_11labs:"):
        code = s.split(":", 1)[1][:2]
        if code in XML_LANG_MAP:
            return code
    return ""


def get_default_voice(lang: str = "en") -> dict:
    code = (lang or "en").lower()[:2]
    if code not in XML_LANG_MAP:
        code = "en"
    vs = list_voices(code)
    for v in vs:
        if v.get("recommended"):
            return v
    return vs[0] if vs else load_catalog()["voices"][0]


def resolve_voice(voice_id: str | None, lang: str = "") -> dict:
    raw = str(voice_id or "").strip()
    if is_auto_preset(raw):
        return get_default_voice(parse_preset_lang(raw) or lang or "en")
    vs = list_voices()
    for v in vs:
        if v["id"] == raw:
            return v
    # Match bare ElevenLabs/CapCut providerVoiceId (optionally filtered by lang)
    if lang and lang.lower() in XML_LANG_MAP:
        for v in vs:
            if v["language"] == lang.lower() and v["providerVoiceId"] == raw:
                return v
    for v in vs:
        if v["providerVoiceId"] == raw:
            return v
    # Allow arbitrary elevenlabs:<lang>:<providerVoiceId>
    parts = raw.split(":")
    if len(parts) == 3 and parts[0].lower() in ("elevenlabs", "11labs", "capcut"):
        plat = "sami" if parts[0].lower() == "capcut" else "11labs"
        vlang = parts[1].lower() if parts[1].lower() in XML_LANG_MAP else (lang or "en")
        return {
            "id": raw,
            "name": raw,
            "providerVoiceId": parts[2],
            "resourceId": "7369525170723099153" if plat == "11labs" else "7162552198434292225",
            "platform": plat,
            "language": vlang,
            "gender": "unknown",
            "recommended": False,
        }
    return get_default_voice(lang or "en")


def has_cjk(text: str) -> bool:
    return bool(re.search(r"[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]", str(text or "")))


def detect_lang(voice_id: str = "", text: str = "", explicit_lang: str = "") -> str:
    ex = str(explicit_lang or "").strip().lower()[:2]
    if ex in XML_LANG_MAP:
        return ex
    vid = str(voice_id or "").strip().lower()
    if vid.startswith("auto_11labs:"):
        code = vid.split(":", 1)[1][:2]
        if code in XML_LANG_MAP:
            return code
    parts = vid.split(":")
    if len(parts) == 3 and parts[0] in ("elevenlabs", "capcut", "11labs"):
        if parts[1] == "adam":
            return "en"
        if parts[1] in XML_LANG_MAP:
            return parts[1]
    s = str(text or "")
    hangul = len(re.findall(r"[\uac00-\ud7af]", s))
    kana = len(re.findall(r"[\u3040-\u30ff]", s))
    han = len(re.findall(r"[\u4e00-\u9fff]", s))
    if hangul >= 3:
        return "ko"
    if kana >= 2:
        return "ja"
    if han >= 4 and hangul == 0 and kana == 0:
        return "zh"
    vi_diac = len(re.findall(r"[ăâđêôơưĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]", s))
    if vi_diac >= 3:
        return "vi"
    letters = len(re.findall(r"[A-Za-z]", s))
    if letters >= 12 and vi_diac == 0:
        return "en"
    return "vi"


def clean_text_for_lang(text: str, lang: str = "en") -> str:
    t = str(text or "").replace("\r", " ").replace("\n", " ")
    t = re.sub(r'[\[\]{}<>#|_~^@*"]', " ", t)
    t = t.replace("→", ", ").replace("⇒", ", ").replace("…", ", ").replace("...", ", ")
    t = t.replace("–", ", ").replace("—", ", ")
    if lang == "en":
        t = t.replace("&", " and ")
    t = re.sub(r"\s*,\s*,+", ", ", t)
    t = re.sub(r"\s+", " ", t).strip(" ,")
    return t


def _is_female_hint(name_or_voice: str) -> bool:
    s = str(name_or_voice or "").strip().lower()
    if not s:
        return False
    if s in FEMALE_HINTS:
        return True
    return any(h in s for h in FEMALE_HINTS if len(h) >= 3)


def assign_cast_voices(speakers: list[tuple[str, bool]], voice_spec: str = "", lang: str = "") -> dict[str, dict]:
    """Assign distinct gender-matched ElevenLabs/CapCut voices to a cast.

    speakers: list of (speaker_key, is_narrator)
    """
    target_lang = (
        parse_preset_lang(voice_spec)
        or (lang.lower()[:2] if lang and lang.lower()[:2] in XML_LANG_MAP else "")
        or (resolve_voice(voice_spec)["language"] if is_cloud_voice(voice_spec) else "en")
    )
    pool = list_voices(target_lang)
    males = [v for v in pool if v.get("gender") == "male"] or pool
    females = [v for v in pool if v.get("gender") == "female"] or pool

    # Move recommended voices to the front
    males = sorted(males, key=lambda v: (0 if v.get("recommended") else 1))
    females = sorted(females, key=lambda v: (0 if v.get("recommended") else 1))

    result: dict[str, dict] = {}
    used_ids: set[str] = set()
    mi = fi = 0

    explicit_voice = None
    if is_cloud_voice(voice_spec) and not is_auto_preset(voice_spec):
        explicit_voice = resolve_voice(voice_spec, target_lang)

    def pick(female: bool) -> dict:
        nonlocal mi, fi
        arr = females if female else males
        for _ in range(len(arr)):
            idx = fi if female else mi
            cand = arr[idx % len(arr)]
            if female:
                fi += 1
            else:
                mi += 1
            if cand["id"] not in used_ids:
                used_ids.add(cand["id"])
                return cand
        cand = arr[(fi if female else mi) % len(arr)]
        if female:
            fi += 1
        else:
            mi += 1
        return cand

    for key, is_narr in speakers:
        if key in result:
            continue
        if is_cloud_voice(key) and not is_auto_preset(key):
            v = resolve_voice(key, target_lang)
            result[key] = v
            used_ids.add(v["id"])
            continue
        if is_narr and explicit_voice is not None:
            result[key] = explicit_voice
            used_ids.add(explicit_voice["id"])
            continue
        if len(speakers) == 1 and explicit_voice is not None:
            result[key] = explicit_voice
            used_ids.add(explicit_voice["id"])
            continue
        result[key] = pick(_is_female_hint(key))
    return result


# -------------------- Pure-Python CapCut/11Labs Signing --------------------
def _md5_hex(s: str) -> str:
    return hashlib.md5(s.encode("utf-8")).hexdigest()


def _create_device(platform: str = "windows") -> dict:
    def make_id() -> str:
        return "7" + "".join(str(random.randint(0, 9)) for _ in range(18))

    return {
        "deviceId": make_id(),
        "installId": make_id(),
        "platform": "mac" if platform == "mac" else "windows",
    }


def _get_device(rotate: bool = False) -> dict:
    global _DEVICE
    if _DEVICE is None or rotate:
        _DEVICE = _create_device("windows")
    return _DEVICE


def rsa_pkcs1_v15_encrypt_b64(plaintext: str) -> str:
    msg = plaintext.encode("utf-8")
    k = 256  # 2048-bit key
    ps_len = k - len(msg) - 3
    if ps_len < 8:
        raise ValueError("Plaintext too long for RSA-2048 PKCS#1 v1.5")
    ps = bytearray()
    while len(ps) < ps_len:
        chunk = os.urandom(ps_len - len(ps) + 16)
        for b in chunk:
            if b != 0:
                ps.append(b)
                if len(ps) == ps_len:
                    break
    em = b"\x00\x02" + bytes(ps) + b"\x00" + msg
    c = pow(int.from_bytes(em, "big"), CAPCUT_RSA_E, CAPCUT_RSA_N)
    return base64.b64encode(c.to_bytes(k, "big")).decode("ascii")


def _escape_ssml(raw: str) -> str:
    t = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", str(raw or ""))
    return (
        t.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&apos;")
    )


def _sign_path(api_path: str, device_time: str, device_id: str) -> str:
    return _md5_hex(f"9e2c|{api_path[-7:]}|3|{CAPCUT_APP_VERSION}|{device_time}|{device_id}|11ac")


def _build_signed_request(api_path: str, body_obj: dict, dev: dict, include_region: bool) -> tuple[str, bytes, dict]:
    body_str = json.dumps(body_obj, ensure_ascii=False, separators=(",", ":"))
    is_mac = dev["platform"] == "mac"
    params = {
        "app_name": "CapCut",
        "device_type": "MacBookPro17,1" if is_mac else "Windows",
        "os_version": "15.7.4" if is_mac else "10.0.22631",
        "channel": "capcutpc_google",
        "version_name": CAPCUT_APP_VERSION,
        "device_brand": "MacBookPro17,1" if is_mac else "Windows",
        "device_id": dev["deviceId"],
        "iid": dev["installId"],
        "version_code": CAPCUT_APP_VERSION,
        "device_platform": dev["platform"],
        "aid": CAPCUT_APP_ID,
    }
    if include_region:
        params["region"] = "VN"
        params["babi_param"] = json.dumps(BABI_PARAM, separators=(",", ":"))
    device_time = str(int(time.time()))
    trace = f"00-{uuid.uuid4().hex}-{uuid.uuid4().hex[:16]}-01"
    headers = {
        "content-type": "application/json",
        "appvr": CAPCUT_APP_VERSION,
        "ch": "capcutpc_google",
        "device-time": device_time,
        "lan": "vi-VN",
        "loc": "VN",
        "pf": "3",
        "sign-ver": "1",
        "tdid": dev["deviceId"],
        "x-ss-stub": _md5_hex(body_str),
        "x-ss-dp": CAPCUT_APP_ID,
        "x-khronos": device_time,
        "user-agent": "Cronet/TTNetVersion:1d7cc3b1 2025-07-16 QuicVersion:52c2b40d 2025-04-03",
        "store-country-code": "vn",
        "store-country-code-src": "did",
        "is-dispatch-us-ttp": "0",
        "is-app-region-us-ttp": "0",
        "app-sdk-version": CAPCUT_APP_VERSION,
        "appid": CAPCUT_APP_ID,
        "sign": _sign_path(api_path, device_time, dev["deviceId"]),
        "x-tt-trace-id": trace,
    }
    url = f"{CAPCUT_API_ORIGIN}{api_path}?{urllib.parse.urlencode(params)}"
    return url, body_str.encode("utf-8"), headers


def _http_json(url: str, data: bytes, headers: dict, timeout: int = 30) -> tuple[int, dict]:
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"errmsg": raw[:300]}


def _find_audio_url(node) -> str | None:
    if isinstance(node, dict):
        for k, v in node.items():
            if isinstance(v, str) and re.match(r"^(audio_url|audio_url_v2|download_url|voice_url|speech_url)$", k):
                return v
        for v in node.values():
            if isinstance(v, str) and v[:1] in ("{", "["):
                try:
                    hit = _find_audio_url(json.loads(v))
                    if hit:
                        return hit
                except Exception:
                    pass
            else:
                hit = _find_audio_url(v)
                if hit:
                    return hit
    elif isinstance(node, list):
        for item in node:
            hit = _find_audio_url(item)
            if hit:
                return hit
    return None


def _split_chunks(text: str, limit: int = CHUNK_CHAR_LIMIT) -> list[str]:
    clean = re.sub(r"\s+", " ", str(text or "").replace("\r", " ")).strip()
    if not clean:
        return []
    if len(clean) <= limit:
        return [clean]
    parts = re.findall(r"[^.!?。！？\n]+[.!?。！？]*", clean) or [clean]
    chunks, buf = [], ""
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if len(p) > limit:
            if buf:
                chunks.append(buf)
                buf = ""
            subs = re.findall(r"[^,、，;；]+[,、，;；]*", p) or [p]
            sbuf = ""
            for sp in subs:
                sp = sp.strip()
                if not sp:
                    continue
                if len(sp) > limit:
                    if sbuf:
                        chunks.append(sbuf)
                        sbuf = ""
                    for i in range(0, len(sp), limit):
                        chunks.append(sp[i : i + limit].strip())
                elif sbuf and len(sbuf) + 1 + len(sp) > limit:
                    chunks.append(sbuf)
                    sbuf = sp
                else:
                    sbuf = f"{sbuf} {sp}".strip()
            if sbuf:
                chunks.append(sbuf)
        elif buf and len(buf) + 1 + len(p) > limit:
            chunks.append(buf)
            buf = p
        else:
            buf = f"{buf} {p}".strip()
    if buf:
        chunks.append(buf)
    return chunks


def _synth_direct_elevenlabs(text: str, voice: dict, api_key: str) -> bytes | None:
    if voice.get("platform") != "11labs" or not api_key:
        return None
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice['providerVoiceId']}"
    payload = json.dumps({
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.45, "similarity_boost": 0.78},
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "content-type": "application/json",
            "accept": "audio/mpeg",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            if resp.status == 200:
                return resp.read()
    except Exception as e:
        print(f"  [TTS] Direct ElevenLabs fallback ({e})", flush=True)
    return None


def _is_rate_limit(status: int, ret: str, msg: str) -> bool:
    if status == 429 or str(ret) in ("40200011", "429", "10008"):
        return True
    return bool(re.search(r"shark\s*block|rate\s*limit|too\s*many|frequency|throttl|busy|overload", msg, re.I))


def _synth_capcut_chunk(text: str, voice: dict, rate: float = 1.0) -> bytes:
    global _LAST_CREATE_AT, _BURST_COUNT
    xml_lang = XML_LANG_MAP.get(voice.get("language", "en"), "en-US")
    rate_val = float(rate or 1.0)
    rate_str = f"{int(rate_val)}.0" if rate_val.is_integer() else str(round(rate_val, 2))
    platform = voice.get("platform") or "11labs"
    req_key = f"{platform}_text_to_speech"

    max_attempts = len(RATE_LIMIT_BACKOFFS) + 1
    last_err = ""
    for attempt in range(max_attempts):
        # Pace requests politely to reduce shark-block risk
        gap = time.time() - _LAST_CREATE_AT
        if gap < MIN_CREATE_INTERVAL:
            time.sleep(MIN_CREATE_INTERVAL - gap)
        if _BURST_COUNT >= PROACTIVE_EVERY:
            print(f"  [TTS] Nghỉ ngắn {PROACTIVE_SLEEP:.0f}s sau {PROACTIVE_EVERY} câu...", flush=True)
            time.sleep(PROACTIVE_SLEEP)
            _BURST_COUNT = 0

        dev = _get_device(rotate=(attempt > 0))
        ssml = (
            f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{xml_lang}">'
            f'<voice name="{voice["providerVoiceId"]}" mock_tone_info="" platform="{platform}" '
            f'resource_id="{voice["resourceId"]}" emotion="" emotion_scale="0" style="" role="" '
            f'moyin_emotion="" is_clone_tone="false" need_subtitle_timestamp="false">'
            f'<prosody rate="{rate_str}">{_escape_ssml(text)}</prosody></voice></speak>'
        )
        extra_info = json.dumps({"benefit_info": {}}, separators=(",", ":"))
        sig_plain = (
            f"appid:{CAPCUT_APP_ID}&did:{dev['deviceId']}&creditDisable:false"
            f"&ssml:{_md5_hex(ssml)}&extraInfo:{extra_info}"
        )
        payload = {
            "audio_format": "mp3",
            "babi_param": json.dumps(BABI_PARAM, separators=(",", ":")),
            "credit_disable": False,
            "extra_info": extra_info,
            "need_merge_voice": False,
            "need_subtitle_timestamp": False,
            "scene": "text_to_speech",
            "ssml": ssml,
            "sign": rsa_pkcs1_v15_encrypt_b64(sig_plain),
        }
        bind_id = str(uuid.uuid4())
        body_obj = {
            "bind_id": bind_id,
            "can_queue": True,
            "enter_from": "text_to_speech",
            "tasks": [{
                "context": str(uuid.uuid4()),
                "payload": json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
                "req_key": req_key,
                "task_version": "v3",
            }],
        }
        _LAST_CREATE_AT = time.time()
        _BURST_COUNT += 1
        try:
            url, data, headers = _build_signed_request("/lv/v1/common_task/new", body_obj, dev, True)
            status, d = _http_json(url, data, headers, timeout=30)
        except Exception as e:
            last_err = str(e)
            if attempt < len(TRANSIENT_BACKOFFS):
                time.sleep(TRANSIENT_BACKOFFS[attempt])
                continue
            raise RuntimeError(f"Lỗi kết nối TTS: {last_err}")

        ret = str(d.get("ret", ""))
        msg = str(d.get("errmsg") or d.get("message") or "")
        if status != 200 or (ret and ret not in ("0", "200")):
            last_err = f"HTTP {status} ret={ret} {msg}"
            if _is_rate_limit(status, ret, msg) and attempt < len(RATE_LIMIT_BACKOFFS):
                wait = RATE_LIMIT_BACKOFFS[attempt]
                print(f"  [TTS] Giới hạn tốc độ ({ret or status}), nghỉ {wait}s rồi thử lại...", flush=True)
                time.sleep(wait)
                continue
            if status in (500, 502, 503, 504) and attempt < len(TRANSIENT_BACKOFFS):
                time.sleep(TRANSIENT_BACKOFFS[attempt])
                continue
            raise RuntimeError(f"Không tạo được tác vụ giọng đọc: {last_err}")

        tasks = (d.get("data") or {}).get("tasks") or []
        if not tasks:
            raise RuntimeError(f"Phản hồi TTS thiếu task: {str(d)[:240]}")
        t0 = tasks[0]
        task_id, token = t0.get("id"), t0.get("token")
        if not task_id or not token:
            direct = _find_audio_url(t0)
            if direct:
                return _download_bytes(direct)
            raise RuntimeError(f"Thiếu task id/token từ máy chủ TTS: {str(t0)[:200]}")

        # Poll task completion
        deadline = time.time() + 120
        while time.time() < deadline:
            time.sleep(1.0)
            q_body = {
                "tasks": [{
                    "bind_id": "",
                    "id": task_id,
                    "req_key": req_key,
                    "task_version": "v3",
                    "token": token,
                }]
            }
            q_url, q_data, q_headers = _build_signed_request("/lv/v1/common_task/query", q_body, dev, False)
            qs, qd = _http_json(q_url, q_data, q_headers, timeout=30)
            if qs == 429 or qs >= 500:
                time.sleep(2.0)
                continue
            q_tasks = (qd.get("data") or {}).get("tasks") or []
            if not q_tasks:
                continue
            qt = q_tasks[0]
            q_status = str(qt.get("status", "")).lower()
            audio_url = _find_audio_url(qt)
            if audio_url:
                return _download_bytes(audio_url)
            if q_status in ("failed", "error", "3", "fail"):
                err_msg = str(qt.get("errmsg") or qt.get("message") or qt.get("payload") or "task failed")[:220]
                if _is_rate_limit(0, "", err_msg) and attempt < len(RATE_LIMIT_BACKOFFS):
                    time.sleep(RATE_LIMIT_BACKOFFS[attempt])
                    break
                raise RuntimeError(f"Tác vụ TTS thất bại: {err_msg}")
        else:
            last_err = "Hết thời gian chờ giọng đọc (120s)"
    raise RuntimeError(last_err or "Không tạo được giọng đọc")


def _download_bytes(url: str) -> bytes:
    last_err = None
    backoffs = (1.5, 3.0, 5.0)
    for attempt in range(len(backoffs) + 1):
        try:
            req = urllib.request.Request(url, headers={"user-agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=45) as resp:
                return resp.read()
        except Exception as exc:
            last_err = exc
            if attempt < len(backoffs):
                time.sleep(backoffs[attempt])
                continue
    raise last_err or RuntimeError("Tải audio TTS thất bại")


def synthesize_mp3_bytes(text: str, voice_id: str, rate: float = 1.0, lang: str = "") -> tuple[bytes, dict]:
    voice = resolve_voice(voice_id, lang)
    clean = clean_text_for_lang(text, voice["language"])
    if not clean:
        raise ValueError("Nội dung lời đọc trống.")
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    chunks = _split_chunks(clean)
    mp3_parts = []
    for ch in chunks:
        data = _synth_direct_elevenlabs(ch, voice, api_key) if api_key else None
        if not data:
            data = _synth_capcut_chunk(ch, voice, rate=rate)
        mp3_parts.append(data)
    return b"".join(mp3_parts), voice


def synthesize_to_wav(
    text: str,
    voice_id: str,
    out_wav: str,
    rate: float = 1.0,
    lang: str = "",
    ffmpeg: str = "ffmpeg",
    cache_dir: str = "",
) -> dict:
    """Synthesize text into a 44.1 kHz 16-bit mono PCM WAV file."""
    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    voice = resolve_voice(voice_id, lang)
    clean = clean_text_for_lang(text, voice["language"]) or "..."

    if os.environ.get("FAKE_TTS"):
        sr = 44100
        dur = max(0.9, len(clean) / (13.0 if has_cjk(clean) else 15.0))
        import math
        n = int(sr * dur)
        samples = bytearray()
        for i in range(n):
            t = i / sr
            v = int(math.sin(2 * math.pi * 190 * t) * 4500 * (0.4 + 0.6 * abs(math.sin(t * 9))))
            samples += v.to_bytes(2, "little", signed=True)
        with wave.open(out_wav, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(sr)
            w.writeframes(bytes(samples))
        return voice

    if cache_dir:
        os.makedirs(cache_dir, exist_ok=True)
        ck = hashlib.sha256(f"{voice['id']}|{rate:.2f}|{clean}".encode("utf-8")).hexdigest()[:24]
        cached_mp3 = os.path.join(cache_dir, ck + ".mp3")
    else:
        cached_mp3 = ""

    if cached_mp3 and os.path.isfile(cached_mp3) and os.path.getsize(cached_mp3) > 500:
        mp3_path = cached_mp3
        tmp_mp3 = ""
    else:
        mp3_bytes, voice = synthesize_mp3_bytes(clean, voice["id"], rate=rate, lang=voice["language"])
        if cached_mp3:
            mp3_path = cached_mp3
            tmp_mp3 = ""
            with open(mp3_path, "wb") as f:
                f.write(mp3_bytes)
        else:
            fd, tmp_mp3 = tempfile.mkstemp(suffix=".mp3")
            os.close(fd)
            mp3_path = tmp_mp3
            with open(mp3_path, "wb") as f:
                f.write(mp3_bytes)

    try:
        subprocess.run(
            [ffmpeg, "-v", "error", "-y", "-i", mp3_path, "-ac", "1", "-ar", "44100", "-sample_fmt", "s16", out_wav],
            check=True,
        )
    finally:
        if tmp_mp3 and os.path.exists(tmp_mp3):
            try:
                os.remove(tmp_mp3)
            except OSError:
                pass
    return voice


if __name__ == "__main__":
    import sys

    if len(sys.argv) >= 4:
        v = synthesize_to_wav(sys.argv[1], sys.argv[2], sys.argv[3])
        print("OK", v["id"], v["name"], os.path.getsize(sys.argv[3]), "bytes")
    else:
        print("Usage: python engine/elevenlabs_tts.py <text> <voice_id> <out.wav>")
