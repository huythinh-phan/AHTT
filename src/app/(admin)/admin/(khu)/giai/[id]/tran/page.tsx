import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SimpleActionForm, TableForm } from "@/components/admin/DrawForms";
import { StandingsTable } from "@/components/tournament/StandingsTable";
import { ActionButton } from "@/components/ui/ActionButton";
import { buttonClass } from "@/components/ui/button";
import { groupsComplete, groupStandings, hasKnockout } from "@/domain/tournament";
import { STAGE_LABEL } from "@/lib/copy";
import { scoreText } from "@/lib/match-copy";
import { adminTournamentPath } from "@/lib/routes";
import { buildView, seatName } from "@/lib/views";
import { reorderMatch, setGroupTable } from "@/server/admin/draw-actions";
import { createTiebreaks, runTiebreakDraw } from "@/server/admin/match-actions";
import { getCompetition } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/tran">;

export default function MatchesPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải các trận…</p>}>
      <Matches params={params} />
    </Suspense>
  );
}

const moveClass =
  "grid size-11 place-items-center rounded-md border border-edge bg-line text-lg hover:border-table disabled:opacity-40";

async function Matches({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getCompetition(id);
  if (!tournament) notFound();
  const { status, competition, entrants } = tournament;
  const base = adminTournamentPath(id);
  const view = buildView(competition, entrants, [], true);
  const ongoing = status === "ongoing";
  const canReorder = ongoing || status === "drawn";
  const matches = new Map(competition.matches.map((m) => [m.id, m]));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-3xl font-extrabold text-table">Trận vòng bảng</h1>
        {view.groups.length === 0 && <p>Chưa có trận. Bốc thăm và khóa bảng trước.</p>}
        {status === "drawn" && (
          <p>Bấm “Bắt đầu giải” ở trang Tổng quan rồi mới nhập được kết quả.</p>
        )}
        {ongoing && groupsComplete(competition) && (
          <Link href={`${base}/vong-loai`} className={`${buttonClass.primary} mt-2`}>
            {hasKnockout(competition) ? "Xem vòng loại trực tiếp" : "Tạo vòng loại trực tiếp"}
          </Link>
        )}
      </div>

      {view.groups.map((group, g) => {
        const standings = groupStandings(competition, competition.groups[g]!);
        const hasExtra = group.matches.some((m) => m.stage === "tiebreak");
        return (
          <section key={group.id} className="border-t-4 border-table pt-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-extrabold text-table">Bảng {group.name}</h2>
              {canReorder && (
                <TableForm
                  action={setGroupTable.bind(null, id, group.id)}
                  group={group.name}
                  tableNo={group.tableNo}
                />
              )}
            </div>
            <StandingsTable
              rows={group.rows}
              hasResults={group.hasResults}
              caption={`Xếp hạng bảng ${group.name}`}
            />

            {ongoing && standings.state === "needs_tiebreak" && (
              <div className="mt-4 flex flex-col items-start gap-3 border-l-4 border-ball bg-line p-4">
                <p>
                  Có VĐV bằng điểm và bằng hiệu số ở vị trí đi tiếp, nên phải đánh thêm 1 set với
                  nhau.
                </p>
                {hasExtra ? (
                  <p className="font-semibold">Nhập kết quả các trận đánh thêm bên dưới.</p>
                ) : (
                  <SimpleActionForm
                    action={createTiebreaks.bind(null, id, group.id)}
                    label="Tạo trận đánh thêm"
                    pendingLabel="Đang tạo…"
                  />
                )}
              </div>
            )}
            {ongoing && standings.state === "needs_draw" && (
              <div className="mt-4 flex flex-col items-start gap-3 border-l-4 border-ball bg-line p-4">
                <p>Đánh thêm xong vẫn bằng nhau, nên phải bốc thăm để phân định.</p>
                <SimpleActionForm
                  action={runTiebreakDraw.bind(null, id, group.id)}
                  label="Bốc thăm phân định"
                  pendingLabel="Đang bốc thăm…"
                />
              </div>
            )}

            <ol className="mt-5">
              {group.matches.map((match, i) => {
                const title = `${seatName(match.p1)} – ${seatName(match.p2)}`;
                const score = scoreText(matches.get(match.id)!);
                return (
                  <li
                    key={match.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-net py-2"
                  >
                    <div className="min-w-52 flex-1">
                      <p className="font-semibold">{title}</p>
                      <p className="text-sm text-ink-soft">
                        {match.stage === "tiebreak" && `${STAGE_LABEL.tiebreak}. `}
                        {score ?? "Chưa có kết quả"}
                      </p>
                    </div>
                    {canReorder && (
                      <div className="flex gap-1">
                        <ActionButton
                          action={reorderMatch.bind(null, id, match.id, -1)}
                          label={`Đưa trận ${title} lên trước`}
                          disabled={i === 0}
                          className={moveClass}
                        >
                          ↑
                        </ActionButton>
                        <ActionButton
                          action={reorderMatch.bind(null, id, match.id, 1)}
                          label={`Đưa trận ${title} xuống sau`}
                          disabled={i === group.matches.length - 1}
                          className={moveClass}
                        >
                          ↓
                        </ActionButton>
                      </div>
                    )}
                    {(ongoing || status === "completed") && (
                      <Link
                        href={`${base}/tran/${match.id}`}
                        className={match.result ? buttonClass.secondary : buttonClass.primary}
                      >
                        {match.result ? "Sửa" : "Nhập kết quả"}
                        <span className="sr-only"> trận {title}</span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
