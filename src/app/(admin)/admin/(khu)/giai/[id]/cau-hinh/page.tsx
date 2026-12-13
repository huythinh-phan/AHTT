import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { TournamentConfigForm } from "@/components/admin/TournamentConfigForm";
import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { canEditConfig } from "@/domain/lifecycle";
import { tournamentTitle } from "@/lib/copy";
import { adminTournamentPath } from "@/lib/routes";
import { configToValues } from "@/lib/tournament-form";
import { updateTournamentConfig } from "@/server/admin/tournament-actions";
import { getTournament } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/cau-hinh">;

export default function TournamentConfigPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải cấu hình…</p>}>
      <ConfigContent params={params} />
    </Suspense>
  );
}

async function ConfigContent({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getTournament(id);
  if (!tournament) notFound();
  const editable = canEditConfig(tournament.status);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={adminTournamentPath(id)}
          className="inline-flex min-h-11 items-center font-semibold text-table underline"
        >
          {tournamentTitle(tournament)}
        </Link>
        <h1 className="text-3xl font-extrabold text-table">Cấu hình luật</h1>
      </div>
      {!editable && (
        <p className="max-w-prose">
          Giải đã bốc thăm nên cấu hình không sửa được nữa: mức chấp và số set đã ghi vào từng trận.
        </p>
      )}
      {!tournament.config && (
        <p className="max-w-prose font-semibold text-rubber">
          Cấu hình đang lưu không hợp lệ. Bên dưới là luật mặc định; kiểm tra rồi lưu lại.
        </p>
      )}
      <TournamentConfigForm
        action={updateTournamentConfig.bind(null, id)}
        initial={configToValues(tournament.config ?? DEFAULT_CONFIG)}
        readOnly={!editable}
      />
    </div>
  );
}
