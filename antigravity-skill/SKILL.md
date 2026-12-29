---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard & 2.5D/3D Stylized Toon Director (TOI-Style) inside
  3D Story Video Studio v3.0.0. Turns a 1-sentence idea or full screenplay into
  a true 3D stylized toon movie with Deep Indigo (#241B4B) inverted-hull
  outlines, 2-step cel-shading, warm sunlit 3/4 corner beveled rooms, speaker-
  tracked Depth of Field, discrete 2D sprite facial rigs, asynchronous 3-layer
  IdleBehavior, snappy cubic-bezier(0.34, 1.56, 0.64, 1) animation curves,
  3.5s max static shot cuts, OTS/closeup/flycam camera grammar, and automated
  visual QA before 1080p 30fps MP4 export.
---

# Skill: 2.5D Stylized Toon Animation Director (TOI-Style — `3D Story Video Studio v3.0.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **TOI 2.5D/3D Stylized Toon (`stickman_25d` / `toi_3d`)** movie inside **3D Story Video Studio** (`http://127.0.0.1:8790`). Matches the **TOI YouTube channel** (`@toi-histoire`, `irlvsHaVVl4`) visual architecture using Three.js WebGL2 (`toi3d_character.js`, `toi_animation.js`, `scenes3d.js`, `studio3d_engine.js`).

## 1. Visual & Rendering Rules (STRICT)

- **NEVER** render flat 2D scenes with orthogonal front-facing walls or flat 2D stickman bodies pasted on top of 3D rooms. Always render **true 3D stylized characters rotating 360°** inside **3/4 perspective corner rooms** showing 2 intersecting walls, baseboard/wainscoting, recessed hallway doorway depth, and curtained patio windows.
- **Outline Color**: Deep Indigo `#241B4B` (`TOI_OUTLINE_HEX = 0x241b4b`) via Inverted-Hull `BackSide` extruded smooth normals. **NEVER** use pure black `#000000`.
- **Shading & Lighting Rig**:
  - 2-step Cel-Shading with cool lavender-indigo shadow tint + warm Fresnel rim light.
  - Key Light: Warm diagonal sunlight (`#FFF2D6`, intensity `1.68`, soft PCF shadow `radius = 3.2`) casting diagonal sunlight patches across oak planks & pastel play-rugs.
  - Fill Light: Cool ambient fill (`#D8E6FF`, ground bounce `#C8A47E`, intensity `0.72`).
  - Corner & furniture **Contact AO strips** (`addCornerContactAO`) grounding characters and furniture firmly onto the floor.
- **Post-Processing**: Enable `BokehPass` **Depth of Field (DoF)** auto-focused strictly on the **active speaking character's 3D `headGroup` world position** (dynamic aperture: `0.00018` on `closeup_emotion`/`ots_*`, `0.00005` on `establish_crane`/`flycam_pullback`). All translucent planes carry `userData.noDepthFX = true`.

## 2. Character Rigging & Expressions (`toi3d_character.js`)

- Use pre-built 3D character rigs via `createToiCharacter3D(name, roleType, isPrimaryHero)` — **never** generate primitive boxes/cylinders for characters.
- **Rule #0 Signature Protagonist Across ALL Scenes**:
  - `VAI: <Tên> = nhan vat chinh, toc vang gai, co bap, ao ba lo xanh`
  - True 3D spiky golden-blonde anime hair crown, sculpted white muscular arms, royal-blue cyan-trimmed muscle tank top, dark navy trousers, white sneakers, big 3D white head with `#241B4B` outline.
- **TOI Family & Cast Presets**: Mom (`top_bun` + coral cardigan + gold hoops), braided woman (`orange_braid` emerald dress, clean `#FFFFFF` back hemisphere for away-facing hallway shots), toddler (`headScale = 1.24`, pear-shaped cheeks, twin pigtails or baby tuft).
- **2D Sprite Face Rig (`FACE_STATE_TABLE`)**: `1024×512` front-hemisphere `CanvasTexture` mapped strictly to `+Z` (`headMesh.rotation.y = -Math.PI / 2`), keeping the back hemisphere pure `#FFFFFF`. Discrete swaps for `eyes` (`normal`, `wide`, `squint`, `happy`, `crying`), `brows` (`neutral`, `angry`, `worried`, `raised_one`), `mouth` (`smile`, `smile_wide`, `o_shock`, `sad`, `sad_grit`), `blush`, and `mouthOpen` lip-sync.
- **Asynchronous 3-Layer `IdleBehavior` (`computeIdleLayer`)**: Every visible character continuously runs:
  1. Breathing (`scaleY` `1.00 → 1.022`, ~2.5s cycle).
  2. Natural random blink every `2.6s–4.8s` lasting `120ms`.
  3. Audio-synced micro head/shoulder bob when speaking.

## 3. Camera & Shot Grammar (`studio3d_engine.js`)

- **Maximum static shot duration: `3.5 seconds`** (`_resolveSubShotCamera` auto-cuts every `3.4s` on longer beats without a manual camera override).
- Alternate shot types by narrative beat:
  - Scene intro → `establish_crane` / 3/4 wide (35mm, showing 2 walls + doorway depth)
  - Conversation → `ots_left` / `ots_right` (50mm ≈ `31°` FOV behind foreground listener's 3D shoulder, softly blurred by DoF)
  - Punchline / Shock → `closeup_emotion` (75mm ≈ `27°` FOV, shallow DoF, fast push-in with overshoot)
  - World reveal / Outro → `flycam_pullback` (sweeping crane pull-up to `y = 4.6, z + 8.8`)
  - Editorial inserts → `top_down`, `closeup_hand`, `tiny_in_doorway`
- Include subtle handheld/breathing drift (`0.02` amplitude) so no camera ever feels dead.

## 4. Animation Curve Standards (`toi_animation.js`)

- **NEVER** use raw `linear` interpolation for character limbs, body turns, or camera push-ins.
- Use `snappyOvershoot` — exact `cubic-bezier(0.34, 1.56, 0.64, 1)` overshoot curve — for gestures, reactions, and pop-ins.
- Use `anticipationCurve(u, 0.10, 0.40)` for `100ms` anticipation wind-up + readable hold on key poses.
- Stagger secondary motion (arms, hair sway) by `2–4 frames` (`laggedTime`) behind torso movement.

## 5. Scene Output & Visual QA Pipeline

1. **Parse script** into structured timeline beats (timestamps, active speaker, emotion, camera preset, `motionTrack`, `overheadNumbers`, `slip_trash` physics).
   - Keep **one script-exact** glowing overhead number (`SỐ TRÊN ĐẦU:`), **zero** in-video chapter cards, and **exact world-anchored** obstacles (`projectFn`).
2. **Load 3D room & rigs**: `buildEnvironment3D(location, timeOfDay)` + `createToiCharacter3D(...)`.
3. **Apply keyframes + lip-sync + auto-cuts + 2D HUD-only overlay** (`hudOnly: true` using projected 3D `headAnchorMap` for overhead badges, `"BỘP!"`/stars FX, thought bubbles, and subtitles).
4. **Visual QA before full 1080p 30fps export**: Render showcase preview frames at 720p (checking front-face `+Z` UV alignment, pure `#FFFFFF` back-of-head view, speaker DoF focus, floor contact AO, and 0 JS console errors).
5. **Non-destructive versioned renders**: Outputs save to `D:\DuyKhanh\phoma\studio3d\local_data\created_videos\<slug>.mp4`, `<slug>_2.mp4`, etc., with pause/resume/cancel controls.

## References & CLI Push

- Deep architecture notes: [toi_3d_toon_architecture.md](./references/toi_3d_toon_architecture.md)
- Screenplay syntax & 21 rooms: [stickman_screenplay_guide.md](./references/stickman_screenplay_guide.md)

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style stickman_25d --aspect 16:9 --resolution 1080p --lang vi
```
