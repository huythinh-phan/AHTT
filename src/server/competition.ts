import "server-only";

import { z } from "zod";

import { DEFAULT_CONFIG, tournamentConfigSchema } from "@/domain/config-schema";
import type { TournamentStatus } from "@/domain/lifecycle";
import type { Competition } from "@/domain/tournament";
import type { BestOf, Rank } from "@/domain/types";

import { getServiceClient } from "./db";

/**
 * Loads everything the tournament engine and the public pages need. It deliberately never reads
 * full names, phone numbers or clusters (docs/06 §7).
 */

export type Entrant = {
  id: string;
  playerId: string;
  displayName: string;
  nickname: string | null;
  rank: Rank | null;
  withdrawn: boolean;
};

export type LoadedPlacement = { id: string; place: number; label: string };

export type LoadedTournament = {
  id: string;
  slug: string;
  name: string;
  edition: number | null;
  startsAt: string;
  venue: string | null;
  description: string | null;
  registrationFee: number;
  status: TournamentStatus;
  resultsPublic: boolean;
  /** Pass back when saving; the write is refused if it has moved on. */
  revision: number;
  entrants: Entrant[];
  competition: Competition;
  placements: LoadedPlacement[];
};

const handicapSchema = z.object({
  giver: z.enum(["p1", "p2"]).nullable(),
  points: z.array(z.number()),
});

export async function loadTournament(id: string): Promise<LoadedTournament | null> {
  const db = getServiceClient();
  // The tournament (with its revision) first: later changes then show up as a newer revision.
  const { data: t, error } = await db
    .from("tournaments")
    .select(
      "id, slug, name, edition, starts_at, venue, description, registration_fee, status, results_public, config, revision",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Không đọc được giải: ${error.message}`);
  if (!t) return null;

  const [registrations, groups, matches, placements] = await Promise.all([
    db
      .from("registrations")
      .select("id, player_id, rank_at_entry, status, players(display_name, nickname)")
      .eq("tournament_id", id)
      .order("created_at")
      .order("id"),
    db
      .from("groups")
      .select(
        "id, name, position, table_no, group_members(registration_id, draw_order, tiebreak_order)",
      )
      .eq("tournament_id", id)
      .order("position"),
    db
      .from("matches")
      .select(
        "id, stage, group_id, slot, play_order, best_of, p1_registration_id, p2_registration_id, p1_source, p2_source, handicap, result_type, winner_registration_id, note, set_scores(set_no, p1_points, p2_points)",
      )
      .eq("tournament_id", id)
      .order("play_order")
      .order("id"),
    db
      .from("placements")
      .select("registration_id, place, label")
      .eq("tournament_id", id)
      .order("place"),
  ]);
  const failed = [registrations, groups, matches, placements].find((r) => r.error);
  if (failed?.error) throw new Error(`Không đọc được dữ liệu giải: ${failed.error.message}`);

  const config = tournamentConfigSchema.safeParse(t.config);
  const entrants = (registrations.data ?? []).map((r): Entrant => ({
    id: r.id,
    playerId: r.player_id,
    displayName: r.players.display_name,
    nickname: r.players.nickname,
    rank: r.rank_at_entry,
    withdrawn: r.status === "withdrawn",
  }));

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
    revision: t.revision,
    entrants,
    placements: (placements.data ?? []).map((p) => ({
      id: p.registration_id,
      place: p.place,
      label: p.label,
    })),
    competition: {
      config: config.success ? config.data : DEFAULT_CONFIG,
      ranks: Object.fromEntries(entrants.map((e) => [e.id, e.rank])),
      groups: (groups.data ?? []).map((g) => ({
        id: g.id,
        name: g.name,
        position: g.position,
        tableNo: g.table_no,
        members: g.group_members
          .map((m) => ({
            id: m.registration_id,
            drawOrder: m.draw_order,
            tiebreakOrder: m.tiebreak_order,
          }))
          .sort((a, b) => a.drawOrder - b.drawOrder),
      })),
      matches: (matches.data ?? []).map((m) => ({
        id: m.id,
        stage: m.stage,
        groupId: m.group_id,
        slot: m.slot,
        playOrder: m.play_order,
        bestOf: m.best_of as BestOf,
        p1: m.p1_registration_id,
        p2: m.p2_registration_id,
        p1Source: m.p1_source,
        p2Source: m.p2_source,
        handicap: m.handicap === null ? null : handicapSchema.parse(m.handicap),
        winner: !m.winner_registration_id
          ? null
          : m.winner_registration_id === m.p1_registration_id
            ? "p1"
            : "p2",
        resultType: m.result_type,
        sets: m.set_scores
          .sort((a, b) => a.set_no - b.set_no)
          .map((s) => ({ p1: s.p1_points, p2: s.p2_points })),
        note: m.note,
      })),
    },
  };
}
