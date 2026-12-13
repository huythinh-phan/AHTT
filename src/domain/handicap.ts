import type { TournamentConfig } from "./config-schema";
import type { BestOf, Handicap, Rank, SetScore, Side } from "./types";

type HandicapTable = TournamentConfig["handicap"];

/** Handicap snapshot for a match (docs/04 §3). The higher rank gives points. */
export function getHandicap(
  rankP1: Rank,
  rankP2: Rank,
  bestOf: BestOf,
  table: HandicapTable,
): Handicap {
  if (rankP1 === rankP2) return { giver: null, points: Array<number>(bestOf).fill(0) };
  // "A" < "B" < "C" alphabetically, and A is the highest rank.
  const giver: Side = rankP1 < rankP2 ? "p1" : "p2";
  const key = (
    giver === "p1" ? `${rankP1}>${rankP2}` : `${rankP2}>${rankP1}`
  ) as keyof HandicapTable;
  return { giver, points: table[key].slice(0, bestOf) };
}

/** Scoreboard at the start of a set: giver 0, receiver N (D-14). `setNo` starts at 1. */
export function startScore(handicap: Handicap, setNo: number): SetScore {
  const points = handicap.points[setNo - 1] ?? 0;
  if (handicap.giver === "p1") return { p1: 0, p2: points };
  if (handicap.giver === "p2") return { p1: points, p2: 0 };
  return { p1: 0, p2: 0 };
}

/**
 * Display hint only (docs/04 §3.4): the giver serves first, 1 ball if the handicap is odd,
 * otherwise 2. Null when there is no handicap – the rules do not say who serves (O-05).
 */
export function firstServe(handicap: Handicap, setNo: number): { side: Side; balls: 1 | 2 } | null {
  const points = handicap.points[setNo - 1];
  if (!handicap.giver || !points) return null;
  return { side: handicap.giver, balls: points % 2 === 1 ? 1 : 2 };
}
