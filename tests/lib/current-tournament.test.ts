import { describe, expect, it } from "vitest";

import { pickCurrent } from "@/lib/current-tournament";

const t = (status: "registration" | "ongoing" | "completed", startsAt: string) => ({
  status,
  startsAt,
});

describe("pickCurrent", () => {
  const old = t("completed", "2026-06-01");
  const latest = t("completed", "2026-09-01");
  const live = t("ongoing", "2026-12-12");
  const soon = t("registration", "2027-01-10");
  const later = t("registration", "2027-03-10");

  it("prefers the one being played, then the next, then the latest finished", () => {
    expect(pickCurrent([later, soon, live, old])).toBe(live);
    expect(pickCurrent([later, soon, latest])).toBe(soon);
    expect(pickCurrent([old, latest])).toBe(latest);
    expect(pickCurrent([])).toBeNull();
  });
});
