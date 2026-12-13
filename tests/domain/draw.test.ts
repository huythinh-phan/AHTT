import { describe, expect, it } from "vitest";

import seed from "../../docs/data/ah14-seed.json";
import { drawGroups, drawOrder, splitSizes, suggestGroupCount } from "@/domain/draw";
import type { DrawEntry } from "@/domain/draw";
import type { Rank } from "@/domain/types";

const ah14: DrawEntry[] = seed.groups.flatMap((g) =>
  g.players.map((p) => ({ id: p.displayName, rank: p.rank as Rank })),
);
const seeds = Array.from({ length: 200 }, (_, i) => `seed-${i}`);

describe("group sizes (04 §6.1)", () => {
  it.each([
    [16, 4, [4, 4, 4, 4]],
    [15, 4, [4, 4, 4, 3]],
    [13, 4, [4, 3, 3, 3]],
    [12, 4, [3, 3, 3, 3]],
    [10, 2, [5, 5]],
    [8, 2, [4, 4]],
  ])("%i players, %i groups", (n, g, sizes) => {
    expect(splitSizes(n, g)).toEqual(sizes);
  });

  it("refuses groups too small to send two players through", () => {
    expect(() => splitSizes(7, 4)).toThrow(RangeError);
  });

  it.each([
    [16, 4],
    [12, 4],
    [11, 2],
    [6, 2],
    [5, null],
  ])("suggests a group count for %i players: %s", (n, g) => {
    expect(suggestGroupCount(n)).toBe(g);
  });
});

describe("drawGroups (04 §6.2)", () => {
  it.each(["random", "spread_rank"] as const)(
    "%s: keeps everyone, with the right sizes",
    (mode) => {
      for (const s of seeds) {
        const groups = drawGroups(ah14, 4, s, mode);
        expect(groups.map((g) => g.length)).toEqual([4, 4, 4, 3]);
        expect(groups.flat().sort()).toEqual(ah14.map((p) => p.id).sort());
      }
    },
  );

  it("is reproducible from the seed, and different seeds differ", () => {
    expect(drawGroups(ah14, 4, "ah15", "random")).toEqual(drawGroups(ah14, 4, "ah15", "random"));
    expect(drawGroups(ah14, 4, "ah15", "random")).not.toEqual(
      drawGroups(ah14, 4, "ah16", "random"),
    );
  });

  it("golden: the algorithm must never change, or stored draw logs stop being verifiable", () => {
    const entries = "abcdefgh"
      .split("")
      .map((id, i): DrawEntry => ({ id, rank: i < 2 ? "A" : "B" }));
    expect(drawGroups(entries, 2, "golden", "random")).toMatchInlineSnapshot(`
      [
        [
          "h",
          "c",
          "a",
          "f",
        ],
        [
          "d",
          "b",
          "g",
          "e",
        ],
      ]
    `);
    expect(drawGroups(entries, 2, "golden", "spread_rank")).toMatchInlineSnapshot(`
      [
        [
          "b",
          "c",
          "f",
          "h",
        ],
        [
          "a",
          "e",
          "g",
          "d",
        ],
      ]
    `);
  });

  it("spread_rank: each rank differs by at most 1 between groups", () => {
    const rankOf = new Map(ah14.map((p) => [p.id, p.rank]));
    for (const s of seeds) {
      const groups = drawGroups(ah14, 4, s, "spread_rank");
      for (const rank of ["A", "B", "C"]) {
        const counts = groups.map((g) => g.filter((id) => rankOf.get(id) === rank).length);
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("random: every player can land in every group", () => {
    const seen = new Set(
      seeds.flatMap((s) =>
        drawGroups(ah14, 4, s, "random").flatMap((g, i) => g.map((id) => `${id}:${i}`)),
      ),
    );
    expect(seen.size).toBe(15 * 4);
  });

  it("rejects duplicates", () => {
    expect(() => drawGroups([...ah14, ah14[0]!], 4, "x", "random")).toThrow(/duplicate/);
  });
});

it("drawOrder is a reproducible permutation (D-12)", () => {
  const order = drawOrder(["x", "y", "z"], "tie");
  expect([...order].sort()).toEqual(["x", "y", "z"]);
  expect(drawOrder(["x", "y", "z"], "tie")).toEqual(order);
});
