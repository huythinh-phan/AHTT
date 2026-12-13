# Tài liệu dự án "Bóng bàn AH"

Website quản lý giải bóng bàn nội bộ ký túc xá: đăng ký → bốc thăm online → nhập kết quả → tự tính xếp hạng/sơ đồ nhánh → tổng kết & lịch sử. Stack: **Next.js + Supabase, deploy Vercel**.

## Thứ tự đọc

| # | File | Nội dung | Ai cần đọc |
|---|---|---|---|
| 1 | [02-dac-ta-website-quan-ly-giai-bong-ban.md](02-dac-ta-website-quan-ly-giai-bong-ban.md) | **Đặc tả cuối v1.0**: mục tiêu, vai trò, vòng đời giải, yêu cầu chức năng/phi chức năng, ngoài phạm vi | Mọi người |
| 2 | [03-quyet-dinh-va-gia-dinh.md](03-quyet-dinh-va-gia-dinh.md) | Nhật ký quyết định (D), giả định (A), câu hỏi mở (O) | Mọi người; **xem trước khi hỏi lại bất cứ điều gì** |
| 3 | [04-quy-tac-nghiep-vu.md](04-quy-tac-nghiep-vu.md) | Luật chuẩn + ví dụ/vector kiểm thử | Người viết logic, test |
| 4 | [05-kien-truc-ky-thuat.md](05-kien-truc-ky-thuat.md) | Stack, kiến trúc, thư mục, bảo mật | Người build |
| 5 | [06-mo-hinh-du-lieu.md](06-mo-hinh-du-lieu.md) | Schema SQL, cấu hình JSON, dữ liệu nhạy cảm | Người build |
| 6 | [07-ui-ux.md](07-ui-ux.md) | Đề bài & kế hoạch thiết kế, trang, copy | Người làm giao diện |
| 7 | [08-lo-trinh.md](08-lo-trinh.md) | Giai đoạn, mốc M0–M9, tiêu chí MVP | Mọi người |
| 8 | [09-kiem-thu.md](09-kiem-thu.md) | Chiến lược & checklist kiểm thử | Người build/test |

## Tài liệu nguồn (lịch sử, không sửa)

| File | Vai trò |
|---|---|
| [01-cau-hoi-phong-van.md](01-cau-hoi-phong-van.md) | Bộ câu hỏi phỏng vấn |
| [tra-loi-phong-van.md](tra-loi-phong-van.md) | Câu trả lời của chủ dự án (mã câu hỏi `BTC-xx`, `TT-xx`…) |
| `../BongbanAH14/Bóng bàn AH 14/` | Hồ sơ gốc giải lần 14: luật, điều lệ, kế hoạch, sơ đồ Excel, bảng chấp, sơ đồ AH2, video bốc thăm (chưa đọc) |
| [data/ah14-seed.json](data/ah14-seed.json) | Dữ liệu mẫu giải lần 14 |

## Dành cho AI agent
Xem `agent/AGENTS.md` – đọc **trước tiên** (thư mục `agent/` chỉ có trên máy, không đưa lên GitHub).

## Quy tắc cập nhật tài liệu
1. Đổi quy tắc/quyết định → sửa [03](03-quyet-dinh-va-gia-dinh.md) trước, sau đó các file phụ thuộc, sau đó code.
2. Đổi schema → sửa [06](06-mo-hinh-du-lieu.md) cùng commit với migration.
3. Mọi ví dụ trong [04](04-quy-tac-nghiep-vu.md) phải có test tương ứng; đổi ví dụ ⇒ đổi test.
