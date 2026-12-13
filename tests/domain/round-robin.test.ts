import { describe, expect, it } from "vitest";

import { roundRobin } from "@/domain/round-robin";

describe("roundRobin (04 §7)", () => {
  it("matches the documented order for 4 players", () => {
    expect(roundRobin(4)).toEqual([
      [
        [1, 4],
        [2, 3],
      ],
      [
        [1, 3],
        [4, 2],
      ],
      [
        [1, 2],
        [3, 4],
      ],
    ]);
  });

  it.each([2, 3, 4, 5, 6, 7])("%i players: every pair once, nobody twice in a round", (n) => {
    const rounds = roundRobin(n);
    const pairs = rounds.flat().map(([a, b]) => [a, b].sort().join("-"));
    expect(pairs).toHaveLength((n * (n - 1)) / 2);
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const round of rounds) expect(new Set(round.flat()).size).toBe(round.length * 2);
  });

  it("rejects fewer than 2 players", () => {
    expect(() => roundRobin(1)).toThrow(RangeError);
  });
});
