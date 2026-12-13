import { describe, expect, it } from "vitest";

import { isAuthorizedCronRequest } from "@/server/cron";

const secret = "0123456789abcdef";

describe("isAuthorizedCronRequest (T-005)", () => {
  it("accepts the exact bearer token", () => {
    expect(isAuthorizedCronRequest(`Bearer ${secret}`, secret)).toBe(true);
  });

  it.each([
    ["missing header", null],
    ["wrong secret", "Bearer 0123456789abcdeX"],
    ["no Bearer prefix", secret],
    ["longer value", `Bearer ${secret}0`],
    ["empty", ""],
  ])("rejects %s", (_label, header) => {
    expect(isAuthorizedCronRequest(header, secret)).toBe(false);
  });

  it("rejects everything when the secret is empty", () => {
    expect(isAuthorizedCronRequest("Bearer ", "")).toBe(false);
  });
});
