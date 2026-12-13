import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { StatusNote } from "@/components/public/StatusNote";
import { formatDateTime } from "@/lib/datetime";
import { publicTournamentPath } from "@/lib/routes";
import { listPublicTournaments } from "@/server/public/tournaments";

export const metadata: Metadata = { title: "Các giải – Bóng bàn AH" };

export default function TournamentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-score text-5xl font-bold text-table">Các giải</h1>
      <Suspense fallback={<p>Đang tải danh sách giải…</p>}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  await connection();
  const all = await listPublicTournaments();
  if (all.length === 0) return <p>Chưa có giải nào được công bố.</p>;
  return (
    <ul>
      {all.map((t) => (
        <li
          key={t.slug}
          className="grid gap-x-8 gap-y-3 border-t-2 border-table py-5 md:grid-cols-2"
        >
          <div className="flex flex-col items-start gap-1">
            <h2 className="font-score text-3xl font-bold">
              <Link href={publicTournamentPath(t.slug)} className="text-table hover:underline">
                {t.title}
              </Link>
            </h2>
            <p>
              {formatDateTime(t.startsAt)}
              {t.venue && `, ${t.venue}`}
            </p>
            <StatusNote status={t.status} resultsPublic />
          </div>
          {t.podium.length > 0 && (
            <dl>
              {t.podium.map((p, i) => (
                <div key={i} className="flex gap-4">
                  <dt className="w-32 shrink-0">{p.label}</dt>
                  <dd className="font-semibold">{p.name}</dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}
