import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AddOne, ImportCsv } from "@/components/admin/AddPlayers";
import { RegistrationRow } from "@/components/admin/RegistrationRow";
import {
  addRegistrations,
  setFeePaid,
  setRank,
  setWithdrawn,
  updateRegistration,
} from "@/server/admin/registration-actions";
import { listKnownPlayers, listRegistrations } from "@/server/admin/registrations";
import { getTournament } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/dang-ky">;

export default function RegistrationsPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải danh sách VĐV…</p>}>
      <Registrations params={params} />
    </Suspense>
  );
}

const headingClass = "mb-4 text-xl font-extrabold text-table";

async function Registrations({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getTournament(id);
  if (!tournament) notFound();
  const [rows, known] = await Promise.all([listRegistrations(id), listKnownPlayers()]);

  const listOpen = tournament.status === "registration" || tournament.status === "locked";
  const active = rows.filter((r) => !r.withdrawn);
  const count = (rank: string) => active.filter((r) => r.rank === rank).length;
  const unranked = active.filter((r) => !r.rank).length;
  const adding = {
    action: addRegistrations.bind(null, id),
    known,
    registeredIds: rows.map((r) => r.playerId),
  };

  return (
    <div className="flex flex-col gap-12">
      <section>
        <h1 className="mb-2 text-3xl font-extrabold text-table">VĐV</h1>
        {tournament.status === "draft" && (
          <p>Chuyển giải sang “Nhận đăng ký” ở trang Tổng quan rồi mới thêm được VĐV.</p>
        )}
        {rows.length === 0 && listOpen && (
          <p>Chưa có VĐV. Nhập từ file Google Form hoặc thêm từng người để bắt đầu.</p>
        )}
        {rows.length > 0 && (
          <>
            <p>
              {active.length} người tham gia: {count("A")} hạng A, {count("B")} hạng B, {count("C")}{" "}
              hạng C. {active.filter((r) => r.feePaid).length} người đã đóng phí.
            </p>
            {unranked > 0 && (
              <p className="font-semibold text-rubber">Còn {unranked} người chưa có hạng.</p>
            )}
            {!listOpen && (
              <p className="max-w-prose">
                Giải đã bốc thăm nên hạng và danh sách không đổi được nữa. Vẫn sửa được tên và lệ
                phí.
              </p>
            )}
            <ul className="mt-5">
              {rows.map((row) => (
                <RegistrationRow
                  key={row.id}
                  row={row}
                  listOpen={listOpen}
                  onRank={setRank.bind(null, id, row.id)}
                  onFee={setFeePaid.bind(null, id, row.id)}
                  onWithdrawn={setWithdrawn.bind(null, id, row.id)}
                  onUpdate={updateRegistration.bind(null, id, row.id)}
                />
              ))}
            </ul>
          </>
        )}
      </section>
      {listOpen && (
        <>
          <section>
            <h2 className={headingClass}>Nhập từ file Google Form</h2>
            <ImportCsv {...adding} />
          </section>
          <section>
            <h2 className={headingClass}>Thêm từng người</h2>
            <AddOne {...adding} />
          </section>
        </>
      )}
    </div>
  );
}
