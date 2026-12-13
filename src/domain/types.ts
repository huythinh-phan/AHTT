/** Domain vocabulary. Vietnamese → code dictionary: agent/project-context.md. */

export type Rank = "A" | "B" | "C";
export type BestOf = 1 | 3 | 5;
export type Side = "p1" | "p2";
export type MatchStage =
  "group" | "tiebreak" | "quarterfinal" | "semifinal" | "third_place" | "final";
export type ResultType = "normal" | "forfeit";
export type DrawMode = "random" | "spread_rank";

/** Scoreboard points at the end of a set, handicap points included (D-31). */
export type SetScore = { p1: number; p2: number };

/** Snapshot stored on a match: who gives points, and how many in each set. */
export type Handicap = { giver: Side | null; points: number[] };

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });
export const err = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });

export const otherSide = (side: Side): Side => (side === "p1" ? "p2" : "p1");

/** Sets needed to win a match: BO1 → 1, BO3 → 2, BO5 → 3. */
export const setsToWin = (bestOf: BestOf): number => Math.ceil(bestOf / 2);
