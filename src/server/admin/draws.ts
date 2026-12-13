import "server-only";

import { z } from "zod";

import { drawGroups, type DrawEntry } from "@/domain/draw";
import { swapPlayers } from "@/domain/tournament";
import type { DrawMode } from "@/domain/types";

import { requireAdmin } from "../auth";
import type { LoadedTournament } from "../competition";
import { getServiceClient } from "../db";

/**
 * Every draw and every manual swap adds a row to draw_logs; the newest one is the current draft.
 * Replaying `drawGroups(entries, seed, mode)` and then `swaps` must give `groups`.
 */

const inputSchema = z.object({
  entries: z.array(z.object({ id: z.string(), rank: z.enum(["A", "B", "C"]) })),
  groupCount: z.union([z.literal(2), z.literal(4)]),
  swaps: z.array(z.tuple([z.string(), z.string()])),
});

export type DrawDraft = z.infer<typeof inputSchema> & {
  seed: string;
  mode: DrawMode;
  groups: string[][];
};

/** Players who take part, in a fixed order, so the same seed always gives the same groups. */
export function drawEntries(tournament: LoadedTournament): {
  entries: DrawEntry[];
  unranked: string[];
} {
  const active = tournament.entrants.filter((e) => !e.withdrawn);
  return {
    entries: active.flatMap((e) => (e.rank ? [{ id: e.id, rank: e.rank }] : [])),
    unranked: active.filter((e) => !e.rank).map((e) => e.displayName),
  };
}

export function replay(draft: Omit<DrawDraft, "groups">): string[][] {
  return draft.swaps.reduce<string[][]>(
    (groups, [a, b]) => swapPlayers(groups, a, b) ?? groups,
    drawGroups(draft.entries, draft.groupCount, draft.seed, draft.mode),
  );
}

export async function getDraft(tournamentId: string): Promise<DrawDraft | null> {
  await requireAdmin();
  const { data, error } = await getServiceClient()
    .from("draw_logs")
    .select("seed, mode, input")
    .eq("tournament_id", tournamentId)
    .eq("kind", "group_draw")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Không đọc được kết quả bốc thăm: ${error.message}`);
  if (!data) return null;
  const input = inputSchema.parse(data.input);
  const draft = {
    ...input,
    seed: data.seed,
    mode: data.mode === "spread_rank" ? data.mode : "random",
  } as const;
  return { ...draft, groups: replay(draft) };
}

/** A draft is only usable while the players and their ranks are the ones that were drawn. */
export function isCurrent(draft: DrawDraft, tournament: LoadedTournament): boolean {
  const key = (list: DrawEntry[]) => JSON.stringify(list.map((e) => [e.id, e.rank]).sort());
  const { entries, unranked } = drawEntries(tournament);
  return unranked.length === 0 && key(entries) === key(draft.entries);
}
