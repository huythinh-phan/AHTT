import { notFound } from "next/navigation";
import { Suspense } from "react";

import { HandicapTable, MatchLengths } from "@/components/public/Rules";
import { formatDateTime } from "@/lib/datetime";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = PageProps<"/giai/[slug]">;

export default function TournamentPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Đang tải thông tin giải…</p>}>
      <Overview params={params} />
    </Suspense>
  );
}

const headingClass = "mb-3 font-score text-3xl font-bold text-table";
const money = new Intl.NumberFormat("vi-VN");

async function Overview({ params }: Pick<Props, "params">) {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) notFound();
  const { rules } = tournament;
  const facts = [
    ["Khai mạc", formatDateTime(tournament.startsAt)],
    ["Địa điểm", tournament.venue],
    ["Số VĐV", tournament.players.length || null],
    [
      "Lệ phí",
      tournament.registrationFee > 0
        ? `${money.format(tournament.registrationFee)} đồng`
        : "Miễn phí",
    ],
  ] as const;
  return (
    <div className="flex flex-col gap-12">
      <section className="grid gap-8 md:grid-cols-2">
        <div>
          <h1 className={headingClass}>Thông tin giải</h1>
          <dl>
            {facts
              .filter(([, value]) => value !== null)
              .map(([label, value]) => (
                <div key={label} className="flex gap-4 border-t border-net py-2">
                  <dt className="w-28 shrink-0">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
          </dl>
        </div>
        {tournament.description && (
          <div>
            <h2 className={headingClass}>Từ ban tổ chức</h2>
            <p className="max-w-prose whitespace-pre-line">{tournament.description}</p>
          </div>
        )}
      </section>
      <section>
        <h2 className={headingClass}>Số set mỗi trận</h2>
        <MatchLengths rules={rules} />
      </section>
      <section>
        <h2 className={headingClass}>Chấp điểm</h2>
        <HandicapTable rules={rules} />
      </section>
    </div>
  );
}
