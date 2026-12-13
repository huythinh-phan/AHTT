import { StandingsTable } from "@/components/tournament/StandingsTable";
import type { GroupView } from "@/lib/views";

import { MatchRow } from "./MatchRow";
import { Tabletop } from "./Tabletop";

/** A group on the table it plays at: standings on one side of the net, matches on the other. */
export function GroupTable({ group }: { group: GroupView }) {
  return (
    <section id={`bang-${group.name.toLowerCase()}`} className="scroll-mt-4">
      <Tabletop
        near={
          <>
            <div className="mb-4 flex items-baseline justify-between gap-4 font-score">
              <h2 className="text-4xl font-bold">Bảng {group.name}</h2>
              {group.tableNo && <p className="text-2xl font-medium">Bàn {group.tableNo}</p>}
            </div>
            <StandingsTable
              rows={group.rows}
              hasResults={group.hasResults}
              caption={`VĐV bảng ${group.name}`}
            />
          </>
        }
        far={
          <>
            <h3 className="sr-only">Các trận bảng {group.name}</h3>
            <ol className="flex h-full flex-col justify-center gap-5">
              {group.matches.map((match) => (
                <li key={match.id}>
                  <MatchRow match={match} />
                </li>
              ))}
            </ol>
          </>
        }
      />
    </section>
  );
}
