import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RankMark } from "@/components/tournament/RankMark";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = PageProps<"/giai/[slug]/vdv">;

export default function PlayersPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Đang tải danh sách VĐV…</p>}>
      <Players params={params} />
    </Suspense>
  );
}

const SECTIONS = [
  ["A", "Hạng A"],
  ["B", "Hạng B"],
  ["C", "Hạng C"],
  [null, "Chưa xếp hạng"],
] as const;

async function Players({ params }: Pick<Props, "params">) {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) notFound();
  const { players } = tournament;
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-score text-3xl font-bold text-table">
        {players.length > 0 ? `${players.length} VĐV` : "Chưa có VĐV nào đăng ký"}
      </h1>
      <div className="grid items-start gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map(([rank, title]) => {
          const members = players.filter((p) => p.rank === rank);
          if (members.length === 0) return null;
          return (
            <section key={title}>
              <h2 className="mb-2 flex items-center gap-2 text-xl font-extrabold">
                <span aria-hidden>
                  <RankMark rank={rank} />
                </span>
                {title}
              </h2>
              <ul>
                {members.map((p, i) => (
                  <li key={i} className="border-t border-net py-2">
                    {p.name}
                    {p.nickname && <span className="text-ink-soft"> ({p.nickname})</span>}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
