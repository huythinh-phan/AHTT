import "server-only";

import { z } from "zod";

import { tournamentTitle } from "@/lib/copy";

import { requireAdmin } from "../auth";
import { getServiceClient } from "../db";
import type { Json } from "../db-types";

/**
 * Reading the log. Writing happens inside the SQL functions that make the change
 * (supabase/migrations/*_functions.sql), so a change and its entry are saved together or not at all.
 */

export const AUDIT_PAGE_SIZE = 50;

const deletedSchema = z.object({ name: z.string(), edition: z.number().nullable() });

export type AuditEntry = {
  id: string;
  actor: string;
  action: string;
  /** Name of the tournament concerned, when there is one. */
  subject: string | null;
  before: Json | null;
  after: Json | null;
  reason: string | null;
  createdAt: string;
};

export async function listAuditLog(
  page: number,
): Promise<{ entries: AuditEntry[]; hasMore: boolean }> {
  await requireAdmin();
  const db = getServiceClient();
  const from = (page - 1) * AUDIT_PAGE_SIZE;
  // One extra row tells whether another page exists.
  const { data, error } = await db
    .from("audit_log")
    .select("id, actor, action, entity_id, before, after, reason, created_at")
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + AUDIT_PAGE_SIZE);
  if (error) throw new Error(`Không đọc được nhật ký: ${error.message}`);

  const rows = data.slice(0, AUDIT_PAGE_SIZE);
  const actors = [...new Set(rows.flatMap((r) => (r.actor ? [r.actor] : [])))];
  const emails = new Map(
    await Promise.all(
      actors.map(async (id) => {
        const { data: found } = await db.auth.admin.getUserById(id);
        return [id, found.user?.email ?? "Tài khoản không xác định"] as const;
      }),
    ),
  );

  const ids = [...new Set(rows.flatMap((r) => (r.entity_id ? [r.entity_id] : [])))];
  const { data: tournaments, error: nameError } = await db
    .from("tournaments")
    .select("id, name, edition")
    .in("id", ids);
  if (nameError) throw new Error(`Không đọc được nhật ký: ${nameError.message}`);
  const titles = new Map(tournaments.map((t) => [t.id, tournamentTitle(t)]));
  // A deleted tournament survives only in its own "delete" entry.
  for (const r of rows) {
    if (r.action === "tournament.delete" && r.entity_id) {
      const gone = deletedSchema.safeParse(r.before);
      if (gone.success) titles.set(r.entity_id, tournamentTitle(gone.data));
    }
  }

  return {
    hasMore: data.length > AUDIT_PAGE_SIZE,
    entries: rows.map((r) => ({
      id: r.id,
      actor: r.actor ? emails.get(r.actor)! : "Hệ thống hoặc tài khoản đã xóa",
      action: r.action,
      subject: r.entity_id ? (titles.get(r.entity_id) ?? null) : null,
      before: r.before,
      after: r.after,
      reason: r.reason,
      createdAt: r.created_at,
    })),
  };
}
