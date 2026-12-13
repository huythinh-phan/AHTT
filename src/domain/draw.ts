import { createRng, shuffle } from "./rng";
import type { DrawMode, Rank } from "./types";

export type DrawEntry = { id: string; rank: Rank };

/** Default group count (docs/04 §6.1); null = too few players for groups + knockout. */
export function suggestGroupCount(playerCount: number): 2 | 4 | null {
  if (playerCount >= 12) return 4;
  return playerCount >= 6 ? 2 : null;
}

/** Group sizes differing by at most 1, larger groups first (docs/04 §6.1). */
export function splitSizes(playerCount: number, groupCount: number): number[] {
  // Two players per group advance, so fewer than that cannot fill the bracket.
  if (playerCount < groupCount * 2) {
    throw new RangeError(`splitSizes: ${playerCount} players cannot fill ${groupCount} groups`);
  }
  const base = Math.floor(playerCount / groupCount);
  const extra = playerCount % groupCount;
  return Array.from({ length: groupCount }, (_, i) => base + (i < extra ? 1 : 0));
}

/**
 * Draw players into groups (docs/04 §6.2). Same entries (in order), seed and mode → same result.
 * Returns player ids per group, in draw order.
 */
export function drawGroups(
  entries: readonly DrawEntry[],
  groupCount: number,
  seed: string,
  mode: DrawMode,
): string[][] {
  if (new Set(entries.map((e) => e.id)).size !== entries.length) {
    throw new Error("drawGroups: duplicate player");
  }
  const sizes = splitSizes(entries.length, groupCount);
  const rng = createRng(seed);

  if (mode === "random") {
    const ids = shuffle(entries, rng).map((e) => e.id);
    let offset = 0;
    return sizes.map((size) => ids.slice(offset, (offset += size)));
  }

  // Deal rank by rank, cycling through the groups without restarting. Every rank, and every group
  // size, then differs by at most 1 between groups.
  const groups: string[][] = sizes.map(() => []);
  let next = 0;
  for (const rank of ["A", "B", "C"] as const) {
    for (const entry of shuffle(
      entries.filter((e) => e.rank === rank),
      rng,
    )) {
      groups[next++ % groupCount]!.push(entry.id);
    }
  }
  // Dealing always starts at the first group, so shuffle groups of equal size; otherwise the top
  // rank would always land in group A.
  return [...new Set(sizes)].flatMap((size) =>
    shuffle(
      groups.filter((g) => g.length === size),
      rng,
    ),
  );
}

/** Random order used to settle a tie that extra matches could not (D-12). */
export function drawOrder(ids: readonly string[], seed: string): string[] {
  return shuffle(ids, createRng(seed));
}
