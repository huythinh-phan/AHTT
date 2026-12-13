import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Schedule } from "@/components/public/Schedule";
import { STAGE_LABEL } from "@/lib/copy";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = PageProps<"/giai/[slug]/lich">;

export default function SchedulePage({ params }: Props) {
  return (
    <Suspense fallback={<p>Đang tải lịch…</p>}>
      <ScheduleContent params={params} />
    </Suspense>
  );
}

async function ScheduleContent({ params }: Pick<Props, "params">) {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) notFound();
  const { groups, knockout } = tournament.view;
  const stages = [...new Set(knockout.map((m) => m.stage))];
  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Lịch thi đấu</h1>
      {groups.length === 0 ? (
        <p>Giải chưa bốc thăm. Lịch sẽ có ở đây sau khi bốc thăm.</p>
      ) : (
        <Schedule
          players={tournament.players.map((p) => p.name)}
          sections={[
            ...groups.map((g) => ({
              title: `Bảng ${g.name}`,
              note: g.tableNo ? `Bàn ${g.tableNo}, đánh lần lượt từ trên xuống` : null,
              matches: g.matches,
            })),
            ...stages.map((stage) => ({
              title: STAGE_LABEL[stage],
              note: null,
              matches: knockout.filter((m) => m.stage === stage),
            })),
          ]}
        />
      )}
    </div>
  );
}
