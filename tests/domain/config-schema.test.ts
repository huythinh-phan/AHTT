import { describe, expect, it } from "vitest";

import seed from "../../docs/data/ah14-seed.json";
import { DEFAULT_CONFIG, tournamentConfigSchema } from "@/domain/config-schema";

describe("config-schema (docs/06 §4)", () => {
  it("accepts the AH14 config, which equals the defaults", () => {
    expect(tournamentConfigSchema.parse(seed.tournament.config)).toEqual(DEFAULT_CONFIG);
  });

  const { "A>C": _removed, ...incomplete } = DEFAULT_CONFIG.handicap;
  it.each([
    ["missing handicap table", { ...DEFAULT_CONFIG, handicap: undefined }],
    ["missing handicap pair", { ...DEFAULT_CONFIG, handicap: incomplete }],
    ["even best-of", { ...DEFAULT_CONFIG, bestOf: { ...DEFAULT_CONFIG.bestOf, group: 4 } }],
    ["3 groups (no bracket defined)", { ...DEFAULT_CONFIG, groupCount: 3 }],
    [
      "handicap as large as a set",
      { ...DEFAULT_CONFIG, handicap: { ...DEFAULT_CONFIG.handicap, "A>B": [11, 2, 2, 2, 2] } },
    ],
  ])("rejects %s", (_label, config) => {
    expect(tournamentConfigSchema.safeParse(config).success).toBe(false);
  });
});
