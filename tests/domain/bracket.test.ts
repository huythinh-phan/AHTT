import { describe, expect, it } from "vitest";

import seed from "../../docs/data/ah14-seed.json";
import {
  addThirdPlaceMatch,
  buildBracket,
  fillFromStandings,
  setWinner,
  sourceLabel,
  type KnockoutMatch,
} from "@/domain/bracket";
import { computePlacements } from "@/domain/placements";

const four = () =>
  fillFromStandings(buildBracket(4), {
    A: ["A1", "A2"],
    B: ["B1", "B2"],
    C: ["C1", "C2"],
    D: ["D1", "D2"],
  });
const get = (b: KnockoutMatch[], slot: string) => b.find((m) => m.slot === slot)!;
const p1Wins = (b: KnockoutMatch[], ...slots: string[]) =>
  slots.reduce((acc, slot) => setWinner(acc, slot, "p1").bracket, b);
const QF = ["TK1", "TK2", "TK3", "TK4"];

describe("buildBracket (04 §8)", () => {
  it("4 groups: matches the AH14 Excel bracket", () => {
    expect(
      buildBracket(4).map((m) => ({
        slot: m.slot,
        stage: m.stage,
        p1: sourceLabel(m.sources.p1),
        p2: sourceLabel(m.sources.p2),
      })),
    ).toEqual(seed.bracket.map(({ winnerTo: _w, ...m }) => m));
  });

  it("2 groups: crossed semifinals", () => {
    const b = fillFromStandings(buildBracket(2), { A: ["A1", "A2"], B: ["B1", "B2"] });
    expect(b.map((m) => [m.slot, m.p1, m.p2])).toEqual([
      ["BK1", "A1", "B2"],
      ["BK2", "B1", "A2"],
      ["CK", null, null],
    ]);
  });

  it("needs every group", () => {
    expect(() => fillFromStandings(buildBracket(2), { A: ["A1", "A2"] })).toThrow(/group B/);
  });
});

describe("setWinner (04 §8.3)", () => {
  it("moves winners forward", () => {
    const b = p1Wins(four(), ...QF);
    expect([get(b, "BK1").p1, get(b, "BK1").p2]).toEqual(["A1", "C1"]);
    expect([get(b, "BK2").p1, get(b, "BK2").p2]).toEqual(["B1", "D1"]);
  });

  it("clears every later result that depended on a changed one", () => {
    const b = addThirdPlaceMatch(p1Wins(four(), ...QF, "BK1", "BK2"));
    const done = p1Wins(b, "H3", "CK");
    const { bracket, clearedSlots } = setWinner(done, "TK1", "p2");
    expect([...clearedSlots].sort()).toEqual(["BK1", "CK", "H3"]);
    expect(get(bracket, "BK1")).toMatchObject({ p1: "B2", p2: "C1", winner: null });
    expect(get(bracket, "CK")).toMatchObject({ p1: null, p2: "B1", winner: null });
    expect(get(bracket, "H3")).toMatchObject({ p1: null, p2: "D1", winner: null });
    expect(get(bracket, "BK2").winner).toBe("p1");
  });

  it("keeps later results when the winner is unchanged, and never mutates its input", () => {
    const b = p1Wins(four(), ...QF, "BK1");
    const copy = structuredClone(b);
    expect(setWinner(b, "TK1", "p1")).toEqual({ bracket: b, clearedSlots: [] });
    setWinner(b, "TK1", "p2");
    expect(b).toEqual(copy);
  });

  it("rejects unknown slots and matches without two players", () => {
    expect(() => setWinner(four(), "TK9", "p1")).toThrow(/unknown/);
    expect(() => setWinner(four(), "CK", "p1")).toThrow(/two players/);
  });
});

describe("third place and placements (04 §8.4, §10)", () => {
  const semisDone = () => p1Wins(four(), ...QF, "BK1", "BK2");
  const exits = ["A3", "B3"];
  const table = (b: KnockoutMatch[]) =>
    computePlacements(b, exits).map((p) => [p.id, p.place, p.label]);

  it("shared third place", () => {
    expect(table(p1Wins(semisDone(), "CK"))).toEqual([
      ["A1", 1, "Vô địch"],
      ["B1", 2, "Á quân"],
      ["C1", 3, "Đồng hạng 3"],
      ["D1", 3, "Đồng hạng 3"],
      ["B2", 5, "Tứ kết"],
      ["D2", 5, "Tứ kết"],
      ["A2", 5, "Tứ kết"],
      ["C2", 5, "Tứ kết"],
      ["A3", 9, "Vòng bảng"],
      ["B3", 9, "Vòng bảng"],
    ]);
  });

  it("third-place match", () => {
    const b = addThirdPlaceMatch(semisDone());
    const done = setWinner(p1Wins(b, "CK"), "H3", "p2").bracket;
    expect(table(done).slice(2, 4)).toEqual([
      ["D1", 3, "Hạng 3"],
      ["C1", 4, "Hạng 4"],
    ]);
  });

  it("refuses unfinished brackets, early or duplicate third-place matches", () => {
    expect(() => computePlacements(semisDone(), [])).toThrow(/CK/);
    expect(() => addThirdPlaceMatch(four())).toThrow(/BK1/);
    expect(() => addThirdPlaceMatch(addThirdPlaceMatch(semisDone()))).toThrow(/already/);
  });
});
