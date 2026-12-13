# Quy tắc nghiệp vụ & vector kiểm thử

Tài liệu **chuẩn** cho logic miền (`src/domain`). Mọi ví dụ trong file này phải trở thành unit test (xem [09](09-kiem-thu.md)). Mã tham chiếu: D-xx/A-xx là [03](03-quyet-dinh-va-gia-dinh.md).

---

## 1. Thuật ngữ → mã

| Tiếng Việt | Mã |
|---|---|
| Hạng A/B/C (A cao nhất) | `Rank = 'A' \| 'B' \| 'C'`, thứ tự `C < B < A` |
| Vòng bảng / Tứ kết / Bán kết / Chung kết / Tranh hạng 3 / Đánh thêm | `group` / `quarterfinal` / `semifinal` / `final` / `third_place` / `tiebreak` |
| BO3 / BO5 / BO1 | `bestOf = 3 / 5 / 1` |
| Ván = Set | `set` |
| Chấp điểm | `handicap` |
| Bên cho điểm (hạng cao) / bên nhận điểm (hạng thấp) | `giver` / `receiver` |
| Nhất bảng / Nhì bảng | `rank 1 / 2 in group` |
| Xử thua | `forfeit` |

---

## 2. Một set

- Một set đến **11 điểm**; nếu hòa 10-10 thì phải **hơn 2 điểm** (D, tài liệu gốc).
- Tỷ số nhập là **tỷ số bảng điểm cuối set, đã gồm điểm chấp** (D-31).

### 2.1 Hợp lệ khi nhập (p1, p2 là tỷ số cuối set)
Gọi `w = max`, `l = min`:
1. Cả hai là số nguyên ≥ 0.
2. `w ≥ 11`.
3. `w − l ≥ 2`.
4. Nếu `w > 11` thì `w − l = 2` đúng (đã hòa 10-10 trở đi).
5. Nếu có chấp: điểm cuối của **bên nhận** ≥ điểm chấp `N` của set đó (vì bên nhận bắt đầu ở N).

### 2.2 Vector

| p1 | p2 | Hợp lệ? | Lý do |
|---|---|---|---|
| 11 | 0 | ✅ | |
| 11 | 9 | ✅ | |
| 11 | 10 | ❌ | hơn chỉ 1 |
| 12 | 10 | ✅ | |
| 13 | 10 | ❌ | hơn 3, phải kết thúc ở 12-10 |
| 13 | 11 | ✅ | |
| 10 | 12 | ✅ | |
| 11 | 11 | ❌ | hòa |
| 9 | 11 | ✅ | |
| 10 | 8 | ❌ | chưa đủ 11 |

Có chấp (giver = p1 hạng A, receiver = p2 hạng C, `N = 3`):

| p1 | p2 | Hợp lệ? | Lý do |
|---|---|---|---|
| 11 | 2 | ❌ | receiver bắt đầu 3 nên không thể cuối < 3 |
| 11 | 3 | ✅ | receiver không ghi quả nào thật |
| 9 | 11 | ✅ | receiver thắng, giver ghi 9 |
| 3 | 11 | ✅ | giver không ghi |

---

## 3. Chấp điểm

### 3.1 Bảng cấu hình mặc định (D-14, D-31)
Khóa theo `giver>receiver`, mảng theo `setNo` (chỉ dùng phần tử đầu theo số set tối đa):

```json
{ "A>B": [2,2,2,2,2], "A>C": [3,2,3,2,3], "B>C": [2,2,2,2,2] }
```

- Cùng hạng → **không chấp** (mọi set `0`).
- Ai là giver: người có hạng **cao hơn**.
- BO1 dùng phần tử đầu. BO3 dùng 3 phần tử đầu. BO5 dùng cả 5.
- Mức chấp được **chụp lại (snapshot) vào trận** khi trận được tạo, kèm id giver, để đổi hạng sau không làm sai trận cũ.

### 3.2 Điểm bắt đầu set
Bên cho điểm bắt đầu **0**, bên nhận bắt đầu **N** (D-14: "0–3" khi chấp 3).

### 3.3 Vector
| Hạng p1 | Hạng p2 | Số set | Kết quả |
|---|---|---|---|
| A | C | 3 | giver = p1; chấp `[3,2,3]` |
| C | A | 3 | giver = p2; chấp `[3,2,3]` |
| A | B | 5 | giver = p1; chấp `[2,2,2,2,2]` |
| B | C | 3 | giver = p1; chấp `[2,2,2]` |
| B | B | 3 | không chấp `[0,0,0]` |
| C | C | 5 | không chấp |

### 3.4 Giao bóng (chỉ hiển thị gợi ý, không ảnh hưởng tính toán)
- Bên cho điểm giao trước (D-14; mọi set theo A-03).
- Lượt giao đầu tiên: **1 quả nếu N lẻ, 2 quả nếu N chẵn** (D-14). Sau đó 2 quả/lượt; từ 10-10 mỗi lượt 1 quả; luật ITTF rút gọn (TT-03).
- Hiển thị dạng chữ: "Set 1: Minh Trí (A) cho 3 điểm – bắt đầu 0–3, Minh Trí giao trước 1 quả."

---

## 4. Một trận

- `bestOf` = số set tối đa (1, 3, 5). Số set thắng cần = `ceil(bestOf / 2)`.
- Nhập tối thiểu đủ để có người thắng; **không nhập set thừa** sau khi đã đủ thắng.
- Người thắng = người đạt đủ số set thắng. Không hòa.
- Mỗi set hợp lệ theo §2 với mức chấp snapshot của set đó.

| Trận | bestOf | Chuỗi tỷ số set (p1–p2) | Hợp lệ? |
|---|---|---|---|
| BO3 | 3 | 11-5, 11-7 | ✅ p1 thắng 2-0 |
| BO3 | 3 | 11-5, 7-11, 11-9 | ✅ p1 thắng 2-1 |
| BO3 | 3 | 11-5, 11-7, 11-9 | ❌ set thừa |
| BO3 | 3 | 11-5 | ❌ chưa có người thắng |
| BO5 | 5 | 11-8, 8-11, 11-6, 6-11, 11-9 | ✅ p1 thắng 3-2 |
| BO5 | 5 | 11-8, 11-6, 11-4 | ✅ p1 thắng 3-0 |

### 4.1 Xử thua (A-05)
**Lưu `result_type = 'forfeit'`, `winner`, và không lưu điểm từng set.** Khi tính bảng xếp hạng, người thắng được cộng `ceil(bestOf/2)` set thắng (2 với BO3, 3 với BO5), người thua cộng cùng số set thua; không ai có set thua/thắng còn lại. Điểm quả không dùng trong xếp hạng nên không ảnh hưởng.

---

## 5. Bảng xếp hạng vòng bảng

### 5.1 Tính điểm (D, tài liệu gốc)
- Thắng +1 điểm, thua +0.
- Sắp theo: **(1) điểm ↓ → (2) hiệu số set (set thắng − set thua, cộng tất cả trận của bảng) ↓**.

### 5.2 Đồng hạng (D-12)
Sau (1) và (2) vẫn bằng:
1. **Chỉ những vị trí cần phân định** (A-01): vị trí 1–2 và ranh giới 2/3. Tập người bằng nhau mà vị trí bị ảnh hưởng nằm hoàn toàn trong 3–n thì bỏ qua.
2. Tạo trận **tiebreak** BO1, vòng tròn một lượt, **giữa đúng những người bằng nhau**. Sau khi nhập kết quả, xếp lại theo số trận thắng tiebreak.
3. Vẫn bằng (vòng tròn đánh thêm không phân định, ví dụ 3 người mỗi người 1 thắng): **bốc thăm ngẫu nhiên** (có seed + log), kết quả ghi vào `group_members.tiebreak_order`.
4. Bảng chỉ được coi là **hoàn tất** khi mọi trận (kể cả tiebreak cần thiết) có kết quả và không còn đồng hạng chưa phân định.

### 5.3 Ví dụ A – không đồng hạng (bảng 4 người, BO3)

| Trận | Kết quả (sets) |
|---|---|
| P1 – P2 | 2-0 |
| P1 – P3 | 2-1 |
| P4 – P1 | 2-0 |
| P2 – P3 | 2-0 |
| P4 – P2 | 2-1 |
| P3 – P4 | 2-1 |

Kết quả mong đợi:

| Hạng | VĐV | Thắng | Thua | Điểm | Set thắng | Set thua | Hiệu số |
|---|---|---|---|---|---|---|---|
| 1 | P4 | 2 | 1 | 2 | 5 | 3 | +2 |
| 2 | P1 | 2 | 1 | 2 | 4 | 3 | +1 |
| 3 | P2 | 1 | 2 | 1 | 3 | 4 | −1 |
| 4 | P3 | 1 | 2 | 1 | 3 | 5 | −2 |

*(Đối chiếu: tổng set thắng = tổng set thua = 15.)*

### 5.4 Ví dụ B – đồng hạng 3 người (bảng 3 người, mỗi người thắng 1)
P1 thắng P2 2-0; P2 thắng P3 2-0; P3 thắng P1 2-0. Mỗi người: 1 thắng, 1 điểm, set thắng 2, thua 2, hiệu số 0.
→ Cả 3 bằng nhau ở vị trí 1–3 (ảnh hưởng 2 người đi tiếp) → cần tiebreak. Tạo 3 trận BO1 (P1–P2, P1–P3, P2–P3). Nếu mỗi người lại thắng 1 → **bốc thăm** lấy thứ tự.

### 5.5 Ví dụ C – đồng hạng không cần xử lý
Bảng 4 người, hạng 3 và 4 bằng cả điểm lẫn hiệu số, hạng 1 và 2 rõ ràng → **bỏ qua**, hạng 3/4 sắp tùy ý ổn định (theo thứ tự bốc thăm bảng).

Dữ liệu: P1 2-1 P2, P1 2-1 P3, P4 2-1 P1, P2 2-0 P3, P2 2-0 P4, P3 2-1 P4 → P2 (2đ, +3), P1 (2đ, +1), P3 và P4 cùng (1đ, −2).

---

## 6. Chia bảng & bốc thăm

### 6.1 Số bảng và sĩ số (D-10, A-11)
- Mặc định **4 bảng** nếu có ≥ 12 VĐV; **2 bảng** nếu 6–11 VĐV; < 6 VĐV chỉ vòng tròn thuần (P2). Admin chọn tay được.
- Chia gần đều: mỗi bảng `floor(n/g)` hoặc `ceil(n/g)` người, các bảng nhiều hơn xếp trước (A, B, …).

| n | g | Sĩ số |
|---|---|---|
| 16 | 4 | 4,4,4,4 |
| 15 | 4 | 4,4,4,3 |
| 13 | 4 | 4,3,3,3 |
| 12 | 4 | 3,3,3,3 |
| 10 | 2 | 5,5 |
| 8 | 2 | 4,4 |

### 6.2 Thuật toán bốc thăm (A-02)
1. Nhận `seed` (chuỗi), sinh số giả ngẫu nhiên xác định từ seed (mulberry32 hoặc tương đương, **cố định thuật toán** để tái lập).
2. Chế độ **ngẫu nhiên**: xáo trộn Fisher–Yates danh sách VĐV rồi chia theo sĩ số.
3. Chế độ **rải hạng**: nhóm VĐV theo hạng (A, B, C), xáo trộn trong từng nhóm, rồi phát lần lượt **xoay vòng** qua các bảng (A→B→C→D→A…, hạng sau nối tiếp hạng trước) để mỗi hạng chênh nhau ≤ 1 giữa các bảng. (Không dùng snake: hai lượt liền nhau ở bảng cuối có thể làm lệch 2.) Sau đó xáo tên các bảng cùng sĩ số để hạng A không luôn rơi vào bảng A.
4. Lưu `draw_logs`: seed, mode, danh sách đầu vào, kết quả, thời điểm, người thực hiện. Cùng seed + đầu vào + mode ⇒ cùng kết quả (unit test).

---

## 7. Lịch vòng tròn trong bảng

- Mỗi cặp trong bảng gặp nhau **đúng 1 trận** (BO3).
- Thứ tự mặc định theo phương pháp vòng tròn (circle method); admin **sắp xếp lại tay** (D-17).
- Bảng n người có `n(n−1)/2` trận.

Vector n=4 (chỉ số 1..4): lượt 1: (1,4),(2,3) · lượt 2: (1,3),(4,2) · lượt 3: (1,2),(3,4).
n=3: 3 trận. n=5: 10 trận.

Số trận lần 14: bảng 4 người ×3 = 18, bảng 3 người = 3 → **21 trận vòng bảng**.

---

## 8. Vòng loại trực tiếp

### 8.1 Sơ đồ 4 bảng (D-10; Excel AH14)
| Trận | Vòng | Người 1 | Người 2 | Thắng đi tiếp |
|---|---|---|---|---|
| TK1 | Tứ kết | Nhất A | Nhì B | → BK1 |
| TK2 | Tứ kết | Nhất C | Nhì D | → BK1 |
| TK3 | Tứ kết | Nhất B | Nhì A | → BK2 |
| TK4 | Tứ kết | Nhất D | Nhì C | → BK2 |
| BK1 | Bán kết | Thắng TK1 | Thắng TK2 | → CK |
| BK2 | Bán kết | Thắng TK3 | Thắng TK4 | → CK |
| CK | Chung kết | Thắng BK1 | Thắng BK2 | Vô địch |

Tứ kết/bán kết/chung kết đánh **BO5**, có chấp theo §3.

### 8.2 Sơ đồ 2 bảng (A-11)
BK1: Nhất A – Nhì B · BK2: Nhất B – Nhì A · CK: thắng BK1 – thắng BK2.

### 8.3 Điền sơ đồ
- Trận lưu **nguồn** của mỗi ô (`p1_source = "Nhất A"`) để điền khi bảng xong; trận sau lưu nguồn "Thắng TK1" để tự điền khi trận trước có kết quả.
- Chỉ cho tạo vòng loại trực tiếp khi **mọi bảng hoàn tất** (§5.2 điểm 4).
- Nếu sửa kết quả một trận đã ảnh hưởng vòng sau: cảnh báo, và nếu vòng sau đã có kết quả thì **xóa kết quả vòng sau** sau khi admin xác nhận (có log).

### 8.4 Hạng 3 (D-15)
Sau khi cả hai bán kết có kết quả, admin chọn:
- **Đồng hạng 3:** hai người thua bán kết cùng "Hạng 3"; không tạo trận.
- **Tranh hạng 3:** tạo trận (slot `H3`) BO5 giữa hai người thua bán kết (A-04); thắng = Hạng 3, thua = Hạng 4.

---

## 9. Chuyển trạng thái giải (điều kiện)

| Từ → Đến | Điều kiện |
|---|---|
| draft → registration | Có tên, ngày giờ, cấu hình hợp lệ |
| registration → locked | Có ≥ 4 VĐV `registered/confirmed`; mọi VĐV đã có hạng |
| locked → drawn | Đã bốc thăm và **khóa bảng**; đã sinh trận vòng bảng |
| drawn → ongoing | Admin xác nhận bắt đầu giải |
| ongoing → completed | Có chung kết hoàn tất (và trận hạng 3 nếu chọn tranh); bảng tổng kết được sinh ngay trong bước này |
| Lùi trạng thái | Chỉ super admin; ghi log; cảnh báo dữ liệu có thể mất. `drawn → locked` xóa bảng và trận (giữ kết quả bốc thăm); `completed → ongoing` xóa bảng tổng kết và ẩn kết quả |

---

## 10. Bảng tổng kết (placement)

Khi sang `completed` lưu `placements(tournament, registration, place, label)`:

| Nhãn | Điều kiện |
|---|---|
| Vô địch (1) | Thắng chung kết |
| Á quân (2) | Thua chung kết |
| Hạng 3 / Đồng hạng 3 | Thắng trận tranh hạng 3 / hoặc thua bán kết khi chọn đồng hạng |
| Hạng 4 | Thua trận tranh hạng 3 |
| Tứ kết | Thua tứ kết |
| Vòng bảng | Bị loại ở vòng bảng (ghi thứ hạng trong bảng) |

Số `place`: 1, 2, 3, 4; đồng hạng 3 cùng là 3; thua tứ kết cùng là 5; bị loại vòng bảng cùng là số ngay sau nhóm vào vòng loại (9 với 4 bảng, 5 với 2 bảng).

---

## 11. Elo đơn giản (P2, A-07)

- Elo khởi điểm khi VĐV được tạo: `C=1000, B=1100, A=1200`.
- Khi giải `completed`, cộng theo nhãn (mặc định, cấu hình trong giải):

| Nhãn | Δ |
|---|---|
| Vô địch | +30 |
| Á quân | +20 |
| Hạng 3 (có tranh hạng) | +12 |
| Hạng 4 | +8 |
| Đồng hạng 3 (mỗi người) | +10 |
| Tứ kết | +4 |
| Vòng bảng | 0 |

- Lưu `rating_events (player, tournament, delta, rating_after)`; chạy lại tổng kết là **idempotent** (xóa sự kiện cũ của giải đó và tính lại).
- Elo **không** thay đổi hạng A/B/C hay mức chấp (D-09: Tuân quyết định hạng).

---

## 12. Tên hiển thị (A-12)

| Họ tên | Hiển thị |
|---|---|
| Nguyễn Minh Trí | Minh Trí |
| Lê Văn Cường | Văn Cường |
| Trần Hải | Trần Hải |
| Hoàng | Hoàng |

Quy tắc: tách theo khoảng trắng; ≥ 3 từ bỏ từ đầu; 2 từ giữ nguyên; 1 từ giữ nguyên. Chuẩn hóa khoảng trắng, giữ nguyên dấu. Admin sửa tay. Nếu có biệt danh: hiển thị `Minh Trí "Biệt danh"` hoặc theo thiết kế UI.
