import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });

const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Pixel 7"],
    // Chrome installé localement ; en CI : npx playwright install chromium
    channel: process.env.CI ? undefined : "chrome",
    locale: "fr-FR",
    timezoneId: "Africa/Lome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: process.env.E2E_PROD ? `npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    // Jamais de vrai paiement pendant les tests : simulé, sauf test SasPay explicite (E2E_SASPAY=1).
    env: {
      ...(process.env as Record<string, string>),
      PAYMENT_PROVIDER: process.env.E2E_SASPAY ? "saspay" : "mock",
    },
    timeout: 180_000,
  },
});
