import { createClient } from "@supabase/supabase-js";

import type { Database } from "../../src/server/db-types";
import { ADMIN, SUPER } from "./accounts";

export function testDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  // Never let these tests delete data anywhere but the test stack.
  if (url !== "http://127.0.0.1:55321") throw new Error(`Không phải Supabase thử nghiệm: ${url}`);
  return createClient<Database>(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

export default async function globalSetup() {
  const db = testDb();
  const { data: users } = await db.auth.admin.listUsers();
  const ids: string[] = [];
  for (const [account, role] of [
    [SUPER, "super_admin"],
    [ADMIN, "admin"],
  ] as const) {
    const existing = users.users.find((u) => u.email === account.email);
    if (existing) {
      ids.push(existing.id);
      continue;
    }
    const created = await db.auth.admin.createUser({ ...account, email_confirm: true });
    if (created.error) throw new Error(created.error.message);
    ids.push(created.data.user.id);
    const { error } = await db.from("admin_users").insert({ user_id: ids.at(-1)!, role });
    if (error) throw new Error(error.message);
  }

  const { data: old } = await db.from("tournaments").select("id");
  for (const { id } of old ?? []) {
    const { error } = await db.rpc("delete_tournament", { p_id: id, p_actor: ids[0]! });
    if (error) throw new Error(error.message);
  }
  const { error } = await db.from("players").delete().not("id", "is", null);
  if (error) throw new Error(error.message);
}
