import { beforeEach, describe, expect, it } from "vitest";

import seed from "../../docs/data/ah14-seed.json";
import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { drawGroups } from "@/domain/draw";
import {
  addTiebreakMatches,
  createGroups,
  createKnockout,
  drawTiebreak,
  finalPlacements,
  groupsComplete,
  groupStandings,
  isDecided,
  isKnockout,
  moveMatch,
  recordResult,
  semifinalsDone,
  setThirdPlaceMatch,
  setsWon,
  swapPlayers,
  thirdPlaceMatch,
  type Competition,
} from "@/domain/tournament";
import type { Rank, Side } from "@/domain/types";

let nextId = 0;
const newId = () => `id-${++nextId}`;
beforeEach(() => void (nextId = 0));

const arrangement = seed.groups.map((g) => g.players.map((p) => p.displayName));
const empty: Competition = {
  config: DEFAULT_CONFIG,
  ranks: Object.fromEntries(
    seed.groups.flatMap((g) => g.players.map((p) => [p.displayName, p.rank as Rank])),
  ),
  groups: [],
  matches: [],
};

const win = (state: Competition, id: string, winner: Side) => {
  const result = recordResult(state, id, { type: "forfeit", winner, note: null });
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
};

/** Earlier draw position always wins, so group order = draw order. Group D is a 3-way cycle. */
function playGroups(state: Competition, cycleInD: boolean) {
  for (const group of state.groups) {
    const index = (id: string | null) => group.members.findIndex((m) => m.id === id);
    for (const m of state.matches.filter((x) => x.groupId === group.id && !x.winner)) {
      const [a, b] = [index(m.p1), index(m.p2)];
      const firstWins = cycleInD && group.name === "D" ? (b - a + 3) % 3 === 1 : a < b;
      state = win(state, m.id, firstWins ? "p1" : "p2").state;
    }
  }
  return state;
}

const slot = (state: Competition, name: string) => state.matches.find((m) => m.slot === name)!;
const playSlot = (state: Competition, name: string, winner: Side = "p1") =>
  win(state, slot(state, name).id, winner).state;

function playKnockout(state: Competition) {
  for (const name of ["TK1", "TK2", "TK3", "TK4", "BK1", "BK2"]) state = playSlot(state, name);
  return state;
}

describe("createGroups (FR-D4)", () => {
  it("creates 21 matches for AH14 with handicap snapshots and default tables", () => {
    const state = createGroups(empty, arrangement, newId);
    expect(state.groups.map((g) => [g.name, g.tableNo, g.members.length])).toEqual([
      ["A", 1, 4],
      ["B", 2, 4],
      ["C", 3, 4],
      ["D", 4, 3],
    ]);
    expect(state.matches).toHaveLength(21);
    // Round 1 of group A is players 1–4: Ấn Phú (C) against Viết Cường (B).
    expect(state.matches[0]).toMatchObject({
      p1: "Ấn Phú",
      p2: "Viết Cường",
      bestOf: 3,
      handicap: { giver: "p2", points: [2, 2, 2] },
      winner: null,
    });
  });

  it("rebuilds the same groups from the same seed (T-402)", () => {
    const entries = seed.groups.flatMap((g) =>
      g.players.map((p) => ({ id: p.displayName, rank: p.rank as Rank })),
    );
    expect(drawGroups(entries, 4, "ah14", "spread_rank")).toEqual(
      drawGroups(entries, 4, "ah14", "spread_rank"),
    );
  });
});

it("swapPlayers only swaps players from different groups", () => {
  expect(
    swapPlayers(
      [
        ["a", "b"],
        ["c", "d"],
      ],
      "a",
      "d",
    ),
  ).toEqual([
    ["d", "b"],
    ["c", "a"],
  ]);
  expect(swapPlayers([["a", "b"], ["c"]], "a", "b")).toBeNull();
  expect(swapPlayers([["a"], ["c"]], "a", "x")).toBeNull();
});

it("moveMatch swaps neighbours and ignores the ends and knockout matches", () => {
  const state = createGroups(empty, arrangement, newId);
  const [first, second] = state.matches;
  const moved = moveMatch(state, second!.id, -1);
  expect(moved.matches.slice(0, 2).map((m) => m.playOrder)).toEqual([2, 1]);
  expect(moveMatch(state, first!.id, -1)).toEqual(state);
  expect(moveMatch(state, "unknown", 1)).toEqual(state);
});

describe("recordResult", () => {
  it("validates scores with the handicap and derives the winner", () => {
    const state = createGroups(empty, arrangement, newId);
    const id = state.matches[0]!.id;
    const sets = [
      { p1: 11, p2: 9 },
      { p1: 12, p2: 10 },
    ];
    const good = recordResult(state, id, { type: "normal", sets });
    expect(good.ok && good.value.state.matches[0]).toMatchObject({ winner: "p1", sets });
    // p1 receives 2 points, so a final score of 1 is impossible.
    const bad = recordResult(state, id, { type: "normal", sets: [{ p1: 1, p2: 11 }] });
    expect(bad).toEqual({ ok: false, error: { code: "SET_BELOW_HANDICAP", setNo: 1 } });
    expect(recordResult(state, "unknown", null)).toMatchObject({ ok: false });
  });

  it("counts forfeits as full scores", () => {
    const state = createGroups(empty, arrangement, newId);
    expect(setsWon(win(state, state.matches[0]!.id, "p2").state.matches[0]!)).toEqual({
      p1: 0,
      p2: 2,
    });
  });
});

describe("a full AH14 tournament", () => {
  const tied = () => playGroups(createGroups(empty, arrangement, newId), true);

  /** Group D: cycle in the group, cycle again in the extra matches, then a draw. */
  function settled() {
    let state = tied();
    const groupD = state.groups[3]!;
    state = addTiebreakMatches(state, groupD.id, newId);
    state = playGroups(state, true);
    return drawTiebreak(state, groupD.id, "boc-tham")!.state;
  }

  it("needs extra matches, then a draw, before the knockout can be created", () => {
    let state = tied();
    const groupD = state.groups[3]!;
    expect(groupsComplete(state)).toBe(false);
    expect(() => createKnockout(state, newId)).toThrow();
    expect(drawTiebreak(state, groupD.id, "x")).toBeNull();

    state = addTiebreakMatches(state, groupD.id, newId);
    const extra = state.matches.filter((m) => m.stage === "tiebreak");
    expect(extra.map((m) => [m.bestOf, m.playOrder])).toEqual([
      [1, 4],
      [1, 5],
      [1, 6],
    ]);
    expect(addTiebreakMatches(state, groupD.id, newId)).toEqual(state);

    state = playGroups(state, true);
    expect(groupStandings(state, groupD).state).toBe("needs_draw");
    const drawn = drawTiebreak(state, groupD.id, "boc-tham")!;
    expect(drawn.output[0]!.toSorted()).toEqual(drawn.input[0]!.toSorted());
    expect(groupsComplete(drawn.state)).toBe(true);
    expect(groupStandings(drawn.state, drawn.state.groups[3]!).rows.map((r) => r.id)).toEqual(
      drawn.output[0],
    );
  });

  it("seats the knockout, carries winners forward and ranks everyone", () => {
    let state = createKnockout(settled(), newId);
    expect(slot(state, "TK1")).toMatchObject({
      p1: "Ấn Phú",
      p2: "Bảo Trình",
      p1Source: "Nhất A",
      p2Source: "Nhì B",
      bestOf: 5,
      handicap: { giver: "p2", points: [3, 2, 3, 2, 3] },
    });
    expect(slot(state, "CK")).toMatchObject({ p1: null, handicap: null });
    expect(() => createKnockout(state, newId)).toThrow();

    state = playKnockout(state);
    expect(semifinalsDone(state)).toBe(true);
    expect(isDecided(state)).toBe(false);
    state = playSlot(state, "CK");
    expect(isDecided(state)).toBe(true);
    const places = finalPlacements(state);
    expect(places).toHaveLength(15);
    expect(new Set(places.map((p) => p.id)).size).toBe(15);
    expect(places.map((p) => p.place)).toEqual([1, 2, 3, 3, 5, 5, 5, 5, 9, 9, 9, 9, 9, 9, 9]);
    expect(places[0]).toEqual({ id: "Ấn Phú", place: 1, label: "Vô địch" });

    const withThird = setThirdPlaceMatch(state, true, newId);
    expect(isDecided(withThird)).toBe(false);
    expect(setThirdPlaceMatch(withThird, true, newId)).toEqual(withThird);
    expect(finalPlacements(playSlot(withThird, "H3")).map((p) => p.place)).toContain(4);
    expect(setThirdPlaceMatch(withThird, false, newId)).toEqual(state);
  });

  it("changing a knockout winner clears exactly the later results that depended on it", () => {
    let state = setThirdPlaceMatch(playKnockout(createKnockout(settled(), newId)), true, newId);
    state = playSlot(playSlot(state, "CK"), "H3");
    const changed = win(state, slot(state, "TK1").id, "p2");
    expect(changed.consequences.lostResults.map((m) => m.slot).toSorted()).toEqual([
      "BK1",
      "CK",
      "H3",
    ]);
    expect(slot(changed.state, "BK1")).toMatchObject({ p1: "Bảo Trình", winner: null });
    expect(slot(changed.state, "CK")).toMatchObject({ p1: null, handicap: null, winner: null });
    expect(thirdPlaceMatch(changed.state)).toMatchObject({ p1: null });
    expect(slot(changed.state, "BK2").winner).toBe("p1");
    // Re-entering the same winner costs nothing.
    expect(win(state, slot(state, "TK1").id, "p1").consequences.lostResults).toEqual([]);
  });

  it("changing a group result reseats the knockout only where qualifiers change", () => {
    const state = playKnockout(createKnockout(settled(), newId));
    const inA = (a: string, b: string) =>
      state.matches.find(
        (m) => m.stage === "group" && [a, b].every((p) => [m.p1, m.p2].includes(p)),
      )!;
    // Positions 3 and 4 of group A swap: nobody in the knockout is affected.
    const low = inA("Quang Huy", "Viết Cường");
    expect(win(state, low.id, low.p1 === "Viết Cường" ? "p1" : "p2").consequences).toEqual({
      lostResults: [],
      lostDrawIn: [],
    });
    // First and second swap: TK1, TK3 and everything after them fall.
    const top = inA("Ấn Phú", "Minh Trí");
    const changed = win(state, top.id, top.p1 === "Minh Trí" ? "p1" : "p2");
    expect(changed.consequences.lostResults.map((m) => m.slot).toSorted()).toEqual([
      "BK1",
      "BK2",
      "TK1",
      "TK3",
    ]);
    expect(slot(changed.state, "TK1").p1).toBe("Minh Trí");
    expect(slot(changed.state, "TK2").winner).toBe("p1");

    // Deleting a result leaves the group undecided, so its seats empty.
    const deleted = recordResult(state, top.id, null);
    expect(deleted.ok && slot(deleted.value.state, "TK1")).toMatchObject({
      p1: null,
      winner: null,
    });
  });

  it("removes extra matches and the draw when the tie they settled is gone", () => {
    const state = settled();
    const groupD = state.groups[3]!;
    const m = state.matches.find((x) => x.groupId === groupD.id && x.stage === "group")!;
    const flipped = win(state, m.id, m.winner === "p1" ? "p2" : "p1");
    expect(flipped.consequences.lostDrawIn).toEqual(["D"]);
    expect(flipped.consequences.lostResults.map((x) => x.stage)).toEqual([
      "tiebreak",
      "tiebreak",
      "tiebreak",
    ]);
    expect(flipped.state.matches.some((x) => x.stage === "tiebreak")).toBe(false);
    expect(groupStandings(flipped.state, flipped.state.groups[3]!).state).toBe("complete");

    // Changing an extra match keeps the others but voids the draw.
    const extra = state.matches.find((x) => x.stage === "tiebreak")!;
    const redone = win(state, extra.id, extra.winner === "p1" ? "p2" : "p1");
    expect(redone.consequences).toEqual({ lostResults: [], lostDrawIn: ["D"] });
  });

  it("supports 2 groups", () => {
    const two = [arrangement[0]!, arrangement[1]!];
    const state = createKnockout(playGroups(createGroups(empty, two, newId), false), newId);
    expect(state.matches.filter(isKnockout).map((m) => m.slot)).toEqual(["BK1", "BK2", "CK"]);
    expect(semifinalsDone(state)).toBe(false);
  });
});
