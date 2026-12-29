---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard & Big-Head 2.5D/3D Stylized Toon Director (TOI-Style)
  inside 3D Story Video Studio v4.0.0. Turns a 1-sentence idea or full screenplay
  into a true big-head TOI movie with Deep Plum-Indigo (#241B4B) ink linework,
  14 character archetypes (including hero muscle, blue hoodie bald, mom+baby,
  cookie baby, pigtail girl, overalls kid, glasses teacher), 16 continuous
  expressions, 3 pure-code visual styles (TOI 2.5D/3D, Paper-Cut 2.5D, Clay
  Stop-Motion 12fps), 30s hook linting, active-speech -19 dBFS audio + procedural
  SFX, YouTube Thumbnail Studio, Blender 2.5D exporter, and automated visual QA.
---

# Skill: Big-Head 2.5D/3D Stylized Toon Director (TOI-Style — `3D Story Video Studio v4.0.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **Big-Head TOI 2.5D/3D** movie inside **3D Story Video Studio** (`http://127.0.0.1:8790`).

## 1. Visual & Rendering Styles (3 Pure-Code Modes)

- `stickman_25d` (`toi_3d`): Crisp `#241B4B` Deep Plum-Indigo outline (`OUTER_INK = 5.4`), warm room-matched cel shading, `applyFreestyleToonEdges` (`#2a204f`) on 3D room architecture, `BokehPass` speaker-tracked Depth of Field. **NEVER** use pure black `#000000`.
- `paper_cut_25d`: Tactile die-cut cream paper border (`#F6EEDD`) + brass joint rivets at shoulders/elbows (inspired by `roi-giay.js`).
- `clay_stopmo_25d`: Strict `12fps` stop-motion quantization (character redraw + camera interpolation) + warm sculpted clay sheen.
- **Rooms**: 3/4 corner beveled rooms showing 2 intersecting walls, wainscoting, recessed doorway depth, sunlit floor patches, warm floor lamp, framed wall art, and Ảnh 6's Montessori 3-cubby oak storage shelf + floating giraffe/plant shelf.

## 2. Big-Head Chibi Proportions & 14 Archetypes (`toi3d_character.js`)

- **Adults**: `headW ≈ 1.48× torsoW` (`~1:2.45` heads tall: `rx=148, ry=140`; `blue_hoodie_bald`: `rx=152, ry=158`), low-set eyes leaving ~58% upper forehead dome.
- **Toddlers / Babies**: `~1:1.65` heads tall (`charScale=0.68`, `rx=166, ry=148`, pear-cheeked head, compact romper, splayed bare/bootie feet in `sit_floor`).
- **Rule #0 Signature Protagonist Across ALL Scenes**:
  - `VAI: <Tên> = nhan vat chinh, toc vang gai, co bap, ao ba lo xanh`
  - 11-spike golden-blonde hair crown (4 diamond/M-sheens + ear notch), unified closed-Bézier muscular bare arms, sculpted neck/clavicles, royal-blue double-cyan/white-piped tank + soft 3×2 abs, striped navy trousers.
- **14 Archetypes** (`TOI_ARCHETYPE_LABELS`, editable directly via Tab 2 dropdown):
  - `nhan vat chinh` (Hero Muscle Ảnh 1), `dau troc, ao hoodie xanh` (Ảnh 2 left), `me` (Mom Cardigan + composite cradled baby Ảnh 2 right), `em be an banh` (Léo Ảnh 6 double-sprout + green bib + cookie + bare feet), `be gai toc hai chum` (Bé Na Ảnh 6 twin plum pigtails + yellow ties + romper), `em be` (Bé Bo Ảnh 2), `cau be ao yem` (Tí Ảnh 6 big ears + brush hair + orange overalls), `chi toc tet` (Chị Mai Ảnh 6 orange braid + emerald dress), `co giao` (Gold-rimmed glasses with animated sheen + plum blazer), `ao vang toc xoan`, `dau gau`, `ban nu`, `bo`, `trum vest`.

## 3. 16 Continuous Expressions & Phoneme Lip-Sync

- `FACE_STATE_TABLE` + `blendFaceParams`: `binh_thuong`, `cuoi`, `haha`, `nua`, `khinh`, `lanh`, `lo`, `buon`, `khoc`, `gian`, `ngac_nhien`, `soc`, `hoang`, `het`, `ngai`, `nghi`.
- Supports 2D eye gaze (`lookX`, `lookY`, auto-down on phone), asymmetric eyelids (`mo`/`moP`), iris panic shrink (`co`), tears (`le`), sweat drop (`moHoi`), outer eyelash flicks (`isFemale`), cookie crumb, and phoneme `mouthWidth` (`estimatePhonemeMouth`: `o/ô/u/oo → 0.65`, `i/e/ê/a/ai → 1.12`, `m/b/p → closed`).

## 4. Camera Grammar & Smart Occlusion Guard (`studio3d_engine.js`)

- **3.5s max static shot rule** (`_resolveSubShotCamera` auto-cuts every `3.4s`).
- **Smart Camera Occlusion Guard** (`s.che`): on close/OTS shots (`closeup_emotion`, `ots_left`, `ots_right`, `thirds_left`, `thirds_right`), automatically hides non-actor/non-target bystanders lying between `camPos` and `aPos`.
- **Living Camera Micro-Float & Impact Shake** (`rungTay`): subtle sinusoidal breathing drift (`0.006`, `0.004`) + exponential shake (`exp(-u*7.5)*0.045`) on `soc`/`het`/`hoang` or `shockwave`.

## 5. 30s Hook Linting, Audio Mastering, Thumbnail & Blender Export

- **Script Hook & Pacing Linter** (`script_linter.js`, Tab 1): audits first 30s for greetings, sentences `>= 18` words, curiosity hook, TTS lines `> 28` words, `>= 5` consecutive `KỂ:` lines, and missing `CHỮ BÌA:`. `autoPolishScreenplay` splits long lines, auto-tags 15 emotions, and appends `CHỮ BÌA:`.
- **Audio Engine v4.0.0** (`audio_engine.py`): active-speech RMS normalization (`-19 dBFS`) + soft `np.tanh` limiter (`0.89`), indoor early reflections (`19ms @ 0.07, 37ms @ 0.04`) on indoor character dialogue only, smooth voice-activated BGM ducking (`0.18s` attack / `0.35s` release, `-42%`), plus 9 procedural SFX (`pop`, `whoosh_small`, `tick`, `stamp`, `riser`, `tape_stop`, `tape_rewind`, `footstep_wood`, `camera_shutter`).
- **YouTube Thumbnail Studio**: `1280×720` JPG generator keeping bottom-right timestamp corner clear, `<= 6 words` warning, live 3-size comparison (`320×180`, `168×94` Dark, `168×94` Light).
- **Blender 2.5D Project Pack Exporter** (`POST /api/export/blender_pack`): exports `chars/*.png` + `timeline.json` + `build_scene_studio3d.py` (EEVEE Next, Emission+Alpha planes, contact shadows, `TRACK_TO` DoF cameras, Freestyle `2.0px`).

## References & CLI Push

- Deep architecture notes: [toi_3d_toon_architecture.md](./references/toi_3d_toon_architecture.md)
- Screenplay syntax & 21 rooms: [stickman_screenplay_guide.md](./references/stickman_screenplay_guide.md)

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style stickman_25d --aspect 16:9 --resolution 1080p --lang vi
```
