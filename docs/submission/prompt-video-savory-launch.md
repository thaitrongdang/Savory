# Prompt: video motion graphic ra mắt Savory

Dán nguyên phần dưới đây khi prompt lại. Đính kèm các file liệt kê ở mục "Tư liệu đính kèm".

---

Làm cho tôi một video motion graphic ra mắt **Savory**, trợ lý AI lên thực đơn cả tuần cho gia đình, khớp đúng ngân sách, đi chợ theo giá siêu thị thật, rồi biến phần tiền dư thành tiết kiệm. Đính kèm: giao diện app trên điện thoại (khai báo, AI lên thực đơn, thực đơn tuần, lịch tháng, công thức, giỏ hàng, VietQR, ví tiết kiệm), giao diện trên máy tính (app nằm trong khung điện thoại giữa màn hình), logo mark, lockup logo trên nền sáng và nền tối, cùng một video mẫu để học cách dựng. Hãy tự làm từ concept đến video hoàn chỉnh như một creative director kiêm motion designer hàng đầu, và tự quyết các lựa chọn sáng tạo. Chỉ hỏi tôi khi thực sự bị chặn.

**Ý tưởng cốt lõi: "Vòng cung của chiếc bát".** Logo Savory là mũ đầu bếp đặt trên một chiếc bát nửa hình tròn, nằm trong ô vuông bo góc màu cam. Hãy biến **đường cong của chiếc bát** thành ngôn ngữ chuyển động của cả video:
- Nó là vòng ngân sách đang đầy dần (82% đã dùng).
- Nó là vòng xoay quanh logo khi AI đang lên thực đơn.
- Nó là ba vòng dinh dưỡng, là quỹ đạo đồng tiền dư 110.100đ bay vào sổ tiết kiệm, và là kiểu chuyển cảnh (cung tròn quét qua khung hình).
- Ba khe dọc trên mũ đầu bếp là ba bữa sáng, trưa, tối, sáng lên bằng ba màu chấm bữa ăn.
- Hơi nóng bốc lên từ bát là hàng nghìn hạt sáng, và các hạt này ghép thành chữ "Savory" viết tay.

Cuối video, mọi vòng cung hội tụ lại thành chiếc bát, mũ đầu bếp hạ xuống, ô vuông cam khép lại và logo hiện ra. Đó phải là khoảnh khắc đáng nhớ nhất.

**Câu chuyện: một tuần thật, con số thật.** Kể qua một ví dụ cụ thể, theo đúng thứ tự sau:
1. **Hook.** "What's for dinner?" lặp lại như một câu hỏi mỗi ngày. Vấn đề hiện ra thành nhãn màu rồi bị gạch ngang: "30 min deciding", "Overspending", "Food waste".
2. **Giao việc.** Một gia đình 2 người lớn, ngân sách 600.000đ/tuần, dị ứng tôm và đậu phộng. Họ chọn 7 ngày nấu bất kỳ trong 2 tuần tới, không cần liên tiếp.
3. **Savory tự làm.** AI chạy từng bước thật: kiểm dị ứng → tìm món bằng vector trên hơn 360 món Việt → AI dựng 14 bữa cân bằng → khoá ngân sách theo giá thật → lưu kế hoạch.
4. **Kết quả.**
   - Thực đơn 7 ngày, chi 489.900đ trên ngân sách 600.000đ.
   - Giỏ hàng so giá thật trên 3.621 sản phẩm: Co.op Online 627.700đ, GO! 489.900đ, tự chọn GO!.
   - Thanh toán VietQR, xác nhận tự động qua SePay.
   - Phần dư **110.100đ** bay vào sổ tiết kiệm.
5. **Mở rộng.** Mọi bữa, mọi ngày, mọi tuần: lịch tháng có chấm màu từng bữa, đổi món một chạm mà vẫn trong ngân sách, và tích luỹ **≈ 5,7 triệu đ/năm**.
6. **Logo reveal,** rồi tagline **"Save and Savory."**

**Thương hiệu.** Giữ đúng UI và logo trong ảnh.
- **Màu:** lấy chính xác từ ảnh. Tham chiếu:
  - Savory Orange `#E84C2B`, Deep Orange `#C93D1F`, Orange Tint `#FFF0EA`.
  - Nền kem `#FAF7F3`, Ink `#1C1A18`, nền tối của màn chào `#141110`.
  - Chấm bữa ăn: sáng `#F2B84B`, trưa `#E84C2B`, tối `#3F7D6E`.
- **Font:** *Be Vietnam Pro* cho headline và nội dung. *Great Vibes* chỉ dùng cho chữ "Savory" viết tay.
- **Wordmark:** "Savory" với "Sav" màu cam, "ory" màu ink trên nền sáng, hoặc màu kem trên nền tối.
- **Logo:** vẽ lại logo mark thành SVG thật chuẩn, tách lớp gồm ô vuông bo góc, mũ đầu bếp (ba vòng mây, dải ba khe) và chiếc bát, để animate sắc nét.
- **UI:** dựng lại bằng code, không dùng ảnh chụp màn hình. Ưu tiên tái sử dụng chính component React/Tailwind trong `FE/screens` để chữ luôn sắc, đúng số liệu và chỉnh sửa được.

**Bài học từ video mẫu** ("VOICE AGENT FINAL.mp4", 3:09, 4K): học cái hay, tránh cái dở.
- **Giữ:**
  - Hook bằng kinetic typography: chữ cực lớn chiếm khung, tương phản cỡ và độ đậm, một từ khoá đổi màu nhấn, các dòng xếp chồng nhanh và có quán tính.
  - Nhãn vấn đề dạng thẻ màu rồi bị gạch ngang.
  - Lời giới thiệu "Meet …" ngắn gọn kèm icon.
  - Thiết bị đặt trên nền sáng có các vòng tròn đồng tâm mờ tạo chiều sâu.
  - Gần như không có cú cắt cứng: camera đẩy vào từng vùng UI rồi kéo ra, chuyển cảnh bằng chuyển động liền mạch.
  - Con trỏ thật có cú nhấp. Trạng thái tiến dần từng bước, ví dụ Start cooking → Plating → Ready.
  - Màn số liệu cuối: số cực lớn, chữ gõ từng ký tự có con trỏ nhấp nháy.
  - Lockup logo kèm tagline ba động từ, ví dụ "Dine. Discern. Serve."; Savory dùng "Plan. Shop. Save."
- **Tránh:**
  - Quá dài. Riêng đoạn demo hội thoại kéo gần 80 giây, lặp lại.
  - Chữ UI quá nhỏ ở khung rộng: đẩy camera vào để chữ luôn đọc được.
  - Nhiều đoạn đứng yên.
  - Âm thanh nhỏ (−19 LUFS) và nhạc không bám nhịp rõ.

**Học thêm từ các phim ra mắt sản phẩm dựng bằng After Effects,** rồi tái hiện trong Remotion:
- Camera 2.5D có parallax nhiều lớp và motion blur.
- Spring có vượt nhẹ (overshoot), easing kiểu Apple (vào nhanh, ra chậm).
- Mask và track matte để lộ UI. Match cut từ hình này sang hình kia (vòng ngân sách → vòng dinh dưỡng → đồng xu → chiếc bát).
- Speed ramp trên những cú lướt camera, whip pan có directional blur.
- Text animator theo từng chữ, đếm số lăn, glow và light leak dùng tiết chế.
- Giữ một nhịp "thở": im lặng một khoảnh khắc ngay trước khi logo hiện ra.

**Nhịp và âm thanh.** Chọn một tempo (gợi ý 120 BPM, mỗi beat 0,5 s) và dựng toàn bộ trên lưới nhịp:
- Mỗi cú chuyển cảnh rơi đúng downbeat. Chữ vào đúng beat, chữ ra sớm nửa beat.
- Nhạc: electronic hoặc lo-fi hiện đại, ấm và lạc quan. Có drop khi Savory xuất hiện, riser khi AI chạy, khoảng lặng rồi một cú hit lớn ở logo reveal.
- SFX khớp từng hình:
  - "pop" khi thẻ và chữ bật ra, "tick" khi bước AI hoàn thành;
  - "whoosh" khi camera lướt, "click" khi con trỏ nhấp;
  - "coin/ting" khi 110.100đ rơi vào sổ tiết kiệm và khi thanh toán được xác nhận;
  - hơi nóng hoặc sparkle khi hạt ghép thành chữ "Savory".
- Giọng đọc tiếng Anh là tuỳ chọn. Nếu có, giọng ấm, tự tin, tốc độ vừa, và nhạc tự hạ khi có giọng.

**Công cụ.**
- Dùng Remotion làm nền chính.
- Thêm HyperFrames, Higgsfield MCP (ảnh/video bối cảnh: tủ lạnh lúc đêm, nguyên liệu Việt, nồi cá kho bốc khói, mâm cơm gia đình; tuyệt đối không có người, không có chữ), Blender MCP (logo 3D nếu đáng làm), hoặc cài thêm bất cứ thư viện nào giúp video đẹp hơn.
- Có thể dùng vidIQ cho nhạc, giọng đọc và clip AI phụ trợ.

**Đầu ra.**
- **Video:** 45 giây, 1920×1080, 60fps, MP4 có âm thanh.
- **Source project:** gọn gàng, dễ sửa, mỗi cảnh một file, số liệu và màu gom vào một file config.
- **Làm thành dự án riêng,** ví dụ `video-launch/`. Không động vào các bản cũ: `video-assets/`, `docs/submission/video-3-phut-higgsfield.md`, và app trong `FE/`.
- **Ngôn ngữ:** chữ trên màn hình bằng tiếng Anh. Số tiền giữ định dạng Việt Nam (489.900đ).
- **Phần trên máy tính và điện thoại** trình bày như concept visualization: app hiện trong khung điện thoại đặt trên nền, không phải quay màn hình.

**Kiểm tra chất lượng.**
- Trước khi giao, tự xem các frame đại diện và mọi điểm chuyển cảnh. Sửa chỗ chồng chữ, timing gượng hoặc chuyển động thừa.
- Đối chiếu mọi con số trên màn hình với app: 489.900đ, 627.700đ, 110.100đ, 14 bữa, 600.000đ.
- Không có người, tay hay khuôn mặt. Không có logo bên thứ ba: tên siêu thị chỉ là chữ thường.
- Đo loudness âm thanh khoảng −14 LUFS, true peak dưới −1 dBTP.
- Mỗi chuyển động phải phục vụ câu chuyện. Hãy làm tôi bất ngờ.

---

## Tư liệu đính kèm (có sẵn trong repo)

| Đính kèm | File |
|---|---|
| Logo mark | `FE/public/assets/logo-mark.png` |
| Lockup nền sáng / nền tối | `FE/public/assets/logo-light.png`, `FE/public/assets/logo-dark.png` |
| UI điện thoại (14 màn, tiếng Anh, 1170×2532) | `video-assets/screens/01-welcome.png` … `14-guide.png` |
| Clip thao tác thật (tham khảo chuyển động UI) | `video-assets/rec/r01-splash.mp4` … `r10-guide.mp4` |
| Ảnh món (khung đầu cho clip AI) | `FE/public/assets/food/*.jpg` |
| Video mẫu | `C:\Users\PC\Desktop\VOICE AGENT FINAL.mp4` |
| Source UI để dựng lại bằng code | `FE/screens/*.tsx`, `FE/app/globals.css` |

## Ràng buộc thực tế (tại thời điểm 01/12/2026)

- Higgsfield: workspace còn 0 credit, và connector hiện chỉ đọc danh sách model, không tạo được media. Muốn dùng Higgsfield thì phải nạp credit và tạo trên web.
- vidIQ: còn 29 credit (làm mới ngày 27/12/2026). Một clip MiniMax H3 5 giây tốn 40 credit, nhạc 25, giọng đọc 28 cho mỗi 1.000 ký tự.
- Số liệu demo chỉ giữ được đến hết 06/12/2026 (xem `video-assets/README.md`).
