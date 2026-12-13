import type { FieldErrors, FormValues } from "./tournament-form";

/** Result of a form action, as consumed by useActionState. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: FieldErrors;
  /** What the admin typed, so a rejected form keeps its content. */
  values?: FormValues;
};

export const IDLE: ActionState = { status: "idle" };
export type FormAction = (previous: ActionState, form: FormData) => Promise<ActionState>;
