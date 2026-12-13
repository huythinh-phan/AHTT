import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PlacementsTable } from "@/components/tournament/PlacementsTable";
import { buttonClass } from "@/components/ui/button";
import { finalPlacements, isDecided } from "@/domain/tournament";
import { adminTournamentPath } from "@/lib/routes";
import { buildView } from "@/lib/views";
import { getCompetition } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/tong-ket">;

export default function SummaryPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải bảng tổng kết…</p>}>
      <Summary params={params} />
    </Suspense>
  );
}

async function Summary({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getCompetition(id);
  if (!tournament) notFound();
  const { status, competition, entrants } = tournament;
  const completed = status === "completed";
  const decided = isDecided(competition);
  const placements = completed
    ? tournament.placements
    : decided
      ? finalPlacements(competition)
      : [];

  return (
    <div className="flex flex-col items-start gap-6">
      <h1 className="text-3xl font-extrabold text-table">Tổng kết</h1>
      {!decided && !completed && <p>Bảng tổng kết có sau khi nhập xong trận chung kết.</p>}
      {decided && !completed && (
        <>
          <p className="max-w-prose">
            Đây là bản xem trước. Kiểm tra xong, bấm “Tổng kết giải” ở trang Tổng quan để công bố.
          </p>
          <Link href={adminTournamentPath(id)} className={buttonClass.primary}>
            Mở trang Tổng quan
          </Link>
        </>
      )}
      {completed && <p>Giải đã tổng kết. Sửa kết quả trận thì bảng này tự tính lại.</p>}
      {placements.length > 0 && (
        <PlacementsTable
          placements={buildView(competition, entrants, placements, true).placements}
        />
      )}
    </div>
  );
}
