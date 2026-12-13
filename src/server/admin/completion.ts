import "server-only";

import { finalPlacements, type Competition } from "@/domain/tournament";

import { getServiceClient } from "../db";
import type { Op } from "./diff";

/** Replace the stored final table with one computed from the results (FR-M9). */
export function placementOps(tournamentId: string, competition: Competition): Op[] {
  return [
    { table: "placements", delete: { tournament_id: tournamentId } },
    {
      table: "placements",
      insert: finalPlacements(competition).map((p) => ({
        tournament_id: tournamentId,
        registration_id: p.id,
        place: p.place,
        label: p.label,
      })),
    },
  ];
}

/**
 * Start the countdown to deleting phone numbers (A-08). A date set by an earlier completion is
 * kept, so reopening a tournament never extends how long they are stored.
 */
export async function retentionOps(tournamentId: string, days: number, now: Date): Promise<Op[]> {
  const { data, error } = await getServiceClient()
    .from("registration_private")
    .select("registration_id, registrations!inner(tournament_id)")
    .eq("registrations.tournament_id", tournamentId)
    .is("purge_after", null);
  if (error) throw new Error(`Không đặt được hạn xóa số điện thoại: ${error.message}`);
  const purgeAfter = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
  return data.map((row) => ({
    table: "registration_private",
    update: { purge_after: purgeAfter },
    where: { registration_id: row.registration_id },
  }));
}
