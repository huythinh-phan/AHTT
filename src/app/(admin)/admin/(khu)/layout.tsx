import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { signOut } from "@/server/admin/session-actions";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = {
  title: "Quản trị – Bóng bàn AH",
  robots: { index: false, follow: false },
};

const linkClass = "inline-flex min-h-11 items-center font-semibold hover:underline";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b-4 border-line bg-table text-line">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 px-4 py-2">
          <Link href="/admin" className={`${linkClass} text-lg font-extrabold`}>
            Bóng bàn AH
          </Link>
          <nav aria-label="Quản trị" className="flex gap-x-5">
            <Link href="/admin" className={linkClass}>
              Các giải
            </Link>
            <Link href="/admin/nhat-ky" className={linkClass}>
              Nhật ký
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-x-4">
            <Suspense fallback={null}>
              <SignedInAs />
            </Suspense>
            <form action={signOut}>
              <button type="submit" className={linkClass}>
                Đăng xuất
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}

async function SignedInAs() {
  const { email } = await requireAdmin();
  return <span className="hidden text-sm sm:inline">{email}</span>;
}
