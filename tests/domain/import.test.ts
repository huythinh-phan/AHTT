import { describe, expect, it } from "vitest";

import { nameKey, normalizePhone, parseCsv, readRegistrations } from "@/domain/import";

const rowsOf = (text: string) => {
  const result = readRegistrations(text);
  if (!result.ok) throw new Error(result.error);
  return result.rows;
};

describe("parseCsv", () => {
  it("handles BOM, quotes, commas and line breaks inside quotes, CRLF and blank lines", () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n,\r\n\r\nc,d')).toEqual([
      ["a", "b"],
      ['x, "y"', "1\n2"],
      ["c", "d"],
    ]);
  });
  it("detects semicolons and tabs", () => {
    expect(parseCsv("a;b\n1;2,5")).toEqual([
      ["a", "b"],
      ["1", "2,5"],
    ]);
    expect(parseCsv("a\tb\n1\t2")[1]).toEqual(["1", "2"]);
  });
});

it.each([
  ["0900 000 001", "0900000001"],
  ["+84 900.000.001", "0900000001"],
  ["84900000001", "0900000001"],
  ["900000001", "0900000001"],
  ["0123456789", null],
  ["09000", null],
  ["", null],
])("normalizePhone(%j) → %j", (input, expected) => expect(normalizePhone(input)).toBe(expected));

it("nameKey ignores accents, case, composition and spacing", () => {
  expect(nameKey("  ĐẶNG  Minh Trí ".normalize("NFD"))).toBe("dang minh tri");
});

describe("readRegistrations (FR-R1)", () => {
  it("reads a Google Form export with accents and an empty cluster", () => {
    const rows = rowsOf(
      [
        "Dấu thời gian,Họ và tên,Cụm nhà (nếu có),Số điện thoại (có Zalo)",
        "01/12/2026 10:00:00,  Nguyễn   Minh Trí,,0900000001",
        "01/12/2026 10:05:00,Lê Văn Cường,AH1,900000002",
      ].join("\n"),
    );
    expect(rows).toEqual([
      { line: 2, fullName: "Nguyễn Minh Trí", phone: "0900000001", cluster: null, issues: [] },
      { line: 3, fullName: "Lê Văn Cường", phone: "0900000002", cluster: "AH1", issues: [] },
    ]);
  });

  it("accepts headers without accents, in any order", () => {
    expect(rowsOf("SDT,Ho ten\n0900000001,An")).toMatchObject([
      { fullName: "An", phone: "0900000001", cluster: null },
    ]);
  });

  it("flags problems instead of dropping rows", () => {
    const rows = rowsOf(
      ["Họ tên,SĐT", ",0900000001", "An,123", "Bình,0900000001", "An,0900000003", "Chi,"].join(
        "\n",
      ),
    );
    expect(rows.map((r) => r.issues)).toEqual([
      ["NAME_MISSING"],
      ["PHONE_INVALID"],
      ["DUPLICATE_PHONE"],
      ["DUPLICATE_NAME"],
      [],
    ]);
  });

  it.each([
    ["", "EMPTY_FILE"],
    ["Họ tên,SĐT\n", "EMPTY_FILE"],
    ["Email,SĐT\na,b", "NAME_COLUMN_MISSING"],
    ["Họ tên,Email\na,b", "PHONE_COLUMN_MISSING"],
  ])("rejects %j with %s", (text, error) => {
    expect(readRegistrations(text)).toEqual({ ok: false, error });
  });
});
