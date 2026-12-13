import type { GroupRowView } from "@/lib/views";

import { RankMark } from "./RankMark";

const numberCell = "w-9 py-2 text-right font-score text-lg tabular-nums";

/** Group table. Colours are inherited, so it works on the page and on the blue tabletop. */
export function StandingsTable({
  rows,
  caption,
  hasResults,
}: {
  rows: GroupRowView[];
  caption: string;
  hasResults: boolean;
}) {
  return (
    <table className="w-full border-collapse">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-right text-sm">
          <th scope="col" className="w-6 pb-1 text-left font-semibold">
            <span className="sr-only">Hạng trong bảng</span>
          </th>
          <th scope="col" className="pb-1 text-left font-semibold">
            VĐV
          </th>
          {hasResults && (
            <>
              <th scope="col" className="pb-1 font-semibold">
                <abbr title="Thắng" className="no-underline">
                  T
                </abbr>
              </th>
              <th scope="col" className="pb-1 font-semibold">
                <abbr title="Bại" className="no-underline">
                  B
                </abbr>
              </th>
              <th scope="col" className="pb-1 font-semibold">
                <abbr title="Hiệu số set" className="no-underline">
                  +/−
                </abbr>
              </th>
              <th scope="col" className="pb-1 font-semibold">
                Điểm
              </th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-t border-current/25">
            <td className="font-score text-lg tabular-nums">{hasResults ? row.position : ""}</td>
            <th scope="row" className="py-2 text-left font-semibold">
              {row.person.name}
              {"\u00A0"}
              <RankMark rank={row.person.rank} />
              {row.advances && (
                <span className="ml-1.5 inline-block rounded-sm bg-ball px-1.5 text-sm text-ink">
                  Đi tiếp
                </span>
              )}
            </th>
            {hasResults && (
              <>
                <td className={numberCell}>{row.won}</td>
                <td className={numberCell}>{row.lost}</td>
                <td className={numberCell}>
                  {row.setDiff > 0 ? `+${row.setDiff}` : String(row.setDiff).replace("-", "−")}
                </td>
                <td className={`${numberCell} w-11 font-bold`}>{row.points}</td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
