---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard & Unified TOI 2.5D Stickman Director inside 3D Story
  Video Studio v7.0.0. Unifies ALL 2.5D Stickman stories under TOI Big-Head Cel-Shaded
  quality (Ảnh 1 room/linework + Ảnh 2 "NaruTOI" muscular spiky-blonde protagonist
  + 29 unified TOI & historical archetypes), preserving 100% of @engine/kit spatial
  Z-layering (mark.z < tableZ), gravity-downward elbow IK, cue-driven acting,
  10 rich 2.5D sets (including TOI Nursery `nha_tre` mural room + ep_001..ep_005),
  in-set macro camera anchors, real CC OGG BGM/SFX @ -14 LUFS, and geometric 7-gate QA.
---

# Skill: Unified TOI 2.5D Stickman & `@engine/kit` Director (`3D Story Video Studio v7.0.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **TOI 2.5D Stickman** video inside **3D Story Video Studio** (`http://127.0.0.1:8790`).

## 1. Unified TOI 2.5D Material (`stickman_25d` — legacy `ricks_25d` routes here automatically)

- **Linework & Cel-Shading (Ảnh 1 TOI Standard)**:
  - Smooth porcelain heads (`#FCF3F6` lit / `#F7EAF0` mid / `#DFD0E1` right-cheek shadow crescent, light from upper-left).
  - Deep navy-indigo outlines (`#231955`, never pure `#000000`), glossy vertical-oval TOI eyes with lower violet/blue iris glow + dual white catchlights, thick rounded capsule eyebrows, soft blush.
- **Exact Main Protagonist (`hero_muscle` / `nhan vat chinh` / `NaruTOI` — Ảnh 2)**:
  - Crisp pure-white `#FFFFFF` head with `#D5E0F2` right-jaw & under-bang cel-shadow crescent, `#1B1947` outline.
  - **7-spike golden crown hair** (`#FFC82C` base, `#EA9615` lower shadow, **3 crisp `#FFF59E` diamond facets**, 5 sharp W-bangs & cheek sideburns).
  - Sculpted tapered angled V-eyebrows, royal-blue-crescent oval eyes (open & sparkling on `cuoi`), confident upturned hero smirk with cheek-dimple tick.
  - **Broad V-tapered muscular torso** (wide deltoid caps wider than head, clavicles, royal-blue `#0E7CE8` tank top with `#38ADFF` sky-blue collar/armhole piping, sculpted `#0A4FA8` pecs & connected 2×3 six-pack abs).
  - Sculpted 2-tone cel-shaded muscular arms (`#FFFFFF` + `#CFD9EE`) + **5-fingered cartoon hands** (`thumbs_up`, curled `fist`, organic `relaxed`, `open_talk`, `splay_open`, `point`, story prop hands).
- **Unified 29-Archetype Cast (`toi3d_character.js`)**:
  - Family/TOI Cast (14): `hero_muscle`, `blue_hoodie_bald`, `toddler`, `mom_cardigan`, `toddler_cookie`, `toddler_pigtails`, `kid_overalls`, `braided_woman`, `teacher_glasses`, `curly_yellow_hoodie`, `bully`, `girl_beanie`, `villain_suit`, `dad`.
  - Historical/Story Shorts Cast (15, rendered in unified TOI Big-Head Cel-Shaded quality): `rock_star_80s`, `chef_toque`, `victorian_banker`, `postal_clerk`, `shipowner_tophat`, `angry_mp_glasses`, `cartographer_vest`, `cartographer_curly`, `flannel_shopkeeper`, `sailor_striped`, `stage_crew_hivis`, `press_reporter`, `judge_wig`, `sheriff_western`, `detective_trench`.
- **Spatial & Acting Guarantees**:
  - Gravity-downward elbow IK & `ch.lastRigProbe` geometric `L001` forearm-to-head + downward-elbow checks.
  - Strict narrator no-mouth-flap discipline (`mouthOpen = 0` during `KỂ:` narration beats).
  - Zero 2D HUD pollution / dust motes on `@engine/kit` sets.

## 2. TOI 2.5D Rooms & 9 `@engine/kit` Sets

- **`nha_tre`** (`nursery_playroom` — Exact Ảnh 1): cream upper wall, `#B48052` wood chair-rail molding, `2048×512` hand-illustrated rolling sage hills + sheep + lollipop trees + sleeping curled orange foxes + wildflowers wainscot mural, `#698886` sage-teal 2-porthole door, wood peg rack with 4 colorful rounded kid backpacks, low wood bench, smooth `#CCA68B` floor + layered pastel rainbow-ring oval rugs, soft corner Contact AO.
- Upgraded `phong_ngu`, `lop_hoc`, `phong_khach` with warm TOI pastel palettes, Contact AO, and crisp `#241B4B` Freestyle toon outlines (`opacity: 0.34`, threshold `28°`).
- 9 `@engine/kit` sets (`hau_truong`, `phong_ban_do`, `nga_tu_agloe`, `ngan_hang_co`, `buu_dien`, `cang_bien`, `nghi_vien`, `nha_tu`, `sieu_thi_dien_may`) with warm TOI vertical bounce & plum-indigo baseboard Contact AO, `marks` (`mark.z < tableZ`), `anchors`, `propAnchors`, and stateless `updateState()`.

## 3. 7-Gate Geometric Runtime QA (`qa_validator_25d.js`)

Run **🛡 QA 2.5D** to verify:
1. `head_safe_zone`
2. `hand_head_clearance` (real geometric probe on `ch.lastRigProbe`)
3. `set_context_match` (distinct contexts + `mark.pos[2] < tableZ`)
4. `set_state_idempotency` (`updateSpill(0.9 → 0.0)`)
5. `real_motion_and_card_cap` (`≤ 2` cards, `≤ 12%`)
6. `transition_sign_safety` (`whipGlide` between sign-heavy sets)
7. `locked_caption_band` (`y = 0.705 H`)

## CLI Push

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style stickman_25d --aspect 16:9 --resolution 1080p --lang vi
```
