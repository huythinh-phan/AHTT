"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import {
  canEditConfig,
  forwardBlockers,
  nextStatus,
  previousStatus,
  TOURNAMENT_STATUSES,
  type TournamentStatus,
} from "@/domain/lifecycle";
import type { ActionState } from "@/lib/action-state";
import { BLOCKER_MESSAGE, STATUS_LABEL, tournamentTitle } from "@/lib/copy";
import { ADMIN_HOME, adminTournamentPath } from "@/lib/routes";
import { slugify, uniqueSlug } from "@/lib/slug";
import { formValues, parseTournamentConfig, parseTournamentInfo } from "@/lib/tournament-form";

import { requireAdmin, requireSuperAdmin } from "../auth";
import { getServiceClient } from "../db";
import type { Json } from "../db-types";
import { getLifecycleFacts, getTournament } from "./tournaments";

const FIX_FIELDS = "Chưa lưu. Sửa các ô được đánh dấu rồi lưu lại.";
const NOT_FOUND: ActionState = { status: "error", message: "Không tìm thấy giải này." };
const STALE: ActionState = {
  status: "error",
  message: "Trạng thái giải vừa thay đổi ở nơi khác. Tải lại trang rồi thử lại.",
};

const idSchema = z.uuid();
const statusSchema = z.enum(TOURNAMENT_STATUSES);

function refreshTournament(id: string) {
  updateTag(`tournament:${id}`);
  updateTag("tournaments");
}

type Patch = { [key: string]: Json };

/** Writes through the audited SQL function. Returns an error state when the page was stale. */
async function writeTournament(
  id: string,
  expected: TournamentStatus,
  patch: Patch,
  actor: string,
  action: string,
  reason?: string,
): Promise<ActionState | null> {
  const { error } = await getServiceClient().rpc("update_tournament", {
    p_id: id,
    p_expected_status: expected,
    p_patch: patch,
    p_actor: actor,
    p_action: action,
    p_reason: reason,
  });
  if (error?.message.includes("TOURNAMENT_STATUS_CHANGED")) return STALE;
  if (error?.message.includes("TOURNAMENT_NOT_FOUND")) return NOT_FOUND;
  if (error) throw new Error(`Không lưu được giải: ${error.message}`);
  refreshTournament(id);
  return null;
}

export async function createTournament(
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  // docs/02 §2: only the super admin creates or deletes tournaments.
  const session = await requireSuperAdmin();
  const values = formValues(form);
  const info = parseTournamentInfo(values);
  if (!info.ok) return { status: "error", message: FIX_FIELDS, errors: info.errors, values };

  const db = getServiceClient();
  const title = [info.value.name, info.value.edition].filter((part) => part !== null).join(" ");
  const base = slugify(title) || "giai";
  const { data: existing, error: slugError } = await db
    .from("tournaments")
    .select("slug")
    .like("slug", `${base}%`);
  if (slugError) throw new Error(`Không tạo được giải: ${slugError.message}`);

  const { data: id, error } = await db.rpc("create_tournament", {
    p_data: {
      ...info.value,
      slug: uniqueSlug(
        base,
        existing.map((t) => t.slug),
      ),
      config: DEFAULT_CONFIG,
    },
    p_actor: session.userId,
  });
  if (error?.code === "23505") {
    return { status: "error", message: "Vừa có giải trùng tên được tạo. Bấm lại.", values };
  }
  if (error) throw new Error(`Không tạo được giải: ${error.message}`);
  refreshTournament(id);
  // Replace, so Back does not return to the filled-in "create" form.
  redirect(adminTournamentPath(id), "replace");
}

export async function updateTournamentInfo(
  id: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = await requireAdmin();
  const tournament = await getTournament(idSchema.parse(id));
  if (!tournament) return NOT_FOUND;
  const values = formValues(form);
  const info = parseTournamentInfo(values);
  if (!info.ok) return { status: "error", message: FIX_FIELDS, errors: info.errors, values };

  const failure = await writeTournament(
    id,
    tournament.status,
    info.value,
    session.userId,
    "tournament.update",
  );
  return failure
    ? { ...failure, values }
    : { status: "success", message: "Đã lưu thông tin giải." };
}

export async function updateTournamentConfig(
  id: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = await requireAdmin();
  const tournament = await getTournament(idSchema.parse(id));
  if (!tournament) return NOT_FOUND;
  const values = formValues(form);
  if (!canEditConfig(tournament.status)) {
    return {
      status: "error",
      message: "Giải đã bốc thăm nên không sửa được cấu hình luật.",
      values,
    };
  }
  const config = parseTournamentConfig(values, tournament.config ?? DEFAULT_CONFIG);
  if (!config.ok) return { status: "error", message: FIX_FIELDS, errors: config.errors, values };

  const failure = await writeTournament(
    id,
    tournament.status,
    { config: config.value },
    session.userId,
    "tournament.config",
  );
  return failure ? { ...failure, values } : { status: "success", message: "Đã lưu cấu hình luật." };
}

/** Moves one step along the lifecycle. The form carries the status the admin was looking at. */
export async function changeTournamentStatus(
  id: string,
  direction: "forward" | "back",
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = direction === "back" ? await requireSuperAdmin() : await requireAdmin();
  const tournament = await getTournament(idSchema.parse(id));
  if (!tournament) return NOT_FOUND;
  const seen = statusSchema.safeParse(form.get("from"));
  if (!seen.success || seen.data !== tournament.status) return STALE;

  const target = direction === "back" ? previousStatus(seen.data) : nextStatus(seen.data);
  if (!target) return STALE;

  const patch: Patch = { status: target };
  let reason: string | undefined;
  if (direction === "forward") {
    const blockers = forwardBlockers(seen.data, await getLifecycleFacts(tournament));
    if (blockers.length > 0) {
      return { status: "error", message: blockers.map((b) => BLOCKER_MESSAGE[b]).join(" ") };
    }
    if (target === "completed") {
      patch.completed_at = new Date().toISOString();
      patch.results_public = true; // A-10, A-16
    }
  } else {
    const typed = z.string().trim().min(1).max(500).safeParse(form.get("reason"));
    if (!typed.success) {
      return { status: "error", errors: { reason: "Nhập lý do để ghi vào nhật ký." } };
    }
    reason = typed.data;
    if (seen.data === "completed") {
      patch.completed_at = null;
      patch.results_public = false; // hidden by default while ongoing (A-10)
    }
  }

  const failure = await writeTournament(
    id,
    seen.data,
    patch,
    session.userId,
    "tournament.status",
    reason,
  );
  return (
    failure ?? {
      status: "success",
      message: `Đã chuyển sang “${STATUS_LABEL[target]}”.`,
    }
  );
}

export async function setResultsPublic(
  id: string,
  visible: boolean,
  _previous: ActionState,
  _form: FormData,
): Promise<ActionState> {
  const session = await requireAdmin();
  const tournament = await getTournament(idSchema.parse(id));
  if (!tournament) return NOT_FOUND;
  const failure = await writeTournament(
    id,
    tournament.status,
    { results_public: z.boolean().parse(visible) },
    session.userId,
    "tournament.results_public",
  );
  return (
    failure ?? {
      status: "success",
      message: visible ? "Khách đã xem được kết quả." : "Đã ẩn kết quả với khách.",
    }
  );
}

export async function deleteTournament(
  id: string,
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = await requireSuperAdmin();
  const tournament = await getTournament(idSchema.parse(id));
  if (!tournament) return NOT_FOUND;
  const typed = form.get("confirm");
  const expected = tournamentTitle(tournament);
  if (typeof typed !== "string" || typed.trim().normalize("NFC") !== expected) {
    return {
      status: "error",
      errors: { confirm: `Nhập đúng “${expected}” để xác nhận xóa.` },
    };
  }
  const { error } = await getServiceClient().rpc("delete_tournament", {
    p_id: id,
    p_actor: session.userId,
  });
  if (error) throw new Error(`Không xóa được giải: ${error.message}`);
  refreshTournament(id);
  redirect(ADMIN_HOME);
}
