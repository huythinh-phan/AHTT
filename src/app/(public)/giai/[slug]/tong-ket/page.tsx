import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PlacementsTable } from "@/components/tournament/PlacementsTable";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = PageProps<"/giai/[slug]/tong-ket">;

export default function SummaryPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Đang tải bảng tổng kết…</p>}>
      <Summary params={params} />
    </Suspense>
  );
}

async function Summary({ params }: Pick<Props, "params">) {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) notFound();
  const { placements } = tournament.view;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-score text-3xl font-bold text-table">Bảng tổng kết</h1>
      {placements.length === 0 ? (
        <p>Bảng tổng kết sẽ có ở đây khi giải kết thúc và kết quả được công bố.</p>
      ) : (
        <PlacementsTable placements={placements} />
      )}
    </div>
  );
}
