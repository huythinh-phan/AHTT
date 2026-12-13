"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionState } from "@/lib/action-state";
import { ADMIN_HOME, LOGIN_PATH } from "@/lib/routes";

import { AUTH_FAILURE_MESSAGE, isAdminRole } from "../authorize";
import { getServiceClient } from "../db";
import { createSessionClient } from "../session";

const credentialsSchema = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1),
});

export async function signIn(_previous: ActionState, form: FormData): Promise<ActionState> {
  const email = form.get("email");
  const values = { email: typeof email === "string" ? email : "" };
  const parsed = credentialsSchema.safeParse({ email, password: form.get("password") });
  if (!parsed.success) {
    return { status: "error", message: "Nhập email và mật khẩu để đăng nhập.", values };
  }

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const message =
      error.status === 429
        ? "Thử quá nhiều lần. Đợi vài phút rồi đăng nhập lại."
        : error.code === "invalid_credentials"
          ? "Email hoặc mật khẩu không đúng."
          : "Chưa đăng nhập được do lỗi kết nối. Thử lại sau ít phút.";
    return { status: "error", message, values };
  }

  const { data: row, error: roleError } = await getServiceClient()
    .from("admin_users")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (roleError || !isAdminRole(row?.role)) {
    await supabase.auth.signOut({ scope: "local" });
    if (roleError) throw new Error(`Không đọc được quyền quản trị: ${roleError.message}`);
    return { status: "error", message: AUTH_FAILURE_MESSAGE.not_admin, values };
  }
  redirect(ADMIN_HOME);
}

export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(LOGIN_PATH);
}
