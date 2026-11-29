# Bảng giá nguyên liệu: độ phủ từng siêu thị

Lấy lúc 02:05 ngày 28/11/2026 (giờ VN). Tổng **3.621 sản phẩm** nguyên liệu nấu ăn, từ 2/4 siêu thị.

| Siêu thị | Kết quả | Cách lấy |
|---|---|---|
| **Co.op Online** (cooponline.vn) | ✅ 1.310 sp | Dữ liệu `__NEXT_DATA__` công khai trên 48 trang danh mục `/c/<slug>` (thịt, cá, rau, gia vị…). Mỗi trang chỉ trả 40 sp đầu; trang 2 là gọi API client-side nên không lấy. robots.txt cho phép `/c/`. |
| **Siêu thị GO!** (sieuthi-go.vn) | ✅ 2.311 sp | `https://sieuthi-go.vn/api/products-schema`: JSON-LD công khai mà trang chủ liên kết, chứa cả 12.340 sp. Lọc nguyên liệu nấu ăn theo từ đầu tên. robots.txt `Allow: /`. Giá là giá online GO! (không có danh mục gốc nên danh mục do script tự gán). |
| **Bách Hoá Xanh** | ❌ 0 | Máy chủ ngắt kết nối với mọi request tự động (chống bot). Không vượt rào theo yêu cầu. |
| **WinMart** | ❌ 0 | Trang danh mục chỉ render bằng JS; sản phẩm tải từ API ở tên miền khác, còn `/_next/` bị robots.txt cấm. Không lấy được mà vẫn đúng quy tắc. |

## Số sản phẩm theo nhóm

| category | Co.op | GO! |
|---|---|---|
| thit_heo | 44 | 49 |
| thit_bo | 23 | 27 |
| ga_vit | 36 | 69 |
| ca | 36 | 81 |
| hai_san | 65 | 122 |
| trung | 74 | 12 |
| dau_hu | 26 | 24 |
| rau_la | 98 | 75 |
| cu_qua | 59 | 106 |
| gao_ngu_coc | 88 | 120 |
| bun_mi_pho | 87 | 510 |
| dau_an | 73 | 52 |
| gia_vi | 396 | 649 |
| sua_bo | 109 | 165 |
| che_bien | 96 | 340 |

## Lưu ý khi dùng
- `unit` + `quantity` tách từ tên (1kg → 1000 g, 1L → 1000 ml, "Thùng 30 … 90g" → 2700 g). ~5% dòng không tách được (unit = NULL). Co.op hàng bán theo kg ("Cà tím kg") được gán 1000 g.
- `category` gán bằng từ khoá nên còn ít dòng lệch (vd. mì ăn liền, cháo gói nằm chung nhóm). Nên lọc thêm khi AI ghép nguyên liệu, hoặc ưu tiên Co.op cho đồ tươi (đúng danh mục gốc).
- Giá là giá online tại thời điểm lấy, gồm cả giá khuyến mãi. Chạy lại script để cập nhật (mất ~2 phút, nghỉ 1.5s/request).

## File
- `prices.csv`, `prices.json`: store, name, category, unit, quantity, price_vnd, url, scraped_at
- `seed_prices.sql`: tạo bảng `public.store_prices` (có cột tính sẵn `price_per_unit` = giá/g hoặc giá/ml) + insert, upsert theo `url`. Đã chạy thử trên Postgres 16 OK.
- `scrape_prices.py`: `python3 scrape_prices.py <thư_mục_ra>` (chỉ dùng thư viện chuẩn Python).
