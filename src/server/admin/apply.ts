import "server-only";

import { randomUUID } from "node:crypto";

import { updateTag } from "next/cache";
import { z } from "zod";

import type { TournamentStatus } from "@/domain/lifecycle";
import type { Competition } from "@/domain/tournament";
import type { ActionState } from "@/lib/action-state";
import { STATUS_LABEL } from "@/lib/copy";

import { requireAdmin, requireSuperAdmin } from "../auth";
import type { AdminSession } from "../authorize";
import { loadTournament, type LoadedTournament } from "../competition";
import { getServiceClient } from "../db";
import type { Json } from "../db-types";
import { diffCompetition, type Op } from "./diff";

export const newId = () => randomUUID();

export const failure = (message: string, extra?: Partial<ActionState>): ActionState => ({
  status: "error",
  message,
  ...extra,
});
export const success = (message: string): ActionState => ({ status: "success", message });

export const NOT_FOUND = failure("Không tìm thấy giải này.");
export const STALE = failure("Giải vừa được thay đổi ở nơi khác. Tải lại trang rồi thử lại.");

/** Every public page reads through these tags. */
export function refreshTournament(id: string) {
  updateTag(`tournament:${id}`);
  updateTag("tournaments");
}

export type LogEntry = {
  action: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason?: string;
};

export type Change = {
  ops?: Op[];
  /** New competition state; the difference from the loaded one is saved. */
  competition?: Competition;
  /**
   * What to write in the log. It is kept forever, so never include phone numbers, clusters or
   * full names here (docs/06 §7).
   */
  log: LogEntry;
  message: string;
};

export type ChangeContext = { tournament: LoadedTournament; session: AdminSession };

/**
 * The path of every change inside a tournament: check the admin, load the current state, compute
 * the change, save it with its log entry in one transaction, refresh public pages.
 * `compute` returns an ActionState instead of a Change to stop without saving.
 */
export async function changeTournament(
  tournamentId: string,
  options: { during: readonly TournamentStatus[]; superAdmin?: boolean },
  compute: (context: ChangeContext) => Promise<Change | ActionState> | Change | ActionState,
): Promise<ActionState> {
  const session = options.superAdmin ? await requireSuperAdmin() : await requireAdmin();
  const id = z.uuid().safeParse(tournamentId);
  const tournament = id.success ? await loadTournament(id.data) : null;
  if (!tournament) return NOT_FOUND;
  if (!options.during.includes(tournament.status)) {
    return failure(
      `Không làm được thao tác này khi giải ở bước “${STATUS_LABEL[tournament.status]}”.`,
    );
  }

  const change = await compute({ tournament, session });
  if ("status" in change) return change;

  const ops = [
    ...(change.competition
      ? diffCompetition(
          tournament.id,
          tournament.competition,
          change.competition,
          new Date().toISOString(),
        )
      : []),
    ...(change.ops ?? []),
  ];
  const { action, before = null, after = null, reason = null } = change.log;
  const { error } = await getServiceClient().rpc("apply_tournament_changes", {
    p_tournament_id: tournament.id,
    p_expected_revision: tournament.revision,
    p_ops: ops as Json,
    p_actor: session.userId,
    p_log: [
      { action, entity: "tournament", entity_id: tournament.id, before, after, reason },
    ] as Json,
  });
  if (error?.message.includes("TOURNAMENT_CHANGED")) return STALE;
  if (error?.message.includes("TOURNAMENT_NOT_FOUND")) return NOT_FOUND;
  if (error) throw new Error(`Không lưu được thay đổi: ${error.message}`);
  refreshTournament(tournament.id);
  return success(change.message);
}
