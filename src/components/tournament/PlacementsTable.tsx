import type { PlacementView } from "@/lib/views";

import { RankMark } from "./RankMark";

export function PlacementsTable({ placements }: { placements: PlacementView[] }) {
  return (
    <table className="w-full max-w-2xl border-collapse">
      <caption className="sr-only">Bảng tổng kết</caption>
      <thead>
        <tr className="text-left text-sm">
          <th scope="col" className="w-14 pb-2 font-semibold">
            Hạng
          </th>
          <th scope="col" className="pb-2 font-semibold">
            VĐV
          </th>
          <th scope="col" className="pb-2 font-semibold">
            Thành tích
          </th>
        </tr>
      </thead>
      <tbody>
        {placements.map((p, i) => (
          <tr key={i} className="border-t border-net">
            <td className="font-score text-2xl font-bold tabular-nums">{p.place}</td>
            <th scope="row" className="py-2 pr-3 text-left font-semibold">
              {p.person.name}
              {"\u00A0"}
              <RankMark rank={p.person.rank} />
            </th>
            <td className="py-2">{p.label}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
