import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./db-types";
import { getServerEnv } from "./env";

let serviceClient: SupabaseClient<Database> | undefined;

/**
 * Service-role client: bypasses RLS. This is the ONLY way the app reads/writes tables
 * (docs/05 §2, A-15). Never pass it, or data it reads, to client components without going
 * through a public DTO (src/server/public) or an admin guard (src/server/auth).
 */
export function getServiceClient(): SupabaseClient<Database> {
  if (!serviceClient) {
    const env = getServerEnv();
    serviceClient = createClient<Database>(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      },
    );
  }
  return serviceClient;
}
