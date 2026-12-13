import { describe, expect, it } from "vitest";

import { EnvError, parsePublicEnv, parseServerEnv } from "@/lib/env-schema";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
  CRON_SECRET: "0123456789abcdef",
};

describe("env schema (T-002)", () => {
  it("accepts a complete server env", () => {
    expect(parseServerEnv(valid).CRON_SECRET).toBe("0123456789abcdef");
  });

  it("lists every missing variable in one clear error", () => {
    const { SUPABASE_SERVICE_ROLE_KEY: _a, CRON_SECRET: _b, ...partial } = valid;
    try {
      parseServerEnv(partial);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError);
      const message = (error as EnvError).message;
      expect(message).toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(message).toContain("CRON_SECRET");
      expect(message).toContain(".env.example");
    }
  });

  it("rejects a secret exposed with the NEXT_PUBLIC_ prefix", () => {
    expect(() =>
      parseServerEnv({ ...valid, NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "oops" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
  });

  it("rejects a short CRON_SECRET", () => {
    expect(() => parseServerEnv({ ...valid, CRON_SECRET: "short" })).toThrow(EnvError);
  });

  it("public env does not require secrets", () => {
    const { SUPABASE_SERVICE_ROLE_KEY: _a, CRON_SECRET: _b, ...publicOnly } = valid;
    expect(parsePublicEnv(publicOnly).NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("rejects a malformed URL", () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "not a url" })).toThrow(
      EnvError,
    );
  });
});
