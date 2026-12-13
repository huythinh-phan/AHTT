/**
 * Fail fast in production when environment variables are missing (agent/tasks.md T-002).
 * In development the check is lazy (first use) so the app can start before Supabase is set up.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { parseServerEnv } = await import("./lib/env-schema");
  parseServerEnv(process.env);
}
