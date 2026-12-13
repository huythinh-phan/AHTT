"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { IDLE, type ActionState, type FormAction } from "@/lib/action-state";

import { buttonClass } from "./button";

type Props = {
  action: FormAction;
  submitLabel: string;
  pendingLabel: string;
  variant?: keyof typeof buttonClass;
  disabled?: boolean;
  className?: string;
  children?: ReactNode | ((state: ActionState) => ReactNode);
};

/**
 * A form bound to a server action: keeps what was typed when the server rejects it, announces
 * the outcome, and moves focus to the first field in error.
 *
 * Next.js keeps visited pages hidden with their state. Starting over whenever the page is hidden
 * avoids old messages, outdated values and a typed password being left behind.
 */
export function ActionForm(props: Props) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <FormBody key={visit} {...props} />;
}

function FormBody({
  action,
  submitLabel,
  pendingLabel,
  variant = "primary",
  disabled = false,
  className = "flex flex-col items-start gap-5",
  children,
}: Props) {
  const [state, run, pending] = useActionState(action, IDLE);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status !== "error") return;
    formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={run}
      noValidate
      onSubmit={(event) => {
        // Submitting through `action` would reset every input; this keeps the typed values.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
      className={className}
    >
      {typeof children === "function" ? children(state) : children}
      <button type="submit" disabled={pending || disabled} className={buttonClass[variant]}>
        {pending ? pendingLabel : submitLabel}
      </button>
      <p
        role="status"
        className={`font-semibold empty:hidden ${state.status === "error" ? "text-rubber" : "text-table"}`}
      >
        {pending ? "" : state.message}
      </p>
    </form>
  );
}
