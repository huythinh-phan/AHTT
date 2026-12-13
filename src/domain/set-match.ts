import { startScore } from "./handicap";
import {
  err,
  ok,
  setsToWin,
  type BestOf,
  type Handicap,
  type Result,
  type SetScore,
  type Side,
} from "./types";

export type SetRules = { setPoints: number; deuceMargin: number };

export type SetErrorCode =
  | "SET_NOT_INTEGER"
  | "SET_NOT_FINISHED"
  | "SET_MARGIN_TOO_SMALL"
  | "SET_MARGIN_TOO_LARGE"
  | "SET_BELOW_HANDICAP";

export type MatchError =
  | { code: SetErrorCode; setNo: number }
  | { code: "MATCH_EXTRA_SETS"; setNo: number }
  | { code: "MATCH_INCOMPLETE" };

export type MatchOutcome = { winner: Side; p1Sets: number; p2Sets: number };

/** Validate one final set score (docs/04 §2.1) and return who won it. `start` = handicap start. */
export function validateSet(
  score: SetScore,
  rules: SetRules,
  start: SetScore = { p1: 0, p2: 0 },
): Result<Side, SetErrorCode> {
  const { p1, p2 } = score;
  if (![p1, p2].every((n) => Number.isInteger(n) && n >= 0)) return err("SET_NOT_INTEGER");
  const high = Math.max(p1, p2);
  const margin = high - Math.min(p1, p2);
  if (high < rules.setPoints) return err("SET_NOT_FINISHED");
  if (margin < rules.deuceMargin) return err("SET_MARGIN_TOO_SMALL");
  if (high > rules.setPoints && margin > rules.deuceMargin) return err("SET_MARGIN_TOO_LARGE");
  if (p1 < start.p1 || p2 < start.p2) return err("SET_BELOW_HANDICAP");
  return ok(p1 > p2 ? "p1" : "p2");
}

/** Validate a full list of set scores and derive the winner (docs/04 §4). */
export function evaluateMatch(
  sets: SetScore[],
  bestOf: BestOf,
  handicap: Handicap,
  rules: SetRules,
): Result<MatchOutcome, MatchError> {
  const needed = setsToWin(bestOf);
  const won = { p1: 0, p2: 0 };
  for (const [index, score] of sets.entries()) {
    const setNo = index + 1;
    if (won.p1 === needed || won.p2 === needed) return err({ code: "MATCH_EXTRA_SETS", setNo });
    const result = validateSet(score, rules, startScore(handicap, setNo));
    if (!result.ok) return err({ code: result.error, setNo });
    won[result.value] += 1;
  }
  if (won.p1 < needed && won.p2 < needed) return err({ code: "MATCH_INCOMPLETE" });
  return ok({ winner: won.p1 === needed ? "p1" : "p2", p1Sets: won.p1, p2Sets: won.p2 });
}
