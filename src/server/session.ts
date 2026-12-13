import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { getServerEnv } from "./env";

/**
 * Cookie-bound Supabase client used ONLY for authentication (who is signed in).
 * It uses the anon key, so RLS blocks it from every table by design.
 *
 * Reads `cookies()`: with Cache Components, a page that calls this must render the caller
 * behind <Suspense> (node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md).
 */
export async function createSessionClient() {
  const env = getServerEnv();
  const cookieStore = await cookies();
  // Supabase compares the session expiry with Date.now(), which Next.js refuses during prefetch
  // renders. This keeps everything that depends on the session out of them.
  await io();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy (T-201)
          // refreshes the session, so ignoring the write here is safe.
        }
      },
    },
  });
}
