import {
  addThirdPlaceMatch,
  buildBracket,
  reseatFromStandings,
  setWinner,
  sourceLabel,
  THIRD_PLACE_SLOT,
  type KnockoutMatch,
  type Qualifiers,
} from "./bracket";
import type { TournamentConfig } from "./config-schema";
import { drawOrder } from "./draw";
import { getHandicap } from "./handicap";
import { computePlacements, type Placement } from "./placements";
import { roundRobin } from "./round-robin";
import { evaluateMatch, type MatchError } from "./set-match";
import { computeStandings, type CompletedMatch, type GroupStandings } from "./standings";
import {
  err,
  ok,
  setsToWin,
  type BestOf,
  type Handicap,
  type MatchStage,
  type Rank,
  type Result,
  type ResultType,
  type SetScore,
  type Side,
} from "./types";

/**
 * The whole competition as plain data, and every change an admin can make to it. Each function
 * returns a new state; the server saves the difference (src/server/admin/apply.ts).
 * Players are registration ids throughout.
 */

export type Match = {
  id: string;
  stage: MatchStage;
  groupId: string | null;
  slot: string | null;
  playOrder: number;
  bestOf: BestOf;
  p1: string | null;
  p2: string | null;
  p1Source: string | null;
  p2Source: string | null;
  /** Fixed when both players are known; null before that. */
  handicap: Handicap | null;
  winner: Side | null;
  resultType: ResultType;
  sets: SetScore[];
  note: string | null;
};

export type Member = { id: string; drawOrder: number; tiebreakOrder: number | null };
export type Group = {
  id: string;
  name: string;
  position: number;
  tableNo: number | null;
  members: Member[];
};

export type Competition = {
  config: TournamentConfig;
  ranks: Readonly<Record<string, Rank | null>>;
  groups: Group[];
  matches: Match[];
};

export type MatchResult =
  { type: "normal"; sets: SetScore[] } | { type: "forfeit"; winner: Side; note: string | null };

export const isKnockout = (match: Pick<Match, "stage">) =>
  match.stage !== "group" && match.stage !== "tiebreak";

const NO_RESULT = { winner: null, resultType: "normal", sets: [], note: null } as const;

/** Sets won by each side; a forfeit counts as the full score (docs/04 §4.1). */
export function setsWon(match: Pick<Match, "winner" | "resultType" | "sets" | "bestOf">) {
  if (match.resultType === "forfeit" && match.winner) {
    const full = setsToWin(match.bestOf);
    return { p1: match.winner === "p1" ? full : 0, p2: match.winner === "p2" ? full : 0 };
  }
  return {
    p1: match.sets.filter((s) => s.p1 > s.p2).length,
    p2: match.sets.filter((s) => s.p2 > s.p1).length,
  };
}

function handicapFor(state: Competition, p1: string | null, p2: string | null, bestOf: BestOf) {
  const rank1 = p1 && state.ranks[p1];
  const rank2 = p2 && state.ranks[p2];
  if (!rank1 || !rank2) return null;
  return getHandicap(rank1, rank2, bestOf, state.config.handicap);
}

function newMatch(
  state: Competition,
  fields: Pick<Match, "id" | "stage" | "playOrder" | "p1" | "p2"> & Partial<Match>,
): Match {
  const bestOf = state.config.bestOf[fields.stage];
  return {
    groupId: null,
    slot: null,
    p1Source: null,
    p2Source: null,
    bestOf,
    handicap: handicapFor(state, fields.p1, fields.p2, bestOf),
    ...NO_RESULT,
    sets: [],
    ...fields,
  };
}

const groupName = (index: number) => String.fromCharCode("A".charCodeAt(0) + index);

/** Lock a draw: groups A, B… on tables 1, 2…, each with its round-robin matches (FR-D4, FR-D5). */
export function createGroups(
  state: Competition,
  arrangement: readonly (readonly string[])[],
  newId: () => string,
): Competition {
  const groups = arrangement.map((ids, i): Group => ({
    id: newId(),
    name: groupName(i),
    position: i + 1,
    tableNo: i + 1,
    members: ids.map((id, order) => ({ id, drawOrder: order + 1, tiebreakOrder: null })),
  }));
  const matches = groups.flatMap((group) =>
    roundRobin(group.members.length)
      .flat()
      .map(([a, b], i) =>
        newMatch(state, {
          id: newId(),
          stage: "group",
          groupId: group.id,
          playOrder: i + 1,
          p1: group.members[a - 1]!.id,
          p2: group.members[b - 1]!.id,
        }),
      ),
  );
  return { ...state, groups, matches };
}

function completedMatches(state: Competition, groupId: string, stage: "group" | "tiebreak") {
  return state.matches.flatMap((m): CompletedMatch[] => {
    if (m.groupId !== groupId || m.stage !== stage || !m.winner || !m.p1 || !m.p2) return [];
    const sets = setsWon(m);
    return [
      {
        p1: m.p1,
        p2: m.p2,
        winner: m.winner,
        bestOf: m.bestOf,
        resultType: m.resultType,
        p1Sets: sets.p1,
        p2Sets: sets.p2,
      },
    ];
  });
}

export function groupStandings(state: Competition, group: Group): GroupStandings {
  return computeStandings(
    group.members,
    completedMatches(state, group.id, "group"),
    completedMatches(state, group.id, "tiebreak"),
    state.config.advancePerGroup,
  );
}

/** Pairs that must play extra matches, ignoring any already created. */
function tiedPairs(state: Competition, group: Group): string {
  const { tiebreakPairs } = computeStandings(
    group.members,
    completedMatches(state, group.id, "group"),
    [],
    state.config.advancePerGroup,
  );
  return JSON.stringify(tiebreakPairs.map((pair) => [...pair].sort()).sort());
}

function qualifiers(state: Competition): Qualifiers {
  return Object.fromEntries(
    state.groups.map((group) => {
      const { state: stage, rows } = groupStandings(state, group);
      return [group.name, stage === "complete" ? ([rows[0]!.id, rows[1]!.id] as const) : null];
    }),
  );
}

export const groupsComplete = (state: Competition) =>
  state.groups.length > 0 && Object.values(qualifiers(state)).every((pair) => pair !== null);

export const hasKnockout = (state: Competition) => state.matches.some(isKnockout);

function bracketOf(state: Competition): KnockoutMatch[] {
  const bySlot = new Map(state.matches.filter(isKnockout).map((m) => [m.slot, m]));
  const template = buildBracket(state.groups.length === 2 ? 2 : 4);
  const third = bySlot.get(THIRD_PLACE_SLOT);
  const slots: KnockoutMatch[] = third
    ? [
        ...template,
        {
          slot: THIRD_PLACE_SLOT,
          stage: "third_place",
          sources: {
            p1: { kind: "loser", slot: "BK1" },
            p2: { kind: "loser", slot: "BK2" },
          },
          p1: null,
          p2: null,
          winner: null,
        },
      ]
    : template;
  return slots.map((slot) => {
    const match = bySlot.get(slot.slot);
    if (!match) throw new Error(`bracketOf: ${slot.slot} is missing`);
    return { ...slot, p1: match.p1, p2: match.p2, winner: match.winner };
  });
}

/** Copy seats and winners back; a match whose players or winner changed loses its scores. */
function withBracket(
  state: Competition,
  bracket: readonly KnockoutMatch[],
  keepScoresOf?: string,
): Competition {
  const bySlot = new Map(bracket.map((m) => [m.slot, m]));
  return {
    ...state,
    matches: state.matches.map((match) => {
      const seat = match.slot && isKnockout(match) ? bySlot.get(match.slot) : undefined;
      if (!seat) return match;
      const moved = seat.p1 !== match.p1 || seat.p2 !== match.p2;
      const next = moved
        ? {
            ...match,
            p1: seat.p1,
            p2: seat.p2,
            handicap: handicapFor(state, seat.p1, seat.p2, match.bestOf),
          }
        : match;
      const keep = match.id === keepScoresOf || (!moved && seat.winner === match.winner);
      return keep ? next : { ...next, ...NO_RESULT, sets: [] };
    }),
  };
}

export type ResultError = MatchError | { code: "MATCH_NOT_READY" };

/** Anything recorded earlier that a change makes invalid, so the admin can be warned first. */
export type Consequences = { lostResults: Match[]; lostDrawIn: string[] };

function consequences(before: Competition, after: Competition, changedId: string): Consequences {
  const kept = new Map(after.matches.map((m) => [m.id, m]));
  return {
    lostResults: before.matches.filter(
      (m) => m.winner !== null && m.id !== changedId && !kept.get(m.id)?.winner,
    ),
    lostDrawIn: before.groups
      .filter((g, i) => {
        const drawn = (group: Group) => group.members.some((m) => m.tiebreakOrder !== null);
        return drawn(g) && !drawn(after.groups[i]!);
      })
      .map((g) => g.name),
  };
}

/**
 * Enter, change or (with null) delete a result, then carry it through extra matches, the tiebreak
 * draw and the knockout rounds (FR-M1…M3, FR-M7, docs/04 §8.3).
 */
export function recordResult(
  state: Competition,
  matchId: string,
  result: MatchResult | null,
): Result<{ state: Competition; consequences: Consequences }, ResultError> {
  const match = state.matches.find((m) => m.id === matchId);
  if (!match?.p1 || !match.p2 || !match.handicap) return err({ code: "MATCH_NOT_READY" });

  let updated: Match = { ...match, ...NO_RESULT, sets: [] };
  if (result?.type === "normal") {
    const outcome = evaluateMatch(result.sets, match.bestOf, match.handicap, state.config);
    if (!outcome.ok) return outcome;
    updated = { ...updated, winner: outcome.value.winner, sets: result.sets };
  } else if (result) {
    updated = { ...updated, winner: result.winner, resultType: "forfeit", note: result.note };
  }

  let next: Competition = {
    ...state,
    matches: state.matches.map((m) => (m.id === matchId ? updated : m)),
  };

  if (isKnockout(match)) {
    // Advance from the bracket as it was, so changes in later rounds are detected.
    const moved = setWinner(bracketOf(state), match.slot!, updated.winner);
    next = withBracket(next, moved.bracket, matchId);
  } else {
    const group = state.groups.find((g) => g.id === match.groupId)!;
    const tieChanged =
      match.stage === "group" && tiedPairs(state, group) !== tiedPairs(next, group);
    const tiebreakChanged = match.stage === "tiebreak" && updated.winner !== match.winner;
    if (tieChanged) {
      next = {
        ...next,
        matches: next.matches.filter((m) => m.groupId !== group.id || m.stage !== "tiebreak"),
      };
    }
    if (tieChanged || tiebreakChanged) {
      next = {
        ...next,
        groups: next.groups.map((g) =>
          g.id === group.id
            ? { ...g, members: g.members.map((m) => ({ ...m, tiebreakOrder: null })) }
            : g,
        ),
      };
    }
    if (hasKnockout(next)) {
      next = withBracket(next, reseatFromStandings(bracketOf(next), qualifiers(next)).bracket);
    }
  }
  return ok({ state: next, consequences: consequences(state, next, matchId) });
}

/** Create the BO1 matches needed to separate tied players (FR-M5). */
export function addTiebreakMatches(
  state: Competition,
  groupId: string,
  newId: () => string,
): Competition {
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error("addTiebreakMatches: unknown group");
  const inGroup = state.matches.filter((m) => m.groupId === groupId);
  const exists = (a: string, b: string) =>
    inGroup.some(
      (m) => m.stage === "tiebreak" && [m.p1, m.p2].includes(a) && [m.p1, m.p2].includes(b),
    );
  const pairs = groupStandings(state, group).tiebreakPairs.filter(([a, b]) => !exists(a, b));
  const lastOrder = Math.max(0, ...inGroup.map((m) => m.playOrder));
  return {
    ...state,
    matches: [
      ...state.matches,
      ...pairs.map(([p1, p2], i) =>
        newMatch(state, {
          id: newId(),
          stage: "tiebreak",
          groupId,
          playOrder: lastOrder + i + 1,
          p1,
          p2,
        }),
      ),
    ],
  };
}

/** Draw lots for players still level after the extra matches (D-12). Null when none are. */
export function drawTiebreak(
  state: Competition,
  groupId: string,
  seed: string,
): { state: Competition; input: string[][]; output: string[][] } | null {
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error("drawTiebreak: unknown group");
  const input = groupStandings(state, group).drawSets;
  if (input.length === 0) return null;
  const output = input.map((ids, i) => drawOrder(ids, `${seed}:${i}`));
  const order = new Map(output.flatMap((ids) => ids.map((id, i) => [id, i + 1] as const)));
  const next = {
    ...state,
    groups: state.groups.map((g) =>
      g.id === groupId
        ? {
            ...g,
            members: g.members.map((m) => ({
              ...m,
              tiebreakOrder: order.get(m.id) ?? m.tiebreakOrder,
            })),
          }
        : g,
    ),
  };
  return { state: next, input, output };
}

/** Create the knockout matches and seat the qualifiers (FR-M6). */
export function createKnockout(state: Competition, newId: () => string): Competition {
  if (hasKnockout(state)) throw new Error("createKnockout: already exists");
  if (!groupsComplete(state)) throw new Error("createKnockout: groups are not complete");
  const empty = buildBracket(state.groups.length === 2 ? 2 : 4);
  const { bracket } = reseatFromStandings(empty, qualifiers(state));
  return {
    ...state,
    matches: [...state.matches, ...bracket.map((slot, i) => fromSlot(state, slot, i + 1, newId))],
  };
}

function fromSlot(state: Competition, slot: KnockoutMatch, playOrder: number, newId: () => string) {
  return newMatch(state, {
    id: newId(),
    stage: slot.stage,
    slot: slot.slot,
    playOrder,
    p1: slot.p1,
    p2: slot.p2,
    p1Source: sourceLabel(slot.sources.p1),
    p2Source: sourceLabel(slot.sources.p2),
  });
}

export const thirdPlaceMatch = (state: Competition) =>
  state.matches.find((m) => m.stage === "third_place");

export const semifinalsDone = (state: Competition) => {
  const semifinals = state.matches.filter((m) => m.stage === "semifinal");
  return semifinals.length === 2 && semifinals.every((m) => m.winner);
};

/** Choose a third-place match (true) or a shared third place (false) – FR-M8. */
export function setThirdPlaceMatch(
  state: Competition,
  wanted: boolean,
  newId: () => string,
): Competition {
  if (!wanted) {
    return { ...state, matches: state.matches.filter((m) => m.stage !== "third_place") };
  }
  if (thirdPlaceMatch(state)) return state;
  const slot = addThirdPlaceMatch(bracketOf(state)).at(-1)!;
  const last = Math.max(...state.matches.filter(isKnockout).map((m) => m.playOrder));
  return { ...state, matches: [...state.matches, fromSlot(state, slot, last + 1, newId)] };
}

/** True when every knockout match has a result, so the final table can be produced. */
export const isDecided = (state: Competition) =>
  hasKnockout(state) && state.matches.filter(isKnockout).every((m) => m.winner);

/** Final table (FR-M9). Players knocked out in the group stage keep their group order. */
export function finalPlacements(state: Competition): Placement[] {
  const exits = state.groups
    .flatMap((group) => groupStandings(state, group).rows)
    .filter((row) => !row.advances)
    .sort((a, b) => a.position - b.position)
    .map((row) => row.id);
  return computePlacements(bracketOf(state), exits);
}

/** Swap a match with its neighbour in the group's running order (FR-D5). */
export function moveMatch(state: Competition, matchId: string, step: -1 | 1): Competition {
  const match = state.matches.find((m) => m.id === matchId);
  if (!match?.groupId) return state;
  const order = state.matches
    .filter((m) => m.groupId === match.groupId)
    .sort((a, b) => a.playOrder - b.playOrder);
  const other = order[order.indexOf(match) + step];
  if (!other) return state;
  return {
    ...state,
    matches: state.matches.map((m) =>
      m.id === match.id
        ? { ...m, playOrder: other.playOrder }
        : m.id === other.id
          ? { ...m, playOrder: match.playOrder }
          : m,
    ),
  };
}

/** Swap two players between groups before the draw is locked (FR-D3). */
export function swapPlayers(
  arrangement: readonly (readonly string[])[],
  a: string,
  b: string,
): string[][] | null {
  const groupOf = (id: string) => arrangement.findIndex((group) => group.includes(id));
  if (groupOf(a) < 0 || groupOf(b) < 0 || groupOf(a) === groupOf(b)) return null;
  return arrangement.map((group) => group.map((id) => (id === a ? b : id === b ? a : id)));
}
