import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start gap-3 px-4 py-16">
      <h1 className="font-score text-5xl font-bold text-table">Không có trang này</h1>
      <Link href="/" className="font-semibold text-table underline">
        Về trang chủ
      </Link>
    </main>
  );
}
