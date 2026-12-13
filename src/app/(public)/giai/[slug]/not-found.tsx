import Link from "next/link";

export default function TournamentNotFound() {
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="font-score text-5xl font-bold text-table">Không tìm thấy giải này</h1>
      <p>Đường dẫn có thể sai, hoặc giải chưa được công bố.</p>
      <Link href="/giai" className="font-semibold text-table underline">
        Xem các giải
      </Link>
    </div>
  );
}
