import { describe, expect, it } from "vitest";

import seed from "../../docs/data/ah14-seed.json";
import { addThirdPlaceMatch, buildBracket, fillFromStandings, setWinner } from "@/domain/bracket";
import { DEFAULT_CONFIG as config } from "@/domain/config-schema";
import { drawOrder } from "@/domain/draw";
import { getHandicap, startScore } from "@/domain/handicap";
import { computePlacements } from "@/domain/placements";
import { createRng } from "@/domain/rng";
import { roundRobin } from "@/domain/round-robin";
import { evaluateMatch } from "@/domain/set-match";
import { computeStandings, type CompletedMatch, type GroupMember } from "@/domain/standings";
import { setsToWin, type BestOf, type Rank, type SetScore, type Side } from "@/domain/types";

const rankOf = new Map(
  seed.groups.flatMap((g) => g.players.map((p) => [p.displayName, p.rank as Rank] as const)),
);

/** Play rally by rally from the handicap start, so scores are realistic rather than hand-picked. */
function play(
  p1: string,
  p2: string,
  bestOf: BestOf,
  rng: () => number,
  force?: Side,
): CompletedMatch {
  const handicap = getHandicap(rankOf.get(p1)!, rankOf.get(p2)!, bestOf, config.handicap);
  const won = { p1: 0, p2: 0 };
  const sets: SetScore[] = [];
  while (Math.max(won.p1, won.p2) < setsToWin(bestOf)) {
    const score = startScore(handicap, sets.length + 1);
    while (Math.max(score.p1, score.p2) < 11 || Math.abs(score.p1 - score.p2) < 2) {
      score[force ?? (rng() < 0.5 ? "p1" : "p2")] += 1;
    }
    won[score.p1 > score.p2 ? "p1" : "p2"] += 1;
    sets.push(score);
  }
  const outcome = evaluateMatch(sets, bestOf, handicap, config);
  if (!outcome.ok) throw new Error(`${JSON.stringify(outcome.error)}: ${JSON.stringify(sets)}`);
  return { p1, p2, bestOf, resultType: "normal", ...outcome.value };
}

function runTournament(seedText: string, thirdPlaceMatch: boolean) {
  const rng = createRng(seedText);
  let matchCount = 0;
  let usedDraw = false;
  const qualifiers: Record<string, [string, string]> = {};
  const exits: string[] = [];

  for (const group of seed.groups) {
    let members: GroupMember[] = group.players.map((p, i) => ({
      id: p.displayName,
      drawOrder: i + 1,
    }));
    const id = (n: number) => members[n - 1]!.id;
    // Group D (3 players): force the cycle 1>2>3>1 in both the group and the extra matches.
    const forced = (a: number, b: number): Side | undefined =>
      group.name === "D" ? ((b - a + 3) % 3 === 1 ? "p1" : "p2") : undefined;

    const matches = roundRobin(members.length)
      .flat()
      .map(([a, b]) => play(id(a), id(b), config.bestOf.group, rng, forced(a, b)));
    matchCount += matches.length;

    const extras: CompletedMatch[] = [];
    let table = computeStandings(members, matches, extras, config.advancePerGroup);
    if (table.state === "needs_tiebreak") {
      const no = (name: string) => members.findIndex((m) => m.id === name) + 1;
      for (const [a, b] of table.tiebreakPairs) {
        extras.push(play(a, b, config.bestOf.tiebreak, rng, forced(no(a), no(b))));
      }
      table = computeStandings(members, matches, extras, config.advancePerGroup);
    }
    if (table.state === "needs_draw") {
      usedDraw = true;
      const orders = table.drawSets.map((ids) => drawOrder(ids, `${seedText}-${group.name}`));
      members = members.map((m) => {
        const drawn = orders.find((o) => o.includes(m.id));
        return drawn ? { ...m, tiebreakOrder: drawn.indexOf(m.id) + 1 } : m;
      });
      table = computeStandings(members, matches, extras, config.advancePerGroup);
    }
    expect(table.state).toBe("complete");
    qualifiers[group.name] = [table.rows[0]!.id, table.rows[1]!.id];
    exits.push(...table.rows.slice(2).map((r) => r.id));
  }
  const groupMatches = matchCount;

  let bracket = fillFromStandings(buildBracket(config.groupCount), qualifiers);
  const playSlot = (slot: string) => {
    const m = bracket.find((x) => x.slot === slot)!;
    bracket = setWinner(
      bracket,
      slot,
      play(m.p1!, m.p2!, config.bestOf[m.stage], rng).winner,
    ).bracket;
    matchCount += 1;
  };
  ["TK1", "TK2", "TK3", "TK4", "BK1", "BK2"].forEach(playSlot);
  if (thirdPlaceMatch) {
    bracket = addThirdPlaceMatch(bracket);
    playSlot("H3");
  }
  playSlot("CK");

  return { placements: computePlacements(bracket, exits), groupMatches, matchCount, usedDraw };
}

describe("full AH14 tournament (T-110)", () => {
  it("shared third place: 28 matches, everyone placed once", () => {
    const run = runTournament("ah14-sim", false);
    expect(run.groupMatches).toBe(seed.expected.groupMatches);
    expect(run.matchCount).toBe(seed.expected.totalMatchesWithoutThirdPlace);
    expect(run.usedDraw).toBe(true);
    expect(new Set(run.placements.map((p) => p.id)).size).toBe(seed.expected.playerCount);
    expect(run.placements.map((p) => p.place)).toEqual([
      1,
      2,
      3,
      3,
      5,
      5,
      5,
      5,
      ...Array(7).fill(9),
    ]);
  });

  it("is reproducible", () => {
    expect(runTournament("ah14-sim", true)).toEqual(runTournament("ah14-sim", true));
  });

  it("always reaches a valid result over many random tournaments", () => {
    for (let i = 0; i < 300; i++) {
      const { placements } = runTournament(`sim-${i}`, true);
      expect(placements.slice(0, 4).map((p) => p.label)).toEqual([
        "Vô địch",
        "Á quân",
        "Hạng 3",
        "Hạng 4",
      ]);
      expect(new Set(placements.map((p) => p.id)).size).toBe(15);
    }
  });
});
