import { STAGE_LABEL } from "@/lib/copy";
import type { TournamentConfig } from "@/domain/config-schema";
import { setsToWin } from "@/domain/types";

type RuleSet = Pick<
  TournamentConfig,
  "bestOf" | "handicap" | "setPoints" | "deuceMargin" | "groupCount"
>;

const PAIRS = [
  ["A>B", "A gặp B"],
  ["A>C", "A gặp C"],
  ["B>C", "B gặp C"],
] as const;

export function HandicapTable({ rules }: { rules: RuleSet }) {
  const sets = Array.from({ length: Math.max(...Object.values(rules.bestOf)) }, (_, i) => i);
  return (
    <table className="w-full max-w-2xl border-collapse">
      <caption className="mb-2 text-left">Điểm bắt đầu của người hạng thấp hơn</caption>
      <thead>
        <tr className="text-sm">
          <th scope="col" className="pb-2 text-left font-semibold">
            Hai hạng
          </th>
          {sets.map((i) => (
            <th key={i} scope="col" className="pb-2 font-semibold">
              Set {i + 1}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PAIRS.map(([key, label]) => (
          <tr key={key} className="border-t border-net">
            <th scope="row" className="py-2 pr-2 text-left font-semibold">
              {label}
            </th>
            {sets.map((i) => (
              <td key={i} className="text-center font-score text-2xl font-bold tabular-nums">
                {rules.handicap[key][i]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MatchLengths({ rules }: { rules: RuleSet }) {
  const stages = ["group", "quarterfinal", "semifinal", "third_place", "final"] as const;
  return (
    <dl className="grid max-w-2xl gap-x-8 sm:grid-cols-2">
      {stages
        .filter((stage) => stage !== "quarterfinal" || rules.groupCount === 4)
        .map((stage) => (
          <div key={stage} className="flex justify-between gap-4 border-t border-net py-2">
            <dt className="font-semibold">{STAGE_LABEL[stage]}</dt>
            <dd>
              {rules.bestOf[stage]} set, thắng {setsToWin(rules.bestOf[stage])}
            </dd>
          </div>
        ))}
    </dl>
  );
}
