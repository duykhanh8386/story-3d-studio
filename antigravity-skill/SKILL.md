---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard & 2.5D/3D Stylized Toon Director inside 3D Story
  Video Studio v6.0.0 ("Authentic @engine/kit Spatial 2.5D Edition"). Supports
  BOTH TOI Big-Head 2.5D/3D (14 archetypes, 16 expressions, Paper-Cut, Clay 12fps)
  AND Story Shorts 2.5D (`ricks_25d` using authentic `@engine/kit` port `kit25d.js`,
  spatial Z-layering `z_table > z_char > z_back_wall`, gravity-downward elbow IK,
  cue-driven `motion_lib.js` acting, 9 ep_001..ep_005 sets with in-set macro camera
  anchors, zero 2D HUD pollution over 3D, real CC OGG BGM/SFX @ -14 LUFS, and
  geometric 7-gate runtime QA probes).
---

# Skill: 2.5D/3D Stylized Toon & Authentic `@engine/kit` Director (`3D Story Video Studio v6.0.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **2.5D/3D** video inside **3D Story Video Studio** (`http://127.0.0.1:8790`).

## 1. Visual & Rendering Modes (Pure-Code)

- `stickman_25d` (`toi_3d`): TOI Big-Head Chibi (`#241B4B` plum-indigo tapered ink, 80/20 lit `MeshStandardMaterial`, upright-depth `billboardTilt`, crimson `💢` anger vein, L001 hand clearance, speaker-tracked DoF).
- `ricks_25d` (**Upgraded v6.0.0** — Authentic `@engine/kit` Story Shorts 2.5D):
  - `3.17×` head diameters tall, warm porcelain skin `#FCF2EF`, `#291B24` `ow = 0.083 * R` tapered `0.75:1.0:1.6` outline, 80/20 lit `MeshStandardMaterial`, upright-depth `billboardTilt`, Gaussian `#1A1016` contact shadow.
  - **Gravity-downward elbow IK (`draw.js:377`)**: `tx >= -0.02 ? (arm.side > 0 ? e1 : e2) : (e1[1] >= e2[1] ? e1 : e2)`. Resting arms hang naturally `[0.17, 0.80]`; bent arms bend downward under gravity — NEVER upward crab-claw arms (`───┐`).
  - **Zero 2D Overlay Pollution**: `dustMotes` hidden and `stickman25d.renderOverlay` bypassed completely in `ricks_25d`. No 2D SVG stickers, speed arcs, or fake 2D table legs plastered over the 3D stage.
  - **Strict Spatial Z-Layering**: Characters stand on `set.marks` (`z = -0.62 .. +0.15`) **behind** foreground tables, counters, candy bowls, drafting maps, parcel scales, dispatch desks, and prison bars (`tableZ = +0.18 .. +1.17`).
  - **Strict narrator no-mouth-flap**: `mouthOpen` only animates on direct character dialogue.

## 2. Continuous Cue-Driven Acting (`ricks25d_character.js`)

Never freeze listeners in `surprised_back`. Drive every frame with `computeRicksMotion(spec, seed, opts)`:
- `idle`: subtle breathing, sway, `gaze`/`gazeY` tracking partner or table prop.
- `talk`: smooth phrase-envelope hand gesture (`[0.19, 0.75] → [0.44, 0.48]`).
- `walk` / `run`: planted-foot `walkSteps`.
- `pick_candy`, `peer_bowl`, `swipe_bowl` (3-phase wind-up → sweep → angry sunglasses off), `write_map`, `inspect_map`, `weigh_parcel`.
- `startle_pulse`: brief 0.35s pulse returning cleanly to relaxed `[0.17, 0.80]`.

## 3. 9 Authentic `@engine/kit` Sets & In-Set Macro Anchors (`kit25d.js` + `sets25d_kit.js`)

Every set returns `{ context, fog, marks, tableZ, anchors, propAnchors, updateState, updateEnv, updateSpill }`:
1. `hau_truong` (`backstage`, `ep_004`): 18-bulb vanity mirror, door, `VAN HALEN • 1980`, foreground table `z = 1.17` (70 M&Ms bowl, saucer, 16-sheet contract, `NO BROWN M&M'S`), front red carpet spill `z = 2.30`. Anchors: `macro_bowl`, `carpet_floor`, `rider_page`.
2. `phong_ban_do` (`drafting_office`, `ep_001`): cut-out mullioned window + dusk skyline, globe, clock, tilted foreground drafting table `z = 0.18` with `AGLOE` blocks, `handSprite + pencil`, `magnifier`. Anchors: `map_write`, `map_magnifier`.
3. `nga_tu_agloe` (`country_crossroads`, `ep_001`): dusk Catskills `skyDome`, 3 painted `hillTexture` rings, vintage car, **`AGLOE GENERAL STORE`** storefront.
4. `ngan_hang_co` (`western_street`, `ep_002`): warm Utah haze, smooth `hillTexture` ring (NO pyramids), 2-story red-brick `BANK OF VERNAL`, `DRY GOODS`, `HOTEL`, scaffolding, `PARCEL POST` crate + dropping brick, 10-spoke freight wagon.
5. `buu_dien` (`post_office`, `ep_002`): teal walls, **60 mail pigeonholes**, foreground counter `z = 0.28` with rotating dial scale & `50 LB BRICKS`. Anchor: `weigh_close`.
6. `cang_bien` (`harbour`, `ep_003`): sea fog, rippled water, **7.2m faceted steamship** (`-12.5°`, 13 portholes, smoke funnel, Plimsoll `⊖` line), foreground stone quay + gantry. Anchor: `hull_mark`.
7. `nghi_vien` (`parliament`, `ep_003`): tiered green benches, foreground oak dispatch desk `z = 0.85` with red boxes & bill. Anchor: `dispatch_bill`.
8. `nha_tu` (`prison`, `ep_003`): moonlit stone cell, **foreground iron cell bars `z = 0.52`** in front of prisoner (`z = -0.32`), `DESERTION • GUILTY`.
9. `sieu_thi_dien_may` (`appliance_store`, `ep_005`): checkered floor, `APPLIANCES` racks, red vacuum + `£100` tag, `2 FREE FLIGHTS` pod.

## 4. Custom Scene Generation (`antigravity_bridge.py`)

When extending `studio3d` for a new user script in `2.5D` / `3D` mode:
- Use `helpers.K` (`kit25d.js`) to build pure 3D spatial sets returning `{ skyColor, context, tableZ, marks: { L, R, C }, anchors, propAnchors, updateState }`.
- Enforce `z_foreground_prop (+0.25..+1.15) > z_character_marks (-0.65..+0.15) > z_back_wall (-2.5..-3.1)`.
- Emit `"props2d": []`, `"overlays2d": []` — NEVER generate flat 2D badges/tables in 2.5D/3D mode.

## 5. 7-Gate Geometric Runtime QA (`qa_validator_25d.js`)

Run **🛡 QA 2.5D** to verify:
1. `head_safe_zone`
2. `hand_head_clearance` (real geometric probe on `ch.lastRigProbe`: forearm-to-head distance `>= 0.78 * R` + downward elbow check!)
3. `set_context_match` (distinct contexts + spatial Z-layering `mark.pos[2] < tableZ`)
4. `set_state_idempotency` (`updateSpill(0.9 → 0.0)`)
5. `real_motion_and_card_cap` (`≤ 2` cards, `≤ 12%`)
6. `transition_sign_safety` (`whipGlide` between sign-heavy sets)
7. `locked_caption_band` (`y = 0.705 H`)

## CLI Push

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style ricks_25d --aspect 16:9 --resolution 1080p --lang vi
```
