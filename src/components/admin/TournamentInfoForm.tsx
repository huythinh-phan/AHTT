"use client";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field } from "@/components/ui/Field";
import type { FormAction } from "@/lib/action-state";
import type { FormValues } from "@/lib/tournament-form";

type Props = { action: FormAction; initial: FormValues; submitLabel: string };

export function TournamentInfoForm({ action, initial, submitLabel }: Props) {
  return (
    <ActionForm action={action} submitLabel={submitLabel} pendingLabel="Đang lưu…">
      {({ errors = {} }) => (
        <div className="grid w-full gap-5 sm:grid-cols-2">
          <Field name="name" label="Tên giải" error={errors.name}>
            {(control) => <input {...control} defaultValue={initial.name} maxLength={120} />}
          </Field>
          <Field
            name="edition"
            label="Lần thứ"
            error={errors.edition}
            hint="Để trống nếu giải không đánh số."
          >
            {(control) => <input {...control} defaultValue={initial.edition} inputMode="numeric" />}
          </Field>
          <Field name="starts_at" label="Bắt đầu (giờ Việt Nam)" error={errors.starts_at}>
            {(control) => (
              <input {...control} defaultValue={initial.starts_at} type="datetime-local" />
            )}
          </Field>
          <Field
            name="registration_fee"
            label="Lệ phí (đồng)"
            error={errors.registration_fee}
            hint="Nhập 0 nếu miễn phí."
          >
            {(control) => (
              <input {...control} defaultValue={initial.registration_fee} inputMode="numeric" />
            )}
          </Field>
          <Field name="venue" label="Địa điểm" error={errors.venue} className="sm:col-span-2">
            {(control) => <input {...control} defaultValue={initial.venue} maxLength={200} />}
          </Field>
          <Field
            name="description"
            label="Mô tả"
            error={errors.description}
            className="sm:col-span-2"
          >
            {(control) => (
              <textarea {...control} defaultValue={initial.description} rows={4} maxLength={5000} />
            )}
          </Field>
        </div>
      )}
    </ActionForm>
  );
}
