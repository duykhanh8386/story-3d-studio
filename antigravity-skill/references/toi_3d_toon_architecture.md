# TOI 2.5D/3D Stylized Toon Architecture (`v3.0.0`)

Reference breakdown comparing **flat 2D canvas overlay (`v2.x`)** vs **true 3D stylized toon (`v3.0.0`)**, modeled directly on the **TOI YouTube channel** (`https://www.youtube.com/watch?v=irlvsHaVVl4`).

## 4 Core Modules

| Module | File | Responsibility |
| --- | --- | --- |
| **Module 1: Character System** | `web/js/toi3d_character.js` | True 3D capsule/sphere rigs, `#241B4B` Inverted-Hull `BackSide` outlines, 2-step cel-shading + lavender shadow tint + `#FFF2D6` Fresnel rim light, big white head (`headMesh.rotation.y = -Math.PI / 2`), `1024×512` 2D Sprite Face `CanvasTexture` via `FACE_STATE_TABLE`, pure `#FFFFFF` back hemisphere, Rule #0 spiky-blonde hero, TOI family cast. |
| **Module 2: Environment & Lighting** | `web/js/scenes3d.js`, `web/js/studio3d_engine.js` | Cozy 3/4 beveled rooms (`phong_khach`, `phong_ngu`), cream sprig wallpaper (`#EAD8B1`/`#EFE2C2`), sage/dusty-blue wainscoting, open doorway revealing recessed lit hallway/kitchenette, curtained patio window with stylized foliage, diagonal `#FFF2D6` sunlight floor patch, corner/furniture Contact AO strips (`noDepthFX: true`), `#D8E6FF` cool ambient fill, speaker-focused `BokehPass` DoF. |
| **Module 3: Camera Director** | `web/js/studio3d_engine.js`, `web/js/parser.js` | Strict 3/4 indoor framing, true 3D `ots_left`/`ots_right` (50mm ≈ `31°` FOV behind foreground 3D shoulder), `closeup_emotion` (75mm ≈ `27°` FOV + dolly push), `flycam_pullback` (crane pullback), `0.02` organic drift, and `3.5s` max static shot auto-cut (`_resolveSubShotCamera`). |
| **Module 4: Animation & Timing** | `web/js/toi_animation.js` | `cubic-bezier(0.34, 1.56, 0.64, 1)` overshoot (`snappyOvershoot`), `100ms` anticipation & hold (`anticipationCurve`), secondary lag (`laggedTime`), asynchronous 3-layer `IdleBehavior` (`computeIdleLayer`: breathing, blink, audio head bob). |

## HUD-Only 2D Composite Layer (`stickman25d_engine.js`)

In `stickman_25d` / `toi_3d` mode, **zero flat 2D stickman human bodies** are drawn. `Stickman25DEngine.renderOverlay` runs with `hudOnly: true`, receiving `headAnchorMap` (screen coordinates projected directly from each 3D character's `headGroup.getWorldPosition`):

- Glowing overhead numbers (`SỐ TRÊN ĐẦU:`) & swap arcs anchored accurately above 3D hair at any angle/zoom.
- Overhead character nickname tags (`NHÃN:`).
- Comic FX overlays for physical beats (`slip_trash` grease puddle, flying paper, `"BỘP!"` starburst, dizzy stars paired with the real 3D green trash can mesh `slipTrashCan3D`).
- Non-human cute 2D sprites (`puppy`, `cat`, `ducks`, `race_car`, `sea_monster`, `boat`).
- Custom Antigravity `choreos2d.worldDraw` & `overlays2d` extensions + rolling `ĐẾM:` money HUD & `CẤP:` status badges.

## Key Engineering Guardrails

1. **Outline Color**: Always `0x241b4b` (`#241B4B`), never pure black `#000000`.
2. **Face Hemisphere Mapping**: `SphereGeometry` equirectangular center `(512, 256)` maps to `+X` by default; `headMesh.rotation.y = -Math.PI / 2` aligns it strictly to `+Z` (front face) while keeping `-Z` pure white `#FFFFFF`.
3. **Depth Buffer Safety**: Every translucent plane (`addCornerContactAO`, `addFloorSunPatch`, `rug`, `stasisGroup`) MUST have `userData.noDepthFX = true` so `BokehPass` never blurs solid edges around transparent quads.
4. **Zero-Cache Live Reload**: Server sends `Cache-Control: no-cache, no-store, must-revalidate` and `applyPreview()` auto-reloads on SHA change.
