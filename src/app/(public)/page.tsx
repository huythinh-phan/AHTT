import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { StatusNote } from "@/components/public/StatusNote";
import { Tabletop } from "@/components/public/Tabletop";
import { buttonClass } from "@/components/ui/button";
import { pickCurrent } from "@/lib/current-tournament";
import { formatDateTime } from "@/lib/datetime";
import { publicTournamentPath } from "@/lib/routes";
import { getPublicTournament, listPublicTournaments } from "@/server/public/tournaments";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-96 bg-table" />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  // Read at request time, so building the site never needs the database.
  await connection();
  const all = await listPublicTournaments();
  const card = pickCurrent(all);
  const current = card && (await getPublicTournament(card.slug));
  if (!card || !current) {
    return (
      <Tabletop
        near={<h1 className="font-score text-6xl font-bold">Bóng bàn AH</h1>}
        far={
          <div className="flex flex-col items-start gap-4">
            <p>Chưa có giải nào được công bố. Trong lúc chờ, xem luật và mức chấp điểm.</p>
            <Link href="/luat" className={buttonClass.primary}>
              Xem luật
            </Link>
          </div>
        }
      />
    );
  }

  const base = publicTournamentPath(card.slug);
  const { groups } = current.view;
  const main = card.podium.length
    ? { path: "/tong-ket", label: "Xem bảng tổng kết" }
    : groups.length
      ? { path: "/lich", label: "Tìm trận của bạn" }
      : { path: "/vdv", label: "Xem danh sách VĐV" };
  const others = all.filter((t) => t.slug !== card.slug).slice(0, 5);

  return (
    <div className="flex flex-col gap-14">
      <Tabletop
        near={
          <div className="flex min-h-48 flex-col justify-between gap-8 lg:min-h-80">
            <h1 className="font-score text-5xl leading-none font-bold text-balance sm:text-7xl">
              {current.title}
            </h1>
            <StatusNote status={current.status} resultsPublic={current.resultsPublic} />
          </div>
        }
        far={
          <div className="flex h-full flex-col items-start justify-between gap-6">
            {card.podium.length > 0 ? (
              <dl className="grid w-full gap-3">
                {card.podium.map((p, i) => (
                  <div key={i}>
                    <dt>{p.label}</dt>
                    <dd
                      className={`font-score font-bold ${i === 0 ? "text-5xl text-balance" : "text-3xl"}`}
                    >
                      {p.name}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <dl className="grid gap-3">
                <div>
                  <dt>Khai mạc</dt>
                  <dd className="font-score text-4xl font-bold">
                    {formatDateTime(current.startsAt)}
                  </dd>
                </div>
                {current.venue && (
                  <div>
                    <dt>Địa điểm</dt>
                    <dd className="font-score text-3xl font-bold">{current.venue}</dd>
                  </div>
                )}
              </dl>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href={base + main.path} className={buttonClass.primary}>
                {main.label}
              </Link>
              <Link
                href={base}
                className="inline-flex min-h-11 items-center font-semibold underline"
              >
                Thông tin giải
              </Link>
            </div>
          </div>
        }
      />

      {groups.length > 0 && (
        <section>
          <h2 className="mb-4 font-score text-3xl font-bold text-table">Bảng đấu</h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {groups.map((g) => (
              <li key={g.id}>
                <Link
                  href={`${base}/bang#bang-${g.name.toLowerCase()}`}
                  className="block h-full border-2 border-table bg-line p-3 hover:bg-court"
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2 font-score text-table">
                    <span className="text-2xl font-bold">Bảng {g.name}</span>
                    {g.tableNo && <span className="text-lg">Bàn {g.tableNo}</span>}
                  </span>
                  <span className="mt-1 block text-sm">
                    {g.rows.map((r) => r.person.name).join(", ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section>
          <h2 className="mb-2 font-score text-3xl font-bold text-table">Giải khác</h2>
          <ul>
            {others.map((t) => (
              <li key={t.slug} className="border-t border-net">
                <Link
                  href={publicTournamentPath(t.slug)}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-x-6 py-2 hover:underline"
                >
                  <span className="font-semibold">{t.title}</span>
                  {t.podium[0] && <span>Vô địch: {t.podium[0].name}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
