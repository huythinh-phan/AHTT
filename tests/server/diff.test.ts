import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { createGroups, recordResult, type Competition } from "@/domain/tournament";
import { diffCompetition } from "@/server/admin/diff";

const NOW = "2026-12-12T08:00:00.000Z";
const empty: Competition = {
  config: DEFAULT_CONFIG,
  ranks: { a: "A", b: "C", c: "B", d: "B" },
  groups: [],
  matches: [],
};
let n = 0;
const state = createGroups(
  empty,
  [
    ["a", "b"],
    ["c", "d"],
  ],
  () => `id${++n}`,
);

describe("diffCompetition", () => {
  it("is empty for an unchanged state", () => {
    expect(diffCompetition("t", state, structuredClone(state), NOW)).toEqual([]);
  });

  it("creates parents before children, and deletes children before parents", () => {
    const create = diffCompetition("t", empty, state, NOW);
    expect(create.map((op) => op.table)).toEqual(["groups", "group_members", "matches"]);
    const remove = diffCompetition("t", state, empty, NOW);
    expect(remove.map((op) => op.table)).toEqual(["matches", "matches", "groups", "groups"]);
  });

  it("saves only what a result changes, replacing old set scores", () => {
    const id = state.matches[0]!.id;
    const enter = (from: Competition, p2: number) => {
      const r = recordResult(from, id, {
        type: "normal",
        sets: [
          { p1: 11, p2 },
          { p1: 11, p2 },
        ],
      });
      if (!r.ok) throw new Error(r.error.code);
      return r.value.state;
    };
    const first = enter(state, 5);
    expect(diffCompetition("t", state, first, NOW)).toEqual([
      {
        table: "matches",
        update: { winner_registration_id: "a", status: "completed", completed_at: NOW },
        where: { id },
      },
      {
        table: "set_scores",
        insert: [
          { match_id: id, set_no: 1, p1_points: 11, p2_points: 5 },
          { match_id: id, set_no: 2, p1_points: 11, p2_points: 5 },
        ],
      },
    ]);
    expect(diffCompetition("t", first, enter(first, 6), NOW).slice(0, 2)).toEqual([
      { table: "matches", update: { completed_at: NOW }, where: { id } },
      { table: "set_scores", delete: { match_id: id } },
    ]);
  });
});
