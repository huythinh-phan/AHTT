import type { TournamentStatus } from "@/domain/lifecycle";

type Listed = { status: TournamentStatus; startsAt: string };

/**
 * The tournament the home page opens with: one being played, else the next one being prepared,
 * else the latest finished.
 */
export function pickCurrent<T extends Listed>(tournaments: readonly T[]): T | null {
  const byStart = [...tournaments].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return (
    byStart.find((t) => t.status === "ongoing") ??
    byStart.find((t) => t.status !== "completed") ??
    byStart.at(-1) ??
    null
  );
}
