import { parsePublicEnv, type PublicEnv } from "./env-schema";

let cached: PublicEnv | undefined;

/**
 * Public (browser-safe) environment. Each variable is referenced literally so Next.js can
 * inline it into client bundles.
 */
export function getPublicEnv(): PublicEnv {
  cached ??= parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  return cached;
}
