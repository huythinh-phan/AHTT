// Creates an admin account on the Supabase project in .env.local.
// Usage: npm run admin:create -- <email> [super_admin|admin]
import { createInterface } from "node:readline/promises";

import { createClient } from "@supabase/supabase-js";

const [email, role = "super_admin"] = process.argv.slice(2);
if (!email || !["super_admin", "admin"].includes(role)) {
  console.error("Cách dùng: npm run admin:create -- <email> [super_admin|admin]");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const prompt = createInterface({ input: process.stdin, output: process.stdout });
const password = await prompt.question(`Mật khẩu cho ${email} trên ${url} (ít nhất 8 ký tự): `);
prompt.close();
if (password.length < 8) {
  console.error("Mật khẩu quá ngắn.");
  process.exit(1);
}

const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) {
  console.error(`Không tạo được tài khoản: ${error.message}`);
  process.exit(1);
}
const { error: roleError } = await db.from("admin_users").insert({ user_id: data.user.id, role });
if (roleError) {
  await db.auth.admin.deleteUser(data.user.id);
  console.error(`Không gán được quyền: ${roleError.message}`);
  process.exit(1);
}
console.log(`Đã tạo ${role}: ${email}. Đăng nhập tại /admin/dang-nhap.`);
