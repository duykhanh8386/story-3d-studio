# 3D Story Video Studio

Biến kịch bản kể chuyện thành **video hoạt hình 3D bằng code** ngay trên máy tính:
- **Sculta Rust WASM** (`sculta.wasm`) biên dịch đạo cụ 3D `.glb` tức thì trong trình duyệt (cục tẩy, đôi giày, mặt nạ, cây chổi, đồng hồ bom, chậu hoa, súng, viên đạn, khay cơm, lõi tia lửa, bài thi…).
- **Three.js WebGL2** dựng nhân vật 3D có biểu cảm + lip-sync khớp giọng đọc, bối cảnh 3D (`lớp học`, `phòng ngủ`, `căng tin`, `sân trường`, `trung tâm thương mại`), hiệu ứng **đóng băng thời gian trắng đen + sóng xung kích** và **tua ngược thời gian**.
- **ElevenLabs & CapCut TTS** (121 giọng đa ngôn ngữ, tự tách cao độ cho từng vai khi dùng giọng Việt miễn phí).
- **Nhạc nền + SFX tự động** (nhạc nền tự lặng khi đóng băng thời gian) và ghép MP4 `16:9` / `9:16` (`720p` / `1080p`, `24` / `30 fps`) qua **FFmpeg tích hợp sẵn**.

## Cài đặt nhanh (Windows `.exe`)
1. Tải `Story-3D-Studio-Setup-1.0.0.exe` tại mục **Releases** trên GitHub.
2. Bấm đúp cài đặt (không cần quyền Admin; tự chọn ổ `D:\Story 3D Studio` nếu có ổ `D:`).
3. Bấm đúp icon **3D Story Video Studio** trên Desktop → trình duyệt tự mở `http://127.0.0.1:8790`.

*Yêu cầu Windows 10/11 64-bit có sẵn Google Chrome hoặc Microsoft Edge.*

## Chạy từ mã nguồn
```powershell
python server.py --port 8790 --open
```

## Cú pháp kịch bản
- `TÊN:`, `NHẠC: kịch tính | trầm | nhẹ | tươi | tắt`, `GIỌNG KỂ:`
- `VAI: Bi = bạn nam`
- `PHẦN: Tên chương`
- `CẢNH: lớp học, sáng | Bi, Hùng`
- `[Hùng: ném đồ]`
- `KỂ: Lời kể có *từ nổi bật*`
- `CẬN: cục tẩy` (hoặc tự thêm đạo cụ bằng `MÔ HÌNH tên_vật: <mã Sculta-Pipe>`)
- `NGHĨ (Bi): ...`
- `Bố (cười, chốt): ...`
- `MỐC:` + danh sách `* Tuần 1 = ...`
- `KẾT: Vế 1 | Vế 2 | Câu hỏi?`
- Tự tách `CHỮ BÌA:`, `BÀI FACEBOOK:`, `BÀI TIKTOK:`, `BÀI YOUTUBE:`, `BÌNH LUẬN GHIM:`
