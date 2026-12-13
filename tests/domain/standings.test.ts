import { describe, expect, it } from "vitest";

import { computeStandings, type CompletedMatch, type GroupMember } from "@/domain/standings";

const members = (...ids: string[]): GroupMember[] => ids.map((id, i) => ({ id, drawOrder: i + 1 }));

/** "P1 2-0 P2" */
function played(text: string, bestOf: 1 | 3 = 3): CompletedMatch {
  const [p1, score, p2] = text.split(" ") as [string, string, string];
  const [p1Sets, p2Sets] = score.split("-").map(Number) as [number, number];
  return {
    p1,
    p2,
    p1Sets,
    p2Sets,
    bestOf,
    resultType: "normal",
    winner: p1Sets > p2Sets ? "p1" : "p2",
  };
}
const extra = (text: string) => played(text, 1);
const order = (r: ReturnType<typeof computeStandings>) => r.rows.map((row) => row.id);

const exampleA = ["P1 2-0 P2", "P1 2-1 P3", "P4 2-0 P1", "P2 2-0 P3", "P4 2-1 P2", "P3 2-1 P4"];
const cycle = ["P1 2-0 P2", "P2 2-0 P3", "P3 2-0 P1"];

describe("computeStandings (04 §5)", () => {
  it("example A (§5.3): exact table", () => {
    const result = computeStandings(
      members("P1", "P2", "P3", "P4"),
      exampleA.map((m) => played(m)),
      [],
      2,
    );
    expect(result.state).toBe("complete");
    expect(
      result.rows.map((r) => [r.id, r.won, r.lost, r.points, r.setsWon, r.setsLost, r.setDiff]),
    ).toEqual([
      ["P4", 2, 1, 2, 5, 3, 2],
      ["P1", 2, 1, 2, 4, 3, 1],
      ["P2", 1, 2, 1, 3, 4, -1],
      ["P3", 1, 2, 1, 3, 5, -2],
    ]);
    expect(result.rows.map((r) => r.advances)).toEqual([true, true, false, false]);
  });

  it("is in progress, with nobody advancing, until every pair has played", () => {
    const result = computeStandings(
      members("P1", "P2", "P3", "P4"),
      exampleA.slice(0, 5).map((m) => played(m)),
      [],
      2,
    );
    expect(result.state).toBe("in_progress");
    expect(result.rows.some((r) => r.advances)).toBe(false);
  });

  describe("example B (§5.4): three-way tie", () => {
    const group = cycle.map((m) => played(m));

    it("asks for a BO1 round robin", () => {
      const result = computeStandings(members("P1", "P2", "P3"), group, [], 2);
      expect(result.state).toBe("needs_tiebreak");
      expect(result.tiebreakPairs).toEqual([
        ["P1", "P2"],
        ["P1", "P3"],
        ["P2", "P3"],
      ]);
    });

    it("asks only for the extra matches still missing", () => {
      const result = computeStandings(members("P1", "P2", "P3"), group, [extra("P2 1-0 P1")], 2);
      expect(result.tiebreakPairs).toEqual([
        ["P1", "P3"],
        ["P2", "P3"],
      ]);
    });

    it("orders by extra-match wins, without changing the table", () => {
      const result = computeStandings(
        members("P1", "P2", "P3"),
        group,
        ["P3 1-0 P1", "P3 1-0 P2", "P2 1-0 P1"].map(extra),
        2,
      );
      expect(result.state).toBe("complete");
      expect(order(result)).toEqual(["P3", "P2", "P1"]);
      expect(result.rows.every((r) => r.played === 2 && r.points === 1)).toBe(true);
    });

    it("falls back to a draw when extra matches are also a cycle", () => {
      const extras = ["P1 1-0 P2", "P2 1-0 P3", "P3 1-0 P1"].map(extra);
      const before = computeStandings(members("P1", "P2", "P3"), group, extras, 2);
      expect(before.state).toBe("needs_draw");
      expect(before.drawSets).toEqual([["P1", "P2", "P3"]]);

      const drawn = members("P1", "P2", "P3").map((m, i) => ({
        ...m,
        tiebreakOrder: [2, 3, 1][i],
      }));
      const after = computeStandings(drawn, group, extras, 2);
      expect(after.state).toBe("complete");
      expect(order(after)).toEqual(["P3", "P1", "P2"]);
    });
  });

  it("example C (§5.5): a tie for 3rd–4th is ignored and keeps draw order", () => {
    const results = ["P1 2-1 P2", "P1 2-1 P3", "P4 2-1 P1", "P2 2-0 P3", "P2 2-0 P4", "P3 2-1 P4"];
    const matches = results.map((m) => played(m));
    const result = computeStandings(members("P1", "P2", "P3", "P4"), matches, [], 2);
    const [, , third, fourth] = result.rows;
    expect([third!.points, third!.setDiff]).toEqual([1, -2]);
    expect([fourth!.points, fourth!.setDiff]).toEqual([1, -2]);
    expect(result).toMatchObject({ state: "complete", tiebreakPairs: [], drawSets: [] });
    expect(order(result)).toEqual(["P2", "P1", "P3", "P4"]);
    expect(order(computeStandings(members("P4", "P3", "P2", "P1"), matches, [], 2))).toEqual([
      "P2",
      "P1",
      "P4",
      "P3",
    ]);
  });

  it("forfeits count ceil(bestOf/2) sets (§4.1)", () => {
    const forfeit: CompletedMatch = {
      p1: "P1",
      p2: "P2",
      winner: "p2",
      bestOf: 3,
      resultType: "forfeit",
      p1Sets: 0,
      p2Sets: 0,
    };
    const { rows } = computeStandings(members("P1", "P2"), [forfeit], [], 2);
    expect(rows.map((r) => [r.id, r.points, r.setsWon, r.setsLost])).toEqual([
      ["P2", 1, 2, 0],
      ["P1", 0, 0, 2],
    ]);
  });

  it("rejects a match with an outsider", () => {
    expect(() => computeStandings(members("P1", "P2"), [played("P1 2-0 X")], [], 2)).toThrow();
  });
});
