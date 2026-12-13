import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG } from "@/domain/config-schema";
import { describeChanges } from "@/lib/audit-format";

describe("describeChanges", () => {
  it("translates fields and values", () => {
    expect(
      describeChanges(
        { status: "registration", results_public: true, venue: null },
        { status: "draft", results_public: false, venue: "AH2" },
      ),
    ).toEqual([
      { label: "Trạng thái", before: "Nhận đăng ký", after: "Đang soạn" },
      { label: "Hiện kết quả với khách", before: "Có", after: "Không" },
      { label: "Địa điểm", before: null, after: "AH2" },
    ]);
  });

  it("shows only the rules that changed inside a config", () => {
    const after = {
      ...DEFAULT_CONFIG,
      bestOf: { ...DEFAULT_CONFIG.bestOf, final: 3 },
      handicap: { ...DEFAULT_CONFIG.handicap, "A>C": [4, 2, 3, 2, 3] },
    };
    expect(describeChanges({ config: DEFAULT_CONFIG }, { config: after })).toEqual([
      { label: "Số set chung kết", before: "5", after: "3" },
      { label: "Chấp điểm A gặp C", before: "3, 2, 3, 2, 3", after: "4, 2, 3, 2, 3" },
    ]);
  });

  it("has a Vietnamese label for every setting", () => {
    const labels = describeChanges(null, { config: DEFAULT_CONFIG }).map((c) => c.label);
    expect(labels).toContain("Điểm Elo cho Vô địch");
    expect(labels.filter((label) => label.startsWith("config"))).toEqual([]);
  });

  it("hides technical columns and handles a missing side", () => {
    expect(describeChanges(null, { id: "x", slug: "y", name: "Bóng bàn AH" })).toEqual([
      { label: "Tên giải", before: null, after: "Bóng bàn AH" },
    ]);
    expect(describeChanges(null, null)).toEqual([]);
  });
});
