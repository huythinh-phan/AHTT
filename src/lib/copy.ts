import type { LifecycleBlocker, TournamentStatus } from "@/domain/lifecycle";
import type { MatchStage } from "@/domain/types";

/** Vietnamese wording shared across pages (docs/07 §4). */

export const STATUS_LABEL: Record<TournamentStatus, string> = {
  draft: "Đang soạn",
  registration: "Nhận đăng ký",
  locked: "Đã chốt danh sách",
  drawn: "Đã bốc thăm",
  ongoing: "Đang diễn ra",
  completed: "Đã tổng kết",
};

/** Button that moves a tournament INTO the status. */
export const ADVANCE_LABEL: Record<Exclude<TournamentStatus, "draft">, string> = {
  registration: "Mở đăng ký",
  locked: "Chốt danh sách",
  drawn: "Xác nhận đã bốc thăm",
  ongoing: "Bắt đầu giải",
  completed: "Tổng kết giải",
};

/** What the move means, shown beside the button. */
export const ADVANCE_EFFECT: Record<Exclude<TournamentStatus, "draft">, string> = {
  registration: "Khách sẽ thấy thông tin giải và danh sách VĐV.",
  locked: "Danh sách VĐV trở thành danh sách chính thức.",
  drawn: "Khách sẽ thấy bảng đấu và lịch. Cấu hình luật không sửa được nữa.",
  ongoing: "Khách sẽ thấy thông báo giải đang diễn ra.",
  completed: "Toàn bộ kết quả và bảng tổng kết sẽ hiện công khai.",
};

export const BLOCKER_MESSAGE: Record<LifecycleBlocker, string> = {
  NAME_MISSING: "Giải chưa có tên.",
  START_TIME_MISSING: "Giải chưa có ngày giờ bắt đầu.",
  CONFIG_INVALID: "Cấu hình luật chưa hợp lệ. Mở trang cấu hình và lưu lại.",
  NOT_ENOUGH_PLAYERS: "Cần ít nhất 4 VĐV trong danh sách.",
  PLAYERS_WITHOUT_RANK: "Còn VĐV chưa được xếp hạng A, B hoặc C.",
  GROUPS_NOT_LOCKED: "Chưa bốc thăm và khóa bảng.",
  GROUP_MATCHES_MISSING: "Chưa có trận vòng bảng.",
  FINAL_NOT_COMPLETED: "Trận chung kết chưa có kết quả.",
  THIRD_PLACE_PENDING: "Trận tranh hạng 3 chưa có kết quả.",
};

export const STAGE_LABEL: Record<MatchStage, string> = {
  group: "Vòng bảng",
  tiebreak: "Đánh thêm khi đồng hạng",
  quarterfinal: "Tứ kết",
  semifinal: "Bán kết",
  third_place: "Tranh hạng 3",
  final: "Chung kết",
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  "tournament.create": "Tạo giải",
  "tournament.update": "Sửa thông tin giải",
  "tournament.config": "Sửa cấu hình luật",
  "tournament.status": "Chuyển trạng thái",
  "tournament.results_public": "Đổi hiển thị kết quả",
  "tournament.delete": "Xóa giải",
  "registration.add": "Thêm VĐV",
  "registration.update": "Sửa thông tin VĐV",
  "registration.rank": "Xếp hạng VĐV",
  "registration.fee": "Ghi lệ phí",
  "registration.withdraw": "Đổi tình trạng tham gia",
  "draw.run": "Bốc thăm",
  "draw.swap": "Đổi chỗ hai VĐV",
  "draw.lock": "Khóa bảng",
  "group.table": "Đổi bàn",
  "match.order": "Đổi thứ tự trận",
  "match.result": "Nhập kết quả",
  "match.delete_result": "Xóa kết quả",
  "group.tiebreak": "Tạo trận đánh thêm",
  "group.tiebreak_draw": "Bốc thăm phân định",
  "knockout.create": "Tạo vòng loại trực tiếp",
  "knockout.third_place": "Chọn cách xếp hạng 3",
  "privacy.purge": "Xóa số điện thoại hết hạn",
};

export function tournamentTitle(t: { name: string; edition: number | null }): string {
  return t.edition === null ? t.name : `${t.name} lần ${t.edition}`;
}
