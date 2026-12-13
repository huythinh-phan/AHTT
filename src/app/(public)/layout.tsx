import Link from "next/link";

const linkClass = "inline-flex min-h-11 items-center font-semibold hover:underline";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="inline-flex min-h-11 items-center text-lg font-extrabold">
          Bóng bàn AH
        </Link>
        <nav aria-label="Trang" className="flex gap-x-5">
          <Link href="/giai" className={linkClass}>
            Các giải
          </Link>
          <Link href="/luat" className={linkClass}>
            Luật
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-16">{children}</main>
      <footer className="border-t border-net">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-3 text-sm">
          <p>CLB Bóng bàn AH. Đến đúng giờ, chơi đẹp, bắt tay đối thủ.</p>
          <Link href="/admin" className="inline-flex min-h-11 items-center underline">
            Dành cho ban tổ chức
          </Link>
        </div>
      </footer>
    </>
  );
}
