import { STATUS_LABEL } from "@/lib/copy";
import type { TournamentStatus } from "@/domain/lifecycle";

/** Where the tournament stands. The ball-orange label appears only while it is being played. */
export function StatusNote({
  status,
  resultsPublic,
}: {
  status: TournamentStatus;
  resultsPublic: boolean;
}) {
  if (status !== "ongoing") return <p>{STATUS_LABEL[status]}</p>;
  return (
    <p className="inline-block bg-ball px-3 py-1.5 font-semibold text-ink">
      Giải đang diễn ra.{!resultsPublic && " Kết quả sẽ được cập nhật sau giải."}
    </p>
  );
}
