import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { firstServe, getHandicap, startScore } from "@/domain/handicap";

const table = DEFAULT_CONFIG.handicap;

describe("getHandicap (04 §3.3)", () => {
  it.each([
    ["A", "C", 3, "p1", [3, 2, 3]],
    ["C", "A", 3, "p2", [3, 2, 3]],
    ["A", "B", 5, "p1", [2, 2, 2, 2, 2]],
    ["B", "C", 3, "p1", [2, 2, 2]],
    ["B", "B", 3, null, [0, 0, 0]],
    ["C", "C", 5, null, [0, 0, 0, 0, 0]],
    // D-31: BO5 repeats the BO3 pattern; BO1 uses the first set.
    ["A", "C", 5, "p1", [3, 2, 3, 2, 3]],
    ["A", "C", 1, "p1", [3]],
  ] as const)("%s vs %s BO%i", (p1, p2, bestOf, giver, points) => {
    expect(getHandicap(p1, p2, bestOf, table)).toEqual({ giver, points });
  });
});

describe("start of a set (04 §3.2, §3.4)", () => {
  const aGives = getHandicap("A", "C", 3, table);
  const aGivesAsP2 = getHandicap("C", "A", 3, table);

  it("giver starts at 0, receiver at N", () => {
    expect(startScore(aGives, 1)).toEqual({ p1: 0, p2: 3 });
    expect(startScore(aGives, 2)).toEqual({ p1: 0, p2: 2 });
    expect(startScore(aGivesAsP2, 1)).toEqual({ p1: 3, p2: 0 });
  });

  it("giver serves first: 1 ball when odd, 2 when even", () => {
    expect(firstServe(aGives, 1)).toEqual({ side: "p1", balls: 1 });
    expect(firstServe(aGives, 2)).toEqual({ side: "p1", balls: 2 });
    expect(firstServe(aGivesAsP2, 3)).toEqual({ side: "p2", balls: 1 });
  });

  it("has no handicap hints between equal ranks", () => {
    const equal = getHandicap("B", "B", 3, table);
    expect(startScore(equal, 1)).toEqual({ p1: 0, p2: 0 });
    expect(firstServe(equal, 1)).toBeNull();
  });
});
