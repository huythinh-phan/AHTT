import { z } from "zod";

/** Per-tournament rules stored in `tournaments.config` (docs/06 §4). */

const bestOf = z.union([z.literal(1), z.literal(3), z.literal(5)]);
/** One entry per set of the longest match (BO5); shorter matches use the first entries. */
const handicapPoints = z.array(z.int().min(0)).length(5);

export const tournamentConfigSchema = z
  .object({
    // Only the 2- and 4-group brackets are defined (docs/04 §8, A-11).
    groupCount: z.union([z.literal(2), z.literal(4)]),
    advancePerGroup: z.literal(2),
    bestOf: z.object({
      group: bestOf,
      tiebreak: bestOf,
      quarterfinal: bestOf,
      semifinal: bestOf,
      third_place: bestOf,
      final: bestOf,
    }),
    setPoints: z.int().min(1),
    deuceMargin: z.int().min(1),
    handicap: z.object({
      "A>B": handicapPoints,
      "A>C": handicapPoints,
      "B>C": handicapPoints,
    }),
    drawMode: z.enum(["random", "spread_rank"]),
    elo: z.object({
      initial: z.object({ A: z.int(), B: z.int(), C: z.int() }),
      points: z.object({
        "Vô địch": z.int(),
        "Á quân": z.int(),
        "Hạng 3": z.int(),
        "Hạng 4": z.int(),
        "Đồng hạng 3": z.int(),
        "Tứ kết": z.int(),
        "Vòng bảng": z.int(),
      }),
    }),
    purgePhoneDays: z.int().min(1),
  })
  .refine((c) => Object.values(c.handicap).every((row) => row.every((n) => n < c.setPoints)), {
    path: ["handicap"],
    message: "Điểm chấp phải nhỏ hơn số điểm của một set",
  });

export type TournamentConfig = z.infer<typeof tournamentConfigSchema>;

export const DEFAULT_CONFIG: TournamentConfig = {
  groupCount: 4,
  advancePerGroup: 2,
  bestOf: { group: 3, tiebreak: 1, quarterfinal: 5, semifinal: 5, third_place: 5, final: 5 },
  setPoints: 11,
  deuceMargin: 2,
  handicap: {
    "A>B": [2, 2, 2, 2, 2],
    "A>C": [3, 2, 3, 2, 3],
    "B>C": [2, 2, 2, 2, 2],
  },
  drawMode: "random",
  elo: {
    initial: { A: 1200, B: 1100, C: 1000 },
    points: {
      "Vô địch": 30,
      "Á quân": 20,
      "Hạng 3": 12,
      "Hạng 4": 8,
      "Đồng hạng 3": 10,
      "Tứ kết": 4,
      "Vòng bảng": 0,
    },
  },
  purgePhoneDays: 30,
};
