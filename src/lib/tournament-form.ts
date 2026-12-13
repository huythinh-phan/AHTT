import { z } from "zod";

import {
  DEFAULT_CONFIG,
  tournamentConfigSchema,
  type TournamentConfig,
} from "@/domain/config-schema";
import { fromLocalInput } from "@/lib/datetime";

/**
 * Parses the admin tournament forms. Field errors are keyed by input name so each message can
 * sit under its own input.
 */

export type FieldErrors = Record<string, string>;
export type FormValues = Record<string, string>;
export type ParsedForm<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

export type TournamentInfo = {
  name: string;
  edition: number | null;
  starts_at: string;
  venue: string | null;
  description: string | null;
  registration_fee: number;
};

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự.`)
    .transform((s) => s.normalize("NFC"));
const optionalText = (max: number) => text(max).transform((s) => s || null);
const wholeNumber = (max: number, message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .transform(Number)
    .refine((n) => n <= max, message);

const infoSchema = z.object({
  name: text(120).refine((s) => s.length > 0, "Nhập tên giải."),
  edition: z.union([
    z
      .string()
      .trim()
      .length(0)
      .transform(() => null),
    wholeNumber(9999, "Lần thứ phải là số nguyên từ 1, hoặc để trống.").refine(
      (n) => n >= 1,
      "Lần thứ phải là số nguyên từ 1, hoặc để trống.",
    ),
  ]),
  starts_at: z.string().transform((value, ctx) => {
    const iso = fromLocalInput(value);
    if (iso) return iso;
    ctx.addIssue({ code: "custom", message: "Chọn ngày và giờ bắt đầu." });
    return z.NEVER;
  }),
  venue: optionalText(200),
  description: optionalText(5000),
  registration_fee: wholeNumber(
    100_000_000,
    "Lệ phí phải là số nguyên, ví dụ 15000. Nhập 0 nếu miễn phí.",
  ),
});

const FIELD_FALLBACK: FieldErrors = {
  edition: "Lần thứ phải là số nguyên từ 1, hoặc để trống.",
};

function toFieldErrors(error: z.ZodError, fieldName = (path: PropertyKey[]) => path.join(".")) {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = fieldName(issue.path);
    errors[field] ??= FIELD_FALLBACK[field] ?? issue.message;
  }
  return errors;
}

/** Keeps only text fields, dropping the internal `$ACTION_…` entries. */
export function formValues(form: FormData): FormValues {
  const values: FormValues = {};
  for (const [key, value] of form) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  }
  return values;
}

export function parseTournamentInfo(values: FormValues): ParsedForm<TournamentInfo> {
  const result = infoSchema.safeParse({
    name: values.name ?? "",
    edition: values.edition ?? "",
    starts_at: values.starts_at ?? "",
    venue: values.venue ?? "",
    description: values.description ?? "",
    registration_fee: values.registration_fee ?? "",
  });
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, errors: toFieldErrors(result.error) };
}

export const HANDICAP_PAIRS = ["A>B", "A>C", "B>C"] as const;
export const CONFIG_STAGES = [
  "group",
  "tiebreak",
  "quarterfinal",
  "semifinal",
  "third_place",
  "final",
] as const;

/** Flattens a config into input values; the inverse of `parseTournamentConfig`. */
export function configToValues(config: TournamentConfig): FormValues {
  const values: FormValues = {
    groupCount: String(config.groupCount),
    setPoints: String(config.setPoints),
    deuceMargin: String(config.deuceMargin),
    drawMode: config.drawMode,
    purgePhoneDays: String(config.purgePhoneDays),
  };
  for (const stage of CONFIG_STAGES) values[`bestOf.${stage}`] = String(config.bestOf[stage]);
  for (const pair of HANDICAP_PAIRS) {
    config.handicap[pair].forEach(
      (points, i) => (values[`handicap.${pair}.${i}`] = String(points)),
    );
  }
  return values;
}

const toNumber = (value: string | undefined) =>
  value !== undefined && /^\d+$/.test(value.trim()) ? Number(value) : Number.NaN;

const CONFIG_MESSAGES: [RegExp, string][] = [
  [/^handicap\./, "Nhập số nguyên từ 0."],
  [/^handicap$/, "Điểm chấp phải nhỏ hơn số điểm thắng một set."],
  [/^setPoints$/, "Nhập số điểm thắng một set, ví dụ 11."],
  [/^deuceMargin$/, "Nhập cách biệt tối thiểu, ví dụ 2."],
  [/^purgePhoneDays$/, "Nhập số ngày, từ 1."],
];

/** `base` supplies settings the form does not show (players advancing, Elo table). */
export function parseTournamentConfig(
  values: FormValues,
  base: TournamentConfig = DEFAULT_CONFIG,
): ParsedForm<TournamentConfig> {
  const result = tournamentConfigSchema.safeParse({
    ...base,
    groupCount: toNumber(values.groupCount),
    setPoints: toNumber(values.setPoints),
    deuceMargin: toNumber(values.deuceMargin),
    drawMode: values.drawMode,
    purgePhoneDays: toNumber(values.purgePhoneDays),
    bestOf: Object.fromEntries(CONFIG_STAGES.map((s) => [s, toNumber(values[`bestOf.${s}`])])),
    handicap: Object.fromEntries(
      HANDICAP_PAIRS.map((pair) => [
        pair,
        [0, 1, 2, 3, 4].map((i) => toNumber(values[`handicap.${pair}.${i}`])),
      ]),
    ),
  });
  if (result.success) return { ok: true, value: result.data };

  const errors: FieldErrors = {};
  for (const field of Object.keys(toFieldErrors(result.error))) {
    errors[field] =
      CONFIG_MESSAGES.find(([pattern]) => pattern.test(field))?.[1] ?? "Chọn một giá trị có sẵn.";
  }
  return { ok: false, errors };
}
