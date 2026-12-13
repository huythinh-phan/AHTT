import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Applies every migration to an in-process Postgres (PGlite) with a minimal stub of the
 * Supabase-provided `auth` schema and roles. Lets CI verify the schema without Docker.
 * Full fidelity still requires `npm run db:reset` against the Supabase local stack.
 */

const MIGRATIONS_DIR = join(process.cwd(), "supabase", "migrations");

const EXPECTED_TABLES = [
  "admin_users",
  "announcements",
  "audit_log",
  "comments",
  "draw_logs",
  "group_members",
  "groups",
  "matches",
  "media_items",
  "placements",
  "player_rank_history",
  "players",
  "predictions",
  "rating_events",
  "registration_private",
  "registrations",
  "set_scores",
  "tournaments",
];

let db: PGlite;

async function expectRejects(sql: string, pattern: RegExp) {
  await expect(db.exec(sql)).rejects.toThrow(pattern);
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    grant usage on schema public to anon, authenticated, service_role;
    -- Supabase grants table privileges to API roles by default; emulate that so the
    -- migration's REVOKEs are what actually block access.
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `);
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  }
  // Grants for service_role are given explicitly (the migration revokes only browser roles).
  await db.exec(`grant all on all tables in schema public to service_role;`);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe("initial schema (T-003)", () => {
  it("creates exactly the tables documented in docs/06", async () => {
    const { rows } = await db.query<{ table_name: string }>(
      `select table_name from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`,
    );
    expect(rows.map((r) => r.table_name)).toEqual(EXPECTED_TABLES);
  });

  it("enables RLS on every table", async () => {
    const { rows } = await db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(rows).toEqual([]);
  });

  it("defines no RLS policies (all access goes through the server)", async () => {
    const { rows } = await db.query(`select * from pg_policies where schemaname = 'public'`);
    expect(rows).toEqual([]);
  });

  it.each(["anon", "authenticated"])("denies %s any table access", async (role) => {
    for (const table of EXPECTED_TABLES) {
      await expectRejects(
        `set role ${role}; select * from public.${table}; reset role;`,
        /permission denied/,
      );
      await db.exec("reset role;");
    }
  });

  it("lets service_role read the sensitive table", async () => {
    await db.exec("set role service_role;");
    const { rows } = await db.query("select * from public.registration_private");
    await db.exec("reset role;");
    expect(rows).toEqual([]);
  });

  it("keeps audit_log append-only", async () => {
    await db.exec(`insert into public.audit_log (action, entity) values ('test.insert', 'test');`);
    await expectRejects(`update public.audit_log set reason = 'x';`, /append-only/);
    await expectRejects(`delete from public.audit_log;`, /append-only/);
  });

  it("keeps an admin's log entries when their account is removed", async () => {
    const user = "11111111-1111-1111-1111-111111111111";
    await db.exec(`insert into auth.users (id) values ('${user}');
      insert into public.audit_log (actor, action, entity) values ('${user}', 'test.actor', 'test');`);
    await db.exec(`delete from auth.users where id = '${user}';`);
    const { rows } = await db.query(
      `select actor, entity from public.audit_log where action = 'test.actor'`,
    );
    expect(rows).toEqual([{ actor: null, entity: "test" }]);
  });

  describe("match constraints", () => {
    let ids: { t: string; r1: string; r2: string; r3: string };

    beforeAll(async () => {
      const t = await db.query<{ id: string }>(
        `insert into public.tournaments (slug, name, starts_at, config)
         values ('test-cup', 'Test', now(), '{}') returning id`,
      );
      const tid = t.rows[0]!.id;
      const regs: string[] = [];
      for (const name of ["Một", "Hai", "Ba"]) {
        const p = await db.query<{ id: string }>(
          `insert into public.players (full_name, display_name) values ($1, $1) returning id`,
          [name],
        );
        const r = await db.query<{ id: string }>(
          `insert into public.registrations (tournament_id, player_id) values ($1, $2) returning id`,
          [tid, p.rows[0]!.id],
        );
        regs.push(r.rows[0]!.id);
      }
      ids = { t: tid, r1: regs[0]!, r2: regs[1]!, r3: regs[2]! };
    });

    it("rejects a player facing themselves", async () => {
      await expect(
        db.query(
          `insert into public.matches (tournament_id, stage, best_of, p1_registration_id, p2_registration_id, slot)
           values ($1, 'final', 5, $2, $2, 'CK')`,
          [ids.t, ids.r1],
        ),
      ).rejects.toThrow();
    });

    it("rejects a winner who did not play the match", async () => {
      await expect(
        db.query(
          `insert into public.matches (tournament_id, stage, best_of, p1_registration_id,
             p2_registration_id, slot, status, winner_registration_id)
           values ($1, 'final', 5, $2, $3, 'CK', 'completed', $4)`,
          [ids.t, ids.r1, ids.r2, ids.r3],
        ),
      ).rejects.toThrow();
    });

    it("requires a winner exactly when completed", async () => {
      await expect(
        db.query(
          `insert into public.matches (tournament_id, stage, best_of, p1_registration_id,
             p2_registration_id, slot, status)
           values ($1, 'final', 5, $2, $3, 'CK', 'completed')`,
          [ids.t, ids.r1, ids.r2],
        ),
      ).rejects.toThrow();
    });

    it("requires a group for group-stage matches", async () => {
      await expect(
        db.query(
          `insert into public.matches (tournament_id, stage, best_of) values ($1, 'group', 3)`,
          [ids.t],
        ),
      ).rejects.toThrow();
    });

    it("accepts a valid completed knockout match", async () => {
      const { rows } = await db.query<{ id: string }>(
        `insert into public.matches (tournament_id, stage, best_of, p1_registration_id,
           p2_registration_id, slot, status, winner_registration_id)
         values ($1, 'final', 5, $2, $3, 'CK', 'completed', $2) returning id`,
        [ids.t, ids.r1, ids.r2],
      );
      expect(rows).toHaveLength(1);
    });
  });
});

describe("tournament admin functions (T-203, T-204)", () => {
  const data = (slug: string) =>
    JSON.stringify({
      slug,
      name: "Bóng bàn AH",
      edition: 15,
      starts_at: "2027-01-10T08:00:00Z",
      venue: null,
      description: null,
      registration_fee: 15000,
      config: { groupCount: 4 },
    });

  async function create(slug: string) {
    const { rows } = await db.query<{ id: string }>(
      `select public.create_tournament($1::jsonb, null) as id`,
      [data(slug)],
    );
    return rows[0]!.id;
  }

  const update = (id: string, expected: string, patch: object, action = "tournament.update") =>
    db.query(`select public.update_tournament($1, $2, $3::jsonb, null, $4)`, [
      id,
      expected,
      JSON.stringify(patch),
      action,
    ]);

  const logOf = async (id: string) =>
    (
      await db.query<{ action: string; before: unknown; after: unknown }>(
        `select action, before, after from public.audit_log where entity_id = $1 order by created_at`,
        [id],
      )
    ).rows;

  it("creates a draft with results hidden, and logs it", async () => {
    const id = await create("rpc-create");
    const { rows } = await db.query(
      `select status, results_public from public.tournaments where id = $1`,
      [id],
    );
    expect(rows).toEqual([{ status: "draft", results_public: false }]);
    expect((await logOf(id)).map((l) => l.action)).toEqual(["tournament.create"]);
  });

  it("logs only the changed columns, and nothing for a no-op", async () => {
    const id = await create("rpc-update");
    await update(id, "draft", { name: "Tên mới", venue: null });
    await update(id, "draft", { name: "Tên mới" });
    expect((await logOf(id)).slice(1)).toEqual([
      { action: "tournament.update", before: { name: "Bóng bàn AH" }, after: { name: "Tên mới" } },
    ]);
  });

  it("refuses a stale status, an unknown tournament and immutable columns", async () => {
    const id = await create("rpc-stale");
    await expect(update(id, "locked", { name: "x" })).rejects.toThrow(/STATUS_CHANGED/);
    await expect(update(id, "draft", { slug: "x" })).rejects.toThrow(/immutable/);
    await expect(
      update("00000000-0000-0000-0000-000000000000", "draft", { name: "x" }),
    ).rejects.toThrow(/NOT_FOUND/);
    expect(await logOf(id)).toHaveLength(1);
  });

  it("deletes a tournament with all its data but keeps players and the log", async () => {
    const id = await create("rpc-delete");
    const q = async (sql: string, args: unknown[]) =>
      (await db.query<{ id: string }>(sql, args)).rows[0]!.id;
    const regs: string[] = [];
    for (const name of ["Xóa Một", "Xóa Hai"]) {
      const player = await q(
        `insert into public.players (full_name, display_name) values ($1, $1) returning id`,
        [name],
      );
      regs.push(
        await q(
          `insert into public.registrations (tournament_id, player_id) values ($1, $2) returning id`,
          [id, player],
        ),
      );
    }
    const group = await q(
      `insert into public.groups (tournament_id, name, position) values ($1, 'A', 1) returning id`,
      [id],
    );
    await db.query(
      `insert into public.group_members (group_id, registration_id, draw_order) values ($1, $2, 1), ($1, $3, 2)`,
      [group, ...regs],
    );
    await db.query(
      `insert into public.matches (tournament_id, stage, group_id, best_of, p1_registration_id, p2_registration_id)
       values ($1, 'group', $2, 3, $3, $4)`,
      [id, group, ...regs],
    );
    await db.query(`insert into public.placements values ($1, $2, 1, 'Vô địch')`, [id, regs[0]]);

    await db.query(`select public.delete_tournament($1, null)`, [id]);

    const left = await db.query<{ n: number }>(
      `select (select count(*) from public.registrations where tournament_id = $1)::int
            + (select count(*) from public.tournaments where id = $1)::int as n`,
      [id],
    );
    expect(left.rows).toEqual([{ n: 0 }]);
    const players = await db.query(`select 1 from public.players where full_name like 'Xóa %'`);
    expect(players.rows).toHaveLength(2);
    expect((await logOf(id)).map((l) => l.action)).toEqual([
      "tournament.create",
      "tournament.delete",
    ]);
  });

  it.each(["anon", "authenticated"])("denies %s executing any of them", async (role) => {
    for (const call of [
      `create_tournament('{}', null)`,
      `update_tournament(gen_random_uuid(), 'draft', '{}', null, 'x')`,
      `delete_tournament(gen_random_uuid(), null)`,
    ]) {
      await expectRejects(`set role ${role}; select public.${call};`, /permission denied/);
      await db.exec("reset role;");
    }
  });
});

describe("apply_tournament_changes (T-301…T-507)", () => {
  let id: string;
  beforeAll(async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.tournaments (slug, name, starts_at, config)
       values ('apply-cup', 'Apply', now(), '{}') returning id`,
    );
    id = rows[0]!.id;
  });

  const revision = async () =>
    (
      await db.query<{ revision: number }>(
        `select revision from public.tournaments where id = $1`,
        [id],
      )
    ).rows[0]!.revision;

  const apply = (ops: object[], expected: number, log: object[] = []) =>
    db.query(`select public.apply_tournament_changes($1, $2, $3::jsonb, null, $4::jsonb)`, [
      id,
      expected,
      JSON.stringify(ops),
      JSON.stringify(log),
    ]);

  it("inserts (keeping defaults), updates, deletes and logs in one step", async () => {
    const before = await revision();
    const g = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
    await apply(
      [
        {
          table: "groups",
          insert: [
            { id: g(1), tournament_id: id, name: "A", position: 1 },
            { id: g(2), tournament_id: id, name: "B", position: 2 },
          ],
        },
        { table: "groups", update: { table_no: 4 }, where: { id: g(1) } },
        { table: "groups", delete: { tournament_id: id, name: "B" } },
        {
          table: "matches",
          insert: [{ tournament_id: id, stage: "group", group_id: g(1), best_of: 3 }],
        },
      ],
      before,
      [{ action: "test.apply", entity: "tournament", entity_id: id, after: { x: 1 } }],
    );
    const groups = await db.query(
      `select name, table_no from public.groups where tournament_id = $1`,
      [id],
    );
    expect(groups.rows).toEqual([{ name: "A", table_no: 4 }]);
    const match = await db.query(
      `select status, play_order from public.matches where tournament_id = $1`,
      [id],
    );
    expect(match.rows).toEqual([{ status: "pending", play_order: 0 }]);
    const log = await db.query(`select after from public.audit_log where action = 'test.apply'`);
    expect(log.rows).toEqual([{ after: { x: 1 } }]);
    expect(await revision()).toBe(before + 1);
  });

  it("refuses a write based on an old revision", async () => {
    const now = await revision();
    await expect(apply([], now - 1)).rejects.toThrow(/TOURNAMENT_CHANGED/);
    await expect(apply([], now + 1)).rejects.toThrow(/TOURNAMENT_CHANGED/);
  });

  it("rolls everything back when one operation fails, and guards tables and conditions", async () => {
    const now = await revision();
    const good = { table: "groups", update: { table_no: 9 }, where: { tournament_id: id } };
    await expect(apply([good, { table: "admin_users", delete: {} }], now)).rejects.toThrow(
      /not allowed/,
    );
    await expect(apply([good, { table: "matches", delete: {} }], now)).rejects.toThrow(
      /without a condition/,
    );
    const { rows } = await db.query(`select table_no from public.groups where tournament_id = $1`, [
      id,
    ]);
    expect(rows).toEqual([{ table_no: 4 }]);
    expect(await revision()).toBe(now);
  });

  it("purges only expired contacts (T-304)", async () => {
    for (const [name, purge] of [
      ["Hết hạn", "now() - interval '1 day'"],
      ["Còn hạn", "now() + interval '1 day'"],
      ["Chưa kết thúc", "null"],
    ]) {
      await db.exec(`
        with p as (insert into public.players (full_name, display_name)
                   values ('${name}', '${name}') returning id),
             r as (insert into public.registrations (tournament_id, player_id)
                   select '${id}', id from p returning id)
        insert into public.registration_private (registration_id, phone, cluster, purge_after)
        select id, '0900000000', 'AH1', ${purge} from r;`);
    }
    const run = () => db.query(`select public.purge_expired_contacts() as n`);
    expect((await run()).rows).toEqual([{ n: 1 }]);
    expect((await run()).rows).toEqual([{ n: 0 }]);
    const { rows } = await db.query(
      `select p.full_name, rp.phone, rp.cluster from public.registration_private rp
       join public.registrations r on r.id = rp.registration_id
       join public.players p on p.id = r.player_id
       where r.tournament_id = $1 and rp.phone is null`,
      [id],
    );
    expect(rows).toEqual([{ full_name: "Hết hạn", phone: null, cluster: null }]);
  });
});
