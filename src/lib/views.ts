import { buildBracket, sourceLabel } from "@/domain/bracket";
import type { StandingRow } from "@/domain/standings";
import {
  groupStandings,
  hasKnockout,
  isKnockout,
  setsWon,
  type Competition,
  type Match,
} from "@/domain/tournament";
import type { Handicap, MatchStage, Rank, SetScore, Side } from "@/domain/types";

/**
 * What pages show about a competition. Public pages receive exactly these objects, so a field
 * added here is published: never add full names, phones, clusters or admin notes (docs/06 §7).
 */

export type Person = { name: string; nickname: string | null; rank: Rank | null };
export type Seat = { person: Person | null; source: string | null };

export type MatchView = {
  id: string;
  stage: MatchStage;
  slot: string | null;
  bestOf: number;
  tableNo: number | null;
  p1: Seat;
  p2: Seat;
  handicap: Handicap | null;
  result: { winner: Side; sets: SetScore; points: SetScore[]; forfeit: boolean } | null;
};

export type GroupRowView = Omit<StandingRow, "id"> & { person: Person };
export type GroupView = {
  id: string;
  name: string;
  tableNo: number | null;
  /** False when nobody has played yet, or results are hidden from visitors. */
  hasResults: boolean;
  rows: GroupRowView[];
  matches: MatchView[];
};

export type PlacementView = { place: number; label: string; person: Person };
export type CompetitionView = {
  groups: GroupView[];
  knockout: MatchView[];
  placements: PlacementView[];
};

type PersonSource = {
  id: string;
  displayName: string;
  nickname: string | null;
  rank: Rank | null;
};

export function toPerson(entrant: PersonSource): Person {
  return { name: entrant.displayName, nickname: entrant.nickname, rank: entrant.rank };
}

/**
 * With `showResults` off, nothing that depends on a result may remain: scores, positions,
 * knockout seats, the final table, and even the existence of extra matches (A-10).
 */
export function buildView(
  competition: Competition,
  entrants: readonly PersonSource[],
  placements: readonly { id: string; place: number; label: string }[],
  showResults: boolean,
): CompetitionView {
  const people = new Map(entrants.map((e) => [e.id, toPerson(e)]));
  const person = (id: string | null) => (id ? (people.get(id) ?? null) : null);

  const toMatch = (match: Match, tableNo: number | null): MatchView => {
    const hideSeats = !showResults && isKnockout(match);
    return {
      id: match.id,
      stage: match.stage,
      slot: match.slot,
      bestOf: match.bestOf,
      tableNo,
      p1: { person: hideSeats ? null : person(match.p1), source: match.p1Source },
      p2: { person: hideSeats ? null : person(match.p2), source: match.p2Source },
      handicap: hideSeats ? null : match.handicap,
      result:
        showResults && match.winner
          ? {
              winner: match.winner,
              sets: setsWon(match),
              points: match.sets,
              forfeit: match.resultType === "forfeit",
            }
          : null,
    };
  };

  const visible = showResults
    ? competition
    : {
        ...competition,
        groups: competition.groups.map((g) => ({
          ...g,
          members: g.members.map((m) => ({ ...m, tiebreakOrder: null })),
        })),
        matches: competition.matches
          .filter((m) => m.stage !== "tiebreak")
          .map((m): Match => ({ ...m, winner: null, sets: [] })),
      };

  const groups = visible.groups.map((group): GroupView => {
    const matches = visible.matches
      .filter((m) => m.groupId === group.id)
      .sort((a, b) => a.playOrder - b.playOrder);
    return {
      id: group.id,
      name: group.name,
      tableNo: group.tableNo,
      hasResults: matches.some((m) => m.winner),
      rows: groupStandings(visible, group).rows.flatMap(({ id, ...row }) => {
        const found = person(id);
        return found ? [{ ...row, person: found }] : [];
      }),
      matches: matches.map((m) => toMatch(m, group.tableNo)),
    };
  });

  const bracketSize = groups.length === 2 ? 2 : 4;
  const knockout = hasKnockout(visible)
    ? visible.matches
        .filter(isKnockout)
        // A third-place match is a decision made after the semifinals, so it is a result too.
        .filter((m) => showResults || m.stage !== "third_place")
        .sort((a, b) => a.playOrder - b.playOrder)
        .map((m) => toMatch(m, null))
    : groups.length === 0
      ? []
      : buildBracket(bracketSize).map((slot): MatchView => ({
          id: slot.slot,
          stage: slot.stage,
          slot: slot.slot,
          bestOf: competition.config.bestOf[slot.stage],
          tableNo: null,
          p1: { person: null, source: sourceLabel(slot.sources.p1) },
          p2: { person: null, source: sourceLabel(slot.sources.p2) },
          handicap: null,
          result: null,
        }));

  return {
    groups,
    knockout,
    placements: showResults
      ? placements.flatMap((p) => {
          const found = person(p.id);
          return found ? [{ place: p.place, label: p.label, person: found }] : [];
        })
      : [],
  };
}

/** "Minh Trí chấp 2 điểm mỗi set", "Bảo Trình chấp 3-2-3", or that nobody gives points. */
export function handicapText(match: Pick<MatchView, "handicap" | "p1" | "p2">): string | null {
  if (!match.handicap) return null;
  const { giver, points } = match.handicap;
  if (!giver || points.every((n) => n === 0)) return "Không chấp điểm";
  const name = match[giver].person?.name ?? "";
  if (points.length === 1) return `${name} chấp ${points[0]} điểm`;
  return points.every((n) => n === points[0])
    ? `${name} chấp ${points[0]} điểm mỗi set`
    : `${name} chấp ${points.join("-")} theo từng set`;
}

export const seatName = (seat: Seat) => seat.person?.name ?? seat.source ?? "Chưa rõ";
