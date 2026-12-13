import Link from "next/link";
import { Suspense } from "react";

import { buttonClass } from "@/components/ui/button";
import { describeChanges } from "@/lib/audit-format";
import { AUDIT_ACTION_LABEL } from "@/lib/copy";
import { formatDateTime } from "@/lib/datetime";
import { listAuditLog, type AuditEntry } from "@/server/admin/audit";

type Props = PageProps<"/admin/nhat-ky">;

export default function AuditLogPage({ searchParams }: Props) {
  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold text-table">Nhật ký</h1>
      <Suspense fallback={<p className="text-ink-soft">Đang tải nhật ký…</p>}>
        <AuditList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AuditList({ searchParams }: Pick<Props, "searchParams">) {
  const { trang } = await searchParams;
  const page = typeof trang === "string" && /^[1-9]\d{0,4}$/.test(trang) ? Number(trang) : 1;
  const { entries, hasMore } = await listAuditLog(page);

  if (entries.length === 0) {
    return <p>{page === 1 ? "Chưa có thao tác nào được ghi." : "Không còn thao tác cũ hơn."}</p>;
  }
  return (
    <div className="flex flex-col gap-6">
      <ol className="divide-y divide-net border-y border-net bg-line">
        {entries.map((entry) => (
          <AuditRow key={entry.id} entry={entry} />
        ))}
      </ol>
      <nav aria-label="Trang nhật ký" className="flex gap-3">
        {page > 1 && (
          <Link href={`/admin/nhat-ky?trang=${page - 1}`} className={buttonClass.secondary}>
            Mới hơn
          </Link>
        )}
        {hasMore && (
          <Link href={`/admin/nhat-ky?trang=${page + 1}`} className={buttonClass.secondary}>
            Cũ hơn
          </Link>
        )}
      </nav>
    </div>
  );
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  const changes = describeChanges(entry.before, entry.after);
  return (
    <li className="flex flex-col gap-1 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <span className="font-semibold">
          {AUDIT_ACTION_LABEL[entry.action] ?? entry.action}
          {entry.subject && `: ${entry.subject}`}
        </span>
        <time dateTime={entry.createdAt} className="text-sm text-ink-soft tabular-nums">
          {formatDateTime(entry.createdAt)}
        </time>
      </div>
      <span className="text-sm text-ink-soft">{entry.actor}</span>
      {entry.reason && <p>Lý do: {entry.reason}</p>}
      {changes.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-table">Xem thay đổi</summary>
          <dl className="grid gap-x-6 gap-y-2 pb-2 sm:grid-cols-[14rem_1fr]">
            {changes.map((change) => (
              <div key={change.label} className="contents">
                <dt className="font-semibold">{change.label}</dt>
                <dd className="min-w-0 wrap-break-word">
                  {change.before !== null && (
                    <>
                      <span className="sr-only">Trước: </span>
                      <del className="text-ink-soft">{change.before}</del>{" "}
                    </>
                  )}
                  <span className="sr-only">Sau: </span>
                  {change.after ?? "Để trống"}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </li>
  );
}
