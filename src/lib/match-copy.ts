import { isKnockout, setsWon, type Consequences, type Match } from "@/domain/tournament";
import type { ResultError } from "@/domain/tournament";
import type { SetRules } from "@/domain/set-match";

import { STAGE_LABEL } from "./copy";

/** Vietnamese wording for matches and scores. */

export function resultErrorText(error: ResultError, rules: SetRules): string {
  switch (error.code) {
    case "SET_NOT_INTEGER":
      return "Nhập điểm là số nguyên từ 0.";
    case "SET_NOT_FINISHED":
      return `Set chưa xong: phải có người đạt ${rules.setPoints} điểm.`;
    case "SET_MARGIN_TOO_SMALL":
      return `Cần hơn đối thủ ${rules.deuceMargin} điểm mới thắng set.`;
    case "SET_MARGIN_TOO_LARGE":
      return `Quá ${rules.setPoints} điểm thì set dừng ngay khi hơn ${rules.deuceMargin} điểm.`;
    case "SET_BELOW_HANDICAP":
      return "Điểm thấp hơn điểm bắt đầu. Tỷ số phải gồm cả điểm chấp.";
    case "MATCH_EXTRA_SETS":
      return "Trận đã có người thắng trước set này. Để trống set thừa.";
    case "MATCH_INCOMPLETE":
      return "Chưa đủ số set thắng. Nhập tiếp set sau.";
    case "MATCH_NOT_READY":
      return "Trận này chưa có đủ hai VĐV.";
  }
}

/** "2–0 (11-9, 11-7)" or "2–0, xử thua". */
export function scoreText(match: Match): string | null {
  if (!match.winner) return null;
  const sets = setsWon(match);
  const total = `${sets.p1}–${sets.p2}`;
  if (match.resultType === "forfeit") return `${total}, xử thua`;
  return `${total} (${match.sets.map((s) => `${s.p1}-${s.p2}`).join(", ")})`;
}

export type NameOf = (id: string | null) => string | undefined;

export const matchTitle = (match: Match, nameOf: NameOf) =>
  `${nameOf(match.p1) ?? match.p1Source ?? "?"} – ${nameOf(match.p2) ?? match.p2Source ?? "?"}`;

export function consequencesText({ lostResults, lostDrawIn }: Consequences, nameOf: NameOf) {
  const parts = lostResults.map((m) => {
    const label = isKnockout(m) ? (m.slot ?? STAGE_LABEL[m.stage]) : STAGE_LABEL[m.stage];
    return `${label}: ${matchTitle(m, nameOf)}`;
  });
  return [
    parts.length > 0 && `Kết quả các trận sau sẽ bị xóa vì không còn đúng: ${parts.join("; ")}.`,
    lostDrawIn.length > 0 &&
      `Kết quả bốc thăm phân định ở bảng ${lostDrawIn.join(", ")} cũng bị xóa.`,
  ]
    .filter(Boolean)
    .join(" ");
}
