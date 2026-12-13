import { describe, expect, it } from "vitest";

import { AuthorizationError, authorize } from "@/server/authorize";

const user = { id: "11111111-1111-1111-1111-111111111111", email: "admin@example.com" };

describe("authorize (T-004)", () => {
  it("rejects when nobody is signed in", () => {
    expect(authorize(null, "super_admin", "admin")).toEqual({
      ok: false,
      reason: "unauthenticated",
    });
  });

  it("rejects a signed-in user who is not in admin_users", () => {
    expect(authorize(user, null, "admin")).toEqual({ ok: false, reason: "not_admin" });
  });

  it("rejects an unknown role value from the database", () => {
    expect(authorize(user, "owner", "admin")).toEqual({ ok: false, reason: "not_admin" });
  });

  it("allows an admin for admin operations", () => {
    expect(authorize(user, "admin", "admin")).toEqual({
      ok: true,
      session: { userId: user.id, email: user.email, role: "admin" },
    });
  });

  it("does not let an admin do super-admin operations", () => {
    expect(authorize(user, "admin", "super_admin")).toEqual({
      ok: false,
      reason: "insufficient_role",
    });
  });

  it("allows a super admin everywhere", () => {
    expect(authorize(user, "super_admin", "admin").ok).toBe(true);
    expect(authorize(user, "super_admin", "super_admin").ok).toBe(true);
  });

  it("normalizes a missing email to null", () => {
    const decision = authorize({ id: user.id }, "admin", "admin");
    expect(decision.ok && decision.session.email).toBeNull();
  });

  it("explains failures in Vietnamese", () => {
    expect(new AuthorizationError("not_admin").message).toBe(
      "Tài khoản này không có quyền quản trị.",
    );
  });
});
