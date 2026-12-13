import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SimpleActionForm } from "@/components/admin/DrawForms";
import { BracketTree } from "@/components/tournament/Bracket";
import { buttonClass } from "@/components/ui/button";
import {
  groupsComplete,
  groupStandings,
  hasKnockout,
  isDecided,
  semifinalsDone,
  thirdPlaceMatch,
} from "@/domain/tournament";
import { adminTournamentPath } from "@/lib/routes";
import { buildView } from "@/lib/views";
import { chooseThirdPlace, createKnockoutStage } from "@/server/admin/match-actions";
import { getCompetition } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/vong-loai">;

export default function KnockoutPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải sơ đồ nhánh…</p>}>
      <Knockout params={params} />
    </Suspense>
  );
}

async function Knockout({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getCompetition(id);
  if (!tournament) notFound();
  const { status, competition, entrants } = tournament;
  const base = adminTournamentPath(id);
  const view = buildView(competition, entrants, [], true);
  const created = hasKnockout(competition);
  const ongoing = status === "ongoing";
  const waiting = competition.groups
    .filter((g) => groupStandings(competition, g).state !== "complete")
    .map((g) => g.name);
  const third = thirdPlaceMatch(competition);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col items-start gap-3">
        <h1 className="text-3xl font-extrabold text-table">Vòng loại trực tiếp</h1>
        {competition.groups.length === 0 && <p>Chưa có bảng đấu. Bốc thăm và khóa bảng trước.</p>}
        {!created && waiting.length > 0 && (
          <p>
            Đang chờ kết quả bảng {waiting.join(", ")}.{" "}
            <Link href={`${base}/tran`} className="font-semibold text-table underline">
              Nhập kết quả vòng bảng
            </Link>
          </p>
        )}
        {!created && ongoing && groupsComplete(competition) && (
          <>
            <p>Mọi bảng đã phân định. Nhất và nhì mỗi bảng sẽ được xếp vào sơ đồ bên dưới.</p>
            <SimpleActionForm
              action={createKnockoutStage.bind(null, id)}
              label="Tạo vòng loại trực tiếp"
              pendingLabel="Đang tạo…"
            />
          </>
        )}
        {ongoing && isDecided(competition) && (
          <Link href={`${base}/tong-ket`} className={buttonClass.primary}>
            Xem bảng tổng kết
          </Link>
        )}
      </div>

      {view.knockout.length > 0 && (
        <BracketTree
          matches={view.knockout}
          linkTo={(match) =>
            created && (ongoing || status === "completed") && match.p1.person && match.p2.person
              ? `${base}/tran/${match.id}`
              : undefined
          }
        />
      )}

      {ongoing && semifinalsDone(competition) && (
        <section className="flex flex-col items-start gap-4">
          <h2 className="text-xl font-extrabold text-table">Hạng 3</h2>
          <p>
            {third
              ? "Hai người thua bán kết đánh một trận tranh hạng 3."
              : "Hai người thua bán kết đang đồng hạng 3."}
          </p>
          <SimpleActionForm
            key={third ? "shared" : "match"}
            action={chooseThirdPlace.bind(null, id, !third)}
            label={third ? "Chuyển sang đồng hạng 3" : "Tạo trận tranh hạng 3"}
            pendingLabel="Đang lưu…"
            variant="secondary"
          />
        </section>
      )}
    </div>
  );
}
