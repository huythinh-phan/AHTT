const base =
  "inline-flex min-h-11 items-center justify-center rounded-md px-5 py-2 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60";

/** Shared by buttons and links that look like buttons. */
export const buttonClass = {
  primary: `${base} bg-ball text-ink hover:brightness-105`,
  secondary: `${base} border border-edge bg-line text-ink hover:border-table hover:text-table`,
  danger: `${base} bg-rubber text-line hover:brightness-110`,
};
