import { expect, it } from "vitest";

import { toDisplayName } from "@/domain/names";

it.each([
  ["Nguyễn Minh Trí", "Minh Trí"],
  ["Lê Văn Cường", "Văn Cường"],
  ["Trần Hải", "Trần Hải"],
  ["Hoàng", "Hoàng"],
  ["  Nguyễn   Minh  Trí ", "Minh Trí"],
  ["Nguyễn Minh Trí".normalize("NFD"), "Minh Trí"],
])("toDisplayName (04 §12): %s → %s", (full, display) => {
  expect(toDisplayName(full)).toBe(display);
});
