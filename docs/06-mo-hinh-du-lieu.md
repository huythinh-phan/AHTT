# Mô hình dữ liệu

PostgreSQL (Supabase). Đây là **thiết kế tham chiếu**; khi build, chuyển thành migration trong `supabase/migrations`. Đổi schema ⇒ cập nhật file này.

## 1. Quan hệ chính

```
players 1──* registrations *──1 tournaments
registrations 1──1 registration_private        (SĐT, Cụm nhà, họ tên đầy đủ nằm ở players/registration_private)
tournaments 1──* groups 1──* group_members *──1 registrations
tournaments 1──* matches 1──* set_scores
matches *──1 groups (vòng bảng)    matches *──* registrations (p1, p2, winner)
tournaments 1──* placements        tournaments 1──* draw_logs
players 1──* rating_events         tournaments 1──* media_items | announcements
tournaments 1──* comments | predictions            (P3)
admin_users ── auth.users          audit_log
```

## 2. Kiểu liệt kê

```sql
create type rank_level        as enum ('A','B','C');
create type tournament_status as enum ('draft','registration','locked','drawn','ongoing','completed');
create type registration_status as enum ('registered','confirmed','withdrawn');
create type match_stage       as enum ('group','tiebreak','quarterfinal','semifinal','third_place','final');
create type match_status      as enum ('pending','completed');
create type result_type       as enum ('normal','forfeit');
```

## 3. Bảng

```sql
-- Quản trị
create table admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin','admin')),
  created_at timestamptz not null default now()
);

-- VĐV (danh bạ xuyên giải)
create table players (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,            -- chỉ admin thấy
  display_name text not null,         -- "Tên đệm + Tên" – công khai
  nickname text,                      -- biệt danh do admin đặt – công khai
  rank rank_level,                    -- hạng hiện tại (null = chưa có hạng)
  elo integer not null default 1000,  -- P2
  created_at timestamptz not null default now()
);

create table player_rank_history (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  rank rank_level not null,
  changed_by uuid references auth.users(id),
  note text,
  created_at timestamptz not null default now()
);

-- Giải
create table tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  edition integer,
  starts_at timestamptz not null,
  venue text,
  description text,
  registration_fee integer not null default 15000,
  status tournament_status not null default 'draft',
  results_public boolean not null default false,
  config jsonb not null,              -- xem §4, kiểm tra bằng Zod
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Đăng ký
create table registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  player_id uuid not null references players(id),
  rank_at_entry rank_level,           -- hạng tại thời điểm vào giải (snapshot)
  status registration_status not null default 'registered',
  fee_paid boolean not null default false,
  created_at timestamptz not null default now(),
  unique (tournament_id, player_id)
);

create table registration_private (   -- NHẠY CẢM: chỉ code admin đọc
  registration_id uuid primary key references registrations(id) on delete cascade,
  phone text,
  cluster text,                       -- Cụm nhà (tùy chọn)
  purge_after timestamptz             -- đặt = completed_at + 30 ngày
);

-- Bảng đấu
create table groups (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  name text not null,                 -- 'A','B','C','D'
  position integer not null,
  table_no integer,
  unique (tournament_id, name)
);

create table group_members (
  group_id uuid not null references groups(id) on delete cascade,
  registration_id uuid not null references registrations(id),
  draw_order integer not null,        -- thứ tự bốc (dùng sinh lịch)
  tiebreak_order integer,             -- kết quả bốc thăm phân định đồng hạng (nếu có)
  primary key (group_id, registration_id)
);

-- Trận
create table matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  stage match_stage not null,
  group_id uuid references groups(id) on delete cascade,
  slot text,                          -- 'TK1','BK2','CK'… (knockout)
  play_order integer not null default 0,   -- thứ tự hiển thị/đánh
  table_no integer,
  best_of integer not null check (best_of in (1,3,5)),
  p1_registration_id uuid references registrations(id),
  p2_registration_id uuid references registrations(id),
  p1_source text,                     -- "Nhất A", "Thắng TK1"
  p2_source text,
  handicap jsonb,                     -- {"giver":"p1"|"p2"|null,"points":[3,2,3]} snapshot
  status match_status not null default 'pending',
  result_type result_type not null default 'normal',
  winner_registration_id uuid references registrations(id),
  note text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table set_scores (
  match_id uuid not null references matches(id) on delete cascade,
  set_no integer not null,
  p1_points integer not null check (p1_points >= 0),
  p2_points integer not null check (p2_points >= 0),
  primary key (match_id, set_no)
);

-- Nhật ký bốc thăm & tổng kết
create table draw_logs (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  kind text not null check (kind in ('group_draw','tiebreak_draw')),
  seed text not null,
  mode text,                          -- 'random' | 'spread_rank'
  input jsonb not null,
  output jsonb not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table placements (
  tournament_id uuid not null references tournaments(id) on delete cascade,
  registration_id uuid not null references registrations(id),
  place integer not null,             -- 1,2,3,4,5(=Tứ kết)…
  label text not null,                -- 'Vô địch','Á quân','Hạng 3','Đồng hạng 3','Hạng 4','Tứ kết','Vòng bảng'
  primary key (tournament_id, registration_id)
);

-- Elo (P2)
create table rating_events (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  tournament_id uuid not null references tournaments(id) on delete cascade,
  delta integer not null,
  rating_after integer not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (player_id, tournament_id)
);

-- Nội dung (P2)
create table media_items (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references tournaments(id) on delete cascade,
  kind text not null check (kind in ('photo','video','link')),
  url text not null,
  title text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references tournaments(id) on delete cascade,
  body text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- Tương tác (P3)
create table comments (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  match_id uuid references matches(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  body text not null check (char_length(body) between 1 and 500),
  client_hash text not null,          -- băm (IP+UA+muối) để giới hạn tần suất; không lưu IP thô
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table predictions (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments(id) on delete cascade,
  match_id uuid references matches(id) on delete cascade,   -- null = dự đoán nhà vô địch
  nickname text not null,
  client_hash text not null,
  predicted_registration_id uuid not null references registrations(id),
  created_at timestamptz not null default now(),
  unique (tournament_id, match_id, client_hash)
);

-- Truy vết
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  actor uuid references auth.users(id),
  action text not null,               -- 'match.update','draw.lock','rank.change','status.change'…
  entity text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);
```

## 4. `tournaments.config` (JSON, Zod schema ở `src/domain/config-schema.ts`)

```json
{
  "groupCount": 4,
  "advancePerGroup": 2,
  "bestOf": { "group": 3, "tiebreak": 1, "quarterfinal": 5, "semifinal": 5, "third_place": 5, "final": 5 },
  "setPoints": 11,
  "deuceMargin": 2,
  "handicap": {
    "A>B": [2,2,2,2,2],
    "A>C": [3,2,3,2,3],
    "B>C": [2,2,2,2,2]
  },
  "drawMode": "random",
  "elo": {
    "initial": { "A": 1200, "B": 1100, "C": 1000 },
    "points": { "Vô địch": 30, "Á quân": 20, "Hạng 3": 12, "Hạng 4": 8, "Đồng hạng 3": 10, "Tứ kết": 4, "Vòng bảng": 0 }
  },
  "purgePhoneDays": 30
}
```

## 5. Chỉ mục & ràng buộc nên có

- `registrations(tournament_id)`, `matches(tournament_id, stage, play_order)`, `matches(group_id)`, `set_scores(match_id)`.
- Ràng buộc ứng dụng (kiểm ở domain, không chỉ DB): trận có đủ p1/p2 trước khi nhập kết quả; `winner` ∈ {p1, p2}; số set phù hợp `best_of`.
- `audit_log` chỉ thêm, không sửa.
- `tournaments.revision` tự tăng mỗi lần giải đổi. Mọi thay đổi trong giải đi qua `apply_tournament_changes` và bị từ chối nếu `revision` đã cũ. `purge_expired_contacts()` xóa SĐT, Cụm nhà quá `purge_after`.

## 6. RLS

Bật RLS cho **tất cả** bảng, **không tạo policy** cho `anon`/`authenticated` (A-15). Mọi truy cập qua service role ở server. Nếu sau này cần đọc trực tiếp từ client, thêm policy tối thiểu và **không bao giờ** cho đọc `registration_private`.

## 7. Dữ liệu nhạy cảm

| Trường | Nơi lưu | Công khai? | Thời hạn |
|---|---|---|---|
| Họ tên đầy đủ | `players.full_name` | Không (chỉ admin) | Giữ |
| Tên hiển thị, biệt danh, hạng | `players` | Có | Giữ |
| SĐT | `registration_private.phone` | **Không bao giờ** | Xóa sau 30 ngày khi giải xong (A-08) |
| Cụm nhà | `registration_private.cluster` | Không (A-09) | Cùng SĐT |
| IP/thiết bị người bình luận | Chỉ `client_hash` đã băm | Không | – |

## 8. Dữ liệu mẫu

[data/ah14-seed.json](data/ah14-seed.json): 15 VĐV lần 14, phân bảng, bàn, cấu hình mặc định – dùng cho `supabase/seed.sql` và test.
