# TOI True-3D Stylized Toon Architecture (`v9.0.0`)

Reverse-engineered directly from **1080p full-video survey (`22 min`, `835` shots, `36` key scenes)** and **6 exact `24fps` motion strips** of `https://www.youtube.com/watch?v=irlvsHaVVl4`.

## Measured Reference Metrics (`irlvsHaVVl4`)
- **Editing Rhythm**: Mean shot `1.58s` | Median `1.4s` (p25 `1.0s`, p75 `1.8s`) | `37.95 shots/min`
- **Camera Motion**: `53%` smoothly moving / `47%` subtle-static (organic float + dolly push + crane pullback)
- **Outline Ink**: Deep plum-indigo `#2C2054` (measured median `#3D2F60` lit / `#241B4B` shadow — NEVER `#000000`)
- **Blink Timing**: Smooth `4–5 frames` (`180–190ms`) eyelid interpolation (open → half → closed → half → open)
- **Gesture Easing**: `5–6 frames` (`200–250ms`) snappy overshoot (`cubic-bezier(0.34, 1.56, 0.64, 1)`)

## 5 Core Modules (`v9.0.0`)

| Module | File | Responsibility |
| --- | --- | --- |
| **Toon Shader & SSAO** | `web/js/toi_toon_pipeline.js` | Soft 2.5-step cel shader with chromatic mauve/periwinkle shadow tint + warm floor bounce, position-welded smooth-normal `#2C2054` inverted-hull `BackSide` outlines, WebGL2 `UnsignedIntType` hardware `DepthTexture` Screen-Space Contact AO (`ToiSSAOAndGradePass`) + warm cozy color grading. |
| **True-3D Character Rig** | `web/js/toi_true3d_character.js` | 100% solid rotatable 360° 3D rigs (zero flat billboard planes): big ellipsoid/pear-cheeked cranium, conforming `1024×1024` transparent spherical front face decal updated at full 24/30/60fps, 3D hair geometry (incl. 7-spike golden crown NaruTOI hair w/ 3 lemon diamonds, bun, pigtails, purple curl), articulated 3D spine/arms/hands (`propSocket`: phone/cookie/mic/pencil)/legs/shoes, `solveIK3D`, and live `lastRigProbe`. |
| **True-3D Architectural Rooms** | `web/js/toi_environments3d.js` | Open-plan `nha_tre` & `phong_khach` matching `irlvsHaVVl4` (botanical cream wallpaper, sage wainscoting, honey oak planks, stitched 3-cushion teal sofa + warm floor lamp + 4 frames + Montessori shelf, furnished mint-tiled kitchen behind open doorway, sliding patio door w/ 3D trees & sunbeams, hinged interactive green 2-porthole `doorActors`), plus full `90m×90m` sunlit `cong_vien` park diorama w/ cherry blossoms, benches, carousel & townhouses. |
| **24/30/60fps Motion Rig** | `web/js/toi_motion_rig.js` | Distance-locked 3D walk/run cycles, obstacle-free 3D L-path door walk & close/open reach, seated sofa/chair bends (`use_phone`, `cradle_baby`), floor-sitting toddler legs, smooth 190ms eyelid blinks, eye-first gaze, and full expressive story acting poses. |
| **Cinematic Camera Director** | `web/js/toi_camera_director.js` | Never flat orthogonal front-wall framing (`22°–42°` 3/4 perspective clamped inside `cameraZones`), `establishing_3_4_wide`, `ots_left`/`ots_right` (shallow DoF), `closeup` (`aperture 0.00028–0.00035`), `close_door` unobstructed hallway angle, `flycam_pullback` (11.2m park aerial diorama), and explicit `beatCamOverrides` priority. |
