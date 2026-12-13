import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { TournamentConfig } from "@/domain/config-schema";
import type { TournamentStatus } from "@/domain/lifecycle";
import { tournamentTitle } from "@/lib/copy";
import { buildView, toPerson, type CompetitionView, type Person } from "@/lib/views";

import { loadTournament } from "../competition";
import { getServiceClient } from "../db";

/**
 * Everything visitors can receive. These objects are sent to browsers, so a field listed here is
 * published. Full names, phones, clusters, fees paid and notes never are (docs/06 §7).
 */

export type PublicStatus = Exclude<TournamentStatus, "draft">;

export type TournamentCard = {
  slug: string;
  title: string;
  startsAt: string;
  venue: string | null;
  status: PublicStatus;
  /** Final table down to third place; empty until the tournament is completed. */
  podium: { label: string; name: string }[];
};

export type PublicRules = Pick<
  TournamentConfig,
  "bestOf" | "handicap" | "setPoints" | "deuceMargin" | "groupCount"
>;

export type PublicTournament = {
  slug: string;
  title: string;
  startsAt: string;
  venue: string | null;
  description: string | null;
  registrationFee: number;
  status: PublicStatus;
  /** False while results exist but are not published (A-10). */
  resultsPublic: boolean;
  players: Person[];
  rules: PublicRules;
  view: CompetitionView;
};

/** Admin changes refresh by tag; the short life is only a safety net. */
function cacheAs(...tags: string[]) {
  cacheLife("minutes");
  cacheTag(...tags);
}

export async function listPublicTournaments(): Promise<TournamentCard[]> {
  "use cache";
  cacheAs("tournaments");
  const { data, error } = await getServiceClient()
    .from("tournaments")
    .select(
      "slug, name, edition, starts_at, venue, status, results_public, placements(place, label, registrations(players(display_name)))",
    )
    .neq("status", "draft")
    .order("starts_at", { ascending: false });
  if (error) throw new Error(`Không đọc được danh sách giải: ${error.message}`);
  return data.map((t) => ({
    slug: t.slug,
    title: tournamentTitle(t),
    startsAt: t.starts_at,
    venue: t.venue,
    status: t.status as PublicStatus,
    podium:
      t.status === "completed" && t.results_public
        ? t.placements
            .filter((p) => p.place <= 3)
            .sort((a, b) => a.place - b.place)
            .map((p) => ({ label: p.label, name: p.registrations.players.display_name }))
        : [],
  }));
}

/** Null for unknown slugs and for drafts. */
export async function getPublicTournament(slug: string): Promise<PublicTournament | null> {
  "use cache";
  cacheAs("tournaments");
  const { data, error } = await getServiceClient()
    .from("tournaments")
    .select("id")
    .eq("slug", slug)
    .neq("status", "draft")
    .maybeSingle();
  if (error) throw new Error(`Không đọc được giải: ${error.message}`);
  const t = data && (await loadTournament(data.id));
  if (!t || t.status === "draft") return null;
  cacheTag(`tournament:${t.id}`);

  const started = t.status === "ongoing" || t.status === "completed";
  const resultsPublic = started && t.resultsPublic;
  const { bestOf, handicap, setPoints, deuceMargin, groupCount } = t.competition.config;
  return {
    slug: t.slug,
    title: tournamentTitle(t),
    startsAt: t.startsAt,
    venue: t.venue,
    description: t.description,
    registrationFee: t.registrationFee,
    status: t.status,
    resultsPublic,
    players: t.entrants
      .filter((e) => !e.withdrawn)
      .map(toPerson)
      .sort((a, b) => a.name.localeCompare(b.name, "vi")),
    rules: { bestOf, handicap, setPoints, deuceMargin, groupCount },
    view: buildView(
      t.competition,
      t.entrants,
      t.status === "completed" ? t.placements : [],
      resultsPublic,
    ),
  };
}
