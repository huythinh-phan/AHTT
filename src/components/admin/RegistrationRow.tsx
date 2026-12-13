"use client";

import { useId, useOptimistic, useState } from "react";

import { ActionButton, QuickError, useQuickAction } from "@/components/ui/ActionButton";
import { ActionForm } from "@/components/ui/ActionForm";
import { Field } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/button";
import type { Rank } from "@/domain/types";
import type { ActionState, FormAction } from "@/lib/action-state";

export type RowData = {
  id: string;
  fullName: string;
  displayName: string;
  nickname: string | null;
  rank: Rank | null;
  withdrawn: boolean;
  feePaid: boolean;
  phone: string | null;
  cluster: string | null;
};

type Props = {
  row: RowData;
  /** Ranks and withdrawal are fixed once groups are drawn. */
  listOpen: boolean;
  onRank: (rank: string) => Promise<ActionState>;
  onFee: (paid: boolean) => Promise<ActionState>;
  onWithdrawn: (withdrawn: boolean) => Promise<ActionState>;
  onUpdate: FormAction;
};

const RANKS: Rank[] = ["A", "B", "C"];

export function RegistrationRow({ row, listOpen, onRank, onFee, onWithdrawn, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const { run, pending, error } = useQuickAction();
  // Shows the choice at once; it reverts by itself if the server refuses.
  const [rank, showRank] = useOptimistic(row.rank);
  const [feePaid, showFeePaid] = useOptimistic(row.feePaid);
  const group = useId();
  const panel = `${group}-panel`;

  return (
    <li className="border-t border-net py-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="min-w-48 flex-1">
          <p className={`font-semibold ${row.withdrawn ? "text-ink-soft line-through" : ""}`}>
            {row.fullName}
          </p>
          <p className="text-sm text-ink-soft">
            {row.withdrawn ? "Đã rút lui" : `Khách thấy: ${row.displayName}`}
            {row.nickname && ` (${row.nickname})`}
          </p>
        </div>
        <fieldset disabled={!listOpen || row.withdrawn || pending} className="flex items-center">
          <legend className="sr-only">Hạng của {row.displayName}</legend>
          {RANKS.map((option) => (
            <label
              key={option}
              className="relative grid size-11 cursor-pointer place-items-center border border-edge bg-line font-semibold not-first-of-type:-ml-px has-checked:z-10 has-checked:border-table has-checked:bg-table has-checked:text-line has-focus-visible:z-20 has-focus-visible:outline-3 has-focus-visible:outline-ball has-disabled:cursor-not-allowed"
            >
              <input
                type="radio"
                name={group}
                value={option}
                checked={rank === option}
                onChange={() =>
                  run(
                    () => onRank(option),
                    () => showRank(option),
                  )
                }
                className="sr-only"
              />
              {option}
            </label>
          ))}
        </fieldset>
        <label className="inline-flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={feePaid}
            disabled={pending}
            onChange={(e) => {
              const paid = e.target.checked;
              run(
                () => onFee(paid),
                () => showFeePaid(paid),
              );
            }}
            className="size-5 accent-table"
          />
          <span>
            Đã đóng phí<span className="sr-only"> ({row.displayName})</span>
          </span>
        </label>
        <button
          type="button"
          aria-expanded={editing}
          aria-controls={panel}
          onClick={() => setEditing((e) => !e)}
          className="min-h-11 font-semibold text-table underline"
        >
          {editing ? "Đóng" : "Sửa"}
          <span className="sr-only"> {row.displayName}</span>
        </button>
      </div>
      <QuickError message={error} />
      <div id={panel} hidden={!editing}>
        {editing && (
          <div className="flex flex-col items-start gap-5 pt-4 pb-2">
            <ActionForm
              action={onUpdate}
              submitLabel="Lưu VĐV"
              pendingLabel="Đang lưu…"
              className="flex w-full flex-col items-start gap-4"
            >
              {({ errors = {} }) => (
                <div className="grid w-full gap-4 sm:grid-cols-2">
                  <Field name="full_name" label="Họ tên đầy đủ" error={errors.full_name}>
                    {(c) => <input {...c} defaultValue={row.fullName} autoComplete="off" />}
                  </Field>
                  <Field
                    name="display_name"
                    label="Tên hiển thị cho khách"
                    error={errors.display_name}
                  >
                    {(c) => <input {...c} defaultValue={row.displayName} autoComplete="off" />}
                  </Field>
                  <Field name="nickname" label="Biệt danh (không bắt buộc)" error={errors.nickname}>
                    {(c) => <input {...c} defaultValue={row.nickname ?? ""} autoComplete="off" />}
                  </Field>
                  <Field
                    name="phone"
                    label="Số điện thoại"
                    error={errors.phone}
                    hint="Chỉ admin thấy, tự xóa sau khi giải kết thúc."
                  >
                    {(c) => (
                      <input
                        {...c}
                        defaultValue={row.phone ?? ""}
                        inputMode="tel"
                        autoComplete="off"
                      />
                    )}
                  </Field>
                  <Field name="cluster" label="Cụm nhà" hint="Chỉ admin thấy.">
                    {(c) => <input {...c} defaultValue={row.cluster ?? ""} autoComplete="off" />}
                  </Field>
                </div>
              )}
            </ActionForm>
            {listOpen && (
              <ActionButton
                action={() => onWithdrawn(!row.withdrawn)}
                className={buttonClass.secondary}
              >
                {row.withdrawn ? "Cho tham gia lại" : "Ghi nhận rút lui"}
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
