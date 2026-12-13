import type { KnockoutMatch } from "./bracket";
import type { TournamentConfig } from "./config-schema";

export type PlacementLabel = keyof TournamentConfig["elo"]["points"];
export type Placement = { id: string; place: number; label: PlacementLabel };

/**
 * Final table (docs/04 §10). Third place is shared unless the bracket has a third-place match.
 * Players sharing a label share a place: quarterfinal losers are 5th; group-stage exits come right
 * after everyone who reached the knockout (their position in the group is in the group table).
 */
export function computePlacements(
  bracket: readonly KnockoutMatch[],
  groupStageExits: readonly string[],
): Placement[] {
  const out: Placement[] = [];
  const thirdPlaceMatch = bracket.some((m) => m.stage === "third_place");

  for (const m of bracket) {
    if (!m.winner || !m.p1 || !m.p2) {
      throw new Error(`computePlacements: ${m.slot} has no result`);
    }
    const [winner, loser] = m.winner === "p1" ? [m.p1, m.p2] : [m.p2, m.p1];
    if (m.stage === "final") {
      out.push(
        { id: winner, place: 1, label: "Vô địch" },
        { id: loser, place: 2, label: "Á quân" },
      );
    } else if (m.stage === "third_place") {
      out.push({ id: winner, place: 3, label: "Hạng 3" }, { id: loser, place: 4, label: "Hạng 4" });
    } else if (m.stage === "semifinal" && !thirdPlaceMatch) {
      out.push({ id: loser, place: 3, label: "Đồng hạng 3" });
    } else if (m.stage === "quarterfinal") {
      out.push({ id: loser, place: 5, label: "Tứ kết" });
    }
  }

  const exitPlace = out.length + 1;
  for (const id of groupStageExits) out.push({ id, place: exitPlace, label: "Vòng bảng" });
  return out.sort((a, b) => a.place - b.place);
}
