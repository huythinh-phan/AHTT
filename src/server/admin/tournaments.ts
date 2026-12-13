import "server-only";

import { z } from "zod";

import { tournamentConfigSchema, type TournamentConfig } from "@/domain/config-schema";
import type { LifecycleFacts, TournamentStatus } from "@/domain/lifecycle";

import { requireAdmin } from "../auth";
import { loadTournament } from "../competition";
import { getServiceClient } from "../db";

export type TournamentSummary = {
  id: string;
  name: string;
  edition: number | null;
  startsAt: string;
  status: TournamentStatus;
};

export type TournamentDetail = TournamentSummary & {
  slug: string;
  venue: string | null;
  description: string | null;
  registrationFee: number;
  resultsPublic: boolean;
  /** Null when the stored JSON no longer matches the schema. */
  config: TournamentConfig | null;
};

export async function listTournaments(): Promise<TournamentSummary[]> {
  await requireAdmin();
  const { data, error } = await getServiceClient()
    .from("tournaments")
    .select("id, name, edition, starts_at, status")
    .order("starts_at", { ascending: false });
  if (error) throw new Error(`Không đọc được danh sách giải: ${error.message}`);
  return data.map((t) => ({
    id: t.id,
    name: t.name,
    edition: t.edition,
    startsAt: t.starts_at,
    status: t.status,
  }));
}

export async function getTournament(id: string): Promise<TournamentDetail | null> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return null;
  const { data: t, error } = await getServiceClient()
    .from("tournaments")
    .select(
      "id, slug, name, edition, starts_at, venue, description, registration_fee, status, results_public, config",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Không đọc được giải: ${error.message}`);
  if (!t) return null;
  const config = tournamentConfigSchema.safeParse(t.config);
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    edition: t.edition,
    startsAt: t.starts_at,
    venue: t.venue,
    description: t.description,
    registrationFee: t.registration_fee,
    status: t.status,
    resultsPublic: t.results_public,
    config: config.success ? config.data : null,
  };
}

/** Entrants, groups, matches and the final table, for the pages that run the competition. */
export async function getCompetition(id: string) {
  await requireAdmin();
  return z.uuid().safeParse(id).success ? loadTournament(id) : null;
}

export async function getLifecycleFacts(tournament: TournamentDetail): Promise<LifecycleFacts> {
  await requireAdmin();
  const db = getServiceClient();
  const id = tournament.id;
  const [registrations, groups, matches, placements] = await Promise.all([
    db.from("registrations").select("status, rank_at_entry").eq("tournament_id", id),
    db.from("groups").select("id", { count: "exact", head: true }).eq("tournament_id", id),
    db.from("matches").select("stage, status").eq("tournament_id", id),
    db
      .from("placements")
      .select("registration_id", { count: "exact", head: true })
      .eq("tournament_id", id),
  ]);
  for (const { error } of [registrations, groups, matches, placements]) {
    if (error) throw new Error(`Không kiểm tra được điều kiện chuyển trạng thái: ${error.message}`);
  }
  const active = (registrations.data ?? []).filter((r) => r.status !== "withdrawn");
  const allMatches = matches.data ?? [];
  return {
    hasName: tournament.name.trim() !== "",
    hasStartTime: tournament.startsAt !== "",
    configValid: tournament.config !== null,
    activePlayers: active.length,
    unrankedPlayers: active.filter((r) => r.rank_at_entry === null).length,
    groups: groups.count ?? 0,
    groupMatches: allMatches.filter((m) => m.stage === "group").length,
    finalCompleted: allMatches.some((m) => m.stage === "final" && m.status === "completed"),
    thirdPlacePending: allMatches.some(
      (m) => m.stage === "third_place" && m.status !== "completed",
    ),
  };
}
