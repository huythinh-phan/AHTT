import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests against the production build and the separate Supabase of
 * scripts/e2e-stack.mjs. Uses the Chrome already installed on the machine.
 */
try {
  process.loadEnvFile(".e2e/env");
} catch {
  throw new Error("Chưa có Supabase thử nghiệm. Chạy `npm run e2e:start` trước.");
}

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  workers: 1,
  timeout: 240_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    channel: "chrome",
    baseURL: process.env.NEXT_PUBLIC_SITE_URL,
    locale: "vi-VN",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && npm run start -- --port 3917",
    url: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/dang-nhap`,
    timeout: 300_000,
    reuseExistingServer: false,
  },
});
