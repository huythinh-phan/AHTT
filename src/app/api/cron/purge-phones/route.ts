import { isAuthorizedCronRequest } from "@/server/cron";
import { getServiceClient } from "@/server/db";
import { getServerEnv } from "@/server/env";

/** Daily: delete phone numbers and clusters past their retention date (A-08, FR-R6). */
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request.headers.get("authorization"), getServerEnv().CRON_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { data, error } = await getServiceClient().rpc("purge_expired_contacts");
  if (error) {
    console.error("purge-phones failed", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true, purged: data });
}
