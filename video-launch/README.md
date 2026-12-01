# Savory: launch film 3:00 ("AI is the core")

Video giới thiệu Savory dài 3 phút, 1920×1080, 60 fps, có giọng đọc, nhạc và hiệu ứng âm thanh. Đây là dự án riêng: không sửa gì trong `FE/`, `video-assets/` hay các bản video cũ, chỉ đọc tư liệu từ `video-assets/`.

**File xuất:** `out/savory-launch-3min.mp4`

## Cấu trúc

| File | Nội dung |
|---|---|
| `config.js` | Màu, số liệu demo, lời đọc (giờ bắt đầu từng câu), lưới nhịp 110 BPM, cách cắt nhạc. **Sửa ở đây trước.** |
| `lib.js` | Easing, camera, điện thoại, chữ động, logo SVG tách lớp, nền vòng tròn, chuyển cảnh vòng cung, phụ đề |
| `scenes/a-hook.js` | 0:00–0:14.7 · "What's for dinner?", ba vấn đề bị gạch |
| `scenes/b-reveal.js` | 0:14.7–0:25 · màn chào thật đúng cú drop, "AI is the core." |
| `scenes/c-ai-core.js` | 0:25–1:30 · nhận việc → dị ứng 2 lớp → engine trực tiếp → RAG pgvector → GPT-4o mini → khoá ngân sách → học khẩu vị và đổi món → "Retrieve. Reason. Verify. Learn." |
| `scenes/d-features.js` | 1:30–2:02 · thực đơn, lịch tháng, công thức, so giá Co.op/GO!, VietQR + SePay, sổ tiết kiệm |
| `scenes/e-architecture.js` | 2:02–2:30 · sơ đồ kiến trúc: Vercel, Next.js, API, lib/ai, lib/payments, lib/wallet, Supabase, OpenAI, SePay |
| `scenes/f-finale.js` | 2:30–3:00 · mọi màn hình → con số → logo hiện ra đúng cú hit cuối của nhạc |
| `tools/render.mjs` | Render từng khung bằng Chrome đã cài sẵn (playwright-core), ghi `audio/sfx.json` |
| `tools/sfx.py` | Tổng hợp hiệu ứng âm thanh (pop, tick, whoosh, riser, impact, ting…) → `audio/sfx.wav` |
| `tools/mix.py` | Nhạc + giọng + hiệu ứng, chuẩn hoá −14 LUFS / −1,6 dBTP, `--mux` để ghép vào video |
| `proxy/` | Clip màn hình thật ở 60 fps, toàn khung khoá (tạo lại bằng lệnh bên dưới, không commit) |

**Ngôn ngữ chuyển động:** đường cong của chiếc bát trong logo. Nó xuất hiện trong:
- vòng tròn nền và vòng "AI is the core";
- vòng xoay của bảng AI CORE;
- quỹ đạo đồng 110.100đ bay vào sổ tiết kiệm;
- chuyển cảnh vòng cung quét kín khung;
- các vòng hội tụ thành chiếc bát ở cảnh logo, với ba khe trên mũ sáng theo ba màu bữa sáng, trưa, tối.

## Giọng đọc intro mới (chờ thay)

Intro hiện dùng tạm 3 câu Sarah cũ (`line-00`, `line-01`, `line-04` trong `config.js`). Kịch bản giọng mới bên dưới khớp với hình: match cut "meal prep" → tin thời sự → điện thoại phá chữ.

Tạo bằng vidIQ, giọng **Sarah** (voiceId `EXAVITQu4vr4xnSDxMaL`), mỗi câu một file. Tổng khoảng 210 ký tự, tốn 28 credit.

| File | Bắt đầu (giây) | Câu |
|---|---|---|
| `intro-00` | 0.5 | Meal prep. Every week, the same question. |
| `intro-01` | 5.1 | Food and dining costs are up almost five percent this year. |
| `intro-02` | 8.9 | And the world still wastes a billion meals a day. |
| `intro-03` | 12.0 | Meal prep shouldn't be this hard. |

Khi có file: chép vào `../video-assets/vo/`, rồi thay 3 dòng `line-00`, `line-01`, `line-04` trong `config.js` bằng 4 dòng trên. Sau đó chạy:

```powershell
python tools/mix.py --mux
```

Không cần render lại hình. Riêng phụ đề nằm trong hình, nên muốn phụ đề khớp câu mới thì phải render lại.

Nguồn số liệu trong câu:
- "almost five percent": nhóm ăn uống và dịch vụ ăn uống tăng 4,61% trong 10 tháng 2026 (VnExpress International).
- "a billion meals a day": UNEP Food Waste Index 2024.

## Làm lại video

```powershell
cd video-launch
npm install
node tools/render.mjs stills 20 60 175.3   # xem nhanh vài khung → out/stills/
node tools/render.mjs video                # 0 → 180 s, 60 fps → out/picture.mp4 (~15 phút)
python tools/sfx.py                        # hiệu ứng theo audio/sfx.json
python tools/mix.py --mux                  # → out/savory-launch-3min.mp4
```

Tạo lại `proxy/` khi quay lại màn hình app:

```powershell
foreach ($f in Get-ChildItem ..\video-assets\rec\*.mp4) { ffmpeg -y -i $f.FullName -vf "fps=60,scale=-2:1600" -c:v libx264 -g 1 -crf 18 -an "proxy\$($f.Name)" }
```

## Nguồn tư liệu

- **Màn hình và clip app:** `../video-assets/screens`, `../video-assets/rec`. App ở chế độ tiếng Anh, tài khoản demo, thực đơn 489.900đ. Riêng clip AI quay trên Vercel vì local thiếu `OPENAI_API_KEY`.
- **Giọng đọc:** vidIQ, giọng "Sarah". File `line-*` và `core-*` nằm trong `../video-assets/vo/`.
- **Nhạc:** vidIQ, 110 BPM, file `../video-assets/music/savory-bg.mp3`. Cắt đúng bội số ô nhịp để mọi chuyển cảnh rơi đúng phách.
- **Clip AI tủ lạnh:** vidIQ, MiniMax H3, file `../video-assets/ai/S01.mp4`.
- **Chi tiết kỹ thuật được nói trong video:** đã đối chiếu với code.
  - `lib/ai/plan.ts`, `lib/ai/rag.ts`, `lib/ai/dietary-compiler.ts`, `lib/ai/embed.ts`.
  - `supabase/migrations/*`: 14 bảng, `match_recipes`, `activate_plan`, `confirm_order_payment`, `transfer_to_savings`.
- **Tên món trong cảnh "Allergy guard"** (Canh chua tôm, Gỏi cuốn tôm…) chỉ là ví dụ minh hoạ cho bộ lọc, không phải dữ liệu demo.
