"use client";

import { buttonClass } from "@/components/ui/button";

export default function PublicError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="font-score text-5xl font-bold text-table">Không tải được trang</h1>
      <p>Có thể mạng đang chậm hoặc máy chủ đang bận.</p>
      <button type="button" onClick={retry} className={buttonClass.primary}>
        Tải lại
      </button>
    </div>
  );
}
