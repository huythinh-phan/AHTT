# Kiến trúc kỹ thuật

Stack đã chọn (D-29): **Next.js + Supabase, deploy Vercel**, ưu tiên miễn phí.

## 1. Công nghệ

| Lớp | Lựa chọn | Ghi chú |
|---|---|---|
| Framework | Next.js **16.5** (App Router) + TypeScript strict | Bật **Cache Components** (`cacheComponents: true`); đọc tài liệu đúng phiên bản ở `node_modules/next/dist/docs/` trước khi viết code. Lưu ý Next 16: `proxy.ts` thay `middleware.ts`; `params`/`cookies()` là async; `revalidateTag(tag, profile)` cần 2 tham số, trong server action dùng `updateTag(tag)` |
| Giao diện | Tailwind CSS + CSS variables cho token thiết kế | Tùy chọn Radix UI primitives cho dialog/menu; **không** dùng bộ giao diện mặc định nguyên xi (xem [07](07-ui-ux.md)) |
| CSDL | Supabase Postgres (free) | Migration bằng Supabase CLI trong `supabase/migrations` |
| Xác thực | Supabase Auth (email + mật khẩu) cho admin | Không có đăng ký công khai |
| Validate | Zod | Dùng chung cho form, server action, và schema cấu hình giải |
| Test | Vitest 4 (unit, domain), PGlite (kiểm tra migration không cần Docker), Playwright (E2E smoke) | Vitest 5 cần Node ≥ 24.15; nâng khi máy dev lên Node 24. Xem [09](09-kiem-thu.md) |
| Quản lý gói | npm | pnpm không dùng được trên máy dev (11/12/2026) |
| Lint/format | ESLint + Prettier | |
| Tác vụ định kỳ | Vercel Cron → route `/api/cron/*` có `CRON_SECRET` | Xóa SĐT hết hạn; ping giữ Supabase không bị tạm dừng |
| Font | `next/font` với subset `vietnamese` | Đã kiểm tra: Be Vietnam Pro, Barlow Condensed, Saira Condensed đều có subset `vietnamese` |

Hạn mức free (Vercel Hobby, Supabase free) có thể thay đổi; kiểm tra khi triển khai. Dự án free của Supabase có thể bị tạm dừng khi lâu không hoạt động → cron ping hằng ngày.

## 2. Nguyên tắc kiến trúc

1. **Miền thuần (`src/domain`)**: toàn bộ luật (chấp điểm, hợp lệ set/trận, bảng xếp hạng, đồng hạng, bốc thăm, lịch vòng tròn, sơ đồ nhánh, placement, Elo, tên hiển thị) là **hàm thuần TypeScript**, không import React/Next/Supabase. Test bằng vector ở [04](04-quy-tac-nghiep-vu.md).
2. **Server là cửa duy nhất vào dữ liệu (A-15)**: RLS bật trên mọi bảng và **không có policy cho `anon`/`authenticated` từ trình duyệt**. Trình duyệt không gọi Supabase trực tiếp (trừ Auth để đăng nhập). Toàn bộ đọc/ghi đi qua code server dùng `SUPABASE_SERVICE_ROLE_KEY`.
3. **Hai cửa tách bạch**:
   - `src/server/public/*` – truy vấn cho khách; trả về **DTO công khai** (không SĐT, không Cụm nhà, không `full_name`); áp dụng cờ `results_public`, trạng thái giải.
   - `src/server/admin/*` – chỉ gọi sau `requireAdmin()`; được đọc/ghi dữ liệu nhạy cảm.
4. **Ghi qua Server Actions** (hoặc route handlers) – mỗi action: `requireAdmin` → validate Zod → gọi domain → gọi hàm SQL (RPC) ghi DB **và** `audit_log` trong cùng transaction → `updateTag`.
5. **Cache**: trang công khai render server, dữ liệu đọc trong hàm `'use cache'` gắn `cacheTag('tournament:{id}')`; admin ghi xong gọi `updateTag`. Phần đọc phiên đăng nhập (`cookies()`) phải nằm trong `<Suspense>`. Không cần realtime.
6. **Một đường ghi cho mọi thay đổi trong giải**: `src/server/admin/apply.ts` nạp trạng thái, gọi hàm thuần trong `src/domain/tournament.ts`, so sánh trước/sau rồi gọi `apply_tournament_changes`. Hàm SQL này ghi tất cả và `audit_log` trong một transaction, và từ chối nếu `tournaments.revision` đã đổi (hai admin sửa cùng lúc).
7. **Bất biến dữ liệu**: mức chấp snapshot trong trận; seed bốc thăm lưu; không xóa cứng bản ghi kết quả khi sửa (ghi audit trước/sau).

## 3. Sơ đồ thư mục

```
AHTT/
├─ agent/                      # hướng dẫn cho AI agent
├─ docs/                       # tài liệu (bạn đang đọc)
├─ skills/frontend-design.md   # quy trình thiết kế giao diện
├─ supabase/
│  ├─ config.jsonc             # Supabase CLI 3
│  ├─ migrations/              # SQL, đánh số theo thời gian
│  └─ seed.sql                 # dữ liệu mẫu (xem docs/data/ah14-seed.json)
├─ src/
│  ├─ app/
│  │  ├─ (public)/             # trang công khai
│  │  │  ├─ page.tsx                       # /
│  │  │  ├─ giai/page.tsx                  # danh sách giải
│  │  │  └─ giai/[slug]/…                  # tổng quan, vdv, bang, so-do, lich, luat, tong-ket
│  │  ├─ (admin)/admin/…                   # khu quản trị (đăng nhập bắt buộc)
│  │  ├─ api/cron/…                        # tác vụ định kỳ
│  │  └─ layout.tsx
│  ├─ domain/                  # HÀM THUẦN – không phụ thuộc framework
│  │  ├─ types.ts
│  │  ├─ handicap.ts
│  │  ├─ set-match.ts          # hợp lệ set, kết quả trận
│  │  ├─ standings.ts          # xếp hạng + phát hiện đồng hạng
│  │  ├─ draw.ts               # RNG theo seed + chia bảng
│  │  ├─ round-robin.ts
│  │  ├─ bracket.ts
│  │  ├─ placements.ts
│  │  ├─ elo.ts
│  │  ├─ names.ts
│  │  └─ config-schema.ts      # Zod schema cấu hình giải
│  ├─ server/
│  │  ├─ db.ts                 # tạo Supabase client (server-only)
│  │  ├─ auth.ts               # requireAdmin, requireSuperAdmin
│  │  ├─ public/               # truy vấn + DTO công khai
│  │  ├─ admin/                # truy vấn + actions quản trị
│  │  └─ audit.ts
│  ├─ components/              # UI dùng chung (bracket, standings table, set score…)
│  ├─ lib/                     # tiện ích chung (format, date, env)
│  └─ styles/tokens.css        # token thiết kế
├─ tests/
│  ├─ domain/                  # Vitest: vector từ docs/04
│  └─ e2e/                     # Playwright
└─ CLAUDE.md → trỏ tới agent/AGENTS.md
```

## 4. Xác thực & phân quyền

- Đăng nhập: Supabase Auth (email + mật khẩu). Phiên lưu cookie (dùng `@supabase/ssr`).
- `requireAdmin()` đọc user từ cookie, kiểm tra tồn tại trong `admin_users`; ném lỗi/redirect nếu không.
- `requireSuperAdmin()` thêm điều kiện `role = 'super_admin'`: dùng cho xóa giải, lùi trạng thái giải. `audit_log` chỉ thêm, không ai xóa được.
- `src/proxy.ts` (Next 16, thay middleware) chỉ làm mới phiên và chặn sớm `/admin/*` chưa đăng nhập; **kiểm tra thật ở server action/route**, không chỉ ở proxy.
- Code hiện có (M0): `src/server/authorize.ts` (quyết định thuần), `src/server/session.ts` (client cookie, anon key, chỉ để xác thực), `src/server/auth.ts` (`requireAdmin`, `requireSuperAdmin`, `getAdminSession`), `src/server/db.ts` (service role).

## 5. Luồng dữ liệu tiêu biểu

**Nhập kết quả một trận**
1. Admin mở `/admin/giai/[id]/tran/[matchId]`; trang tải trận + mức chấp snapshot.
2. Form nhập tỷ số từng set; client kiểm tra nhanh bằng `domain/set-match`.
3. Server action: `requireAdmin` → Zod → **kiểm tra lại bằng domain** → transaction ghi `set_scores`, `matches` (winner, status) → nếu là trận knock-out, điền vòng sau; nếu là vòng bảng, kiểm tra bảng hoàn tất → ghi `audit_log` → `revalidateTag`.

**Bốc thăm**
1. Admin nhập/giữ seed (mặc định sinh ngẫu nhiên, hiển thị cho minh bạch), chọn chế độ → `domain/draw` trả phân bảng → xem trước.
2. Hoán đổi tay nếu cần → "Khóa bảng" → transaction tạo `groups`, `group_members`, `matches` vòng bảng, `draw_logs`.

**Xóa SĐT**
Cron hằng ngày: `UPDATE registration_private SET phone = NULL WHERE purge_at < now()`. `purge_at` đặt khi giải sang `completed` (= +30 ngày).

## 6. Biến môi trường

| Biến | Dùng ở | Bí mật? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | trình duyệt + server (đăng nhập) | không |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chỉ cho Auth đăng nhập | không (nhưng RLS chặn) |
| `SUPABASE_SERVICE_ROLE_KEY` | **chỉ server** | **có – tuyệt đối không lộ ra client** |
| `CRON_SECRET` | route cron | có |
| `NEXT_PUBLIC_SITE_URL` | link chia sẻ/OG | không |

Quy ước: file `.env.local` không commit; cung cấp `.env.example` không có giá trị thật. Import `server-only` ở mọi module dùng service role.

## 7. Triển khai

1. Tạo project Supabase (free) → chạy migration → tạo 2 user admin → chèn vào `admin_users`.
2. Tạo project Vercel nối repo; đặt biến môi trường; bật Vercel Cron theo `vercel.json`.
3. Mọi migration phải chạy được trên DB trống (`supabase db reset`).
4. Chưa cần tên miền riêng (dùng `*.vercel.app`) – xem O-01.

## 8. Quan sát & sao lưu
- Lỗi: log server mặc định của Vercel; không thu thập dữ liệu cá nhân.
- Sao lưu: trước mỗi giải, chạy `pg_dump`/export của Supabase (hướng dẫn trong README sau khi build). Dữ liệu nhỏ, có thể xuất JSON.

## 9. Quyết định thiết kế cần giữ

| Chủ đề | Quyết định | Lý do |
|---|---|---|
| Truy cập DB từ trình duyệt | Không | Tránh sai sót RLS làm lộ SĐT |
| Bảng xếp hạng | Tính khi đọc từ trận, không lưu | Tránh lệch dữ liệu khi sửa kết quả |
| Cấu hình luật | JSON có schema trong `tournaments.config` | Đổi luật theo giải không cần migration |
| ID | UUID | Dễ import, không đoán được |
| Múi giờ | Lưu UTC, hiển thị `Asia/Ho_Chi_Minh` | |
