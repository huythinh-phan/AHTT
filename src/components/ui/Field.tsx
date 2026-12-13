import { useId, type ReactNode } from "react";

export const inputClass =
  "block min-h-11 w-full rounded-md border border-edge bg-line px-3 py-2 text-base text-ink disabled:bg-court disabled:text-ink-soft aria-invalid:border-2 aria-invalid:border-rubber";

type ControlProps = {
  id: string;
  name: string;
  className: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

type FieldProps = {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  /** Renders the control; spread the given props onto it. */
  children: (control: ControlProps) => ReactNode;
};

/**
 * Label, control, error and hint. Ids come from useId because Next.js keeps previous pages hidden
 * in the document, so a fixed id could match an input on another page.
 */
export function Field({ name, label, error, hint, className = "", children }: FieldProps) {
  const id = useId();
  const errorId = error && `${id}-error`;
  const hintId = hint && `${id}-hint`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({
        id,
        name,
        className: inputClass,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": [errorId, hintId].filter(Boolean).join(" ") || undefined,
      })}
      {error && (
        <p id={errorId} className="text-sm font-semibold text-rubber">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-sm text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}
