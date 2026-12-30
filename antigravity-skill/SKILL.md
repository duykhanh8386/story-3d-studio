---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard & Authentic TOI 2.5D Hybrid Director inside 3D Story
  Video Studio v10.0.0. Matches irlvsHaVVl4 & Image 1 exactly: 2D hand-drawn
  #271A52 vector turnaround puppets (5 angles, plump 4-fingered hands, draped
  hood chin lapel & wavy cyan drawstrings, 24fps poses) standing inside soft-lit
  matte 3D PBR architectural rooms (ZERO dark outlines on 3D furniture/walls!).
---

# Skill: Authentic TOI 2.5D Hybrid Director (`3D Story Video Studio v10.0.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **TOI 2.5D Stickman** video inside **3D Story Video Studio** (`http://127.0.0.1:8790`).

## 1. The Golden Hybrid Law (`v10.0.0` — Matches `irlvsHaVVl4` & Image 1!)

- **2D Characters ONLY carry Ink Outlines & Cel-Shading (`toi3d_character.js`)**:
  - Standing `PlaneGeometry` rigged vector puppets (`alphaTest: 0.34`, `customDepthMaterial` cutout shadows, `contactAO` floor discs, **24fps** redraw).
  - Deep plum-indigo `#271A52` / `#231955` outlines, internal hood/pocket/sleeve/trouser folds, plump **4-fingered skin-toned hands** (`1.34×` scale with individual finger dividers), **5 turnaround angles** (`front`, `threeQuarter`, `profile`, `backQuarter`, `back` w/ rear draped hood).
  - `blue_hoodie_bald`: wide cute mochi-oval head (`rx=158, ry=146`), deep-indigo oval eyes w/ ONE crisp highlight (double sparkle reserved for `isChild` & `hero_muscle` NaruTOI), chin-wrapping front hood collar lapel + wavy `#4CC9F0` drawstrings & aglets, ribbed waistband hem, kangaroo pouch, connected full-cut navy trousers, outward-angled blue-and-white sneakers.
  - Supports **seamless 2D composite baby cradling** (`cradleBaby: true` on Mom on the sofa), `whistleInMouth` / `blow_whistle`, `pacifier`, adult bent-knee `sit_floor`, `crawl_floor`, `climb_steps`, and `peek_divider`.
- **3D Environments use Soft-Lit Matte PBR — ZERO Outlines (`toi_environments3d.js` + `toi_toon_pipeline.js`)**:
  - `softenEnvironmentForToiPBR()` strips any cartoon outlines and renders rooms/furniture/props in creamy matte `MeshStandardMaterial` (`roughness: 0.80–0.94`, `metalness: 0.0–0.06`) with warm sunlight key (`#FFEBD2`), soft rose-cream GI bounce (`#FFF4EC` / `#C9AFB2`), and gentle `uAOStrength: 0.18` contact AO.
  - **`nha_tre`** (Exact Image 1 Daycare Puppet-Theater Stage): scalloped teal & burgundy stage arch, 2×4 glowing illustrated kid-portrait TV screen wall, 3-tier quilted patchwork cushion mountain, 4-tier pastel foam climbing steps, left & right hinged purple starry dividers, left sheep mural + hanging drawings garland, right crescent roller-blind windows + oak craft table/chairs, oak ceiling rafters + glowing paper lanterns, concentric target circle rug.
  - **`phong_khach`**: honey-oak floor, botanical wallpaper + sage wainscoting, woven teal 3-seat sofa (`sofaSeatY: 0.0` so feet rest cleanly on floor!), warm floor lamp, Montessori cubby shelf w/ giraffe plush, mint kitchen parallax, hinged 2-porthole green door (`doorActors`), sunlit patio glass + ride-on green toy car & blocks.
  - **`cong_vien`**: 90m sunlit park with **yellow-and-mint striped vintage Carousel** (horses + glowing rim lights), cobblestone plaza, pastel European townhouses w/ shuttered windows, festival bunting, balloon clusters, pink & green canopy trees.

## 2. 7-Gate Geometric Runtime QA (`qa_validator_25d.js`)

Run **🛡 QA 2.5D** to verify:
1. `head_safe_zone`
2. `hand_head_clearance` (`ch.lastRigProbe`)
3. `set_context_match`
4. `set_state_idempotency`
5. `real_motion_and_card_cap`
6. `transition_sign_safety`
7. `locked_caption_band`

## CLI Push

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style stickman_25d --aspect 16:9 --resolution 1080p --lang vi
```
