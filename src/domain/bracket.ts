import type { Side } from "./types";

export type KnockoutStage = "quarterfinal" | "semifinal" | "third_place" | "final";

export type Source =
  { kind: "group"; place: 1 | 2; group: string } | { kind: "winner" | "loser"; slot: string };

export type KnockoutMatch = {
  slot: string;
  stage: KnockoutStage;
  sources: Record<Side, Source>;
  p1: string | null;
  p2: string | null;
  winner: Side | null;
};

/** Slot of the optional third-place match. */
export const THIRD_PLACE_SLOT = "H3";

const first = (group: string): Source => ({ kind: "group", place: 1, group });
const second = (group: string): Source => ({ kind: "group", place: 2, group });
const winnerOf = (slot: string): Source => ({ kind: "winner", slot });
const loserOf = (slot: string): Source => ({ kind: "loser", slot });

function match(slot: string, stage: KnockoutStage, p1: Source, p2: Source): KnockoutMatch {
  return { slot, stage, sources: { p1, p2 }, p1: null, p2: null, winner: null };
}

/** Fixed brackets from docs/04 §8.1 (4 groups) and §8.2 (2 groups), with empty seats. */
export function buildBracket(groupCount: 2 | 4): KnockoutMatch[] {
  const final = match("CK", "final", winnerOf("BK1"), winnerOf("BK2"));
  if (groupCount === 2) {
    return [
      match("BK1", "semifinal", first("A"), second("B")),
      match("BK2", "semifinal", first("B"), second("A")),
      final,
    ];
  }
  return [
    match("TK1", "quarterfinal", first("A"), second("B")),
    match("TK2", "quarterfinal", first("C"), second("D")),
    match("TK3", "quarterfinal", first("B"), second("A")),
    match("TK4", "quarterfinal", first("D"), second("C")),
    match("BK1", "semifinal", winnerOf("TK1"), winnerOf("TK2")),
    match("BK2", "semifinal", winnerOf("TK3"), winnerOf("TK4")),
    final,
  ];
}

/** Label stored in matches.p1_source / p2_source, e.g. "Nhất A", "Thắng TK1". */
export function sourceLabel(source: Source): string {
  if (source.kind === "group") return `${source.place === 1 ? "Nhất" : "Nhì"} ${source.group}`;
  return `${source.kind === "winner" ? "Thắng" : "Thua"} ${source.slot}`;
}

/** Top two of each group; null when the group is not decided (again). */
export type Qualifiers = Readonly<Record<string, readonly [string, string] | null>>;

/** Seat the top two of each group. `qualifiers[group] = [first, second]`. */
export function fillFromStandings(
  bracket: readonly KnockoutMatch[],
  qualifiers: Qualifiers,
): KnockoutMatch[] {
  const seat = (source: Source, current: string | null) => {
    if (source.kind !== "group") return current;
    const pair = qualifiers[source.group];
    if (pair === undefined) throw new Error(`fillFromStandings: missing group ${source.group}`);
    return pair?.[source.place - 1] ?? null;
  };
  return bracket.map((m) => ({
    ...m,
    p1: seat(m.sources.p1, m.p1),
    p2: seat(m.sources.p2, m.p2),
  }));
}

/**
 * Record (or clear, with null) a result and move players into later rounds. If that changes who
 * plays a later match, its result is no longer valid and is cleared too (docs/04 §8.3);
 * `clearedSlots` lists those matches so the admin can be warned before saving.
 */
export function setWinner(
  bracket: readonly KnockoutMatch[],
  slot: string,
  winner: Side | null,
): { bracket: KnockoutMatch[]; clearedSlots: string[] } {
  const next = bracket.map((m) => ({ ...m }));
  const target = next.find((m) => m.slot === slot);
  if (!target) throw new Error(`setWinner: unknown slot ${slot}`);
  if (winner !== null && (!target.p1 || !target.p2)) {
    throw new Error(`setWinner: ${slot} does not have two players yet`);
  }
  return { bracket: next, clearedSlots: advance(next, target, winner) };
}

/** Sets a result in place and carries it through later rounds; returns the slots it cleared. */
function advance(next: KnockoutMatch[], first: KnockoutMatch, winner: Side | null): string[] {
  const clearedSlots: string[] = [];
  const apply = (target: KnockoutMatch, result: Side | null) => {
    target.winner = result;
    const loser = result === "p1" ? target.p2 : target.p1;
    for (const later of next) {
      let changed = false;
      for (const side of ["p1", "p2"] as const) {
        const source = later.sources[side];
        if (source.kind === "group" || source.slot !== target.slot) continue;
        const player = result === null ? null : source.kind === "winner" ? target[result] : loser;
        if (later[side] !== player) {
          later[side] = player;
          changed = true;
        }
      }
      if (changed && later.winner !== null) {
        clearedSlots.push(later.slot);
        apply(later, null);
      }
    }
  };

  apply(first, winner);
  return clearedSlots;
}

/**
 * Seat the groups again after a group result changed. Matches whose players change lose their
 * result, and so does everything that depended on them.
 */
export function reseatFromStandings(
  bracket: readonly KnockoutMatch[],
  qualifiers: Qualifiers,
): { bracket: KnockoutMatch[]; clearedSlots: string[] } {
  const next = fillFromStandings(bracket, qualifiers);
  const clearedSlots: string[] = [];
  next.forEach((m, i) => {
    const before = bracket[i]!;
    const seatedByGroup = m.sources.p1.kind === "group";
    if (!seatedByGroup || (m.p1 === before.p1 && m.p2 === before.p2) || !m.winner) return;
    clearedSlots.push(m.slot, ...advance(next, m, null));
  });
  return { bracket: next, clearedSlots };
}

/** Add the match between the two losing semifinalists (docs/04 §8.4). */
export function addThirdPlaceMatch(bracket: readonly KnockoutMatch[]): KnockoutMatch[] {
  if (bracket.some((m) => m.slot === THIRD_PLACE_SLOT)) {
    throw new Error("addThirdPlaceMatch: already exists");
  }
  const loser = (slot: string) => {
    const semi = bracket.find((m) => m.slot === slot);
    if (!semi?.winner) throw new Error(`addThirdPlaceMatch: ${slot} has no result`);
    return semi.winner === "p1" ? semi.p2 : semi.p1;
  };
  return [
    ...bracket,
    {
      ...match(THIRD_PLACE_SLOT, "third_place", loserOf("BK1"), loserOf("BK2")),
      p1: loser("BK1"),
      p2: loser("BK2"),
    },
  ];
}
