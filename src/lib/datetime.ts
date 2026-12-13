/** Times are stored in UTC and shown in Vietnam time, which is always UTC+7 (no DST). */

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** Value for `<input type="datetime-local">`, in Vietnam time. */
export function toLocalInput(iso: string): string {
  return new Date(new Date(iso).getTime() + VN_OFFSET_MS).toISOString().slice(0, 16);
}

/** Reads a `datetime-local` value as Vietnam time; null if it is not a real date. */
export function fromLocalInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  if (Number.isNaN(date.getTime())) return null;
  const iso = date.toISOString();
  // JS rolls 31/02 over to March; a round trip exposes that.
  return toLocalInput(iso) === value ? iso : null;
}
