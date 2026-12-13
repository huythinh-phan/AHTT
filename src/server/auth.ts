import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import {
  authorize,
  AuthorizationError,
  type AdminRole,
  type AdminSession,
  type AuthDecision,
  type AuthFailure,
} from "./authorize";
import { LOGIN_PATH } from "@/lib/routes";

import { getServiceClient } from "./db";
import { createSessionClient } from "./session";

/**
 * The signed-in user and their admin role, read once per request (layout and page both need it).
 * Never trusts client-supplied data.
 */
const getIdentity = cache(async () => {
  const supabase = await createSessionClient();
  // getUser() validates the session against the Auth server (not just the cookie).
  const { data, error } = await supabase.auth.getUser();
  const user = error ? null : data.user;
  if (!user) return { user: null, role: null };

  const { data: row, error: roleError } = await getServiceClient()
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (roleError) throw new Error(`Không đọc được quyền quản trị: ${roleError.message}`);

  return { user: { id: user.id, email: user.email ?? null }, role: row?.role ?? null };
});

async function decide(required: AdminRole): Promise<AuthDecision> {
  const { user, role } = await getIdentity();
  return authorize(user, role, required);
}

function reject(reason: AuthFailure): never {
  if (reason === "unauthenticated") redirect(LOGIN_PATH);
  if (reason === "not_admin") redirect(`${LOGIN_PATH}?loi=khong-co-quyen`);
  throw new AuthorizationError(reason);
}

/** The current admin session, or null. For UI that adapts to the signed-in state. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const decision = await decide("admin");
  return decision.ok ? decision.session : null;
}

/**
 * Guard for every admin page and server action (agent/AGENTS.md rule 5).
 * Not signed in, or signed in without an admin role → redirect to login.
 */
export async function requireAdmin(): Promise<AdminSession> {
  const decision = await decide("admin");
  if (decision.ok) return decision.session;
  return reject(decision.reason);
}

/** Guard for destructive operations: deleting tournaments, moving status backwards. */
export async function requireSuperAdmin(): Promise<AdminSession> {
  const decision = await decide("super_admin");
  if (decision.ok) return decision.session;
  return reject(decision.reason);
}
