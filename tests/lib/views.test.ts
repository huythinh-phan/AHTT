import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import {
  addTiebreakMatches,
  createGroups,
  createKnockout,
  drawTiebreak,
  finalPlacements,
  groupStandings,
  recordResult,
  setThirdPlaceMatch,
  type Competition,
} from "@/domain/tournament";
import type { Rank } from "@/domain/types";
import { buildView, handicapText } from "@/lib/views";

let n = 0;
const newId = () => `m${++n}`;
const ids = ["a1", "a2", "a3", "b1", "b2", "b3"];
const ranks = Object.fromEntries(ids.map((id, i) => [id, (["A", "B", "C"] as Rank[])[i % 3]!]));
const entrants = ids.map((id) => ({
  id,
  displayName: `Tên ${id}`,
  nickname: null,
  rank: ranks[id]!,
  // Deliberately present on the source objects: the view must not copy them.
  fullName: "HỌ TÊN ĐẦY ĐỦ",
  phone: "0900000001",
  cluster: "CỤM NHÀ",
  playerId: "PLAYER-ID",
}));

const start: Competition = { config: DEFAULT_CONFIG, ranks, groups: [], matches: [] };

function play(state: Competition, stages: string[]) {
  for (;;) {
    const m = state.matches.find((x) => !x.winner && x.p1 && x.p2 && stages.includes(x.stage));
    if (!m) return state;
    // Group A is a cycle, so it needs extra matches and a draw.
    const index = (id: string | null) => Number(id!.at(-1));
    const cycle = m.p1!.startsWith("a") && m.groupId !== null;
    const p1Wins = cycle ? (index(m.p2) - index(m.p1) + 3) % 3 === 1 : index(m.p1) <= index(m.p2);
    const r = recordResult(state, m.id, {
      type: "forfeit",
      winner: p1Wins ? "p1" : "p2",
      note: "GHI CHÚ RIÊNG",
    });
    if (!r.ok) throw new Error(r.error.code);
    state = r.value.state;
  }
}

function finished() {
  let state = createGroups(start, [ids.slice(0, 3), ids.slice(3)], newId);
  state = play(state, ["group"]);
  state = play(addTiebreakMatches(state, state.groups[0]!.id, newId), ["tiebreak"]);
  state = drawTiebreak(state, state.groups[0]!.id, "x")!.state;
  state = play(createKnockout(state, newId), ["semifinal"]);
  return play(setThirdPlaceMatch(state, true, newId), ["third_place", "final"]);
}

describe("buildView", () => {
  const state = finished();
  const placements = finalPlacements(state);

  it("shows everything when results are public, but never private fields", () => {
    const view = buildView(state, entrants, placements, true);
    expect(view.placements).toHaveLength(6);
    expect(view.knockout.map((m) => m.slot)).toEqual(["BK1", "BK2", "CK", "H3"]);
    expect(view.groups[0]!.matches).toHaveLength(6);
    expect(JSON.stringify(view)).not.toMatch(
      /HỌ TÊN|0900000001|CỤM|PLAYER-ID|GHI CHÚ|phone|cluster|fullName|note/,
    );
  });

  it("looks exactly like an unplayed tournament when results are hidden (A-10)", () => {
    const hidden = buildView(state, entrants, placements, false);
    const unplayed = buildView(
      {
        ...state,
        groups: state.groups.map((g) => ({
          ...g,
          members: g.members.map((m) => ({ ...m, tiebreakOrder: null })),
        })),
        matches: state.matches
          .filter((m) => m.stage === "group")
          .map((m) => ({ ...m, winner: null, resultType: "normal", sets: [] })),
      },
      entrants,
      [],
      true,
    );
    const anonymous = (view: typeof hidden) => ({
      ...view,
      knockout: view.knockout.map((m) => ({ ...m, id: m.slot })),
    });
    expect(anonymous(hidden)).toEqual(anonymous(unplayed));
    // The draw order, not the winner, decides the order of rows.
    expect(hidden.groups[0]!.rows.map((r) => r.person.name)).toEqual([
      "Tên a1",
      "Tên a2",
      "Tên a3",
    ]);
    expect(groupStandings(state, state.groups[0]!).state).toBe("complete");
  });

  it("shows the empty bracket before the knockout exists, and none before the draw", () => {
    const drawn = createGroups(start, [ids.slice(0, 3), ids.slice(3)], newId);
    expect(buildView(drawn, entrants, [], true).knockout[0]).toMatchObject({
      slot: "BK1",
      p1: { person: null, source: "Nhất A" },
    });
    expect(buildView(start, entrants, [], true).knockout).toEqual([]);
  });

  it("describes handicaps", () => {
    const seat = (name: string) => ({
      person: { name, nickname: null, rank: null },
      source: null,
    });
    const text = (giver: "p1" | null, points: number[]) =>
      handicapText({ handicap: { giver, points }, p1: seat("An"), p2: seat("Bình") });
    expect(text("p1", [3, 2, 3])).toBe("An chấp 3-2-3 theo từng set");
    expect(text("p1", [2, 2, 2])).toBe("An chấp 2 điểm mỗi set");
    expect(text("p1", [3])).toBe("An chấp 3 điểm");
    expect(text(null, [0, 0, 0])).toBe("Không chấp điểm");
    expect(handicapText({ handicap: null, p1: seat("An"), p2: seat("Bình") })).toBeNull();
  });
});
