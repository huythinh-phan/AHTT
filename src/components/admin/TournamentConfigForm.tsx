"use client";

import { useId } from "react";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field, inputClass } from "@/components/ui/Field";
import type { FormAction } from "@/lib/action-state";
import { STAGE_LABEL } from "@/lib/copy";
import {
  CONFIG_STAGES,
  HANDICAP_PAIRS,
  type FieldErrors,
  type FormValues,
} from "@/lib/tournament-form";

type Props = { action: FormAction; initial: FormValues; readOnly: boolean };
type Option = { value: string; label: string };

const GROUP_OPTIONS: Option[] = [
  { value: "2", label: "2 bảng, vào thẳng bán kết" },
  { value: "4", label: "4 bảng, vào tứ kết" },
];
const BEST_OF_OPTIONS: Option[] = [
  { value: "1", label: "1 set" },
  { value: "3", label: "3 set, thắng 2" },
  { value: "5", label: "5 set, thắng 3" },
];
const DRAW_OPTIONS: Option[] = [
  { value: "random", label: "Ngẫu nhiên hoàn toàn" },
  { value: "spread_rank", label: "Rải đều hạng A, B, C vào các bảng" },
];
const PAIR_LABEL: Record<(typeof HANDICAP_PAIRS)[number], string> = {
  "A>B": "A gặp B",
  "A>C": "A gặp C",
  "B>C": "B gặp C",
};
const DEUCE_HINT = "Phải hơn đối thủ ít nhất số điểm này mới thắng set.";
const PURGE_HINT = "Tính từ lúc tổng kết giải.";

const legendClass = "mb-3 text-xl font-extrabold text-table";

export function TournamentConfigForm({ action, initial, readOnly }: Props) {
  return (
    <ActionForm
      action={action}
      submitLabel="Lưu cấu hình"
      pendingLabel="Đang lưu…"
      disabled={readOnly}
    >
      {({ errors = {} }) => {
        const select = (name: string, label: string, options: Option[]) => (
          <Field key={name} name={name} label={label} error={errors[name]}>
            {(control) => (
              <select {...control} defaultValue={initial[name]}>
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        );
        const number = (name: string, label: string, hint?: string) => (
          <Field name={name} label={label} error={errors[name]} hint={hint}>
            {(control) => <input {...control} defaultValue={initial[name]} inputMode="numeric" />}
          </Field>
        );
        return (
          <fieldset disabled={readOnly} className="flex w-full min-w-0 flex-col gap-10">
            <legend className="sr-only">Cấu hình luật</legend>
            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className={legendClass}>Chia bảng</legend>
              {select("groupCount", "Số bảng", GROUP_OPTIONS)}
              {select("drawMode", "Cách bốc thăm", DRAW_OPTIONS)}
            </fieldset>
            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className={legendClass}>Số set mỗi trận</legend>
              {CONFIG_STAGES.map((s) => select(`bestOf.${s}`, STAGE_LABEL[s], BEST_OF_OPTIONS))}
            </fieldset>
            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className={legendClass}>Tính điểm</legend>
              {number("setPoints", "Điểm thắng một set")}
              {number("deuceMargin", "Cách biệt tối thiểu", DEUCE_HINT)}
            </fieldset>
            <HandicapFields initial={initial} errors={errors} />
            <fieldset className="grid gap-5 sm:grid-cols-2">
              <legend className={legendClass}>Riêng tư</legend>
              {number("purgePhoneDays", "Số ngày giữ số điện thoại", PURGE_HINT)}
            </fieldset>
          </fieldset>
        );
      }}
    </ActionForm>
  );
}

function HandicapFields({ initial, errors }: { initial: FormValues; errors: FieldErrors }) {
  const errorId = useId();
  const error =
    errors.handicap ?? Object.entries(errors).find(([k]) => k.startsWith("handicap."))?.[1];
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="min-w-0">
      <legend className={legendClass}>Chấp điểm</legend>
      <p className="mb-3 max-w-prose">
        Người hạng thấp hơn bắt đầu set với số điểm này. Trận 3 set dùng ba cột đầu.
      </p>
      <table className="w-full max-w-xl table-fixed border-collapse">
        <thead>
          <tr>
            <th scope="col" className="w-20 pb-2 text-left text-sm font-semibold sm:w-28">
              Cặp hạng
            </th>
            {[1, 2, 3, 4, 5].map((set) => (
              <th key={set} scope="col" className="pb-2 text-sm font-semibold">
                Set {set}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HANDICAP_PAIRS.map((pair) => (
            <tr key={pair}>
              <th scope="row" className="py-1 text-left font-semibold">
                {PAIR_LABEL[pair]}
              </th>
              {[0, 1, 2, 3, 4].map((i) => {
                const name = `handicap.${pair}.${i}`;
                return (
                  <td key={i} className="p-1">
                    <input
                      name={name}
                      inputMode="numeric"
                      aria-label={`${PAIR_LABEL[pair]}, set ${i + 1}`}
                      aria-invalid={errors[name] ? true : undefined}
                      defaultValue={initial[name]}
                      className={`${inputClass} px-1! text-center tabular-nums`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {error && (
        <p id={errorId} className="mt-2 text-sm font-semibold text-rubber">
          {error}
        </p>
      )}
    </fieldset>
  );
}
