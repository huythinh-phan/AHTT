import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DeleteResultForm, ForfeitForm, ResultForm } from "@/components/admin/ResultForms";
import { RankMark } from "@/components/tournament/RankMark";
import { isKnockout } from "@/domain/tournament";
import { STAGE_LABEL } from "@/lib/copy";
import { scoreText } from "@/lib/match-copy";
import { adminTournamentPath } from "@/lib/routes";
import { buildView, handicapText, seatName } from "@/lib/views";
import { saveResult } from "@/server/admin/match-actions";
import { getCompetition } from "@/server/admin/tournaments";

type Props = PageProps<"/admin/giai/[id]/tran/[matchId]">;

export default function MatchPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Đang tải trận…</p>}>
      <MatchResult params={params} />
    </Suspense>
  );
}

const linkClass = "inline-flex min-h-11 items-center font-semibold text-table underline";
const headingClass = "mb-4 text-xl font-extrabold text-table";

async function MatchResult({ params }: Pick<Props, "params">) {
  const { id, matchId } = await params;
  const tournament = await getCompetition(id);
  const match = tournament?.competition.matches.find((m) => m.id === matchId);
  if (!tournament || !match) notFound();
  const { competition, entrants, status } = tournament;

  const view = buildView(competition, entrants, [], true);
  const knockout = isKnockout(match);
  const group = view.groups.find((g) => g.id === match.groupId);
  const seats = (group?.matches ?? view.knockout).find((m) => m.id === matchId)!;
  const names = { p1: seatName(seats.p1), p2: seatName(seats.p2) };
  const base = adminTournamentPath(id);
  const place = group
    ? `bảng ${group.name}${group.tableNo ? `, bàn ${group.tableNo}` : ""}`
    : match.slot;
  const next = [...view.groups.flatMap((g) => g.matches), ...view.knockout].find(
    (m) => m.id !== matchId && !m.result && m.p1.person && m.p2.person,
  );
  const open = status === "ongoing" || status === "completed";
  const action = saveResult.bind(null, id, matchId);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href={`${base}/${knockout ? "vong-loai" : "tran"}`} className={linkClass}>
          {knockout ? "Vòng loại trực tiếp" : "Các trận vòng bảng"}
        </Link>
        <h1 className="text-3xl font-extrabold text-table">
          {names.p1} <RankMark rank={seats.p1.person?.rank ?? null} /> gặp {names.p2}{" "}
          <RankMark rank={seats.p2.person?.rank ?? null} />
        </h1>
        <p className="mt-2">
          {STAGE_LABEL[match.stage]}, {place}, đánh {match.bestOf} set.{" "}
          <strong>{handicapText(seats)}</strong>
        </p>
        <p className="mt-1">
          {match.winner ? `Kết quả đã lưu: ${scoreText(match)}.` : "Chưa có kết quả."}
        </p>
        {next && (
          <Link href={`${base}/tran/${next.id}`} className={linkClass}>
            Trận chưa nhập tiếp theo: {seatName(next.p1)} – {seatName(next.p2)}
          </Link>
        )}
      </div>

      {!match.handicap ? (
        <p>Trận này chưa có đủ hai VĐV.</p>
      ) : !open ? (
        <p>Bấm “Bắt đầu giải” ở trang Tổng quan rồi mới nhập được kết quả.</p>
      ) : (
        <>
          <section>
            <h2 className="text-xl font-extrabold text-table">Tỷ số</h2>
            <p className="mb-4">Nhập điểm cuối set trên bảng điểm, đã gồm điểm chấp.</p>
            <ResultForm
              action={action}
              bestOf={match.bestOf}
              handicap={match.handicap}
              rules={{
                setPoints: competition.config.setPoints,
                deuceMargin: competition.config.deuceMargin,
              }}
              names={names}
              saved={match.sets}
            />
          </section>
          <section>
            <h2 className={headingClass}>Xử thua</h2>
            <ForfeitForm
              action={action}
              names={names}
              saved={
                match.resultType === "forfeit" && match.winner
                  ? { winner: match.winner, note: match.note }
                  : null
              }
            />
          </section>
          {match.winner && (
            <section>
              <h2 className={headingClass}>Xóa kết quả</h2>
              <DeleteResultForm action={action} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
