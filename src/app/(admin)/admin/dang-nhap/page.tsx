import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components/admin/LoginForm";
import { signIn } from "@/server/admin/session-actions";
import { AUTH_FAILURE_MESSAGE } from "@/server/authorize";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị – Bóng bàn AH",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/admin/dang-nhap">;

export default function LoginPage({ searchParams }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-3xl font-extrabold text-table">Đăng nhập quản trị</h1>
      <Suspense fallback={null}>
        <AccessNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm action={signIn} />
    </main>
  );
}

async function AccessNotice({ searchParams }: Pick<Props, "searchParams">) {
  const { loi } = await searchParams;
  if (loi !== "khong-co-quyen") return null;
  return <p className="font-semibold text-rubber">{AUTH_FAILURE_MESSAGE.not_admin}</p>;
}
