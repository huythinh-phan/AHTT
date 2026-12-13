"use server";

import { randomBytes } from "node:crypto";

import { z } from "zod";

import type { TournamentStatus } from "@/domain/lifecycle";
import { createGroups, moveMatch, swapPlayers } from "@/domain/tournament";
import type { ActionState } from "@/lib/action-state";

import type { LoadedTournament } from "../competition";
import { changeTournament, failure, newId } from "./apply";
import type { Op } from "./diff";
import { drawEntries, getDraft, isCurrent, replay, type DrawDraft } from "./draws";

const DRAWING: TournamentStatus[] = ["locked"];
const SCHEDULING: TournamentStatus[] = ["drawn", "ongoing"];

const drawSchema = z.object({
  groupCount: z.enum(["2", "4"]).transform((v) => (v === "2" ? 2 : 4)),
  mode: z.enum(["random", "spread_rank"]),
  seed: z.string().trim().max(60),
});

function logDraft(tournamentId: string, actor: string, draft: DrawDraft): Op {
  const { entries, groupCount, swaps, seed, mode, groups } = draft;
  return {
    table: "draw_logs",
    insert: [
      {
        tournament_id: tournamentId,
        kind: "group_draw",
        seed,
        mode,
        input: { entries, groupCount, swaps },
        output: { groups },
        created_by: actor,
      },
    ],
  };
}

const groupLog = (tournament: LoadedTournament, groups: string[][]) => {
  const names = new Map(tournament.entrants.map((e) => [e.id, e.displayName]));
  return Object.fromEntries(
    groups.map((ids, i) => [
      `Bảng ${String.fromCharCode(65 + i)}`,
      ids.map((id) => names.get(id)).join(", "),
    ]),
  );
};

export async function runDraw(
  tournamentId: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: DRAWING }, ({ tournament, session }) => {
    const input = drawSchema.safeParse(Object.fromEntries(form));
    if (!input.success) return failure("Chọn số bảng và cách bốc thăm. Mã tối đa 60 ký tự.");
    const { entries, unranked } = drawEntries(tournament);
    if (unranked.length > 0) return failure(`Chưa có hạng: ${unranked.join(", ")}.`);
    const groupCount = input.data.groupCount as 2 | 4;
    if (entries.length < groupCount * 2) {
      return failure(`Cần ít nhất ${groupCount * 2} VĐV để chia ${groupCount} bảng.`);
    }
    const base = {
      entries,
      groupCount,
      swaps: [],
      mode: input.data.mode,
      seed: input.data.seed || randomBytes(4).toString("hex"),
    };
    const draft = { ...base, groups: replay(base) };
    return {
      ops: [logDraft(tournament.id, session.userId, draft)],
      log: {
        action: "draw.run",
        after: { "Mã bốc thăm": draft.seed, ...groupLog(tournament, draft.groups) },
      },
      message: `Đã bốc thăm với mã ${draft.seed}.`,
    };
  });
}

export async function swapDrawn(
  tournamentId: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: DRAWING }, async ({ tournament, session }) => {
    const draft = await getDraft(tournament.id);
    if (!draft || !isCurrent(draft, tournament)) return failure("Bốc thăm trước khi đổi chỗ.");
    const a = String(form.get("a"));
    const b = String(form.get("b"));
    const groups = swapPlayers(draft.groups, a, b);
    if (!groups) return failure("Chọn hai VĐV ở hai bảng khác nhau.");
    const name = (id: string) => tournament.entrants.find((e) => e.id === id)?.displayName;
    return {
      ops: [
        logDraft(tournament.id, session.userId, {
          ...draft,
          swaps: [...draft.swaps, [a, b]],
          groups,
        }),
      ],
      log: {
        action: "draw.swap",
        before: groupLog(tournament, draft.groups),
        after: groupLog(tournament, groups),
      },
      message: `Đã đổi chỗ ${name(a)} và ${name(b)}.`,
    };
  });
}

/** Lock the draft: create groups and group matches, and move to “drawn” in the same step. */
export async function lockDraw(
  tournamentId: string,
  _previous: ActionState,
  _form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: DRAWING }, async ({ tournament }) => {
    const draft = await getDraft(tournament.id);
    if (!draft) return failure("Chưa có kết quả bốc thăm để khóa.");
    if (!isCurrent(draft, tournament)) {
      return failure("Danh sách hoặc hạng VĐV đã đổi sau khi bốc thăm. Bốc thăm lại.");
    }
    const config = { ...tournament.competition.config, groupCount: draft.groupCount };
    const competition = createGroups(
      { ...tournament.competition, config, groups: [], matches: [] },
      draft.groups,
      newId,
    );
    return {
      competition,
      ops: [
        {
          table: "tournaments",
          update: { status: "drawn", config },
          where: { id: tournament.id },
        },
      ],
      log: {
        action: "draw.lock",
        after: { "Mã bốc thăm": draft.seed, ...groupLog(tournament, draft.groups) },
      },
      message: `Đã khóa bảng và tạo ${competition.matches.length} trận vòng bảng.`,
    };
  });
}

export async function setGroupTable(
  tournamentId: string,
  groupId: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: SCHEDULING }, ({ tournament }) => {
    const table = z.coerce.number().int().min(1).max(20).safeParse(form.get("table"));
    const { competition } = tournament;
    const group = competition.groups.find((g) => g.id === groupId);
    if (!group || !table.success) return failure("Số bàn là số nguyên từ 1 đến 20.");
    return {
      competition: {
        ...competition,
        groups: competition.groups.map((g) =>
          g.id === groupId ? { ...g, tableNo: table.data } : g,
        ),
      },
      log: {
        action: "group.table",
        before: { [`Bàn của bảng ${group.name}`]: group.tableNo },
        after: { [`Bàn của bảng ${group.name}`]: table.data },
      },
      message: `Bảng ${group.name} đánh ở bàn ${table.data}.`,
    };
  });
}

export async function reorderMatch(
  tournamentId: string,
  matchId: string,
  step: -1 | 1,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: SCHEDULING }, ({ tournament }) => {
    const { competition, entrants } = tournament;
    const match = competition.matches.find((m) => m.id === matchId);
    const next = moveMatch(competition, matchId, step === -1 ? -1 : 1);
    if (!match || next === competition) return failure("Trận này không chuyển được nữa.");
    const name = (id: string | null) => entrants.find((e) => e.id === id)?.displayName;
    return {
      competition: next,
      log: {
        action: "match.order",
        before: { "Thứ tự": match.playOrder },
        after: {
          Trận: `${name(match.p1)} – ${name(match.p2)}`,
          "Thứ tự": next.matches.find((m) => m.id === matchId)!.playOrder,
        },
      },
      message: "Đã đổi thứ tự trận.",
    };
  });
}
