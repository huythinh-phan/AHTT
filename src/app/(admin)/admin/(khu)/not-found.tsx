import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

export default function TournamentNotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-extrabold text-table">Không tìm thấy giải này</h1>
      <p>Giải có thể đã bị xóa, hoặc đường dẫn bị sai.</p>
      <Link href="/admin" className={buttonClass.secondary}>
        Xem các giải
      </Link>
    </div>
  );
}
