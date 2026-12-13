import type { Competition, Match } from "@/domain/tournament";

/** Row operations understood by the SQL function apply_tournament_changes. */
type Row = Record<string, unknown>;
export type Op =
  | { table: string; insert: Row[] }
  | { table: string; update: Row; where: Row }
  | { table: string; delete: Row };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function changed(before: Row, after: Row): Row {
  return Object.fromEntries(Object.entries(after).filter(([k, v]) => !same(v, before[k])));
}

function matchRow(m: Match): Row {
  return {
    stage: m.stage,
    group_id: m.groupId,
    slot: m.slot,
    play_order: m.playOrder,
    best_of: m.bestOf,
    p1_registration_id: m.p1,
    p2_registration_id: m.p2,
    p1_source: m.p1Source,
    p2_source: m.p2Source,
    handicap: m.handicap,
    result_type: m.resultType,
    winner_registration_id: m.winner ? m[m.winner] : null,
    status: m.winner ? "completed" : "pending",
    note: m.note,
  };
}

const setRows = (m: Match): Row[] =>
  m.sets.map((s, i) => ({ match_id: m.id, set_no: i + 1, p1_points: s.p1, p2_points: s.p2 }));

/** The operations that turn one stored competition state into another, in a safe order. */
export function diffCompetition(
  tournamentId: string,
  before: Competition,
  after: Competition,
  now: string,
): Op[] {
  const ops: Op[] = [];
  const insert = (table: string, rows: Row[]) => {
    if (rows.length > 0) ops.push({ table, insert: rows });
  };
  const missingFrom = <T extends { id: string }>(list: T[], other: T[]) => {
    const ids = new Set(other.map((x) => x.id));
    return list.filter((x) => !ids.has(x.id));
  };

  for (const m of missingFrom(before.matches, after.matches)) {
    ops.push({ table: "matches", delete: { id: m.id } });
  }
  for (const g of missingFrom(before.groups, after.groups)) {
    ops.push({ table: "groups", delete: { id: g.id } });
  }

  const newGroups = missingFrom(after.groups, before.groups);
  insert(
    "groups",
    newGroups.map((g) => ({
      id: g.id,
      tournament_id: tournamentId,
      name: g.name,
      position: g.position,
      table_no: g.tableNo,
    })),
  );
  insert(
    "group_members",
    newGroups.flatMap((g) =>
      g.members.map((m) => ({ group_id: g.id, registration_id: m.id, draw_order: m.drawOrder })),
    ),
  );
  for (const g of after.groups) {
    const old = before.groups.find((x) => x.id === g.id);
    if (!old) continue;
    if (old.tableNo !== g.tableNo) {
      ops.push({ table: "groups", update: { table_no: g.tableNo }, where: { id: g.id } });
    }
    for (const m of g.members) {
      if (old.members.find((x) => x.id === m.id)?.tiebreakOrder !== m.tiebreakOrder) {
        ops.push({
          table: "group_members",
          update: { tiebreak_order: m.tiebreakOrder },
          where: { group_id: g.id, registration_id: m.id },
        });
      }
    }
  }

  const newMatches = missingFrom(after.matches, before.matches);
  insert(
    "matches",
    newMatches.map((m) => ({ id: m.id, tournament_id: tournamentId, ...matchRow(m) })),
  );
  for (const m of after.matches) {
    const old = before.matches.find((x) => x.id === m.id);
    if (!old) continue;
    const update = changed(matchRow(old), matchRow(m));
    if (!same(old.sets, m.sets) || "winner_registration_id" in update) {
      update.completed_at = m.winner ? now : null;
    }
    if (Object.keys(update).length > 0) {
      ops.push({ table: "matches", update, where: { id: m.id } });
    }
    if (!same(old.sets, m.sets)) {
      if (old.sets.length > 0) ops.push({ table: "set_scores", delete: { match_id: m.id } });
      insert("set_scores", setRows(m));
    }
  }
  return ops;
}
