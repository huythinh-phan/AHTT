# Đặc tả yêu cầu – Website "Bóng bàn AH" (bản cuối v1.0)

| | |
|---|---|
| **Phiên bản** | 1.0 – đã tổng hợp từ tài liệu giải lần 14 + [tra-loi-phong-van.md](tra-loi-phong-van.md) + 4 quyết định bổ sung |
| **Ngày** | 11/12/2026 |
| **Thay thế** | Bản nháp 0.1 (trước phỏng vấn) |
| **Tài liệu liên quan** | [03 Quyết định & giả định](03-quyet-dinh-va-gia-dinh.md) · [04 Quy tắc nghiệp vụ](04-quy-tac-nghiep-vu.md) · [05 Kiến trúc](05-kien-truc-ky-thuat.md) · [06 Dữ liệu](06-mo-hinh-du-lieu.md) · [07 UI/UX](07-ui-ux.md) · [08 Lộ trình](08-lo-trinh.md) · [09 Kiểm thử](09-kiem-thu.md) |

Ký hiệu giai đoạn: **P1** = MVP · **P2** = sau MVP · **P3** = sau nữa.

---

## 1. Tổng quan

### 1.1 Mục tiêu
Website thay cách làm hiện tại (Google Form + Zalo + giấy) để Ban tổ chức (BTC) quản lý giải bóng bàn nội bộ ký túc xá, và để mọi người xem thông tin giải.

Thành công khi:
1. Bốc thăm chia bảng **online**, có lưu log, thay bốc giấy.
2. Chỉ cần **nhập kết quả (tỷ số từng set)**, hệ thống tự tính chấp điểm, bảng xếp hạng, đồng hạng, sơ đồ nhánh và người thắng chung cuộc.
3. Có **bảng tổng kết** sau mỗi giải và lưu lịch sử các giải.
4. Mọi người xem được danh sách VĐV, hạng, mức chấp, lịch, kết quả, bảng xếp hạng, sơ đồ nhánh.

### 1.2 Bối cảnh
- Giải do CLB Bóng bàn AH (Chủ nhiệm: Nguyễn Ngọc Tuân) phối hợp BQL Cụm nhà AH tổ chức; giải lần 14 diễn ra **15:00 ngày 12/12/2026** (lịch cũ 05/12 đã dời), 4 bàn, tối đa từng gặp 16 VĐV.
- Đây là **pet project** của một người; không có ngân sách, không hạn chót; ưu tiên hạ tầng miễn phí.
- Tên hiển thị: **"Bóng bàn AH"**. Chưa có logo/màu/slogan → cần đề xuất (xem [07](07-ui-ux.md)).
- Chỉ tiếng Việt.

### 1.3 Người dùng và nguyên tắc cốt lõi
- Người nhập liệu duy nhất là **hai admin** (Tuân + chủ dự án); mọi người khác chỉ **xem**, ngoại trừ bình luận/dự đoán ẩn danh ở P3.
- Kết quả nhập **sau giải** (hoặc trong giải) bằng tay, **không cần ghi điểm trực tiếp, không cần live**. Không cần vai trò trọng tài trên hệ thống.
- Mọi quy tắc phải **cấu hình được theo từng giải** (BTC thường điều chỉnh theo thực tế).
- **Riêng tư:** không bao giờ hiển thị số điện thoại; tên hiển thị mặc định chỉ "Tên đệm + Tên".

---

## 2. Vai trò & quyền

| Vai trò | Cách có tài khoản | Quyền |
|---|---|---|
| **Super admin** (chủ dự án) | Tạo thủ công trong Supabase | Toàn quyền, kể cả xóa giải, lùi trạng thái, cấp tài khoản admin |
| **Admin** (Tuân) | Super admin cấp | Tạo và quản lý giải: đăng ký, hạng, bốc thăm, kết quả, thư viện, kiểm duyệt |
| **Khách** (mọi người) | Không cần tài khoản | Xem trang công khai; (P3) bình luận/dự đoán bằng biệt danh |

Tối đa 2 tài khoản admin. Không có đăng ký công khai, không có tài khoản VĐV.

---

## 3. Vòng đời một giải

```
draft ─► registration ─► locked ─► drawn ─► ongoing ─► completed
```

| Trạng thái | Ý nghĩa | Admin làm được | Khách thấy |
|---|---|---|---|
| `draft` | Đang soạn | Sửa thông tin & cấu hình | Không hiển thị |
| `registration` | Đang thu đăng ký (Google Form ngoài web) | Nhập/import VĐV, gán hạng | Thông tin giải, danh sách VĐV đã xác nhận |
| `locked` | Đã chốt danh sách (Tuân chốt trước giải 1–2 ngày) | Sửa hạng, chuẩn bị bốc thăm | Danh sách VĐV chính thức |
| `drawn` | Đã bốc thăm & khóa bảng; sinh trận vòng bảng | Hoán đổi (trước khi khóa), sắp thứ tự trận, gán bàn | Bảng, lịch, mức chấp; (P3) mở dự đoán |
| `ongoing` | Giải đang diễn ra | Nhập kết quả, xử lý đồng hạng, sinh vòng loại trực tiếp | **Banner "Giải đang diễn ra"**; kết quả chỉ hiện nếu admin bật `results_public` |
| `completed` | Đã tổng kết | Sửa kết quả (có log), cập nhật Elo (P2) | Toàn bộ kết quả, bảng tổng kết |

Quy tắc chuyển trạng thái xem [04 §9](04-quy-tac-nghiep-vu.md).

---

## 4. Yêu cầu chức năng

### 4.1 Xác thực & quản trị
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-A1 | Admin đăng nhập bằng email + mật khẩu (Supabase Auth). Khu `/admin` yêu cầu đăng nhập; không có đăng ký công khai. | P1 |
| FR-A2 | Hai vai trò `super_admin`, `admin` (bảng `admin_users`). | P1 |
| FR-A3 | **Nhật ký thao tác** cho: bốc thăm, sửa kết quả, đổi hạng, hoán đổi bảng, chuyển trạng thái, xóa. Lưu người làm, trước/sau. | P1 |

### 4.2 Quản lý giải
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-T1 | Tạo/sửa giải: tên, lần thứ, thời gian, địa điểm, mô tả, lệ phí (mặc định 15.000đ), cấu hình luật (số bảng, số người đi tiếp, BO mỗi vòng, bảng chấp điểm, điểm Elo). | P1 |
| FR-T2 | Chuyển trạng thái theo vòng đời mục 3 với kiểm tra điều kiện. | P1 |
| FR-T3 | Cờ `results_public`: bật/tắt hiển thị kết quả cho khách. Mặc định tắt khi `ongoing`, tự bật khi `completed`. | P1 |
| FR-T4 | Nhân bản cấu hình từ giải trước. | P2 |

### 4.3 VĐV & đăng ký
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-R1 | **Import CSV** xuất từ Google Form (Họ tên, Cụm nhà [tùy chọn], SĐT); có màn xem trước, báo lỗi/trùng, ghép với VĐV đã có hoặc tạo mới. | P1 |
| FR-R2 | Thêm tay, sửa, đánh dấu rút lui (`withdrawn`) trong khi giải ở `registration`/`locked`. | P1 |
| FR-R3 | Gán hạng A/B/C cho VĐV (do Tuân quyết định); lưu lịch sử đổi hạng. VĐV chưa có hạng bị cảnh báo, không cho khóa danh sách. | P1 |
| FR-R4 | Tên hiển thị tự suy ra "Tên đệm + Tên" (bỏ họ), admin sửa được; biệt danh tùy chọn do admin đặt. | P1 |
| FR-R5 | Cờ `fee_paid` (lệ phí) – chỉ admin thấy. | P1 |
| FR-R6 | **Xóa SĐT sau 30 ngày** kể từ khi giải kết thúc (tác vụ định kỳ). Họ tên giữ lại cho lịch sử. | P1 |
| FR-R7 | Trang quản lý toàn bộ VĐV (danh bạ), gộp trùng. | P2 |

### 4.4 Bốc thăm & vòng bảng
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-D1 | Chọn số bảng (mặc định 4; hỗ trợ 2 và 4), xem trước số người mỗi bảng (chênh nhau ≤ 1). | P1 |
| FR-D2 | Bốc thăm ngẫu nhiên có **seed** lưu lại; tùy chọn "rải đều hạng" (A/B/C chia đều giữa các bảng). Lưu `draw_logs` (seed, đầu vào, kết quả, người thực hiện). Có thể bốc lại khi chưa khóa. | P1 |
| FR-D3 | Chỉnh tay (hoán đổi 2 VĐV khác bảng) trước khi khóa, có log. | P1 |
| FR-D4 | Khóa bảng → sinh trận vòng tròn một lượt trong mỗi bảng (BO3, mức chấp snapshot theo hạng). | P1 |
| FR-D5 | Gán số bàn cho từng bảng (mặc định bảng A→bàn 1…) và sắp thứ tự trận trong bảng (admin quyết định, không có quy ước cố định). | P1 |
| FR-D6 | Màn hình bốc thăm trình chiếu (lật từng VĐV vào bảng). | P2 |

### 4.5 Kết quả, xếp hạng, loại trực tiếp
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-M1 | **Nhập tỷ số từng set** của một trận; hệ thống kiểm tra hợp lệ (11 điểm, hơn 2; đã gồm điểm chấp), tự suy ra người thắng. Hiển thị mức chấp & điểm bắt đầu mỗi set để người nhập đối chiếu. | P1 |
| FR-M2 | Ghi nhận **xử thua** (vắng mặt/trễ) với tỷ số mặc định, có ghi chú. | P1 |
| FR-M3 | Sửa/xóa kết quả đã nhập (có cảnh báo ảnh hưởng đến bảng/nhánh phía sau, có log). | P1 |
| FR-M4 | **Bảng xếp hạng** từng bảng tự tính: trận, thắng, thua, điểm, set thắng/thua, hiệu số; đánh dấu người đi tiếp. | P1 |
| FR-M5 | **Phát hiện đồng hạng** cần phân định: tự tạo trận đánh thêm vòng tròn BO1 giữa những người bằng nhau; nếu vẫn bằng thì công cụ **bốc thăm** (có log). | P1 |
| FR-M6 | Khi vòng bảng xong, nút **"Tạo vòng loại trực tiếp"** điền VĐV theo sơ đồ cố định (Nhất A–Nhì B…). | P1 |
| FR-M7 | Khi một trận loại trực tiếp có kết quả, người thắng tự điền vào ô vòng sau. | P1 |
| FR-M8 | Sau bán kết, admin chọn: **đồng hạng 3** (chia giải) hoặc **tạo trận tranh hạng 3**. | P1 |
| FR-M9 | Kết thúc giải: sinh **bảng tổng kết** (Nhất, Nhì, hạng 3/đồng hạng 3, hạng 5–8…, thứ hạng vòng bảng); khóa giải. | P1 |

### 4.6 Trang công khai
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-P1 | Trang chủ: giải hiện tại/gần nhất, thời gian, địa điểm, **trạng thái giải** (banner khi đang diễn ra), điều hướng nhanh. | P1 |
| FR-P2 | Danh sách VĐV (tên hiển thị, biệt danh, hạng). **Không** hiện SĐT, Cụm nhà. | P1 |
| FR-P3 | Bảng đấu: thành viên, bảng xếp hạng, lịch/kết quả từng bảng. | P1 |
| FR-P4 | Sơ đồ nhánh loại trực tiếp trực quan. | P1 |
| FR-P5 | Lịch (thứ tự trận, bàn) và **mức chấp** từng trận. | P1 |
| FR-P6 | Trang luật & bảng chấp điểm, giải thưởng (không ghi số tiền, theo A-06; admin ghi trong mô tả giải nếu muốn), sơ đồ địa điểm AH2 (ảnh). | P1 |
| FR-P7 | Tổng kết giải & danh sách các giải đã qua (Nhất/Nhì/Ba mỗi giải). | P1 |
| FR-P8 | Hồ sơ VĐV: hạng, Elo, các giải đã dự, thành tích. | P2 |
| FR-P9 | Bảng xếp hạng Elo toàn thời gian. | P2 |
| FR-P10 | Thư viện ảnh/video (link Google Drive hoặc YouTube do admin dán). | P2 |

### 4.7 Elo (P2)
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-E1 | "Elo đơn giản": khi tổng kết giải, mỗi VĐV được cộng điểm theo **thứ hạng chung cuộc** (bảng điểm cấu hình được). Đồng hạng 3 chia đôi điểm hạng 3 & 4. Lưu `rating_events`. | P2 |
| FR-E2 | Elo khởi điểm theo hạng (C 1000 / B 1100 / A 1200). Elo chỉ để tham khảo, **không** thay đổi hạng A/B/C hay mức chấp. | P2 |
| FR-E3 | Nhập giải cũ chỉ với kết quả cuối (không có trận chi tiết) để dựng lịch sử/Elo. | P2 |

### 4.8 Tương tác khán giả (P3)
| ID | Yêu cầu | GĐ |
|---|---|---|
| FR-C1 | **Bình luận** trước/sau trận (gắn với trận hoặc giải) bằng biệt danh, không cần tài khoản; chống spam (giới hạn tần suất, honeypot). | P3 |
| FR-C2 | **Dự đoán kết quả**: dự đoán người vô địch và người thắng từng trận vòng bảng; mở sau `drawn`, **khóa khi giải sang `ongoing`**; tính điểm sau khi có kết quả; bảng xếp hạng người dự đoán theo giải. | P3 |
| FR-C3 | Admin kiểm duyệt: ẩn/xóa bình luận, chặn biệt danh/thiết bị. | P3 |

---

## 5. Yêu cầu phi chức năng

| ID | Yêu cầu |
|---|---|
| NFR-01 | **Mobile-first**, tải nhanh trên 4G; trang công khai render phía server, cache theo giải. |
| NFR-02 | **Tiếng Việt** toàn bộ giao diện; font phải hiển thị đúng dấu. |
| NFR-03 | **Riêng tư:** SĐT chỉ ở bảng riêng, chỉ code admin đọc, xóa sau 30 ngày; API công khai dùng DTO không chứa trường nhạy cảm. |
| NFR-04 | **Chi phí 0đ:** Vercel Hobby + Supabase free; không dịch vụ trả phí. |
| NFR-05 | **Cấu hình được:** luật theo giải lưu JSON có schema, không hard-code trong UI. |
| NFR-06 | **Đúng đắn:** logic nghiệp vụ là hàm thuần có kiểm thử; các ví dụ ở [04](04-quy-tac-nghiep-vu.md) phải pass. |
| NFR-07 | **Truy vết:** thao tác quan trọng có audit log; bốc thăm tái lập được từ seed. |
| NFR-08 | **Trợ năng:** tương phản đạt WCAG AA, focus bàn phím rõ, hạng không chỉ dựa màu, tôn trọng `prefers-reduced-motion`. |
| NFR-09 | **Quy mô nhỏ:** ≤ 64 VĐV/giải, lưu lượng xem thấp; không cần realtime. |
| NFR-10 | **Dễ duy trì:** một người duy trì; tài liệu và seed dữ liệu đầy đủ. |

---

## 6. Ngoài phạm vi (ghi nhận để khỏi làm nhầm)

Ghi điểm từng quả/live scoring, vai trò trọng tài, màn hình bảng điểm lớn, thông báo (Zalo/email/push – Tuân làm thủ công), check-in, tự xếp lịch theo bàn/giờ, đăng ký trực tiếp trên web (dùng Google Form), thanh toán lệ phí, livestream, nhà tài trợ, báo cáo xuất PDF/Excel, đa ngôn ngữ, chế độ offline, đôi/đồng đội, nhập đầy đủ dữ liệu 13 giải cũ, đăng nhập cho VĐV/khán giả, ảnh đại diện.

*(Một số mục đã được BTC nói "chưa cần"/"tiềm năng": xuất báo cáo (BTC-34), thư viện ảnh (có, P2), dữ liệu giải cũ (muốn nhưng không ưu tiên).)*

---

## 7. Rủi ro & lưu ý

| Rủi ro | Giảm thiểu |
|---|---|
| Luật chấp điểm/giao bóng bị hiểu khác | Ví dụ và test vector trong [04](04-quy-tac-nghiep-vu.md); sửa luật thì sửa tài liệu trước, code sau |
| Nhập sai điểm | Kiểm tra hợp lệ ngay khi nhập; sửa được, có log; cảnh báo khi sửa trận đã ảnh hưởng nhánh sau |
| Lộ SĐT | Bảng riêng + DTO + checklist riêng tư ở `agent/checklists.md` |
| Supabase free tạm dừng khi lâu không dùng | Tác vụ ping định kỳ (Vercel Cron) |
| BTC đổi luật sát giờ | Cấu hình theo giải; chỉnh tay mọi bước trước khi khóa |
| Người duy trì duy nhất | Tài liệu rõ, seed dữ liệu, chi phí 0đ |
