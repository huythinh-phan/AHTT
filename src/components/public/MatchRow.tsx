import { RankMark } from "@/components/tournament/RankMark";
import { setScoresText } from "@/components/tournament/Bracket";
import { STAGE_LABEL } from "@/lib/copy";
import { handicapText, seatName, type MatchView } from "@/lib/views";

/** Two players either side of the score, then the handicap and set scores. */
export function MatchRow({ match }: { match: MatchView }) {
  const { result } = match;
  const details = [
    match.stage === "tiebreak" && STAGE_LABEL.tiebreak,
    handicapText(match),
    setScoresText(match),
  ].filter(Boolean);
  const name = (side: "p1" | "p2") => (
    <span
      className={result ? (result.winner === side ? "font-extrabold" : "") : "font-semibold"}
    >
      {seatName(match[side])}{"\u00A0"}<RankMark rank={match[side].person?.rank ?? null} />
      {result?.winner === side && <span className="sr-only"> (thắng)</span>}
    </span>
  );
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <p className="text-right">{name("p1")}</p>
        <p className="min-w-14 bg-line px-2 text-center font-score text-2xl leading-8 font-bold text-ink tabular-nums">
          {result ? (
            `${result.sets.p1}–${result.sets.p2}`
          ) : (
            <span className="text-lg font-medium">gặp</span>
          )}
        </p>
        <p>{name("p2")}</p>
      </div>
      {details.length > 0 && <p className="mt-1 text-center text-sm">{details.join(". ")}</p>}
    </div>
  );
}
