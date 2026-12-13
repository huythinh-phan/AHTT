# UI/UX

Áp dụng quy trình trong [skills/frontend-design.md](../skills/frontend-design.md): **lập kế hoạch thiết kế → rà soát với đề bài → build → tự phê bình**. Tài liệu này là *đề bài và kế hoạch đề xuất* (chưa có logo/màu/slogan – D-04, O-01); người build được phép tinh chỉnh nhưng phải ghi lý do ở cuối file này.

## 1. Đề bài thiết kế

- **Chủ đề:** giải bóng bàn nội bộ ký túc xá ĐHQG-HCM (khu A, B), CLB Bóng bàn AH, ~16 VĐV, 4 bàn, thi đấu có chấp điểm.
- **Khán giả:** sinh viên mở bằng điện thoại, thường qua link chia sẻ trên Zalo, xem nhanh: *mình đánh với ai, khi nào, chấp bao nhiêu, kết quả ra sao, ai vô địch*. Admin (2 người) nhập kết quả, ưu tiên nhanh và ít sai.
- **Việc chính của giao diện:** trả lời "đang ở đâu trong giải" trong 3 giây; nhập kết quả một trận trong < 30 giây.
- **Giọng điệu:** thân thiện, gọn, tiếng Việt đời thường; tinh thần fair-play (lời nhắn ông bầu: đúng giờ, chơi fair, bắt tay đối thủ).

## 2. Kế hoạch thiết kế (đề xuất)

### 2.1 Ý tưởng chủ đạo: **"mỗi bảng là một mặt bàn"**
Mỗi bảng đấu hiển thị như một **mặt bàn bóng bàn thu nhỏ** (nền xanh mặt bàn, vạch trắng giữa và viền), vì giải thật sự tổ chức "mỗi bảng một bàn". Bảng xếp hạng nằm trên mặt bàn; số bàn là nhãn nổi bật. Sơ đồ nhánh dùng **nét kẻ như vạch sân** (trắng/xanh) nối các ô. Đây là chi tiết đáng nhớ duy nhất; phần còn lại giữ yên tĩnh.

### 2.2 Màu (đề xuất, tên + hex)
| Tên | Hex | Dùng cho |
|---|---|---|
| Xanh mặt bàn | `#17426B` | Nền khối bảng đấu, tiêu đề chính |
| Nền sân | `#EAEFF3` | Nền trang (xanh xám lạnh, không kem ấm) |
| Trắng vạch | `#FFFFFF` | Vạch kẻ, bề mặt thẻ/nhập liệu |
| Mực | `#16232F` | Chữ chính |
| Cam bóng | `#F07A22` | Điểm nhấn duy nhất: trạng thái "đang diễn ra", nút chính, người thắng |
| Đỏ cao su | `#B3303E` | Lỗi, cảnh báo, xóa |

Ràng buộc: tương phản chữ ≥ 4.5:1 (cam trên nền trắng **không** dùng cho chữ nhỏ; dùng nền cam + chữ mực). Tránh các "kiểu mặc định" nêu trong skill (nền kem + serif + đất nung; nền đen + xanh lá chói; thẻ bo tròn đồng nhất bóng đổ xám).

### 2.3 Chữ
- **Be Vietnam Pro**: chính (thiết kế cho tiếng Việt), trọng lượng 400/600/800.
- **Chữ số & tiêu đề bảng điểm:** font condensed (ứng viên *Barlow Condensed* hoặc *Saira Condensed*) cho tỷ số/hạng/số bàn. Đã kiểm tra (11/12/2026, dữ liệu font của Next 16): cả hai đều có subset `vietnamese`. Be Vietnam Pro đã nạp trong `src/app/layout.tsx`.
- Thang chữ: 14/16/20/28/40/64, line-height 1.5 cho nội dung; độ dài dòng < 80 ký tự; chữ số căn tabular trong bảng.
- Không dùng chữ IN HOA cho nhãn, không dấu "→" cuối nút, không đánh số 01/02/03 nếu không phải chuỗi thật.

### 2.4 Bố cục (wireframe ASCII)

**Trang chủ giải (mobile)**
```
┌──────────────────────────────┐
│ Bóng bàn AH                  │
│ Giải lần 14                  │   tên giải lớn, chữ condensed
│ 15:00 · 12/12/2026 · CLB AH  │
│ [● Giải đang diễn ra]        │   chỉ hiện khi ongoing (cam)
├──────────────────────────────┤
│ Bảng đấu                     │
│ ┌──────┐ ┌──────┐            │   mỗi bảng = mặt bàn thu nhỏ
│ │Bàn 1 │ │Bàn 2 │            │
│ │Bảng A│ │Bảng B│            │
│ └──────┘ └──────┘ …          │
├──────────────────────────────┤
│ Sơ đồ nhánh   (cuộn ngang)   │
│ Luật & mức chấp · Giải thưởng│
└──────────────────────────────┘
```

**Bảng đấu**
```
┌ Bàn 1 · Bảng A ───────────────┐   nền xanh mặt bàn, vạch trắng giữa
│  #  VĐV          T  B  Đ  +/- │
│  1  Minh Trí (B) 2  1  2  +3  │   ● người đi tiếp: dấu hiệu + chữ "Đi tiếp"
│  …                            │
├───────────────────────────────┤
│ Trận: Ấn Phú (C) – Minh Trí (B)│
│  Chấp: Minh Trí cho 2 điểm     │
│  2 – 0   (11-9, 11-7)          │
└───────────────────────────────┘
```

**Nhập kết quả (admin, mobile/laptop)**
```
Bảng A · Bàn 1 · BO3
Minh Trí (B)  vs  Ấn Phú (C)        Chấp: B cho 2 điểm mỗi set
Set 1  [ 11 ] – [  9 ]   bắt đầu 0–2, Minh Trí giao trước 2 quả
Set 2  [ 11 ] – [  7 ]
Set 3  (không cần)
Người thắng: Minh Trí 2–0
[ Lưu kết quả ]   [ Xử thua ]
```
Ô số dùng `inputmode="numeric"`, nút lớn, tự chuyển ô khi đủ chữ số, báo lỗi ngay dưới ô ("Hơn 2 điểm mới thắng: 11-10 chưa hợp lệ").

### 2.5 Nguyên tắc
1. Hạng A/B/C hiển thị bằng **chữ cái trong hình dạng khác nhau** (không chỉ màu).
2. Người thắng/đi tiếp có **nhãn chữ** ngoài màu.
3. Chuyển động chỉ khi người dùng thao tác hoặc **một lần** ở màn bốc thăm (P2); tôn trọng `prefers-reduced-motion`.
4. Mobile-first: bảng xếp hạng cuộn ngang an toàn, sơ đồ nhánh cuộn ngang có chỉ dẫn.
5. Không ảnh đại diện (D-20); dùng chữ cái đầu hoặc không dùng.

### 2.6 Rà soát với đề bài (đã làm)
- "Mặt bàn" bắt nguồn từ nội dung thật (mỗi bảng một bàn, 4 bàn) nên không phải trang trí chung chung.
- Tông xanh–cam gắn với bàn xanh và bóng cam; **không** trùng các mẫu mặc định trong skill (không kem/terracotta, không đen/xanh lá chói).
- Một điểm nhấn cam duy nhất; còn lại xanh xám yên tĩnh.

## 3. Danh sách trang & luồng

### 3.1 Công khai
| Route | Nội dung | GĐ |
|---|---|---|
| `/` | Giải hiện tại/gần nhất, banner trạng thái, lối vào nhanh | P1 |
| `/giai` | Danh sách các giải, Nhất/Nhì/Ba | P1 |
| `/giai/[slug]` | Tổng quan giải | P1 |
| `/giai/[slug]/vdv` | Danh sách VĐV + hạng | P1 |
| `/giai/[slug]/bang` | Bảng đấu, xếp hạng, trận | P1 |
| `/giai/[slug]/so-do` | Sơ đồ nhánh | P1 |
| `/giai/[slug]/lich` | Lịch trận + mức chấp | P1 |
| `/giai/[slug]/tong-ket` | Bảng tổng kết | P1 |
| `/luat` | Luật, bảng chấp, giải thưởng, sơ đồ địa điểm AH2 | P1 |
| `/vdv/[id]` | Hồ sơ VĐV | P2 |
| `/xep-hang` | Bảng Elo | P2 |
| `/thu-vien` | Ảnh/video | P2 |

### 3.2 Quản trị
| Route | Nội dung | GĐ |
|---|---|---|
| `/admin/dang-nhap` | Đăng nhập | P1 |
| `/admin` | Danh sách giải, tạo giải | P1 |
| `/admin/giai/[id]` | Tổng quan + chuyển trạng thái | P1 |
| `/admin/giai/[id]/cau-hinh` | Cấu hình luật, bảng chấp | P1 |
| `/admin/giai/[id]/dang-ky` | Import CSV, danh sách, gán hạng, lệ phí | P1 |
| `/admin/giai/[id]/boc-tham` | Bốc thăm, hoán đổi, khóa bảng | P1 |
| `/admin/giai/[id]/tran` | Danh sách trận, sắp thứ tự, gán bàn | P1 |
| `/admin/giai/[id]/tran/[matchId]` | Nhập kết quả | P1 |
| `/admin/giai/[id]/vong-loai` | Tạo nhánh, chọn hạng 3 | P1 |
| `/admin/giai/[id]/tong-ket` | Tổng kết, Elo | P1/P2 |
| `/admin/vdv` | Danh bạ VĐV | P2 |
| `/admin/thu-vien` | Quản lý link ảnh/video | P2 |
| `/admin/kiem-duyet` | Bình luận/dự đoán | P3 |
| `/admin/nhat-ky` | Audit log | P1 |

## 4. Quy tắc nội dung (copy)

- Tiếng Việt, câu thường, động từ chủ động: "Lưu kết quả", "Khóa bảng", "Bốc thăm lại" (giữ nhất quán: nút "Khóa bảng" → thông báo "Đã khóa bảng").
- Lỗi nói rõ nguyên nhân và cách sửa: "Tỷ số 11-10 chưa hợp lệ: cần hơn đối thủ 2 điểm."
- Trạng thái rỗng là lời mời hành động: "Chưa có VĐV. Nhập từ file Google Form để bắt đầu."
- Thuật ngữ thống nhất: **bảng**, **vòng loại trực tiếp**, **tứ kết/bán kết/chung kết**, **chấp điểm**, **hạng A/B/C**, **set** (không lẫn "ván").
- Banner trạng thái: "Giải đang diễn ra. Kết quả sẽ được cập nhật sau giải." (A-10).

## 5. Trợ năng & thiết bị
Điểm chạm ≥ 44px, focus rõ, thứ tự Tab hợp lý trong form nhập tỷ số, `lang="vi"`, nhãn đầy đủ cho bảng (th scope), sơ đồ nhánh có bản danh sách thay thế cho trình đọc màn hình.

## 6. Nhật ký thay đổi thiết kế (người build điền)
| Ngày | Thay đổi | Lý do |
|---|---|---|
| 13/12/2026 | Thêm màu phụ: chữ phụ `#4B5C6B`, viền ô nhập `#758694`, đường chia `#CDD8E1` | Trang quản trị cần chữ phụ và viền đủ tương phản |
| 13/12/2026 | Vòng đời giải vẽ thành một đường với quả bóng cam ở bước hiện tại | Dùng màu nhấn cho đúng thứ admin cần thấy trước |
| 13/12/2026 | Mặt bàn có hai nửa và **lưới** ở giữa: dọc trên màn hình rộng, ngang trên điện thoại. Một nửa là xếp hạng, nửa kia là các trận. Trang chủ dùng cùng khối này | Bàn thật nhìn từ trên xuống; lưới thay cho vạch giữa vì vạch cắt ngang chữ |
| 13/12/2026 | Chữ tiêu đề công khai và tỷ số dùng **Barlow Condensed** 500/700 | Chốt ứng viên ở §2.3 |
| 13/12/2026 | Hạng A hình tròn, B hình vuông, C hình thoi | Phân biệt không cần màu (§2.5) |
| 13/12/2026 | Trang lịch có ô "Tìm trận của bạn" | Trả lời nhanh "mình đánh với ai, chấp bao nhiêu" |
| 13/12/2026 | Không có trang lịch theo giờ; mỗi bàn đánh lần lượt theo thứ tự | Không có giờ từng trận trong dữ liệu |
