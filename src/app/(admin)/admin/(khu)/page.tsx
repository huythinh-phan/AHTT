import Link from "next/link";
import { Suspense } from "react";

import { buttonClass } from "@/components/ui/button";
import { STATUS_LABEL, tournamentTitle } from "@/lib/copy";
import { formatDateTime } from "@/lib/datetime";
import { adminTournamentPath } from "@/lib/routes";
import { listTournaments } from "@/server/admin/tournaments";
import { requireAdmin } from "@/server/auth";

export default function AdminHome() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold text-table">Các giải</h1>
      <Suspense fallback={<p className="text-ink-soft">Đang tải danh sách giải…</p>}>
        <TournamentList />
      </Suspense>
    </>
  );
}

async function TournamentList() {
  const { role } = await requireAdmin();
  const tournaments = await listTournaments();
  const canCreate = role === "super_admin";
  return (
    <div className="flex flex-col items-start gap-6">
      {tournaments.length === 0 ? (
        <p>
          {canCreate
            ? "Chưa có giải nào. Tạo giải đầu tiên để bắt đầu."
            : "Chưa có giải nào. Quản trị viên cao nhất sẽ tạo giải."}
        </p>
      ) : (
        <ul className="w-full divide-y divide-net border-y border-net bg-line">
          {tournaments.map((t) => (
            <li key={t.id}>
              <Link
                href={adminTournamentPath(t.id)}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-4 hover:bg-court"
              >
                <span className="text-lg font-semibold text-table">{tournamentTitle(t)}</span>
                <span className="flex flex-wrap gap-x-6 text-ink-soft">
                  <span className="tabular-nums">{formatDateTime(t.startsAt)}</span>
                  <span className="font-semibold text-ink">{STATUS_LABEL[t.status]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {canCreate && (
        <Link href="/admin/giai/moi" className={buttonClass.primary}>
          Tạo giải
        </Link>
      )}
    </div>
  );
}
