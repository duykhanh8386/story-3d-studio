# TOI 2.5D Hybrid Architecture (`Studio3D v10.0.0`)

Reverse-engineered directly from `irlvsHaVVl4` (`toi_survey_1..3.jpg`, `toi_24fps_seq1..6.jpg`) and user reference Image 1 (`media_1798603783759_37330b8d.jpg`).

## Key Visual Split (Why `v10.0.0` replaces `v9.0.0` True-3D Characters)
| Layer | Correct TOI Look (`v10.0.0`) | What `v9.0.0` got wrong |
|---|---|---|
| **Characters** | 2D hand-drawn `#271A52` vector turnaround puppets on 3D `PlaneGeometry` (`toi3d_character.js`), `alphaTest: 0.34`, `customDepthMaterial` cutout shadows, `24fps` redraw, 5 turnaround angles (`front`/`threeQuarter`/`profile`/`backQuarter`/`back`) | 3D capsule/sphere meshes looked like blocky Roblox toys missing internal clothing ink folds |
| **3D Rooms & Props** | Soft-lit matte PBR (`MeshStandardMaterial`, `roughness 0.82–0.92`, `metalness 0.0–0.05`) with **ZERO dark outlines** & warm rose-cream GI bounce (`softenEnvironmentForToiPBR`) | Posterized toon shader & `#2C2054` outlines on furniture, walls, cushions, and trees |
| **Post-Processing** | Subtle contact SSAO (`uAOStrength: 0.18`, threshold `0.065`) + warm cozy grade (`uWarmth: 0.014` masked off bright highlights) + speaker-tracked DoF | Heavy `0.38` AO creating harsh dark borders |

## Key Modules
- `web/js/toi3d_character.js`: 29-archetype 2D vector puppet rig (`blue_hoodie_bald`, `hero_muscle`, `mom_cardigan` w/ composite cradled baby, `toddler`, `toddler_cookie`, `toddler_pigtails`, `kid_overalls`, etc.), plump 4-fingered hands, chin-wrapping hoodie collar & wavy `#4CC9F0` drawstrings, ribbed waistband, kangaroo pouch, rear hood, `whistleInMouth`, `pacifier`, bent-knee `sit_floor`, `crawl_floor`, `climb_steps`, `peek_divider`.
- `web/js/toi_environments3d.js`: `buildToiDaycareTheaterRoom` (`nha_tre` — Image 1 stage/screens/cushions/steps/dividers/mural/blinds/table/lanterns/rug), `buildToiLivingOrNursery` (`phong_khach` — `sofaSeatY: 0.0`, woven teal sofa, giraffe shelf, kitchen parallax, hinged door, patio glass), `buildToiPark` (`cong_vien` — yellow-mint striped Carousel, townhouses, bunting, balloons).
- `web/js/toi_toon_pipeline.js`: `softenEnvironmentForToiPBR()` + `createToiSSAOAndGradePass()`.
- `web/js/studio3d_engine.js`: `ACESFilmicToneMapping` (`1.02`), soft rose-cream GI lighting, Image 1 daycare multi-character staging & camera framing, composite Mom+Bo sofa cradling.
