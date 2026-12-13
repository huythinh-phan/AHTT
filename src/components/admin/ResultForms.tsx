"use client";

import { useId, useRef, useState } from "react";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field, inputClass } from "@/components/ui/Field";
import { firstServe, startScore } from "@/domain/handicap";
import { evaluateMatch, type SetRules } from "@/domain/set-match";
import { setsToWin, type BestOf, type Handicap, type SetScore, type Side } from "@/domain/types";
import type { FormAction } from "@/lib/action-state";
import { resultErrorText } from "@/lib/match-copy";

type Names = Record<Side, string>;
type ResultProps = {
  action: FormAction;
  bestOf: BestOf;
  handicap: Handicap;
  rules: SetRules;
  names: Names;
  saved: SetScore[];
};

const SIDES = ["p1", "p2"] as const;

export function ResultForm(props: ResultProps) {
  return (
    <ActionForm action={props.action} submitLabel="Lưu kết quả" pendingLabel="Đang lưu…">
      <input type="hidden" name="kind" value="normal" />
      {/* Starts over when the stored result changes, e.g. after it is deleted. */}
      <SetInputs key={JSON.stringify(props.saved)} {...props} />
    </ActionForm>
  );
}

function SetInputs({ bestOf, handicap, rules, names, saved }: ResultProps) {
  const errorId = useId();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [cells, setCells] = useState(() =>
    Array.from({ length: bestOf }, (_, i) => ({
      p1: saved[i] ? String(saved[i].p1) : "",
      p2: saved[i] ? String(saved[i].p2) : "",
    })),
  );

  // Only sets filled on both sides are judged, so nothing turns red while typing.
  const open = cells.findIndex((c) => c.p1 === "" || c.p2 === "");
  const complete = (open < 0 ? cells : cells.slice(0, open)).map((c) => ({
    p1: Number(c.p1),
    p2: Number(c.p2),
  }));
  const outcome = evaluateMatch(complete, bestOf, handicap, rules);
  const badSet = !outcome.ok && "setNo" in outcome.error ? outcome.error : null;
  const decidedAfter = outcome.ok ? complete.length : bestOf;

  function type(index: number, side: Side, raw: string) {
    const value = raw.replace(/\D/g, "").slice(0, 2);
    setCells((list) => list.map((c, i) => (i === index ? { ...c, [side]: value } : c)));
    if (value.length === 2) inputs.current[index * 2 + (side === "p1" ? 1 : 2)]?.focus();
  }

  return (
    <>
      <table className="w-full max-w-2xl border-collapse">
        <caption className="sr-only">Tỷ số từng set, gồm cả điểm chấp</caption>
        <thead>
          <tr className="align-bottom">
            <th scope="col" className="w-14 pb-2">
              <span className="sr-only">Set</span>
            </th>
            {SIDES.map((side) => (
              <th key={side} scope="col" className="w-24 px-1 pb-2 leading-tight">
                {names[side]}
              </th>
            ))}
            <td />
          </tr>
        </thead>
        <tbody>
          {cells.map((cell, i) => {
            const setNo = i + 1;
            const start = startScore(handicap, setNo);
            const serve = firstServe(handicap, setNo);
            const unused = setNo > decidedAfter && cell.p1 === "" && cell.p2 === "";
            const invalid = badSet?.setNo === setNo;
            return (
              <tr key={setNo} className="border-t border-net">
                <th scope="row" className="text-left whitespace-nowrap">
                  Set {setNo}
                </th>
                {SIDES.map((side, s) => (
                  <td key={side} className="px-1 py-2">
                    <input
                      ref={(element) => {
                        inputs.current[i * 2 + s] = element;
                      }}
                      name={`set${setNo}_${side}`}
                      value={cell[side]}
                      onChange={(e) => type(i, side, e.target.value)}
                      onFocus={(e) => e.target.select()}
                      disabled={unused}
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`Set ${setNo}, điểm của ${names[side]}`}
                      aria-invalid={invalid ? true : undefined}
                      aria-describedby={invalid ? errorId : undefined}
                      className={`${inputClass} py-1! text-center font-score text-3xl! font-bold tabular-nums`}
                    />
                  </td>
                ))}
                <td className="py-2 pl-3 text-sm text-ink-soft">
                  {unused ? (
                    "Không cần đánh."
                  ) : (
                    <>
                      {start.p1 + start.p2 > 0 && (
                        <span className="block">
                          Bắt đầu {start.p1}–{start.p2}
                        </span>
                      )}
                      {serve && (
                        <span className="block">
                          {names[serve.side]} giao trước {serve.balls} quả
                        </span>
                      )}
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p id={errorId} className="font-semibold text-rubber empty:hidden">
        {badSet && `Set ${badSet.setNo}: ${resultErrorText(badSet, rules)}`}
      </p>
      <p aria-live="polite" className="text-lg font-semibold">
        {outcome.ok
          ? `${names[outcome.value.winner]} thắng ${setsToWin(bestOf)}–${Math.min(outcome.value.p1Sets, outcome.value.p2Sets)}.`
          : `Ai thắng ${setsToWin(bestOf)} set trước là thắng trận.`}
      </p>
    </>
  );
}

type ForfeitProps = {
  action: FormAction;
  names: Names;
  saved: { winner: Side; note: string | null } | null;
};

export function ForfeitForm({ action, names, saved }: ForfeitProps) {
  return (
    <ActionForm
      action={action}
      submitLabel="Lưu xử thua"
      pendingLabel="Đang lưu…"
      variant="secondary"
    >
      <input type="hidden" name="kind" value="forfeit" />
      <fieldset>
        <legend className="mb-1 font-semibold">Người thắng</legend>
        <div className="flex flex-wrap gap-x-6">
          {SIDES.map((side) => (
            <label key={side} className="inline-flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="winner"
                value={side}
                defaultChecked={saved?.winner === side}
                className="size-5 accent-table"
              />
              {names[side]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field
        name="note"
        label="Lý do (không bắt buộc)"
        hint="Chỉ admin thấy."
        className="w-full max-w-xl"
      >
        {(c) => <input {...c} defaultValue={saved?.note ?? ""} maxLength={300} />}
      </Field>
    </ActionForm>
  );
}

export function DeleteResultForm({ action }: { action: FormAction }) {
  return (
    <ActionForm
      action={action}
      submitLabel="Xóa kết quả"
      pendingLabel="Đang xóa…"
      variant="secondary"
    >
      <input type="hidden" name="kind" value="delete" />
    </ActionForm>
  );
}
