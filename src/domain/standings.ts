import { setsToWin, type BestOf, type ResultType, type Side } from "./types";

export type GroupMember = {
  id: string;
  drawOrder: number;
  /** Position given by a tiebreak draw, if one was held (group_members.tiebreak_order). */
  tiebreakOrder?: number | null;
};

/** A completed match. `p1Sets`/`p2Sets` are ignored for forfeits (docs/04 §4.1). */
export type CompletedMatch = {
  p1: string;
  p2: string;
  winner: Side;
  bestOf: BestOf;
  resultType: ResultType;
  p1Sets: number;
  p2Sets: number;
};

export type StandingRow = {
  id: string;
  position: number;
  played: number;
  won: number;
  lost: number;
  points: number;
  setsWon: number;
  setsLost: number;
  setDiff: number;
  advances: boolean;
};

export type GroupStandings = {
  rows: StandingRow[];
  /**
   * in_progress: round-robin matches missing · needs_tiebreak: play `tiebreakPairs` (BO1)
   * needs_draw: hold a draw for each list in `drawSets` · complete: positions 1 and 2 are final.
   */
  state: "in_progress" | "needs_tiebreak" | "needs_draw" | "complete";
  tiebreakPairs: [string, string][];
  drawSets: string[][];
};

const pairKey = (a: string, b: string) => [a, b].sort().join("|");

function allPairs(ids: string[]): [string, string][] {
  return ids.flatMap((a, i) => ids.slice(i + 1).map((b): [string, string] => [a, b]));
}

/** Split a sorted list into runs of items that compare equal. */
function runs<T>(sorted: T[], same: (a: T, b: T) => boolean): T[][] {
  const out: T[][] = [];
  for (const item of sorted) {
    const last = out.at(-1);
    if (last && same(last[0]!, item)) last.push(item);
    else out.push([item]);
  }
  return out;
}

/**
 * Group table and tie resolution (docs/04 §5): points → set difference → BO1 round robin between
 * the tied players → draw. Only ties touching an advancing position are resolved (A-01).
 */
export function computeStandings(
  members: readonly GroupMember[],
  groupMatches: readonly CompletedMatch[],
  tiebreakMatches: readonly CompletedMatch[],
  advancePerGroup: number,
): GroupStandings {
  const table = new Map(
    members.map((m) => [
      m.id,
      { member: m, played: 0, won: 0, lost: 0, setsWon: 0, setsLost: 0, setDiff: 0 },
    ]),
  );
  type Row = NonNullable<ReturnType<typeof table.get>>;

  for (const match of groupMatches) {
    const p1 = table.get(match.p1);
    const p2 = table.get(match.p2);
    if (!p1 || !p2) throw new Error("computeStandings: match with a player outside the group");
    const forfeit = match.resultType === "forfeit";
    const full = setsToWin(match.bestOf);
    const p1Sets = forfeit ? (match.winner === "p1" ? full : 0) : match.p1Sets;
    const p2Sets = forfeit ? (match.winner === "p2" ? full : 0) : match.p2Sets;
    for (const [row, won, sets, against] of [
      [p1, match.winner === "p1", p1Sets, p2Sets],
      [p2, match.winner === "p2", p2Sets, p1Sets],
    ] as const) {
      row.played += 1;
      row.won += won ? 1 : 0;
      row.lost += won ? 0 : 1;
      row.setsWon += sets;
      row.setsLost += against;
      row.setDiff = row.setsWon - row.setsLost;
    }
  }

  const playedPairs = new Set(groupMatches.map((m) => pairKey(m.p1, m.p2)));
  const allPlayed = allPairs(members.map((m) => m.id)).every(([a, b]) =>
    playedPairs.has(pairKey(a, b)),
  );

  // A win is worth 1 point and a loss 0, so `won` is the points total.
  const sorted = [...table.values()].sort(
    (a, b) => b.won - a.won || b.setDiff - a.setDiff || a.member.drawOrder - b.member.drawOrder,
  );

  const tiebreakPairs: [string, string][] = [];
  const drawSets: string[][] = [];
  const ordered: Row[] = [];

  for (const tied of runs(sorted, (a, b) => a.won === b.won && a.setDiff === b.setDiff)) {
    const matters = allPlayed && tied.length > 1 && ordered.length < advancePerGroup;
    if (!matters) {
      ordered.push(...tied);
      continue;
    }
    const ids = new Set(tied.map((r) => r.member.id));
    const extra = tiebreakMatches.filter((m) => ids.has(m.p1) && ids.has(m.p2));
    const extraPlayed = new Set(extra.map((m) => pairKey(m.p1, m.p2)));
    const missing = allPairs([...ids]).filter(([a, b]) => !extraPlayed.has(pairKey(a, b)));
    if (missing.length > 0) {
      tiebreakPairs.push(...missing);
      ordered.push(...tied);
      continue;
    }
    const extraWins = (row: Row) =>
      extra.filter((m) => (m.winner === "p1" ? m.p1 : m.p2) === row.member.id).length;
    const byExtraWins = [...tied].sort((a, b) => extraWins(b) - extraWins(a));
    for (const still of runs(byExtraWins, (a, b) => extraWins(a) === extraWins(b))) {
      const orders = still.map((r) => r.member.tiebreakOrder);
      const drawn =
        orders.every((o) => o !== null && o !== undefined) && new Set(orders).size === still.length;
      if (still.length > 1 && drawn) {
        still.sort((a, b) => a.member.tiebreakOrder! - b.member.tiebreakOrder!);
      } else if (still.length > 1 && ordered.length < advancePerGroup) {
        drawSets.push(still.map((r) => r.member.id));
      }
      ordered.push(...still);
    }
  }

  const state = !allPlayed
    ? "in_progress"
    : tiebreakPairs.length > 0
      ? "needs_tiebreak"
      : drawSets.length > 0
        ? "needs_draw"
        : "complete";

  return {
    state,
    tiebreakPairs,
    drawSets,
    rows: ordered.map(({ member, ...stats }, index) => ({
      id: member.id,
      position: index + 1,
      ...stats,
      points: stats.won,
      advances: state === "complete" && index < advancePerGroup,
    })),
  };
}
