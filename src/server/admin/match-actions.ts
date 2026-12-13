"use server";

import { randomBytes } from "node:crypto";

import { z } from "zod";

import type { TournamentStatus } from "@/domain/lifecycle";
import {
  addTiebreakMatches,
  createKnockout,
  drawTiebreak,
  groupsComplete,
  hasKnockout,
  isDecided,
  recordResult,
  semifinalsDone,
  setThirdPlaceMatch,
  thirdPlaceMatch,
  type MatchResult,
} from "@/domain/tournament";
import type { ActionState } from "@/lib/action-state";
import { consequencesText, matchTitle, resultErrorText, scoreText } from "@/lib/match-copy";

import type { LoadedTournament } from "../competition";
import { changeTournament, failure, newId } from "./apply";
import { placementOps } from "./completion";

const RESULTS: TournamentStatus[] = ["ongoing", "completed"];
const PLAYING: TournamentStatus[] = ["ongoing"];

const points = z
  .string()
  .regex(/^\d{1,3}$/)
  .transform(Number);

const namesOf = (tournament: LoadedTournament) => {
  const names = new Map(tournament.entrants.map((e) => [e.id, e.displayName]));
  return (id: string | null) => (id ? names.get(id) : undefined);
};

/** Reads set1_p1, set1_p2, … stopping at the first empty set. */
function readSets(form: FormData, bestOf: number) {
  const sets = [];
  for (let n = 1; n <= bestOf; n++) {
    const raw = [form.get(`set${n}_p1`), form.get(`set${n}_p2`)];
    if (raw.every((v) => v === null || v === "")) break;
    const [p1, p2] = raw.map((v) => points.safeParse(v));
    sets.push({ p1: p1!.success ? p1!.data : Number.NaN, p2: p2!.success ? p2!.data : Number.NaN });
  }
  return sets;
}

/**
 * Saves a result (`kind` = normal or forfeit) or deletes it (`kind` = delete). Changing an
 * existing result, or one that later matches depend on, needs `confirmed` (T-501, T-505).
 */
export async function saveResult(
  tournamentId: string,
  matchId: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: RESULTS }, ({ tournament }) => {
    const { competition, status } = tournament;
    const match = competition.matches.find((m) => m.id === matchId);
    if (!match) return failure("Trận này không còn nữa. Quay lại danh sách trận.");

    const kind = form.get("kind");
    let result: MatchResult | null;
    if (kind === "delete") {
      if (!match.winner) return failure("Trận này chưa có kết quả.");
      result = null;
    } else if (kind === "forfeit") {
      const winner = z.enum(["p1", "p2"]).safeParse(form.get("winner"));
      if (!winner.success) return failure("Chọn người thắng.");
      const note = z
        .string()
        .trim()
        .max(300)
        .safeParse(form.get("note") ?? "");
      if (!note.success) return failure("Ghi chú tối đa 300 ký tự.");
      result = { type: "forfeit", winner: winner.data, note: note.data || null };
    } else {
      result = { type: "normal", sets: readSets(form, match.bestOf) };
    }

    const outcome = recordResult(competition, matchId, result);
    if (!outcome.ok) {
      const message = resultErrorText(outcome.error, competition.config);
      return failure("setNo" in outcome.error ? `Set ${outcome.error.setNo}: ${message}` : message);
    }
    const { state, consequences } = outcome.value;
    const nameOf = namesOf(tournament);

    if (status === "completed" && !isDecided(state)) {
      return failure(
        "Giải đã tổng kết. Thay đổi này làm mất kết quả vòng sau, nên super admin cần lùi giải về “Đang diễn ra” trước.",
      );
    }
    const effects = consequencesText(consequences, nameOf);
    if ((match.winner || effects) && form.get("confirmed") !== "1") {
      const old = match.winner ? `Trận đã có kết quả ${scoreText(match)}. ` : "";
      return failure(`${old}${effects}`.trim(), { confirm: true });
    }

    const after = state.matches.find((m) => m.id === matchId)!;
    return {
      competition: state,
      ops: status === "completed" ? placementOps(tournament.id, state) : [],
      log: {
        action: result ? "match.result" : "match.delete_result",
        before: { "Kết quả": scoreText(match) },
        after: {
          Trận: matchTitle(match, nameOf),
          "Kết quả": scoreText(after),
          ...(effects ? { "Ảnh hưởng": effects } : {}),
        },
      },
      message: after.winner
        ? `Đã lưu. ${nameOf(after[after.winner])} thắng ${scoreText(after)}.`
        : "Đã xóa kết quả.",
    };
  });
}

export async function createTiebreaks(
  tournamentId: string,
  groupId: string,
  _previous: ActionState,
  _form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: PLAYING }, ({ tournament }) => {
    const { competition } = tournament;
    const group = competition.groups.find((g) => g.id === groupId);
    if (!group) return failure("Không tìm thấy bảng này.");
    const next = addTiebreakMatches(competition, groupId, newId);
    const count = next.matches.length - competition.matches.length;
    if (count === 0) return failure("Bảng này không cần thêm trận.");
    return {
      competition: next,
      log: { action: "group.tiebreak", after: { Bảng: group.name, "Số trận đánh thêm": count } },
      message: `Đã tạo ${count} trận đánh thêm ở bảng ${group.name}.`,
    };
  });
}

export async function runTiebreakDraw(
  tournamentId: string,
  groupId: string,
  _previous: ActionState,
  _form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: PLAYING }, ({ tournament, session }) => {
    const { competition } = tournament;
    const group = competition.groups.find((g) => g.id === groupId);
    if (!group) return failure("Không tìm thấy bảng này.");
    const seed = randomBytes(4).toString("hex");
    const drawn = drawTiebreak(competition, groupId, seed);
    if (!drawn) return failure("Bảng này không cần bốc thăm phân định.");
    const nameOf = namesOf(tournament);
    const order = drawn.output.map((ids) => ids.map(nameOf).join(", ")).join("; ");
    return {
      competition: drawn.state,
      ops: [
        {
          table: "draw_logs",
          insert: [
            {
              tournament_id: tournament.id,
              kind: "tiebreak_draw",
              seed,
              input: { group: group.name, sets: drawn.input },
              output: { order: drawn.output },
              created_by: session.userId,
            },
          ],
        },
      ],
      log: {
        action: "group.tiebreak_draw",
        after: { Bảng: group.name, "Mã bốc thăm": seed, "Thứ tự": order },
      },
      message: `Thứ tự bốc thăm: ${order}.`,
    };
  });
}

export async function createKnockoutStage(
  tournamentId: string,
  _previous: ActionState,
  _form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: PLAYING }, ({ tournament }) => {
    const { competition } = tournament;
    if (hasKnockout(competition)) return failure("Vòng loại trực tiếp đã được tạo.");
    if (!groupsComplete(competition)) return failure("Còn bảng chưa phân định xong.");
    return {
      competition: createKnockout(competition, newId),
      log: { action: "knockout.create", after: {} },
      message: "Đã tạo vòng loại trực tiếp.",
    };
  });
}

export async function chooseThirdPlace(
  tournamentId: string,
  playMatch: boolean,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: PLAYING }, ({ tournament }) => {
    const { competition } = tournament;
    if (!semifinalsDone(competition)) return failure("Cần có kết quả hai trận bán kết trước.");
    const existing = thirdPlaceMatch(competition);
    if (!playMatch && existing?.winner && form.get("confirmed") !== "1") {
      return failure(`Trận tranh hạng 3 đã có kết quả ${scoreText(existing)} và sẽ bị xóa.`, {
        confirm: true,
      });
    }
    const text = playMatch ? "Đánh trận tranh hạng 3" : "Đồng hạng 3";
    return {
      competition: setThirdPlaceMatch(competition, playMatch, newId),
      log: { action: "knockout.third_place", after: { "Hạng 3": text } },
      message: playMatch ? "Đã tạo trận tranh hạng 3." : "Hai người thua bán kết đồng hạng 3.",
    };
  });
}
