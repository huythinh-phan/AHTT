import type { Rank } from "@/domain/types";

const SHAPE: Record<Rank, string> = {
  A: "rounded-full",
  B: "rounded-[3px]",
  C: "rotate-45 scale-85 rounded-[3px]",
};

/** Rank letter in its own shape (circle, square, diamond), so it never relies on colour. */
export function RankMark({ rank }: { rank: Rank | null }) {
  if (!rank) return null;
  return (
    <span
      className={`inline-grid size-5 shrink-0 place-items-center border-2 border-table bg-line align-middle ${SHAPE[rank]}`}
    >
      <span className="sr-only">hạng </span>
      <span
        className={`text-xs leading-none font-extrabold text-table ${rank === "C" ? "-rotate-45" : ""}`}
      >
        {rank}
      </span>
    </span>
  );
}
