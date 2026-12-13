"use client";

import { useState } from "react";

import { Field } from "@/components/ui/Field";
import type { MatchView } from "@/lib/views";

import { MatchRow } from "./MatchRow";

type Section = { title: string; note: string | null; matches: MatchView[] };

/** Every match in playing order, with a filter that answers “who do I play, and where?”. */
export function Schedule({ players, sections }: { players: string[]; sections: Section[] }) {
  const [player, setPlayer] = useState("");
  const shown = sections
    .map((s) => ({
      ...s,
      matches: s.matches.filter(
        (m) => !player || m.p1.person?.name === player || m.p2.person?.name === player,
      ),
    }))
    .filter((s) => s.matches.length > 0);
  return (
    <>
      <Field name="player" label="Tìm trận của bạn" className="max-w-sm">
        {(control) => (
          <select {...control} value={player} onChange={(e) => setPlayer(e.target.value)}>
            <option value="">Tất cả VĐV</option>
            {[...new Set(players)].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
      </Field>
      <div aria-live="polite" className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-2">
        {shown.length === 0 && <p>{player} chưa có trận nào trong lịch.</p>}
        {shown.map((section) => (
          <section key={section.title}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-table pb-1">
              <h2 className="font-score text-3xl font-bold text-table">{section.title}</h2>
              {section.note && <p className="text-sm">{section.note}</p>}
            </div>
            <ol>
              {section.matches.map((match) => (
                <li key={match.id} className="border-b border-net py-3">
                  <MatchRow match={match} />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
