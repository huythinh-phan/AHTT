import { isAuthorizedCronRequest } from "@/server/cron";
import { getServiceClient } from "@/server/db";
import { getServerEnv } from "@/server/env";

/**
 * Daily ping so the free Supabase project is not paused for inactivity (docs/05 §1).
 * Scheduled in vercel.json. GET route handlers are dynamic by default in Next.js 16.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request.headers.get("authorization"), getServerEnv().CRON_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { error } = await getServiceClient()
    .from("tournaments")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("keep-alive: database ping failed", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true });
}
