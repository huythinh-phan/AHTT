"use client";

import { useState } from "react";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field, inputClass } from "@/components/ui/Field";
import { splitSizes } from "@/domain/draw";
import type { DrawMode } from "@/domain/types";
import type { FormAction } from "@/lib/action-state";

type DrawProps = {
  action: FormAction;
  playerCount: number;
  initial: { groupCount: 2 | 4; mode: DrawMode };
  redraw: boolean;
};

export function DrawForm({ action, playerCount, initial, redraw }: DrawProps) {
  const [groupCount, setGroupCount] = useState<number>(initial.groupCount);
  const enough = playerCount >= groupCount * 2;
  const preview = enough
    ? `${playerCount} VĐV, mỗi bảng: ${splitSizes(playerCount, groupCount).join(", ")} người.`
    : `Cần ít nhất ${groupCount * 2} VĐV để chia ${groupCount} bảng.`;
  return (
    <ActionForm
      action={action}
      submitLabel={redraw ? "Bốc thăm lại" : "Bốc thăm"}
      pendingLabel="Đang bốc thăm…"
      variant={redraw ? "secondary" : "primary"}
      disabled={!enough}
    >
      <div className="grid w-full gap-5 sm:grid-cols-3">
        <Field name="groupCount" label="Số bảng" hint={preview}>
          {(c) => (
            <select
              {...c}
              value={groupCount}
              onChange={(e) => setGroupCount(Number(e.target.value))}
            >
              <option value="2">2 bảng, vào thẳng bán kết</option>
              <option value="4">4 bảng, vào tứ kết</option>
            </select>
          )}
        </Field>
        <Field name="mode" label="Cách bốc thăm">
          {(c) => (
            <select {...c} defaultValue={initial.mode}>
              <option value="random">Ngẫu nhiên hoàn toàn</option>
              <option value="spread_rank">Rải đều hạng A, B, C</option>
            </select>
          )}
        </Field>
        <Field
          name="seed"
          label="Mã bốc thăm"
          hint="Để trống thì máy tự tạo. Cùng mã và cùng danh sách luôn ra cùng kết quả."
        >
          {(c) => <input {...c} maxLength={60} autoComplete="off" />}
        </Field>
      </div>
    </ActionForm>
  );
}

type SwapProps = {
  action: FormAction;
  groups: { name: string; players: { id: string; name: string }[] }[];
};

export function SwapForm({ action, groups }: SwapProps) {
  const select = (name: string, label: string, group: number) => (
    <Field name={name} label={label}>
      {(c) => (
        <select {...c} defaultValue={groups[group]?.players[0]?.id}>
          {groups.map((g) => (
            <optgroup key={g.name} label={`Bảng ${g.name}`}>
              {g.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      )}
    </Field>
  );
  return (
    <ActionForm action={action} submitLabel="Đổi chỗ" pendingLabel="Đang đổi…" variant="secondary">
      <div className="grid w-full max-w-xl gap-5 sm:grid-cols-2">
        {select("a", "VĐV thứ nhất", 0)}
        {select("b", "VĐV thứ hai", 1)}
      </div>
    </ActionForm>
  );
}

type SimpleProps = {
  action: FormAction;
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "danger";
};

export function SimpleActionForm({ action, label, pendingLabel, variant }: SimpleProps) {
  return (
    <ActionForm
      action={action}
      submitLabel={label}
      pendingLabel={pendingLabel}
      variant={variant}
      className="flex flex-col items-start gap-3"
    />
  );
}

type TableProps = { action: FormAction; group: string; tableNo: number | null };

export function TableForm({ action, group, tableNo }: TableProps) {
  return (
    <ActionForm
      action={action}
      submitLabel="Đổi bàn"
      pendingLabel="Đang lưu…"
      variant="secondary"
      className="flex flex-wrap items-center gap-3"
    >
      <label className="flex items-center gap-2 font-semibold">
        <span>
          Bàn<span className="sr-only"> của bảng {group}</span>
        </span>
        <input
          name="table"
          inputMode="numeric"
          defaultValue={tableNo ?? ""}
          className={`${inputClass} w-16! text-center`}
        />
      </label>
    </ActionForm>
  );
}
