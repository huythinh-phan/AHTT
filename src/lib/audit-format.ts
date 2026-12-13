import { TOURNAMENT_STATUSES } from "@/domain/lifecycle";

import { STAGE_LABEL, STATUS_LABEL } from "./copy";
import { formatDateTime } from "./datetime";

/** Turns before/after JSON from audit_log into readable lines. */

export type AuditChange = { label: string; before: string | null; after: string | null };

const FIELD_LABEL: Record<string, string> = {
  name: "Tên giải",
  edition: "Lần thứ",
  starts_at: "Bắt đầu",
  venue: "Địa điểm",
  description: "Mô tả",
  registration_fee: "Lệ phí",
  status: "Trạng thái",
  results_public: "Hiện kết quả với khách",
  completed_at: "Tổng kết lúc",
  "config.groupCount": "Số bảng",
  "config.drawMode": "Cách bốc thăm",
  "config.setPoints": "Điểm thắng một set",
  "config.deuceMargin": "Cách biệt tối thiểu",
  "config.advancePerGroup": "Số người đi tiếp mỗi bảng",
  "config.purgePhoneDays": "Số ngày giữ số điện thoại",
  "config.handicap.A>B": "Chấp điểm A gặp B",
  "config.handicap.A>C": "Chấp điểm A gặp C",
  "config.handicap.B>C": "Chấp điểm B gặp C",
  ...Object.fromEntries(
    Object.entries(STAGE_LABEL).map(([stage, label]) => [
      `config.bestOf.${stage}`,
      `Số set ${label.toLowerCase()}`,
    ]),
  ),
};

/** Columns that mean nothing to an admin. */
const HIDDEN = new Set(["id", "slug", "created_at"]);

function labelOf(path: string): string {
  return (
    FIELD_LABEL[path] ??
    path
      .replace(/^config\.elo\.points\./, "Điểm Elo cho ")
      .replace(/^config\.elo\.initial\./, "Elo khởi điểm hạng ")
  );
}

function flatten(value: unknown, path = "", out = new Map<string, unknown>()) {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, path ? `${path}.${key}` : key, out);
    }
  } else if (path) {
    out.set(path, value);
  }
  return out;
}

function show(path: string, value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (path === "status") {
    const status = TOURNAMENT_STATUSES.find((s) => s === value);
    if (status) return STATUS_LABEL[status];
  }
  if (path.endsWith("_at") && typeof value === "string") return formatDateTime(value);
  if (path === "config.drawMode") return value === "random" ? "Ngẫu nhiên" : "Rải đều hạng";
  if (typeof value === "boolean") return value ? "Có" : "Không";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

export function describeChanges(before: unknown, after: unknown): AuditChange[] {
  const oldValues = flatten(before);
  const newValues = flatten(after);
  return [...new Set([...oldValues.keys(), ...newValues.keys()])].flatMap((path) => {
    if (HIDDEN.has(path)) return [];
    const change = {
      label: labelOf(path),
      before: show(path, oldValues.get(path)),
      after: show(path, newValues.get(path)),
    };
    return change.before === change.after ? [] : [change];
  });
}
