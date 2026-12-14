import { defineConfig, devices } from "@playwright/test";
import {
  E2E_APP_PORT,
  E2E_BASE_URL,
  E2E_DB,
  E2E_DB_READY_PORT,
  E2E_OUTBOX_DIR,
} from "./tests/e2e/support/env.mjs";

const databaseUrl = process.env.E2E_DATABASE_URL ?? E2E_DB.url;

// Every test runs against a throwaway Postgres (tests/e2e/support/
// db-server.mjs), never the database in .env, and emails go to a local
// outbox folder instead of Resend.
const appEnv: Record<string, string> = {
  DATABASE_URL: databaseUrl,
  PGSSLMODE: "disable",
  NEXT_PUBLIC_APP_URL: E2E_BASE_URL,
  NEXT_PUBLIC_SITE_URL: E2E_BASE_URL,
  BETTER_AUTH_URL: E2E_BASE_URL,
  BETTER_AUTH_SECRET: "e2e-only-secret-not-used-anywhere-else-0123456789",
  EMAIL_FROM: "Sahihfolio E2E <e2e@example.test>",
  ADMIN_EMAIL_FROM: "Sahihfolio E2E <e2e@example.test>",
  EMAIL_OUTBOX_DIR: E2E_OUTBOX_DIR,
  RESEND_API_KEY: "",
  NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "",
  NEXT_TELEMETRY_DISABLED: "1",
};

export default defineConfig({
  testDir: "./tests",
  testIgnore: ["**/support/**"],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Dev-mode compilation is the bottleneck; more workers just queue on it.
  workers: 2,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: E2E_BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "a11y-mobile",
      testMatch: "a11y-mobile.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "e2e",
      testMatch: "e2e/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      // Disposable database: migrate, seed, fixtures.
      command: "node tests/e2e/support/db-server.mjs",
      url: `http://127.0.0.1:${E2E_DB_READY_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      stdout: "pipe",
      env: process.env.E2E_DATABASE_URL
        ? { E2E_DATABASE_URL: process.env.E2E_DATABASE_URL }
        : {},
    },
    {
      // Never reuse: a server on this port might point at another database.
      command: `pnpm exec next dev --port ${E2E_APP_PORT}`,
      url: E2E_BASE_URL,
      reuseExistingServer: false,
      timeout: 180_000,
      env: appEnv,
    },
  ],
});
