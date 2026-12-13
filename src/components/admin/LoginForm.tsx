"use client";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field } from "@/components/ui/Field";
import type { FormAction } from "@/lib/action-state";

export function LoginForm({ action }: { action: FormAction }) {
  return (
    <ActionForm action={action} submitLabel="Đăng nhập" pendingLabel="Đang đăng nhập…">
      {(state) => (
        <>
          <Field name="email" label="Email" className="w-full">
            {(control) => (
              <input
                {...control}
                type="email"
                autoComplete="username"
                defaultValue={state.values?.email}
              />
            )}
          </Field>
          <Field name="password" label="Mật khẩu" className="w-full">
            {(control) => <input {...control} type="password" autoComplete="current-password" />}
          </Field>
        </>
      )}
    </ActionForm>
  );
}
