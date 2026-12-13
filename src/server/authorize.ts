/**
 * Pure authorization decision (no framework imports) so it can be unit-tested.
 * Roles come from `admin_users` (docs/02 §2, D-02).
 */

export type AdminRole = "super_admin" | "admin";

export type AdminSession = {
  userId: string;
  email: string | null;
  role: AdminRole;
};

export type AuthFailure = "unauthenticated" | "not_admin" | "insufficient_role";

export type AuthDecision = { ok: true; session: AdminSession } | { ok: false; reason: AuthFailure };

const ROLE_LEVEL: Record<AdminRole, number> = { admin: 1, super_admin: 2 };

export function isAdminRole(value: unknown): value is AdminRole {
  return value === "admin" || value === "super_admin";
}

export function authorize(
  user: { id: string; email?: string | null } | null,
  adminRole: unknown,
  required: AdminRole,
): AuthDecision {
  if (!user) return { ok: false, reason: "unauthenticated" };
  if (!isAdminRole(adminRole)) return { ok: false, reason: "not_admin" };
  if (ROLE_LEVEL[adminRole] < ROLE_LEVEL[required]) {
    return { ok: false, reason: "insufficient_role" };
  }
  return { ok: true, session: { userId: user.id, email: user.email ?? null, role: adminRole } };
}

export const AUTH_FAILURE_MESSAGE: Record<AuthFailure, string> = {
  unauthenticated: "Bạn cần đăng nhập để tiếp tục.",
  not_admin: "Tài khoản này không có quyền quản trị.",
  insufficient_role: "Chỉ quản trị viên cao nhất mới làm được thao tác này.",
};

export class AuthorizationError extends Error {
  constructor(public readonly reason: AuthFailure) {
    super(AUTH_FAILURE_MESSAGE[reason]);
    this.name = "AuthorizationError";
  }
}
