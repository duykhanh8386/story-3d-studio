---
name: story-stickman-director
description: >-
  Acts as the AI Storyboard Director for 2.5D Storytime White-Head Stickman,
  TOI-style "What If..." (Sẽ ra sao nếu...), Secret Identity / Level 1→100,
  JZeno-style visual short films, 3D Roblox GFX, and 2D Flat Vector animated
  videos inside 3D Story Video Studio. Use whenever the user asks to turn a
  1-sentence idea or full script into a complete stickman movie, add TOI
  wardrobe/accessories (red beanie, headphones, mafia suit, sunglasses, crown,
  pirates, sailors, mom), locked hand-prop handoffs (suitcase, closed cake box,
  birthday candle, single match lighting lighthouse lamp, kite), age growth at
  a fixed desk, top-down race cuts, dialogue-free silent beats, or render
  versioned MP4s / shorter cuts.
---

# Story Stickman Director (`3D Story Video Studio v2.7.0`)

Turn a **1-sentence idea** or full screenplay into a 100% deterministic, pure-code **2.5D Storytime White-Head Stickman (`stickman_25d`)** movie inside **3D Story Video Studio** (`http://127.0.0.1:8790`). Combines the **TOI YouTube channel** (`@toi-histoire` / *"What If"* & *"Secret Identity"* hooks) with the **JZeno / ToonKit** stick-figure movie directing principles.

## 1. One-Sentence Idea → Complete Movie Workflow

When the user gives just **1 sentence** (e.g., *"Một cậu bé đội mũ len đỏ vẽ tòa tháp, lớn lên xách vali đi làm ở đúng tòa tháp đó"* or *"What if you were secretly a Lv.100 Mafia Boss at school?"*), **expand it immediately** into a tight, playable screenplay — never ask the user to learn screenplay syntax first:

- **Hook (0–8s)**: Open immediately on an unmistakable visual motif, status badge (`CẤP:`), or counter (`ĐẾM:`).
- **Escalation & Twists**: Raise stakes through location cuts, clear character jobs, and recurring visual motifs.
- **Payoff / Emotional Hold**: End either with a sharp punchline (`chốt`) + `KẾT:` card, OR a quiet emotional **`TĨNH (2.4s):`** beat holding on the payoff (e.g., Mom's smile after blowing out the candle).

## 2. Rule #0 & Eight Golden Directing Rules (Consistent Hero + JZeno + TOI)

- **Rule #0 — Consistent Signature Protagonist Across ALL Scenes**:
  - The user's main character MUST **always** be defined as:
    `VAI: <Tên> = nhan vat chinh, toc vang gai, co bap, ao ba lo xanh`
  - Renders consistently in every scene with **spiky anime golden-blonde hair**, **white round head**, **sculpted bare muscular white arms/neck/clavicles**, **royal-blue cyan/white-trimmed muscle tank top with 6-pack abs**, **dark navy trousers**, and **white sneakers**.
  - **Never** add hats (`mu len do`, etc.) to the main protagonist unless the user explicitly asks, so his spiky blonde hair stays 100% consistent throughout every shot!

1. **Keep Signature Motifs & Accessories Across Time Jumps**:
   - Keep the protagonist's spiky blonde hair & blue muscle tank consistent (and side cast accessories like `tai nghe`, `ao vang, toc xoan`). Turn an early prop (`ban_ve_thap` drawn on a desk) into the actual later location (`tòa tháp`).
2. **Show Time Passing at the Same Anchor (`TUỔI:`)**:
   - Keep the character seated at the *same* desk/chair while stepping `TUỔI: Nam = nhỏ` (`0.72` — feet dangle above the floor) → `TUỔI: Nam = thiếu niên` (`0.86`) → `TUỔI: Nam = lớn` (`1.0` — feet touch the floor!).
3. **Tighten Slow Walks via Editorial Cuts (`GÓC:`)**:
   - Never waste seconds on aimless walking. Cut directly to action inserts using:
     - `GÓC: cận tay` (lifting the suitcase handle, lighting the match)
     - `GÓC: nhỏ trước cửa lớn` (monumental tower scale contrast)
     - `GÓC: trên cao` (overhead view so race overtakes & turns read unmistakably!)
4. **Zero Floating Props & Exact Multi-Stage Handoffs**:
   - Explicitly specify the grip & state change:
     - Suitcase: `[Nam: xách vali]` (hand locked straight onto handle with upright gravity)
     - Cake surprise: `[Nam: bế bánh]` (`hộp bánh đóng`) → `[Mèo: phóng ngang]` + `[Nam: giữ hộp]` (`steady_box`) → `[Mẹ: thổi nến]` (`bánh sinh nhật` → room dims as candle extinguishes)
     - Lighthouse lamp: `[Nam: châm diêm]` (hand reaches to wick → at 52% lamp ignites, match goes out & hand pulls away!)
5. **Give Every Ensemble Character a Distinct Job**:
   - In multi-character action scenes (`boong tàu`), split roles clearly (e.g., pirates duel / draw sea monster in, sailors fire nets until nightfall).
6. **Animals, Vehicles & Path Obstacles Add Kinetic Tension**:
   - Drop `Mèo = meo` (`[Mèo: phóng ngang]`), `Đàn Vịt = vit`, `Cún = cho`, `Xe Đỏ = xe do`, `Xe Xanh = xe xanh`, `Thủy Quái = thuy quai`, or `Thuyền = thuyen` directly into the path of a walk or chase.
7. **Use Dialogue-Free Silent Visual Beats (`TĨNH:`)**:
   - Not every beat needs narration or subtitles. Use `TĨNH (2.5s): <mô tả hành động>` when the visual says it all (e.g., boat in the dark lit by the lighthouse beam, or holding a beat on Mom's smile). Zero TTS call, clean no-subtitle screen.
8. **Non-Destructive Versioned Renders & Shorter Cuts (`_2.mp4`)**:
   - Every render writes to `D:\DuyKhanh\phoma\studio3d\local_data\created_videos\<slug>.mp4`, `<slug>_2.mp4`, `<slug>_3.mp4` automatically — never overwriting prior versions! Use `--start-beat` and `--end-beat` to export a shorter cut from the same project.
9. **Glowing Overhead Numbers (`SỐ TRÊN ĐẦU:`) & Morning Bedroom Mirror Staging**:
   - Explicit directive `SỐ TRÊN ĐẦU: Bi = 100 | Khánh = 9999` (or automatic inference for `"con số phát sáng trên đầu"` / `"chỉ có 100 từ mỗi ngày"` scripts) renders a glowing neon counter directly above characters' hair in both `stickman_25d` and Roblox 3D modes, auto-decrementing per spoken word on dialogue lines.
   - `CẢNH: phòng ngủ, sáng | Bi` renders a sunlit morning bedroom with a full-length standing mirror and hides the blue water basin unless a beat explicitly performs `ngâm mặt` / `chậu nước`. Use `[Bi: thức dậy]` or `[Bi: soi gương]`.
10. **Local Antigravity Auto-Expansion (`story-3d-studio` MCP / `Studio3DExtensions`)**:
    - Whenever a screenplay introduces a **new 3D scene, 2D prop, 2D pose, or overlay mechanic** not yet built into the tool, call the `story-3d-studio` MCP tool `register_custom_extensions` (or click **✨ Antigravity Tự Dựng Cảnh & Chi Tiết Mới** inside the app) to persist pure-code `Studio3DExtensions` into `local_data/custom_extensions.js` and hot-reload the live viewport automatically!

## 3. Complete Screenplay Reference
Read [stickman_screenplay_guide.md](./references/stickman_screenplay_guide.md) for all **21 3D environments**, **TOI & ToonKit outfits/accessories**, **animals/vehicles**, **hand-locked props**, **camera cuts (`GÓC:`)**, and ready-to-use templates.

## 4. Push Live & Render via CLI

Save the screenplay as a UTF-8 `.txt` file first (never inline complex quotes in PowerShell 5.1), then run:

```powershell
& "d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" "C:\Users\Mixi World\.gemini\config\skills\story-stickman-director\scripts\push_to_studio3d.py" --script-file "<path>" --style stickman_25d --aspect 16:9 --resolution 720p --lang vi
```

Optional flags:
- `--render --wait`: enqueue & wait for MP4 render immediately (prints `versioned_file` inside `created_videos/`).
- `--start-beat N --end-beat M`: export a non-destructive shorter cut (`<slug>_2.mp4`) while preserving cumulative `ĐẾM:`, `CẤP:`, `TUỔI:`, and `NHÃN:` state!
- `--subtitles off`: clean cinema output without burned-in subtitles.
- `--music kich_tinh|tram|nhe|tuoi|tat`

The script auto-starts `server.py` if offline, validates the script (including silent-only films!), pushes to `POST /api/live-plan`, and the open UI at `http://127.0.0.1:8790` auto-syncs within `2.5s`.
