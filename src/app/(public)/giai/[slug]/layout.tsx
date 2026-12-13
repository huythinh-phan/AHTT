import type { Metadata } from "next";
import { Suspense } from "react";

import { StatusNote } from "@/components/public/StatusNote";
import { TabNav } from "@/components/ui/TabNav";
import { formatDateTime } from "@/lib/datetime";
import { publicTournamentPath } from "@/lib/routes";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = LayoutProps<"/giai/[slug]">;

/** Title and description matter because links are shared in Zalo groups. */
export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) return { title: "Không tìm thấy giải – Bóng bàn AH" };
  const title = `${tournament.title} – Bóng bàn AH`;
  const description = [formatDateTime(tournament.startsAt), tournament.venue]
    .filter(Boolean)
    .join(", ");
  return { title, description, openGraph: { title, description, locale: "vi_VN" } };
}

export default function TournamentLayout({ params, children }: Props) {
  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={<p className="min-h-36">Đang tải giải…</p>}>
        <Heading params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Heading({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const tournament = await getPublicTournament(slug);
  // The page itself answers with “not found”.
  if (!tournament) return null;
  const drawn = tournament.view.groups.length > 0;
  const tabs: [string, string][] = [["", "Thông tin"]];
  if (drawn) {
    tabs.push(["/lich", "Lịch"], ["/bang", "Bảng đấu"], ["/so-do", "Sơ đồ nhánh"]);
  }
  if (tournament.status === "completed") tabs.push(["/tong-ket", "Tổng kết"]);
  tabs.push(["/vdv", "VĐV"]);
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="font-score text-4xl leading-none font-bold text-table sm:text-5xl">
        {tournament.title}
      </p>
      <StatusNote status={tournament.status} resultsPublic={tournament.resultsPublic} />
      <div className="w-full">
        <TabNav base={publicTournamentPath(slug)} label="Các phần của giải" tabs={tabs} />
      </div>
    </div>
  );
}
