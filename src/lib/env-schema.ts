import { z } from "zod";

/**
 * Environment variable schemas (docs/05 §6). Pure: takes a source object so it can be tested
 * without touching `process.env`.
 */

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.url(),
});

export const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  CRON_SECRET: z.string().min(16, "CRON_SECRET phải dài ít nhất 16 ký tự"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Secrets must never be exposed to the browser via the NEXT_PUBLIC_ prefix. */
export const SECRET_KEYS = ["SUPABASE_SERVICE_ROLE_KEY", "CRON_SECRET"] as const;

export class EnvError extends Error {
  constructor(public readonly issues: string[]) {
    super(
      `Thiếu hoặc sai biến môi trường:\n${issues.map((i) => `  - ${i}`).join("\n")}\n` +
        `Xem .env.example và docs/05-kien-truc-ky-thuat.md §6.`,
    );
    this.name = "EnvError";
  }
}

function parseWith<T extends z.ZodType>(schema: T, source: Record<string, string | undefined>) {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new EnvError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  }
  return result.data as z.infer<T>;
}

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  return parseWith(publicEnvSchema, source);
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const leaked = SECRET_KEYS.filter((key) => source[`NEXT_PUBLIC_${key}`] !== undefined);
  if (leaked.length > 0) {
    throw new EnvError(
      leaked.map((key) => `NEXT_PUBLIC_${key}: biến bí mật không được có tiền tố NEXT_PUBLIC_`),
    );
  }
  return parseWith(serverEnvSchema, source);
}
