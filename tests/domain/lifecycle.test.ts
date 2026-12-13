import { describe, expect, it } from "vitest";

import {
  canEditConfig,
  forwardBlockers,
  nextStatus,
  previousStatus,
  TOURNAMENT_STATUSES,
  type LifecycleFacts,
} from "@/domain/lifecycle";

const ready: LifecycleFacts = {
  hasName: true,
  hasStartTime: true,
  configValid: true,
  activePlayers: 15,
  unrankedPlayers: 0,
  groups: 4,
  groupMatches: 21,
  finalCompleted: true,
  thirdPlacePending: false,
  placements: 15,
};

describe("tournament lifecycle (04 §9)", () => {
  it("moves one step at a time, with no step past either end", () => {
    expect(TOURNAMENT_STATUSES.map(nextStatus)).toEqual([
      "registration",
      "locked",
      "drawn",
      "ongoing",
      "completed",
      null,
    ]);
    expect(TOURNAMENT_STATUSES.map(previousStatus)).toEqual([
      null,
      "draft",
      "registration",
      "locked",
      "drawn",
      "ongoing",
    ]);
  });

  it.each(TOURNAMENT_STATUSES)("%s → next is allowed when every condition is met", (status) => {
    expect(forwardBlockers(status, ready)).toEqual([]);
  });

  it.each([
    ["draft", { hasName: false }, "NAME_MISSING"],
    ["draft", { hasStartTime: false }, "START_TIME_MISSING"],
    ["draft", { configValid: false }, "CONFIG_INVALID"],
    ["registration", { activePlayers: 3 }, "NOT_ENOUGH_PLAYERS"],
    ["registration", { unrankedPlayers: 1 }, "PLAYERS_WITHOUT_RANK"],
    ["locked", { groups: 0 }, "GROUPS_NOT_LOCKED"],
    ["locked", { groupMatches: 0 }, "GROUP_MATCHES_MISSING"],
    ["ongoing", { finalCompleted: false }, "FINAL_NOT_COMPLETED"],
    ["ongoing", { thirdPlacePending: true }, "THIRD_PLACE_PENDING"],
    ["ongoing", { placements: 0 }, "PLACEMENTS_MISSING"],
  ] as const)("%s is blocked by %o → %s", (status, change, blocker) => {
    expect(forwardBlockers(status, { ...ready, ...change })).toEqual([blocker]);
  });

  it("accepts exactly 4 players and reports every unmet condition at once", () => {
    expect(forwardBlockers("registration", { ...ready, activePlayers: 4 })).toEqual([]);
    expect(
      forwardBlockers("registration", { ...ready, activePlayers: 0, unrankedPlayers: 2 }),
    ).toEqual(["NOT_ENOUGH_PLAYERS", "PLAYERS_WITHOUT_RANK"]);
  });

  it("freezes the rules once the draw is locked (A-17)", () => {
    expect(TOURNAMENT_STATUSES.filter(canEditConfig)).toEqual(["draft", "registration", "locked"]);
  });
});
