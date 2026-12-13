"use client";

import { useState, useTransition, type ReactNode } from "react";

import type { ActionState } from "@/lib/action-state";

/**
 * Runs a server action on one click and keeps its message when it was refused.
 * `optimistic` runs first, inside the transition, to update a useOptimistic value.
 */
export function useQuickAction() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionState>, optimistic?: () => void) =>
    start(async () => {
      optimistic?.();
      const state = await action();
      setError(state.status === "error" ? (state.message ?? "Chưa lưu được.") : null);
    });
  return { run, pending, error };
}

export function QuickError({ message }: { message: string | null }) {
  return (
    <p role="alert" className="text-sm font-semibold text-rubber empty:hidden">
      {message}
    </p>
  );
}

type Props = {
  action: () => Promise<ActionState>;
  children: ReactNode;
  className: string;
  label?: string;
  disabled?: boolean;
};

export function ActionButton({ action, children, className, label, disabled = false }: Props) {
  const { run, pending, error } = useQuickAction();
  return (
    <>
      <button
        type="button"
        aria-label={label}
        disabled={disabled || pending}
        onClick={() => run(action)}
        className={className}
      >
        {children}
      </button>
      <QuickError message={error} />
    </>
  );
}
