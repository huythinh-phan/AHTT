# Bóng bàn AH

Website quản lý giải bóng bàn của CLB Bóng bàn AH: import đăng ký, bốc thăm online, nhập kết quả, tự xếp hạng và dựng sơ đồ nhánh, tổng kết giải.

- Tài liệu: [docs/README.md](docs/README.md)

Stack: Next.js 16 (App Router, Cache Components) · Supabase (Postgres + Auth) · Tailwind 4 · Zod · Vitest · Playwright · deploy Vercel.

## Yêu cầu

- Node.js ≥ 20.9 (đang dùng 22) và npm
- Docker Desktop (chỉ cần để chạy Supabase trên máy và để sao lưu)
- Google Chrome (chỉ cần cho `npm run test:e2e`)

## Chạy trên máy

```bash
npm install
cp .env.example .env.local      # rồi điền giá trị
npm run db:start                # Supabase local, bản gọn không có Studio (cần Docker) – in ra URL và các khóa
npm run db:reset                # áp migration trong supabase/migrations
npm run dev                     # http://localhost:3000
```

Lấy `NEXT_PUBLIC_SUPABASE_ANON_KEY` (dòng Publishable) và `SUPABASE_SERVICE_ROLE_KEY` (dòng Secret) từ kết quả của `npm run db:start` (hoặc `npx supabase status`). `CRON_SECRET` là chuỗi ngẫu nhiên ≥ 16 ký tự.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` / `build` / `start` | Chạy dev / build / chạy bản build |
| `npm run lint` | ESLint (có rule giữ `src/domain` thuần) |
| `npm run typecheck` | `next typegen` + `tsc` |
| `npm test` / `test:coverage` | Vitest (gồm kiểm tra migration bằng PGlite, không cần Docker) |
| `npm run format` | Prettier |
| `npm run e2e:start`, `test:e2e`, `e2e:stop` | Thử cả giải trong Chrome. Dùng một Supabase riêng (thư mục `.e2e`, cổng 553xx) nên không đụng dữ liệu của bạn |
| `npm run db:start` / `db:stop` / `db:reset` / `db:types` | Supabase local (cần Docker) |

## Tạo tài khoản quản trị

Web không có trang đăng ký, nên tài khoản quản trị được tạo bằng tay. Có hai môi trường tách biệt, mỗi nơi có tài khoản riêng:

| Môi trường | Dùng để | Tạo tài khoản ở đâu |
|---|---|---|
| **Trên máy** (Supabase chạy bằng Docker) | Thử nghiệm | Terminal |
| **Bản thật** (Supabase trên mạng) | Web mọi người truy cập | Trình duyệt |

Có hai quyền: `super_admin` (toàn quyền, gồm xóa giải và lùi trạng thái) và `admin` (tạo và quản lý giải).

### Trên máy – làm trong terminal

Mở terminal tại thư mục dự án, khi Supabase local đang chạy (`npm run db:start`):

```bash
npm run admin:create -- ban@example.com          # tạo super_admin
npm run admin:create -- nguoikhac@example.com admin   # tạo admin thường
```

Lệnh sẽ hỏi mật khẩu (ít nhất 8 ký tự). Xong thì chạy `npm run dev` và đăng nhập tại <http://localhost:3000/admin>.

`npm run db:reset` xóa sạch dữ liệu trên máy, kể cả tài khoản; sau đó phải tạo lại. Khi chỉ cần áp migration mới, dùng `npx supabase migration up` để giữ dữ liệu.

### Bản thật – làm trên trình duyệt

Làm sau khi xong phần A của mục Deploy bên dưới.

1. Mở <https://supabase.com/dashboard> và chọn project.
2. Menu trái **Authentication** → **Users** → **Add user** → **Create new user**. Nhập email, mật khẩu và bật **Auto Confirm User**.
3. Menu trái **SQL Editor**, dán đoạn dưới, thay email rồi bấm **Run**. Bước này cấp quyền; thiếu nó thì đăng nhập sẽ báo không có quyền quản trị.

   ```sql
   insert into public.admin_users (user_id, role)
   select id, 'super_admin' from auth.users where email = 'ban@example.com';
   ```

Với admin thường, lặp lại bước 2–3 và đổi `'super_admin'` thành `'admin'`.

## Chạy một giải, từng bước

Tất cả làm trên **trình duyệt**, trong khu quản trị (`/admin`).

1. **Tạo giải** – nhập tên, lần thứ, ngày giờ, địa điểm, lệ phí. Ghi giải thưởng và lời nhắn vào phần mô tả; khách đọc được phần này.
2. **Cấu hình luật** – kiểm tra số set và mức chấp. Khóa lại từ lúc bốc thăm.
3. **Mở đăng ký** (trang Tổng quan) – từ đây khách thấy giải.
4. **VĐV** – tải câu trả lời Google Form dạng CSV rồi chọn file. Cần cột Họ tên và SĐT, có thể thêm Cụm nhà. Kiểm tra danh sách xem trước; người từng đánh giải cũ sẽ được gợi ý ghép. Xếp hạng A, B, C cho từng người.
5. **Chốt danh sách** (Tổng quan) – cần ít nhất 4 VĐV và ai cũng có hạng.
6. **Bốc thăm** – chọn số bảng, bốc, đổi chỗ nếu cần, rồi **Khóa bảng**. Mã bốc thăm được lưu để kiểm chứng lại. Khách thấy bảng và lịch.
7. **Bắt đầu giải** (Tổng quan) – khách thấy thông báo đang diễn ra. Kết quả vẫn ẩn, trừ khi bạn bấm **Hiện kết quả**.
8. **Trận vòng bảng** – nhập điểm từng set như trên bảng điểm, đã gồm điểm chấp. Nếu có đồng hạng ở vị trí đi tiếp, trang sẽ hiện nút tạo trận đánh thêm, sau đó là bốc thăm phân định.
9. **Vòng loại** – tạo sơ đồ khi mọi bảng xong, nhập kết quả, chọn đồng hạng 3 hoặc đánh tranh hạng 3.
10. **Tổng kết giải** (Tổng quan) – công bố kết quả. Số điện thoại tự xóa sau 30 ngày.

Nhập sai thì mở trận và sửa. Nếu việc sửa làm mất kết quả vòng sau, trang sẽ nói rõ và hỏi lại. Chuyển nhầm bước thì super admin lùi được ở trang Tổng quan; lùi từ “Đã bốc thăm” sẽ xóa bảng và các trận.

## Sao lưu

Supabase gói Free không tự sao lưu. Nên sao lưu trước và sau mỗi giải. **Terminal** (cần Docker đang chạy, đã `supabase link` ở phần Deploy):

```bash
npx supabase db dump --data-only -f ../sao-luu-ah.sql
```

File này **chứa số điện thoại**: cất ở nơi riêng, ngoài thư mục dự án, và xóa khi không cần nữa.

## Deploy (Supabase + Vercel, miễn phí)

Làm lần lượt A → D. Mỗi phần ghi rõ làm ở **trình duyệt** hay **terminal**. Terminal luôn mở tại thư mục dự án trên máy bạn.

### A. Tạo cơ sở dữ liệu

1. **Trình duyệt** – vào <https://supabase.com/dashboard> → **New project** (gói Free). Đặt và **lưu lại mật khẩu database**.
2. **Trình duyệt** – lấy mã project (`ref`): là phần sau `/project/` trên thanh địa chỉ, ví dụ `https://supabase.com/dashboard/project/abcdefgh` có ref là `abcdefgh`.
3. **Terminal** – tạo các bảng trên project đó:

   ```bash
   npx supabase login                      # mở trình duyệt để đăng nhập
   npx supabase link --project-ref <ref>   # có thể hỏi mật khẩu database ở bước 1
   npx supabase db push                    # tạo bảng; gõ Y khi được hỏi
   ```

4. **Trình duyệt** – trong project: **Authentication** → **Sign In / Providers** → tắt **Allow new users to sign up** → lưu.
5. **Trình duyệt** – tạo tài khoản quản trị theo mục [Bản thật](#bản-thật--làm-trên-trình-duyệt) ở trên.

### B. Chuẩn bị các giá trị cấu hình

| Biến | Lấy ở đâu |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **Trình duyệt** – `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Trình duyệt** – Supabase → **Project Settings** → **API Keys** → khóa **Publishable** |
| `SUPABASE_SERVICE_ROLE_KEY` | **Trình duyệt** – cùng trang đó → khóa **Secret**. Không gửi cho ai, không đưa lên GitHub |
| `CRON_SECRET` | **Terminal** – tạo chuỗi ngẫu nhiên bằng lệnh bên dưới |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ web, ví dụ `https://bong-ban-ah.vercel.app`. Chưa biết chắc thì điền tạm, sửa ở phần C |

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

Không dùng lại giá trị trong `.env.local`: đó là khóa của Supabase trên máy.

### C. Đưa web lên mạng – làm trên trình duyệt

1. Vào <https://vercel.com/new>, đăng nhập bằng GitHub, chọn repo này → **Import**. Vercel tự nhận ra Next.js; giữ nguyên các lệnh mặc định.
2. Mở **Environment Variables**, điền đủ 5 biến ở phần B, rồi bấm **Deploy**.
3. Xong sẽ có địa chỉ `https://<tên>.vercel.app`. Nếu khác `NEXT_PUBLIC_SITE_URL` đã điền: sửa ở project → **Settings** → **Environment Variables**, rồi vào **Deployments** → menu `…` của bản mới nhất → **Redeploy**. Sửa biến nào cũng phải Redeploy mới có tác dụng.

Từ đây, mỗi lần push lên nhánh `main`, Vercel tự deploy lại. Nếu có file mới trong `supabase/migrations`, chạy thêm `npx supabase db push` trong **terminal**, vì Vercel không cập nhật database.

### D. Kiểm tra

1. **Trình duyệt** – mở `https://<tên>.vercel.app/admin` và đăng nhập.
2. **Terminal** – thử tác vụ định kỳ (trên Windows PowerShell gõ `curl.exe`, không phải `curl`):

   ```bash
   curl.exe -H "Authorization: Bearer <CRON_SECRET>" https://<tên>.vercel.app/api/cron/keep-alive
   ```

   Kết quả đúng là `{"ok":true}`. Vercel tự gọi hai địa chỉ mỗi ngày (theo `vercel.json`), bạn không cần làm gì thêm:

   - `/api/cron/keep-alive` giữ Supabase gói Free không bị tạm dừng.
   - `/api/cron/purge-phones` xóa số điện thoại và cụm nhà đã hết hạn giữ.

Nếu web báo lỗi ngay khi mở, thường là thiếu biến môi trường: xem tên biến thiếu ở Vercel → project → **Logs**.

## Bảo mật (tóm tắt)

- Trình duyệt **không** đọc bảng nào: RLS bật, không policy, đã REVOKE quyền của `anon`/`authenticated`. Mọi truy cập qua server với service role (`import "server-only"`).
- Không bao giờ đặt tiền tố `NEXT_PUBLIC_` cho `SUPABASE_SERVICE_ROLE_KEY` hay `CRON_SECRET`.
- Số điện thoại chỉ nằm ở `registration_private`, không bao giờ hiển thị công khai, xóa sau 30 ngày khi giải kết thúc.
