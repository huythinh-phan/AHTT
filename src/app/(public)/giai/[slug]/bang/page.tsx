import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GroupTable } from "@/components/public/GroupTable";
import { getPublicTournament } from "@/server/public/tournaments";

type Props = PageProps<"/giai/[slug]/bang">;

export default function GroupsPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Đang tải bảng đấu…</p>}>
      <Groups params={params} />
    </Suspense>
  );
}

async function Groups({ params }: Pick<Props, "params">) {
  const tournament = await getPublicTournament((await params).slug);
  if (!tournament) notFound();
  const { groups } = tournament.view;
  return (
    <div className="flex flex-col gap-10">
      <h1 className="sr-only">Bảng đấu</h1>
      {groups.length === 0 && <p>Giải chưa bốc thăm. Bảng đấu sẽ có ở đây sau khi bốc thăm.</p>}
      {groups.map((group) => (
        <GroupTable key={group.id} group={group} />
      ))}
    </div>
  );
}
