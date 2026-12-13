/** Tournament lifecycle: which status changes are allowed, and what blocks them (docs/04 §9). */

export const TOURNAMENT_STATUSES = [
  "draft",
  "registration",
  "locked",
  "drawn",
  "ongoing",
  "completed",
] as const;

export type TournamentStatus = (typeof TOURNAMENT_STATUSES)[number];

/** Everything the conditions need, counted from the database by the server. */
export type LifecycleFacts = {
  hasName: boolean;
  hasStartTime: boolean;
  configValid: boolean;
  /** Registrations that are `registered` or `confirmed`. */
  activePlayers: number;
  /** Active registrations without a rank. */
  unrankedPlayers: number;
  groups: number;
  groupMatches: number;
  finalCompleted: boolean;
  /** A third-place match exists but has no result yet. */
  thirdPlacePending: boolean;
  placements: number;
};

export type LifecycleBlocker =
  | "NAME_MISSING"
  | "START_TIME_MISSING"
  | "CONFIG_INVALID"
  | "NOT_ENOUGH_PLAYERS"
  | "PLAYERS_WITHOUT_RANK"
  | "GROUPS_NOT_LOCKED"
  | "GROUP_MATCHES_MISSING"
  | "FINAL_NOT_COMPLETED"
  | "THIRD_PLACE_PENDING"
  | "PLACEMENTS_MISSING";

export const MIN_PLAYERS = 4;

export function nextStatus(status: TournamentStatus): TournamentStatus | null {
  return TOURNAMENT_STATUSES[TOURNAMENT_STATUSES.indexOf(status) + 1] ?? null;
}

export function previousStatus(status: TournamentStatus): TournamentStatus | null {
  return TOURNAMENT_STATUSES[TOURNAMENT_STATUSES.indexOf(status) - 1] ?? null;
}

/** Unmet conditions for moving forward from `status`; empty means the move is allowed. */
export function forwardBlockers(
  status: TournamentStatus,
  facts: LifecycleFacts,
): LifecycleBlocker[] {
  const blockers: LifecycleBlocker[] = [];
  const requireThat = (met: boolean, blocker: LifecycleBlocker) => {
    if (!met) blockers.push(blocker);
  };

  switch (status) {
    case "draft":
      requireThat(facts.hasName, "NAME_MISSING");
      requireThat(facts.hasStartTime, "START_TIME_MISSING");
      requireThat(facts.configValid, "CONFIG_INVALID");
      break;
    case "registration":
      requireThat(facts.activePlayers >= MIN_PLAYERS, "NOT_ENOUGH_PLAYERS");
      requireThat(facts.unrankedPlayers === 0, "PLAYERS_WITHOUT_RANK");
      break;
    case "locked":
      requireThat(facts.groups > 0, "GROUPS_NOT_LOCKED");
      requireThat(facts.groupMatches > 0, "GROUP_MATCHES_MISSING");
      break;
    case "ongoing":
      requireThat(facts.finalCompleted, "FINAL_NOT_COMPLETED");
      requireThat(!facts.thirdPlacePending, "THIRD_PLACE_PENDING");
      requireThat(facts.placements > 0, "PLACEMENTS_MISSING");
      break;
    // drawn → ongoing only needs the admin's confirmation; completed has no next status.
  }
  return blockers;
}

/**
 * Rules are snapshotted into groups and matches when the draw is locked, so changing them
 * afterwards would leave the tournament inconsistent (docs/03 A-17).
 */
export function canEditConfig(status: TournamentStatus): boolean {
  return status === "draft" || status === "registration" || status === "locked";
}
