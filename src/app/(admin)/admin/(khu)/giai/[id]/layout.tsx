import { Suspense } from "react";

import { TabNav } from "@/components/ui/TabNav";
import { tournamentTitle } from "@/lib/copy";
import { adminTournamentPath } from "@/lib/routes";
import { getTournament } from "@/server/admin/tournaments";

const TABS = [
  ["", "Tổng quan"],
  ["/cau-hinh", "Cấu hình luật"],
  ["/dang-ky", "VĐV"],
  ["/boc-tham", "Bốc thăm"],
  ["/tran", "Trận vòng bảng"],
  ["/vong-loai", "Vòng loại"],
  ["/tong-ket", "Tổng kết"],
] as const;

type Props = LayoutProps<"/admin/giai/[id]">;

export default function TournamentLayout({ params, children }: Props) {
  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={<p className="min-h-18 text-ink-soft">Đang tải giải…</p>}>
        <Heading params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Heading({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const tournament = await getTournament(id);
  // The page itself answers with “not found”.
  if (!tournament) return null;
  return (
    <div>
      <p className="font-semibold">{tournamentTitle(tournament)}</p>
      <TabNav base={adminTournamentPath(id)} label="Các phần của giải" tabs={TABS} />
    </div>
  );
}
