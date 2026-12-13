import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LifecycleTrack } from "@/components/admin/LifecycleTrack";
import {
  AdvanceForm,
  DeleteTournamentForm,
  ResultsVisibilityForm,
  StepBackForm,
} from "@/components/admin/StatusForms";
import { TournamentInfoForm } from "@/components/admin/TournamentInfoForm";
import { buttonClass } from "@/components/ui/button";
import { canEditConfig, forwardBlockers, nextStatus, previousStatus } from "@/domain/lifecycle";
import { BLOCKER_MESSAGE, tournamentTitle } from "@/lib/copy";
import { toLocalInput } from "@/lib/datetime";
import {
  changeTournamentStatus,
  deleteTournament,
  setResultsPublic,
  updateTournamentInfo,
} from "@/server/admin/tournament-actions";
import { getLifecycleFacts, getTournament } from "@/server/admin/tournaments";
import { requireAdmin } from "@/server/auth";

type Props = PageProps<"/admin/giai/[id]">;

export default function TournamentPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải giải…</p>}>
      <TournamentOverview params={params} />
    </Suspense>
  );
}

const headingClass = "mb-4 text-xl font-extrabold text-table";

async function TournamentOverview({ params }: Pick<Props, "params">) {
  const session = await requireAdmin();
  const { id } = await params;
  const tournament = await getTournament(id);
  if (!tournament) notFound();

  const { status } = tournament;
  const next = nextStatus(status);
  const previous = previousStatus(status);
  const blockers = next ? forwardBlockers(status, await getLifecycleFacts(tournament)) : [];
  const isSuperAdmin = session.role === "super_admin";

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-extrabold text-table">{tournamentTitle(tournament)}</h1>
        <LifecycleTrack status={status} />
        {next && (
          <section aria-label="Bước tiếp theo" className="flex flex-col gap-3">
            {blockers.length > 0 && (
              <div>
                <p className="font-semibold">Cần làm trước khi chuyển bước:</p>
                <ul className="list-disc pl-5">
                  {blockers.map((b) => (
                    <li key={b}>{BLOCKER_MESSAGE[b]}</li>
                  ))}
                </ul>
              </div>
            )}
            <AdvanceForm
              key={status}
              action={changeTournamentStatus.bind(null, id, "forward")}
              from={status}
              to={next}
              blocked={blockers.length > 0}
            />
          </section>
        )}
      </div>

      <section aria-labelledby="info-heading">
        <h2 id="info-heading" className={headingClass}>
          Thông tin giải
        </h2>
        <TournamentInfoForm
          action={updateTournamentInfo.bind(null, id)}
          submitLabel="Lưu thông tin"
          initial={{
            name: tournament.name,
            edition: tournament.edition?.toString() ?? "",
            starts_at: toLocalInput(tournament.startsAt),
            venue: tournament.venue ?? "",
            description: tournament.description ?? "",
            registration_fee: String(tournament.registrationFee),
          }}
        />
      </section>

      <section aria-labelledby="rules-heading" className="flex flex-col items-start">
        <h2 id="rules-heading" className={headingClass}>
          Luật của giải
        </h2>
        <Link href={`/admin/giai/${id}/cau-hinh`} className={buttonClass.secondary}>
          {canEditConfig(status) ? "Sửa cấu hình luật" : "Xem cấu hình luật"}
        </Link>
      </section>

      {(status === "ongoing" || status === "completed") && (
        <section aria-labelledby="results-heading">
          <h2 id="results-heading" className={headingClass}>
            Kết quả công khai
          </h2>
          <ResultsVisibilityForm
            action={setResultsPublic.bind(null, id, !tournament.resultsPublic)}
            visible={tournament.resultsPublic}
          />
        </section>
      )}

      {isSuperAdmin && previous && (
        <section aria-labelledby="back-heading">
          <h2 id="back-heading" className={headingClass}>
            Lùi trạng thái
          </h2>
          <p className="mb-4 max-w-prose">
            Dùng khi chuyển nhầm hoặc cần sửa lại bước trước. Dữ liệu đã nhập vẫn được giữ, nhưng có
            thể mất khi làm lại bước đó, ví dụ bốc thăm lại.
          </p>
          <StepBackForm
            key={status}
            action={changeTournamentStatus.bind(null, id, "back")}
            from={status}
            to={previous}
          />
        </section>
      )}

      {isSuperAdmin && (
        <section aria-labelledby="delete-heading">
          <h2 id="delete-heading" className={headingClass}>
            Xóa giải
          </h2>
          <p className="mb-4 max-w-prose">
            Xóa vĩnh viễn giải cùng danh sách đăng ký, bảng đấu và kết quả. Danh bạ VĐV vẫn được
            giữ.
          </p>
          <DeleteTournamentForm
            action={deleteTournament.bind(null, id)}
            title={tournamentTitle(tournament)}
          />
        </section>
      )}
    </div>
  );
}
