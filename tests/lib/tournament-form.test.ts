import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { formatDateTime, fromLocalInput, toLocalInput } from "@/lib/datetime";
import { slugify, uniqueSlug } from "@/lib/slug";
import {
  configToValues,
  formValues,
  parseTournamentConfig,
  parseTournamentInfo,
} from "@/lib/tournament-form";

const info = {
  name: "  Bóng bàn AH ",
  edition: "15",
  starts_at: "2027-01-10T15:00",
  venue: "",
  description: "",
  registration_fee: "15000",
};

const infoErrors = (change: Record<string, string>) => {
  const result = parseTournamentInfo({ ...info, ...change });
  return result.ok ? {} : result.errors;
};

describe("slug", () => {
  it.each([
    ["Bóng bàn AH 15", "bong-ban-ah-15"],
    ["Giải Đôi  Nam – Nữ (2027)!", "giai-doi-nam-nu-2027"],
    ["Đỗ Đạt".normalize("NFD"), "do-dat"],
    ["!!!", ""],
  ])("slugify(%s) → %s", (text, expected) => expect(slugify(text)).toBe(expected));

  it("skips taken slugs", () => {
    expect(uniqueSlug("a", [])).toBe("a");
    expect(uniqueSlug("a", ["a", "a-2", "a-4"])).toBe("a-3");
  });
});

describe("datetime (Vietnam time)", () => {
  it("round-trips a local input through UTC", () => {
    expect(fromLocalInput("2026-12-12T15:00")).toBe("2026-12-12T08:00:00.000Z");
    expect(toLocalInput("2026-12-12T20:30:00+00:00")).toBe("2026-12-13T03:30");
    expect(formatDateTime("2026-12-12T20:30:00Z")).toMatch(/03:30.*13\/12\/(20)?26/);
  });

  it.each(["", "2026-12-12", "2026-02-31T10:00", "2026-13-01T10:00", "hôm nay"])(
    "rejects %j",
    (value) => expect(fromLocalInput(value)).toBeNull(),
  );
});

describe("tournament info form", () => {
  it("normalises valid input", () => {
    expect(parseTournamentInfo(info)).toEqual({
      ok: true,
      value: {
        name: "Bóng bàn AH",
        edition: 15,
        starts_at: "2027-01-10T08:00:00.000Z",
        venue: null,
        description: null,
        registration_fee: 15000,
      },
    });
    expect(parseTournamentInfo({ ...info, edition: "" })).toMatchObject({
      value: { edition: null },
    });
  });

  it("reports each bad field in Vietnamese, including when fields are absent", () => {
    expect(infoErrors({ name: "   " })).toEqual({ name: "Nhập tên giải." });
    expect(Object.keys(infoErrors({ edition: "0" }))).toEqual(["edition"]);
    expect(infoErrors({ edition: "x" }).edition).toMatch(/^Lần thứ/);
    expect(Object.keys(infoErrors({ starts_at: "" }))).toEqual(["starts_at"]);
    expect(Object.keys(infoErrors({ registration_fee: "-1" }))).toEqual(["registration_fee"]);
    expect(Object.keys(infoErrors({ registration_fee: "15.000" }))).toEqual(["registration_fee"]);
    const empty = parseTournamentInfo({});
    expect(empty.ok ? [] : Object.keys(empty.errors)).toEqual([
      "name",
      "starts_at",
      "registration_fee",
    ]);
  });
});

describe("tournament config form", () => {
  it("round-trips the default config", () => {
    expect(parseTournamentConfig(configToValues(DEFAULT_CONFIG))).toEqual({
      ok: true,
      value: DEFAULT_CONFIG,
    });
  });

  it("keeps settings that the form does not show", () => {
    const base = {
      ...DEFAULT_CONFIG,
      elo: { ...DEFAULT_CONFIG.elo, initial: { A: 9, B: 8, C: 7 } },
    };
    expect(parseTournamentConfig(configToValues(base), base)).toEqual({ ok: true, value: base });
  });

  it.each([
    [{ groupCount: "3" }, "groupCount"],
    [{ "bestOf.final": "4" }, "bestOf.final"],
    [{ drawMode: "other" }, "drawMode"],
    [{ setPoints: "" }, "setPoints"],
    [{ "handicap.A>C.2": "-1" }, "handicap.A>C.2"],
    [{ "handicap.A>C.2": "11" }, "handicap"],
  ])("rejects %o at %s", (change, field) => {
    const result = parseTournamentConfig({ ...configToValues(DEFAULT_CONFIG), ...change });
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual([field]);
  });

  it("drops React's internal form entries", () => {
    const form = new FormData();
    form.set("$ACTION_ID_1", "x");
    form.set("name", "a");
    expect(formValues(form)).toEqual({ name: "a" });
  });
});
