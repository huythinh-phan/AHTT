"use client";

import { buttonClass } from "@/components/ui/button";

export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-extrabold text-table">Trang này chưa tải được</h1>
      <p>Máy chủ hoặc cơ sở dữ liệu chưa phản hồi, hoặc bạn không có quyền làm thao tác này.</p>
      <button type="button" onClick={() => retry()} className={buttonClass.primary}>
        Tải lại
      </button>
    </div>
  );
}
