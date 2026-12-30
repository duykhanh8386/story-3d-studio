---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard & 2.5D/3D Stylized Toon Director inside 3D Story
  Video Studio v5.0.0 ("Stickman Shorts 2.5D Master Edition"). Supports BOTH
  TOI Big-Head 2.5D/3D (14 archetypes, 16 expressions, Paper-Cut, Clay 12fps)
  AND Story Shorts 2.5D (ricks_25d: 3.17x head ratio, #FCF2EF skin, #291B24
  tapered ink, 80/20 lit MeshStandardMaterial, upright-depth billboardTilt,
  16 layered archetypes, 7 angled hybrid 2.5D sets + tabletop macro prop inserts,
  measured cubic-bezier camera curves, dissolveCut/whipGlide/actionCut,
  shorts_locked 1-3 word captions @ 70.5% H, real CC OGG BGM/SFX @ -14 LUFS,
  7-gate QA validator, 16-shot Storyboard Contact Sheet, & 9:16 Shorts Cover).
---

# Skill: 2.5D/3D Stylized Toon & Story Shorts Director (`3D Story Video Studio v5.0.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **2.5D/3D** video inside **3D Story Video Studio** (`http://127.0.0.1:8790`).

## 1. Visual & Rendering Modes (Pure-Code)

- `stickman_25d` (`toi_3d`): TOI Big-Head Chibi (`#241B4B` plum-indigo tapered ink, 80/20 lit `MeshStandardMaterial`, upright-depth `billboardTilt`, crimson `💢` anger vein, L001 hand clearance, speaker-tracked DoF).
- `ricks_25d` (**NEW v5.0.0** — Story Shorts 2.5D): `3.17×` head diameters tall, warm porcelain skin `#FCF2EF`, `#291B24` `ow = 0.083 * R` tapered `0.75:1.0:1.6` outline, 80/20 lit `MeshStandardMaterial`, upright-depth `billboardTilt`, Gaussian `#1A1016` contact shadow, half-lidded default eyes + hair-matched brows, rare 2-frame seeded blink (`12–20s`), **strict narrator no-mouth-flap** (`mouthOpen` only on direct character dialogue!).
- `paper_cut_25d`: Tactile die-cut cream paper border (`#F6EEDD`) + brass joint rivets.
- `clay_stopmo_25d`: Strict `12fps` stop-motion quantization + warm sculpted clay sheen.

## 2. Character Systems

- **16 Story Shorts 2.5D Archetypes** (`ricks25d_character.js`): `rock_star_80s`, `chef_toque`, `victorian_banker`, `postal_clerk`, `shipowner_tophat`, `angry_mp_glasses`, `cartographer_vest`, `cartographer_curly`, `flannel_shopkeeper`, `sailor_striped`, `stage_crew_hivis`, `press_reporter`, `judge_wig`, `sheriff_western`, `detective_trench`, plus smart fallbacks.
- **14 TOI Big-Head Archetypes** (`toi3d_character.js`): `nhan vat chinh` (Hero Muscle Ảnh 1), `dau troc, ao hoodie xanh` (Ảnh 2 left), `me` (Mom Cardigan + cradled baby Ảnh 2 right), `em be an banh` (Léo Ảnh 6), `be gai toc hai chum` (Bé Na Ảnh 6), `em be` (Bé Bo Ảnh 2), `cau be ao yem` (Tí Ảnh 6), `chi toc tet` (Chị Mai Ảnh 6), `co giao`, `ao vang toc xoan`, `dau gau`, `ban nu`, `bo`, `trum vest`.

## 3. 7 New Hybrid 2.5D Sets & Tabletop Prop Inserts (`sets25d_kit.js`)

All desks/tables angled `14°–20°` (L004), distinct `context` per set (A2), strictly stateless prop animations (`updateSpill(0)` resets cleanly on scrubbing, A4):
- `phong_ban_do` (`drafting_office`) — 2048×1448 road map (`AGLOE`), banker desk lamp
- `hau_truong` (`backstage`) — vanity mirror bulbs, 1980 tour poster, 70-candy M&M glass bowl (`updateSpill(u)`)
- `buu_dien` (`post_office`) — Bank of Vernal Parcel Post, vintage brass scale, mail cubbies
- `ngan_hang_co` (`western_street`) — brick bank, sky dome, parallax hills, spoked wagon
- `cang_bien` (`harbour`) — dusk skyline, animated ocean waves, faceted steamship with Plimsoll `⊖` mark
- `nghi_vien` (`parliament`) — green gallery seats, angled dispatch bench
- `nha_tu` (`prison`) — mortar brick cell, iron bars, warm wall sconce
- **Tabletop 3D Macro Prop Inserts** (`CẬN:`): `ban_do`, `kinh_lup`, `bat_keo`, `to_bao`, `hop_dong`, `can_buu_pham`, `vach_tau`.

## 4. Camera Curves, Transitions & Locked Captions (`studio3d_engine.js`)

- Measured cubic-bezier curves: `easeGlide25D (0.365,0.05,0.61,0.953)`, `easePan25D (0.405,0.07,0.61,0.956)`, `easeZoom25D (0.30,0.01,0.60,0.93)` + 1D noise sway.
- Transitions: `dissolveCut` (7f), `whipGlide` (6f smear, also auto-used between two sign-heavy sets per L005), `actionCut` on impact beats.
- `shorts_locked` caption style: 1–3 word chunks, 20ms early lead-in, strictly locked at `x = 0.502 W, y = 0.705 H` (`0.69–0.72 H`).

## 5. Real CC Acoustic Audio Mastering (`audio_engine.py`)

- Real CC `.ogg` assets in `engine/assets/audio/`: `bgm/{covert_affair,dark_times}.ogg` (`bi_an`/`dark_twist`), `sfx/{camera_shutter,candy_scatter,glass_clink,glass_crash,howling_wind,ocean_waves,stamp_thud,truck_engine,wood_crack,wood_creak}.ogg`.
- Processing: TTS trim (`top_db=45, pre=40ms, post=60ms, fade=12ms`), BS.1770 K-weighted Voice `-14.0 LUFS`, Welch PSD 3–6 kHz harshness cut (`4240 Hz, Q=0.7`), SFX `-12 dB` below Voice, BGM `18–22 dB` below Voice (ducked `-3.8 dB` under speech + `0.26s` pre-twist mute), master ceiling `-1.0 dBTP` (`0.891`).

## 6. 7-Gate QA, Storyboard Sheet & 9:16 Shorts Viral Cover (`qa_validator_25d.js`)

- Click **🛡 QA 2.5D** or **🎞 Storyboard** in the Stage toolbar to run all 7 gates (`head_safe_zone`, `hand_head_clearance`, `set_context_match`, `set_state_idempotency`, `real_motion_and_card_cap`, `transition_sign_safety`, `locked_caption_band`) and download a 16-shot contact sheet `.jpg`.
- Open **🖼 Thumbnail** → **📱 Shorts Viral Cover (9:16 + Khoanh Đỏ & Mũi Tên)** to generate a `720×1280` cover with crimson top secret pill, 2-line white+gold headline, red curved arrow + dashed circle, and expressive reaction character.

## CLI Push

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style ricks_25d --aspect 16:9 --resolution 1080p --lang vi
```
