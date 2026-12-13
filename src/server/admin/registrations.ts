import "server-only";

import { z } from "zod";

import { requireAdmin } from "../auth";
import { getServiceClient } from "../db";

/** Private registration data. Only admin pages may use this module (docs/06 §7). */

export type RegistrationDetail = {
  id: string;
  playerId: string;
  fullName: string;
  displayName: string;
  nickname: string | null;
  rank: "A" | "B" | "C" | null;
  withdrawn: boolean;
  feePaid: boolean;
  phone: string | null;
  cluster: string | null;
};

export type KnownPlayer = { id: string; fullName: string; rank: "A" | "B" | "C" | null };

export async function listRegistrations(tournamentId: string): Promise<RegistrationDetail[]> {
  await requireAdmin();
  const { data, error } = await getServiceClient()
    .from("registrations")
    .select(
      "id, player_id, rank_at_entry, status, fee_paid, players(full_name, display_name, nickname), registration_private(phone, cluster)",
    )
    .eq("tournament_id", z.uuid().parse(tournamentId))
    .order("created_at")
    .order("id");
  if (error) throw new Error(`Không đọc được danh sách đăng ký: ${error.message}`);
  return data.map((r) => ({
    id: r.id,
    playerId: r.player_id,
    fullName: r.players.full_name,
    displayName: r.players.display_name,
    nickname: r.players.nickname,
    rank: r.rank_at_entry,
    withdrawn: r.status === "withdrawn",
    feePaid: r.fee_paid,
    phone: r.registration_private?.phone ?? null,
    cluster: r.registration_private?.cluster ?? null,
  }));
}

/** Everyone who ever registered, so an import can link returning players (A-13). */
export async function listKnownPlayers(): Promise<KnownPlayer[]> {
  await requireAdmin();
  const { data, error } = await getServiceClient()
    .from("players")
    .select("id, full_name, rank")
    .order("full_name");
  if (error) throw new Error(`Không đọc được danh bạ VĐV: ${error.message}`);
  return data.map((p) => ({ id: p.id, fullName: p.full_name, rank: p.rank }));
}
