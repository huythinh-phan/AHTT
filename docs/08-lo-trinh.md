# Lộ trình

Pet project, một người làm, không hạn chót (BTC-05). Lộ trình chia theo **mốc có thể dùng được**, mỗi mốc kết thúc bằng một thứ chạy được. Chi tiết việc cho AI agent ở `agent/tasks.md` (chỉ có trên máy).

## Phạm vi theo giai đoạn

| Giai đoạn | Mục tiêu | FR |
|---|---|---|
| **P1 – MVP** | Chạy trọn một giải: import → hạng → bốc thăm → bảng → kết quả → xếp hạng → nhánh → tổng kết; trang công khai | FR-A1–A3, T1–T3, R1–R6, D1–D5, M1–M9, P1–P7 |
| **P2** | Elo, hồ sơ VĐV, lịch sử, thư viện, bốc thăm trình chiếu, danh bạ VĐV, nhân bản giải | FR-T4, R7, D6, P8–P10, E1–E3 |
| **P3** | Bình luận, dự đoán, kiểm duyệt | FR-C1–C3 |

## Mốc

| Mốc | Nội dung | Kết quả chạy được |
|---|---|---|
| **M0 – Nền móng** | Khởi tạo Next.js + TS + Tailwind + Vitest; kết nối Supabase; migration nền; `.env.example`; CI cơ bản | Trang trống deploy được lên Vercel |
| **M1 – Miền** | Toàn bộ `src/domain` + test theo [04](04-quy-tac-nghiep-vu.md) | `npm test` xanh, chưa có UI |
| **M2 – Admin & giải** | Đăng nhập, danh sách giải, tạo/sửa giải + cấu hình, vòng đời trạng thái, audit log | Tạo được giải và đổi trạng thái |
| **M3 – VĐV** | Import CSV, thêm/sửa/rút lui, gán hạng, tên hiển thị, cờ lệ phí, xóa SĐT định kỳ | Có danh sách VĐV chốt |
| **M4 – Bốc thăm & trận bảng** | Bốc thăm có seed + log, hoán đổi, khóa bảng, sinh trận, gán bàn, sắp thứ tự | Có bảng và lịch trận |
| **M5 – Kết quả & nhánh** | Nhập tỷ số, xử thua, xếp hạng, đồng hạng, sinh nhánh, tự điền, hạng 3, tổng kết | Chạy hết một giải giả lập (seed AH14) |
| **M6 – Trang công khai** | Trang chủ, bảng, nhánh, lịch, VĐV, luật, tổng kết, lịch sử giải; banner trạng thái; thiết kế theo [07](07-ui-ux.md) | Có thể chia sẻ link cho giải lần 15 |
| **M7 – Hoàn thiện P1** | E2E smoke, trợ năng, hiệu năng, tài liệu vận hành, sao lưu | **MVP phát hành** |
| **M8 – P2** | Elo, hồ sơ VĐV, thư viện, trình chiếu bốc thăm | |
| **M9 – P3** | Bình luận, dự đoán, kiểm duyệt | |

## Tiêu chí hoàn thành MVP
1. Nhập 15 VĐV của giải lần 14 từ CSV, bốc thăm, nhập đủ kết quả giả lập → ra đúng Nhất/Nhì/Ba.
2. Mọi vector trong [04](04-quy-tac-nghiep-vu.md) có test và pass.
3. Khách không thể thấy SĐT/Cụm nhà/họ tên đầy đủ ở bất kỳ trang hay phản hồi mạng nào.
4. Đổi trạng thái giải sang `ongoing` thì khách thấy banner và không thấy kết quả (khi `results_public = false`).
5. Lighthouse mobile ≥ 90 (hiệu năng, trợ năng) ở trang bảng và sơ đồ.
6. Deploy Vercel + Supabase free chạy ổn định; có hướng dẫn khôi phục.

## Lưu ý thực tế
Giải lần 14 diễn ra ngày 12/12/2026, sớm hơn mọi mốc trên rất nhiều: **lần 14 vẫn chạy bằng quy trình hiện tại**. Website nhắm tới giải kế tiếp; dữ liệu lần 14 dùng làm seed và có thể nhập sau giải.
