import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DrawForm, SimpleActionForm, SwapForm } from "@/components/admin/DrawForms";
import { RankMark } from "@/components/tournament/RankMark";
import { buttonClass } from "@/components/ui/button";
import { suggestGroupCount } from "@/domain/draw";
import { adminTournamentPath } from "@/lib/routes";
import { lockDraw, runDraw, swapDrawn } from "@/server/admin/draw-actions";
import { drawEntries, getDraft, isCurrent } from "@/server/admin/draws";
import { getCompetition } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/boc-tham">;

export default function DrawPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải kết quả bốc thăm…</p>}>
      <Draw params={params} />
    </Suspense>
  );
}

const headingClass = "mb-4 text-xl font-extrabold text-table";
const groupName = (i: number) => String.fromCharCode(65 + i);

async function Draw({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getCompetition(id);
  if (!tournament) notFound();
  const { status, competition, entrants } = tournament;
  const draft = await getDraft(id);
  const title = <h1 className="text-3xl font-extrabold text-table">Bốc thăm</h1>;

  if (status === "draft" || status === "registration") {
    return (
      <div className="flex flex-col items-start gap-4">
        {title}
        <p>Chốt danh sách ở trang Tổng quan rồi mới bốc thăm được.</p>
      </div>
    );
  }

  const locked = status !== "locked";
  const usable = draft !== null && isCurrent(draft, tournament);
  const people = new Map(entrants.map((e) => [e.id, e]));
  const groups = locked
    ? competition.groups.map((g) => g.members.map((m) => m.id))
    : usable
      ? draft.groups
      : [];
  const { entries, unranked } = drawEntries(tournament);
  // Too few players for the configured 4 groups → suggest 2 (docs/04 §6.1).
  const fits = suggestGroupCount(entries.length) === 4;
  const defaultGroupCount = fits ? competition.config.groupCount : 2;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        {title}
        {locked && (
          <p>
            Bảng đã khóa{draft && <>, mã bốc thăm {draft.seed}</>}. Muốn bốc lại, super admin lùi
            giải về bước trước.
          </p>
        )}
        {unranked.length > 0 && !locked && (
          <p className="font-semibold text-rubber">
            Chưa có hạng: {unranked.join(", ")}. Xếp hạng ở trang VĐV trước.
          </p>
        )}
        {draft && !usable && !locked && (
          <p className="font-semibold text-rubber">
            Danh sách hoặc hạng VĐV đã đổi sau lần bốc thăm trước. Cần bốc lại.
          </p>
        )}
      </div>

      {groups.length > 0 && (
        <section>
          {!locked && draft && <h2 className={headingClass}>Kết quả, mã {draft.seed}</h2>}
          <div className="grid gap-4 sm:grid-cols-2">
            {groups.map((ids, i) => (
              <div key={i} className="bg-table p-1.5 text-line">
                <div className="h-full border-2 border-line p-4">
                  <h3 className="mb-2 font-score text-2xl font-bold">Bảng {groupName(i)}</h3>
                  <ul className="grid gap-1.5">
                    {ids.map((playerId) => (
                      <li key={playerId} className="flex items-center gap-2">
                        <RankMark rank={people.get(playerId)?.rank ?? null} />
                        {people.get(playerId)?.displayName}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!locked && usable && (
        <>
          <section>
            <h2 className={headingClass}>Khóa bảng</h2>
            <p className="mb-4 max-w-prose">
              Tạo bảng đấu và toàn bộ trận vòng bảng. Khách sẽ thấy bảng đấu và lịch; hạng, danh
              sách và luật không sửa được nữa.
            </p>
            <SimpleActionForm
              action={lockDraw.bind(null, id)}
              label="Khóa bảng"
              pendingLabel="Đang khóa…"
            />
          </section>
          <section>
            <h2 className={headingClass}>Đổi chỗ hai VĐV</h2>
            <SwapForm
              action={swapDrawn.bind(null, id)}
              groups={groups.map((ids, i) => ({
                name: groupName(i),
                players: ids.map((p) => ({ id: p, name: people.get(p)?.displayName ?? "" })),
              }))}
            />
          </section>
        </>
      )}

      {locked ? (
        <Link
          href={`${adminTournamentPath(id)}/tran`}
          className={`${buttonClass.primary} self-start`}
        >
          Xem các trận vòng bảng
        </Link>
      ) : (
        unranked.length === 0 && (
          <section>
            <h2 className={headingClass}>{usable ? "Bốc thăm lại" : "Chia bảng"}</h2>
            <DrawForm
              action={runDraw.bind(null, id)}
              playerCount={entries.length}
              redraw={usable}
              initial={{
                groupCount: draft?.groupCount ?? defaultGroupCount,
                mode: draft?.mode ?? competition.config.drawMode,
              }}
            />
          </section>
        )
      )}
    </div>
  );
}
