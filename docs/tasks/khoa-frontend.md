# Khoa — Frontend engineer (Savory)

> Đọc [PROJECT.md](./PROJECT.md) trước, nhất là **mục 6 (contract)** và [DESIGN.md](./DESIGN.md). File này chỉ ghi phần việc của Khoa.
> **Hướng GUI đã chốt cho Savory:** Tinh thần Apple/Bevel (`DESIGN.md`, font hệ thống SF Pro/Inter, bo góc `22–32px`, nút pill) kết hợp chất app nấu ăn thật (Crouton/Jow/KptnCook): nền kem bếp ấm `#FAF6F0`, thẻ trắng nổi `#FFFFFF`, chữ/nút đậm `#191A18`, cam đất `#E84C2B`, xanh tiết kiệm `#15803D`, ảnh món ăn full-bleed 16:10.

## Phạm vi

- `app/(landing)/` — landing page dạng web thường (kèm nút **Xem Demo tự chạy 8 bước** và **Tự tạo thực đơn**)
- `app/workspace/layout.tsx` — **khung điện thoại** chứa toàn bộ app (4 tab: `Thực đơn · Công thức · Giỏ hàng · Ví`)
- `app/workspace/demo/` — **chế độ Demo tự chạy 8 bước** từ đầu đến cuối + nút **Xem lại Demo**
- `app/workspace/onboarding/` (5 bước), `app/workspace/plan/`, `app/workspace/recipes/`, `app/workspace/recipe/[id]/`, chấm sao + feedback AI (≤ 3 sao)
- `components/` dùng chung (Button, Card, Stars, MoneyText, ProgressRing, Loading, Empty, ErrorBox)
- Slide + dựng video (cùng cả đội) ngày 1/12

Không sửa: `app/api/**`, `lib/ai/**`, `lib/payments/**`. Màn giỏ hàng/QR/ví do Dũng làm, nhưng nằm trong khung điện thoại của Khoa.

---

## Thứ 7, 28/11 — Nền móng

**Sáng**
- [ ] Pull repo Dũng tạo, chạy local được, cài Tailwind + shadcn/ui.
- [ ] Landing `/`: hero photo-led (lưới 2×2 ảnh món Việt kèm giá & tag), luồng 4 chặng tương tác, dải tối *Savory Intelligence*, nút **"Xem Demo tự chạy (8 bước)"** → `/workspace/demo`, nút **"Tự tạo thực đơn ngay"** → `/workspace/onboarding`.
- [ ] Chế độ **Demo tự chạy (`/workspace/demo`)**: tự động chạy tuần tự đủ 8 bước từ đầu đến cuối (chọn gia đình → dị ứng → bếp & ngân sách → AI loading 5 bước → Plan 7 ngày → Công thức & chấm sao → Giỏ hàng & VietQR → Sổ tiết kiệm), luôn có nút **Xem lại Demo**, Tạm dừng/Tiếp tục, và nút **Tự thử →**.
- [ ] Khung điện thoại `/workspace`: desktop hiển thị khung ~390×844 ở giữa màn hình; trên điện thoại thật thì full màn hình (không khung). Có thanh tab dưới: **Thực đơn · Công thức · Giỏ hàng · Ví**.

**Chiều**
- [ ] Màn đăng nhập/đăng ký (Supabase Auth email + mật khẩu; Dũng cấp client).
- [ ] Onboarding 5 màn, lưu tạm state giữa các màn:
  1. **Gia đình & mục tiêu:** nhập số **Người lớn (Adult)** và **Trẻ em (Children)** (vừa bấm `−/+` vừa cho phép gõ số trực tiếp, không giới hạn cứng, chỉ hiện cảnh báo khi số liệu bất hợp lý). Chọn mục tiêu ăn uống: thẻ đang chọn đổi màu nền đậm `#191A18` + badge `✓ Đã chọn`, bấm vào mục tiêu mở bảng thông số dinh dưỡng (Calo, Đạm, Tinh bột, Béo) cho phép tự chỉnh (sáng viền + nhãn `Đã chỉnh`) hoặc bấm "Bỏ qua để AI tự tính"; kèm nút riêng **"Không, cứ giữ đơn giản"** để bỏ qua phần mục tiêu sang ngay bước sau.
  2. **Lịch ăn tuần:** chọn số bữa ăn trong ngày (`Sáng / Trưa / Tối`) và các ngày nấu trong tuần (`T2 → CN`).
  3. **Ăn uống & khẩu vị:** chế độ ăn đa dạng (`Bình thường`, `Eat Clean`, `Giàu đạm`, `Ăn chay`, `Thuần chay`, `Keto`, `Low-Carb`, `Địa Trung Hải`, `Ít đường`), **Phong cách ẩm thực** chọn 1 hoặc nhiều kèm mũi tên xổ vùng miền (**Việt Nam**: Bắc / Trung / Nam; **Á Đông**: Hàn / Nhật / Thái / Hoa; **Âu – Mỹ**: Mì Ý, áp chảo, salad, sandwich), dị ứng & món không thích (có icon nguyên liệu sinh động + gõ thêm).
  4. **Nguyên liệu có sẵn tại nhà (Tủ lạnh số):** 6 gia vị cơ bản tick sẵn + nguyên liệu tồn ở nhà có icon + nút bỏ qua.
  5. **Bếp & tiền:** danh sách 10 thiết bị bếp đa dạng (bếp gas/từ, nồi cơm điện, nồi chiên không dầu, chảo chống dính, lò vi sóng, lò nướng, máy xay sinh tố, nồi áp suất, nồi lẩu điện, xửng hấp), thời gian nấu tối đa, **ngân sách tuần** (gợi ý nhanh 400k / 600k / 900k, có cả **nút tăng/giảm `−/+` (±50k)** lẫn ô nhập trực tiếp mượt không dính số `0` khi xoá trắng).

**Tối**
- [ ] Submit onboarding → `POST /api/profile` (body đúng kiểu `Profile`). Validate: ngân sách ≥ 100.000đ, cảnh báo mềm nếu số người bất hợp lý.
- [ ] Vào lại app khi đã có profile thì bỏ qua onboarding, đi thẳng màn Plan.

✅ **Mốc:** điền 3 màn → bản ghi `profiles` có trong Supabase, chạy trên link Vercel.

## Chủ nhật, 29/11 — Màn AI

**Sáng** (dùng mock `lib/mocks/plan.json` của Đăng nếu API chưa xong)
- [ ] Màn **Plan tuần**: chọn ngày (T2–CN), mỗi ngày 3 bữa dạng thẻ (ảnh, tên món, kcal, giá ước tính, 1 dòng "vì sao AI chọn"). Đầu màn: thanh **ngân sách** (đã dùng / tổng), câu `summary` của AI.
- [ ] Nút **"Tạo plan"** → `POST /api/plan/generate`. Màn chờ có các bước chữ ("Đang đọc khẩu vị... Đang chọn món... Đang tính giá...") vì có thể mất 10–20 giây.

**Chiều**
- [ ] Màn **Công thức** `/workspace/recipe/[id]`: ảnh, thời gian nấu, **2 nút Lưu món (Save) & Chia sẻ (Share)** (không để nút Bắt đầu nấu / Giỏ hàng ở đầu trang), **bộ đổi khẩu phần** (− / +) gọi `GET /api/recipes/[id]?servings=n`, danh sách nguyên liệu, macros (kcal, đạm, tinh bột, béo), các bước nấu có số thứ tự, số phút và **ghi rõ nguồn lấy công thức từ đâu** (kèm link gốc).
- [ ] Món lấy từ web (`source: 'web'`) hiện nhãn "AI tìm trên web" + link nguồn.
- [ ] Nút **"Đổi món"** trên thẻ bữa ăn → `POST /api/plan/swap` (nếu Đăng kịp, không thì ẩn).

**Tối**
- [ ] Chấm sao 1–5 sau khi xem công thức / trên thẻ bữa đã qua → `POST /api/ratings`. **Khi chấm ≤ 3 sao: tự động hiện ô nhập Feedback (kèm gợi ý nhanh) gửi cho AI** để AI học khẩu vị và điều chỉnh thực đơn tuần sau.
- [ ] Mục nhỏ **"AI hiểu bạn thế nào"** trên màn Plan hoặc Ví: hiển thị `GET /api/taste` (summary + tag thích/không thích).
- [ ] Màn **Giỏ hàng** (phối hợp với Dũng): có **logo siêu thị** (BHX, WinMart, GO!, Co.op) và **icon đường dẫn (URL)** trên từng sản phẩm để người dùng bấm qua trang bán hàng của siêu thị kiểm chứng giá thật.

✅ **Mốc:** nhập ngân sách 600k → thấy plan 7 ngày, bấm vào món xem được công thức, đổi khẩu phần đúng.

## Thứ 2, 30/11 — Ghép fintech + chạy thử

**Sáng**
- [ ] Nút **"Tạo giỏ hàng"** trên màn Plan → điều hướng sang màn giỏ hàng của Dũng.
- [ ] Rà lại trạng thái rỗng / lỗi / đang tải cho mọi màn của mình (dùng `error.message` tiếng Việt từ API).

**Chiều**
- [ ] Cùng Dũng thống nhất thanh tab, header, định dạng tiền (`600.000đ`) dùng chung `components/MoneyText`.
- [ ] Kiểm tra trên điện thoại thật (Safari iOS + Chrome Android) và desktop.

**Tối**
- [ ] Chạy thử end-to-end với cả đội, ghi lỗi vào một danh sách chung, sửa lỗi phần mình.

✅ **Mốc:** đi hết luồng khai báo → plan → công thức → giỏ hàng → thanh toán → tiết kiệm không gãy ở màn nào.

## Thứ 3, 1/12 — Hoàn thiện & nộp

- [ ] **8–12h:** áp GUI theo ý tưởng của Tuấn (màu, font, logo, ảnh món). Hoàn thiện landing: hero, cách hoạt động 3 bước, ảnh chụp app, nút dùng thử. **12h ngừng thêm tính năng.**
- [ ] **12–16h:** dựng slide 10 trang cùng cả đội (gợi ý: vấn đề → giải pháp → demo flow → AI hoạt động thế nào → fintech → kiến trúc → số liệu thử → Future pathway → đội → cảm ơn). Xuất PDF.
- [ ] **16–19h:** quay màn hình luồng thật, dựng video ≤ 3 phút cùng Đăng.
- [ ] Kiểm tra link trên máy khác và mạng 4G trước 20h.

---

## Phụ thuộc

| Cần | Từ ai | Khi nào | Nếu chưa có |
|---|---|---|---|
| Repo, Vercel, Supabase client, `lib/types.ts` | Dũng | 28/11 sáng | Tạo tạm Next.js local |
| `POST/GET /api/profile` | Dũng | 28/11 tối | Lưu tạm localStorage |
| `lib/mocks/plan.json`, `recipe.json` | Đăng | 28/11 chiều | Tự viết mock đúng kiểu `WeeklyPlan`, `Recipe` |
| `/api/plan/*`, `/api/recipes/*`, `/api/ratings`, `/api/taste` | Dũng + Đăng | 29/11 chiều | Dùng mock |
| Ý tưởng GUI | Tuấn | trước 1/12 sáng | Giữ style tối giản |

## Tiêu chí hoàn thành chung

- Mọi màn có 3 trạng thái: đang tải, rỗng, lỗi.
- Không có chữ tiếng Anh lọt ra giao diện; tiền định dạng `600.000đ`.
- Khung điện thoại hiển thị đúng trên màn 1366px và 1920px; trên điện thoại thật thì full màn hình.
- BGK vào landing → bấm "Dùng thử nhanh" → thấy plan trong ≤ 3 lần bấm.
