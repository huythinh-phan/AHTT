import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BracketList, BracketTree } from "@/components/tournament/Bracket";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = PageProps<"/giai/[slug]/so-do">;

export default function BracketPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Đang tải sơ đồ nhánh…</p>}>
      <Bracket params={params} />
    </Suspense>
  );
}

async function Bracket({ params }: Pick<Props, "params">) {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) notFound();
  const { knockout } = tournament.view;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Sơ đồ nhánh</h1>
      {knockout.length === 0 ? (
        <p>Giải chưa bốc thăm. Sơ đồ nhánh sẽ có ở đây sau khi bốc thăm.</p>
      ) : (
        <>
          <p className="lg:hidden">Vuốt ngang để xem các vòng sau.</p>
          <BracketTree matches={knockout} />
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-semibold text-table underline">
              Xem dạng danh sách
            </summary>
            <div className="pt-3">
              <BracketList matches={knockout} />
            </div>
          </details>
        </>
      )}
    </div>
  );
}
