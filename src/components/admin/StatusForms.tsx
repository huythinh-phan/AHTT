"use client";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field } from "@/components/ui/Field";
import type { TournamentStatus } from "@/domain/lifecycle";
import type { FormAction } from "@/lib/action-state";
import { ADVANCE_EFFECT, ADVANCE_LABEL, STATUS_LABEL } from "@/lib/copy";

type MoveProps = { action: FormAction; from: TournamentStatus; to: TournamentStatus };

export function AdvanceForm({ action, from, to, blocked }: MoveProps & { blocked: boolean }) {
  if (to === "draft") return null;
  return (
    <ActionForm
      action={action}
      submitLabel={ADVANCE_LABEL[to]}
      pendingLabel="Đang chuyển…"
      disabled={blocked}
      className="flex flex-col items-start gap-3"
    >
      <input type="hidden" name="from" value={from} />
      <p>{ADVANCE_EFFECT[to]}</p>
    </ActionForm>
  );
}

export function StepBackForm({ action, from, to }: MoveProps) {
  return (
    <ActionForm
      action={action}
      submitLabel={`Lùi về “${STATUS_LABEL[to]}”`}
      pendingLabel="Đang lùi…"
      variant="secondary"
    >
      {({ errors = {} }) => (
        <>
          <input type="hidden" name="from" value={from} />
          <Field name="reason" label="Lý do" error={errors.reason} className="w-full max-w-xl">
            {(control) => <input {...control} maxLength={500} />}
          </Field>
        </>
      )}
    </ActionForm>
  );
}

type VisibilityProps = { action: FormAction; visible: boolean };

export function ResultsVisibilityForm({ action, visible }: VisibilityProps) {
  return (
    <ActionForm
      action={action}
      submitLabel={visible ? "Ẩn kết quả" : "Hiện kết quả"}
      pendingLabel="Đang lưu…"
      variant="secondary"
      className="flex flex-col items-start gap-3"
    >
      <p>
        {visible
          ? "Khách đang xem được kết quả các trận."
          : "Khách chưa xem được kết quả các trận."}
      </p>
    </ActionForm>
  );
}

export function DeleteTournamentForm({ action, title }: { action: FormAction; title: string }) {
  return (
    <ActionForm action={action} submitLabel="Xóa giải" pendingLabel="Đang xóa…" variant="danger">
      {({ errors = {} }) => (
        <Field
          name="confirm"
          label={`Nhập “${title}” để xác nhận`}
          error={errors.confirm}
          className="w-full max-w-xl"
        >
          {(control) => <input {...control} autoComplete="off" />}
        </Field>
      )}
    </ActionForm>
  );
}
