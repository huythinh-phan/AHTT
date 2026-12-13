import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { getHandicap } from "@/domain/handicap";
import { evaluateMatch, validateSet } from "@/domain/set-match";
import type { BestOf, SetScore } from "@/domain/types";

const none = getHandicap("B", "B", 5, DEFAULT_CONFIG.handicap);
const sets = (text: string): SetScore[] =>
  text.split(", ").map((s) => {
    const [p1, p2] = s.split("-").map(Number);
    return { p1: p1!, p2: p2! };
  });

describe("validateSet without handicap (04 §2.2)", () => {
  it.each([
    [11, 0, "p1"],
    [11, 9, "p1"],
    [11, 10, "SET_MARGIN_TOO_SMALL"],
    [12, 10, "p1"],
    [13, 10, "SET_MARGIN_TOO_LARGE"],
    [13, 11, "p1"],
    [10, 12, "p2"],
    [11, 11, "SET_MARGIN_TOO_SMALL"],
    [9, 11, "p2"],
    [10, 8, "SET_NOT_FINISHED"],
    [-1, 11, "SET_NOT_INTEGER"],
    [11, 2.5, "SET_NOT_INTEGER"],
    [Number.NaN, 11, "SET_NOT_INTEGER"],
  ])("%d-%d → %s", (p1, p2, expected) => {
    const result = validateSet({ p1, p2 }, DEFAULT_CONFIG);
    expect(result.ok ? result.value : result.error).toBe(expected);
  });
});

describe("validateSet with handicap 3, receiver p2 (04 §2.2)", () => {
  it.each([
    [11, 2, "SET_BELOW_HANDICAP"],
    [11, 3, "p1"],
    [9, 11, "p2"],
    [3, 11, "p2"],
  ])("%d-%d → %s", (p1, p2, expected) => {
    const result = validateSet({ p1, p2 }, DEFAULT_CONFIG, { p1: 0, p2: 3 });
    expect(result.ok ? result.value : result.error).toBe(expected);
  });
});

describe("evaluateMatch (04 §4)", () => {
  it.each<[BestOf, string, object]>([
    [3, "11-5, 11-7", { winner: "p1", p1Sets: 2, p2Sets: 0 }],
    [3, "11-5, 7-11, 11-9", { winner: "p1", p1Sets: 2, p2Sets: 1 }],
    [3, "11-5, 11-7, 11-9", { code: "MATCH_EXTRA_SETS", setNo: 3 }],
    [3, "11-5", { code: "MATCH_INCOMPLETE" }],
    [5, "11-8, 8-11, 11-6, 6-11, 11-9", { winner: "p1", p1Sets: 3, p2Sets: 2 }],
    [5, "11-8, 11-6, 11-4", { winner: "p1", p1Sets: 3, p2Sets: 0 }],
    [1, "9-11", { winner: "p2", p1Sets: 0, p2Sets: 1 }],
    [3, "11-5, 11-10", { code: "SET_MARGIN_TOO_SMALL", setNo: 2 }],
  ])("BO%i %s", (bestOf, text, expected) => {
    const result = evaluateMatch(sets(text), bestOf, none, DEFAULT_CONFIG);
    expect(result.ok ? result.value : result.error).toEqual(expected);
  });

  it("rejects an empty match", () => {
    expect(evaluateMatch([], 3, none, DEFAULT_CONFIG)).toEqual({
      ok: false,
      error: { code: "MATCH_INCOMPLETE" },
    });
  });

  it("applies each set's own handicap (A vs C: 3-2-3)", () => {
    const handicap = getHandicap("A", "C", 3, DEFAULT_CONFIG.handicap);
    expect(evaluateMatch(sets("11-3, 11-2"), 3, handicap, DEFAULT_CONFIG).ok).toBe(true);
    expect(evaluateMatch(sets("11-2, 11-2"), 3, handicap, DEFAULT_CONFIG)).toEqual({
      ok: false,
      error: { code: "SET_BELOW_HANDICAP", setNo: 1 },
    });
  });
});
