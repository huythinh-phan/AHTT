// Temporary landing page for M0. The real public pages are built in M6 (agent/tasks.md T-604).
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-4xl font-extrabold text-(--color-table)">Bóng bàn AH</h1>
      <p className="text-lg leading-relaxed">
        Trang quản lý giải bóng bàn của CLB Bóng bàn AH đang được xây dựng. Lịch, bảng đấu và kết
        quả sẽ có ở đây.
      </p>
    </main>
  );
}
