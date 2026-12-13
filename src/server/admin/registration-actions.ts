"use server";

import { z } from "zod";

import { cleanText, normalizePhone } from "@/domain/import";
import type { TournamentStatus } from "@/domain/lifecycle";
import { toDisplayName } from "@/domain/names";
import type { ActionState } from "@/lib/action-state";
import { formValues } from "@/lib/tournament-form";

import { changeTournament, failure, newId } from "./apply";
import type { Op } from "./diff";
import { listKnownPlayers, listRegistrations } from "./registrations";

const LIST_OPEN: TournamentStatus[] = ["registration", "locked"];
const ANY_TIME: TournamentStatus[] = ["registration", "locked", "drawn", "ongoing", "completed"];

const name = z.string().transform(cleanText).pipe(z.string().min(1).max(100));
const importSchema = z
  .array(
    z.object({
      fullName: name,
      phone: z.string().nullable(),
      cluster: z.string().max(100).nullable(),
      /** Existing player to link, or null to create one. */
      playerId: z.uuid().nullable(),
    }),
  )
  .min(1)
  .max(64);

/** Adds reviewed rows (from a CSV or typed by hand) to the tournament (FR-R1, FR-R2). */
export async function addRegistrations(
  tournamentId: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: LIST_OPEN }, async ({ tournament }) => {
    const raw = form.get("rows");
    let json: unknown;
    try {
      json = JSON.parse(typeof raw === "string" ? raw : "");
    } catch {
      return failure("Danh sách gửi lên không đọc được. Chọn lại file rồi thử lại.");
    }
    const rows = importSchema.safeParse(json);
    if (!rows.success) {
      return failure("Có dòng thiếu tên hoặc sai dữ liệu. Mỗi lần thêm tối đa 64 VĐV.");
    }

    const known = new Map((await listKnownPlayers()).map((p) => [p.id, p]));
    const seen = new Set(tournament.entrants.map((e) => e.playerId));
    const players: Record<string, unknown>[] = [];
    const registrations: Record<string, unknown>[] = [];
    const contacts: Record<string, unknown>[] = [];
    const names: string[] = [];
    for (const row of rows.data) {
      const existing = row.playerId ? known.get(row.playerId) : undefined;
      if (row.playerId && !existing) return failure("VĐV cũ được chọn không còn trong danh bạ.");
      const playerId = existing?.id ?? newId();
      if (seen.has(playerId)) {
        return failure(`${toDisplayName(row.fullName)} đã có trong danh sách của giải này.`);
      }
      seen.add(playerId);
      if (!existing) {
        players.push({
          id: playerId,
          full_name: row.fullName,
          display_name: toDisplayName(row.fullName),
        });
      }
      const registrationId = newId();
      registrations.push({
        id: registrationId,
        tournament_id: tournament.id,
        player_id: playerId,
        rank_at_entry: existing?.rank ?? null,
      });
      contacts.push({
        registration_id: registrationId,
        phone: row.phone ? normalizePhone(row.phone) : null,
        cluster: row.cluster ? cleanText(row.cluster) || null : null,
      });
      names.push(toDisplayName(row.fullName));
    }
    const ops: Op[] = [
      ...(players.length > 0 ? [{ table: "players", insert: players }] : []),
      { table: "registrations", insert: registrations },
      { table: "registration_private", insert: contacts },
    ];
    return {
      ops,
      log: { action: "registration.add", after: { VĐV: names.join(", ") } },
      message: `Đã thêm ${names.length} VĐV.`,
    };
  });
}

export async function updateRegistration(
  tournamentId: string,
  registrationId: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: ANY_TIME }, async ({ tournament }) => {
    const current = (await listRegistrations(tournament.id)).find((r) => r.id === registrationId);
    if (!current) return failure("Không tìm thấy VĐV này trong giải.");
    const values = formValues(form);
    const errors: Record<string, string> = {};
    const fullName = name.safeParse(values.full_name ?? "");
    const displayName = name.safeParse(values.display_name ?? "");
    if (!fullName.success) errors.full_name = "Nhập họ tên, tối đa 100 ký tự.";
    if (!displayName.success) errors.display_name = "Nhập tên hiển thị, tối đa 100 ký tự.";
    const nickname = cleanText(values.nickname ?? "") || null;
    if (nickname && nickname.length > 40) errors.nickname = "Biệt danh tối đa 40 ký tự.";
    const rawPhone = values.phone?.trim() ?? "";
    const phone = normalizePhone(rawPhone);
    if (rawPhone && !phone) errors.phone = "Số điện thoại gồm 10 số, ví dụ 0900000000.";
    const cluster = cleanText(values.cluster ?? "").slice(0, 100) || null;
    if (!fullName.success || !displayName.success || Object.keys(errors).length > 0) {
      return failure("Chưa lưu. Sửa các ô được đánh dấu.", { errors, values });
    }
    return {
      ops: [
        {
          table: "players",
          update: { full_name: fullName.data, display_name: displayName.data, nickname },
          where: { id: current.playerId },
        },
        {
          table: "registration_private",
          update: { phone, cluster },
          where: { registration_id: current.id },
        },
      ],
      log: {
        action: "registration.update",
        before: { "Tên hiển thị": current.displayName, "Biệt danh": current.nickname },
        after: {
          VĐV: displayName.data,
          "Tên hiển thị": displayName.data,
          "Biệt danh": nickname,
          ...(phone !== current.phone || cluster !== current.cluster
            ? { "Thông tin liên hệ": "Đã sửa" }
            : {}),
        },
      },
      message: `Đã lưu ${displayName.data}.`,
    };
  });
}

/** Sets the rank for this tournament and as the player's current rank, with history (FR-R3). */
export async function setRank(
  tournamentId: string,
  registrationId: string,
  rank: string,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: LIST_OPEN }, ({ tournament, session }) => {
    const entrant = tournament.entrants.find((e) => e.id === registrationId);
    const next = z.enum(["A", "B", "C"]).safeParse(rank);
    if (!entrant || !next.success) return failure("Chọn hạng A, B hoặc C.");
    return {
      ops: [
        {
          table: "registrations",
          update: { rank_at_entry: next.data },
          where: { id: entrant.id },
        },
        { table: "players", update: { rank: next.data }, where: { id: entrant.playerId } },
        {
          table: "player_rank_history",
          insert: [
            {
              player_id: entrant.playerId,
              rank: next.data,
              changed_by: session.userId,
            },
          ],
        },
      ],
      log: {
        action: "registration.rank",
        before: { Hạng: entrant.rank },
        after: { VĐV: entrant.displayName, Hạng: next.data },
      },
      message: `${entrant.displayName}: hạng ${next.data}.`,
    };
  });
}

export async function setFeePaid(
  tournamentId: string,
  registrationId: string,
  paid: boolean,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: ANY_TIME }, ({ tournament }) => {
    const entrant = tournament.entrants.find((e) => e.id === registrationId);
    if (!entrant) return failure("Không tìm thấy VĐV này trong giải.");
    return {
      ops: [
        {
          table: "registrations",
          update: { fee_paid: z.boolean().parse(paid) },
          where: { id: entrant.id },
        },
      ],
      log: {
        action: "registration.fee",
        after: { VĐV: entrant.displayName, "Đã đóng lệ phí": paid },
      },
      message: `${entrant.displayName}: ${paid ? "đã" : "chưa"} đóng lệ phí.`,
    };
  });
}

export async function setWithdrawn(
  tournamentId: string,
  registrationId: string,
  withdrawn: boolean,
): Promise<ActionState> {
  return changeTournament(tournamentId, { during: LIST_OPEN }, ({ tournament }) => {
    const entrant = tournament.entrants.find((e) => e.id === registrationId);
    if (!entrant) return failure("Không tìm thấy VĐV này trong giải.");
    return {
      ops: [
        {
          table: "registrations",
          update: { status: z.boolean().parse(withdrawn) ? "withdrawn" : "registered" },
          where: { id: entrant.id },
        },
      ],
      log: {
        action: "registration.withdraw",
        after: { VĐV: entrant.displayName, "Rút lui": withdrawn },
      },
      message: withdrawn
        ? `${entrant.displayName} đã rút lui.`
        : `${entrant.displayName} đã trở lại danh sách.`,
    };
  });
}
