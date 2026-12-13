# Chiến lược kiểm thử

## 1. Kim tự tháp

| Lớp | Công cụ | Phạm vi | Bắt buộc |
|---|---|---|---|
| Unit – miền | Vitest | Mọi hàm trong `src/domain`; **mọi vector ở [04](04-quy-tac-nghiep-vu.md)** | Có |
| Unit – DTO/riêng tư | Vitest | DTO công khai không có trường nhạy cảm | Có |
| Tích hợp | Vitest + Supabase local | Server actions chính (bốc thăm→khóa, nhập kết quả→nhánh, tổng kết) | Có cho M4–M5 |
| E2E smoke | Playwright | Luồng admin chính + xem công khai | Có ở M7 |
| Thủ công | Danh sách ở §4 | Trước mỗi giải | Có |

## 2. Unit test miền (tối thiểu)

| Module | Trường hợp phải có |
|---|---|
| `handicap` | 6 dòng ở 04 §3.3; BO1/BO3/BO5 cắt đúng độ dài; cùng hạng = 0; đổi vị trí p1/p2 vẫn đúng giver |
| `set-match` | 10 dòng hợp lệ/không ở 04 §2.2; 4 dòng có chấp; 6 dòng trận ở 04 §4; không cho set thừa |
| `standings` | Ví dụ A (04 §5.3) từng số; Ví dụ B cần tiebreak; Ví dụ C bỏ qua; xử thua cộng set `ceil(bo/2)` |
| `draw` | Cùng seed → cùng kết quả; sĩ số theo bảng 04 §6.1; chế độ rải hạng chia đều A/B/C tối đa chênh 1; không mất/trùng VĐV |
| `round-robin` | n=4 đúng thứ tự mẫu; n trận = n(n−1)/2; mỗi cặp đúng 1 lần; n=3, n=5 |
| `bracket` | 4 bảng → TK1–TK4/BK1–BK2/CK đúng nguồn (04 §8.1); 2 bảng (04 §8.2); điền người thắng |
| `placements` | Đồng hạng 3 vs tranh hạng 3; nhãn đúng |
| `elo` | Bảng điểm mặc định; idempotent khi chạy lại; khởi điểm theo hạng |
| `names` | Bảng 04 §12 |
| `config-schema` | Từ chối cấu hình thiếu bảng chấp/BO sai |

## 3. Dữ liệu kiểm thử
- [data/ah14-seed.json](data/ah14-seed.json): 15 VĐV, 4 bảng.
- Khi viết test "chạy hết giải", **sinh kết quả giả lập có seed cố định** để kết quả tái lập; thêm 1 kịch bản bắt buộc có đồng hạng 3 người ở bảng 3 người.

## 4. Kiểm tra riêng tư (chạy trước mỗi lần phát hành)
- [ ] Tìm chuỗi `phone`, `cluster`, `full_name` trong mọi DTO và HTML trả về của trang công khai → không có.
- [ ] Bundle JS client không chứa `SUPABASE_SERVICE_ROLE_KEY` hay `server-only` module.
- [ ] RLS bật ở mọi bảng; gọi API Supabase bằng anon key tới bảng bất kỳ → bị từ chối/rỗng.
- [ ] Route `/admin/*` và mọi server action trả lỗi khi chưa đăng nhập.
- [ ] Cron xóa SĐT chạy và xóa đúng bản ghi hết hạn.

## 5. Kiểm tra thủ công trước giải
- [ ] Import CSV mẫu Google Form (tên có dấu, cột trống Cụm nhà).
- [ ] Bốc thăm → lưu `draw_logs`; bốc lại với cùng seed ra cùng kết quả.
- [ ] Nhập một trận có chấp A→C, set 3-2-3 hiển thị đúng điểm bắt đầu.
- [ ] Sửa kết quả trận đã ảnh hưởng nhánh → có cảnh báo và log.
- [ ] Xem trang công khai trên điện thoại thật (Android + iOS) và mạng 4G.

## 6. Tiêu chí chất lượng
Độ phủ miền ≥ 90%; lint không lỗi; type-check không lỗi; không `any` ngầm trong `src/domain`.
