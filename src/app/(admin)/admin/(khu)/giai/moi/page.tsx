import { Suspense } from "react";

import { TournamentInfoForm } from "@/components/admin/TournamentInfoForm";
import { createTournament } from "@/server/admin/tournament-actions";
import { requireSuperAdmin } from "@/server/auth";

export default function NewTournamentPage() {
  return (
    <>
      <h1 className="mb-2 text-3xl font-extrabold text-table">Tạo giải</h1>
      <p className="mb-6 max-w-prose">
        Giải mới ở trạng thái đang soạn, khách chưa thấy. Luật mặc định lấy theo giải lần 14 và sửa
        được sau khi tạo.
      </p>
      <Suspense fallback={<p className="text-ink-soft">Đang tải…</p>}>
        <NewTournamentForm />
      </Suspense>
    </>
  );
}

async function NewTournamentForm() {
  await requireSuperAdmin();
  return (
    <TournamentInfoForm
      action={createTournament}
      submitLabel="Tạo giải"
      initial={{ name: "Bóng bàn AH", registration_fee: "15000" }}
    />
  );
}
