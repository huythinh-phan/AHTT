import Link from "next/link";

import { STAGE_LABEL } from "@/lib/copy";
import { handicapText, seatName, type MatchView } from "@/lib/views";

import { RankMark } from "./RankMark";

type LinkTo = (match: MatchView) => string | undefined;

const KNOCKOUT_STAGES = ["quarterfinal", "semifinal", "final"] as const;

export function setScoresText(match: MatchView): string | null {
  if (!match.result) return null;
  if (match.result.forfeit) return "Xử thua";
  return match.result.points.map((s) => `${s.p1}-${s.p2}`).join(", ");
}

/** One knockout match: two seats, sets won, then handicap and set scores. */
export function KnockoutCard({ match, href }: { match: MatchView; href?: string }) {
  const details = [handicapText(match), setScoresText(match)].filter(Boolean);
  const title = `${match.slot}. ${STAGE_LABEL[match.stage]}`;
  return (
    <div className="w-full border-2 border-table bg-line">
      <p className="flex justify-between gap-2 px-3 pt-1.5 text-sm text-ink-soft">
        <span>
          {match.slot}
          <span className="sr-only">, {STAGE_LABEL[match.stage]}</span>
        </span>
        {href && (
          <Link href={href} className="font-semibold text-table underline">
            {match.result ? "Sửa kết quả" : "Nhập kết quả"}
            <span className="sr-only"> {title}</span>
          </Link>
        )}
      </p>
      {(["p1", "p2"] as const).map((side) => {
        const won = match.result?.winner === side;
        return (
          <p
            key={side}
            className={`flex min-h-9 items-center gap-2 px-3 ${won ? "font-extrabold" : match[side].person ? "" : "text-ink-soft"}`}
          >
            <span className="min-w-0 flex-1">
              {seatName(match[side])}
              {"\u00A0"}
              <RankMark rank={match[side].person?.rank ?? null} />
              {won && <span className="sr-only"> thắng</span>}
            </span>
            {match.result && (
              <span
                className={`min-w-7 rounded-sm px-1.5 text-center font-score text-xl tabular-nums ${won ? "bg-ball text-ink" : ""}`}
              >
                {match.result.sets[side]}
              </span>
            )}
          </p>
        );
      })}
      <div className="px-3 pb-2 text-sm text-ink-soft">
        {details.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}

const byStage = (matches: MatchView[]) =>
  KNOCKOUT_STAGES.map((stage) => ({
    stage,
    matches: matches.filter((m) => m.stage === stage),
  })).filter((round) => round.matches.length > 0);

/** The tree, drawn with table lines. Scrolls sideways on phones; the list is the alternative. */
export function BracketTree({ matches, linkTo }: { matches: MatchView[]; linkTo?: LinkTo }) {
  const rounds = byStage(matches);
  const third = matches.find((m) => m.stage === "third_place");
  return (
    <div
      role="region"
      aria-label="Sơ đồ nhánh, cuộn ngang để xem hết"
      tabIndex={0}
      className="relative overflow-x-auto pb-2"
    >
      <div className="-mx-4 flex min-w-max">
        {rounds.map(({ stage, matches: round }, r) => {
          const last = r === rounds.length - 1;
          return (
            <section key={stage} className="flex w-68 flex-col">
              <h2 className="mb-2 px-4 font-score text-xl font-bold text-table">
                {STAGE_LABEL[stage]}
              </h2>
              <ol className="flex flex-1 flex-col">
                {round.map((match, i) => (
                  <li key={match.id} className="relative flex flex-1 items-center px-4 py-2">
                    {r > 0 && <span aria-hidden className="absolute left-0 h-0.5 w-4 bg-table" />}
                    <KnockoutCard match={match} href={linkTo?.(match)} />
                    {!last && (
                      <span
                        aria-hidden
                        className={`absolute right-0 h-1/2 w-4 border-r-2 border-table ${
                          i % 2 === 0 ? "top-1/2 border-t-2" : "bottom-1/2 border-b-2"
                        }`}
                      />
                    )}
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
        {third && (
          <section className="flex w-68 flex-col">
            <h2 className="mb-2 px-4 font-score text-xl font-bold text-table">
              {STAGE_LABEL.third_place}
            </h2>
            <div className="flex flex-1 items-center px-4 py-2">
              <KnockoutCard match={third} href={linkTo?.(third)} />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export function BracketList({ matches }: { matches: MatchView[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {matches.map((match) => (
        <li key={match.id}>
          <p className="mb-1 font-semibold">{STAGE_LABEL[match.stage]}</p>
          <KnockoutCard match={match} />
        </li>
      ))}
    </ul>
  );
}
