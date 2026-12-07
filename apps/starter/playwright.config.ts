import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";

const port = 8124;
const baseURL = `http://127.0.0.1:${port}`;

const config: PlaywrightTestConfig = defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: process.env.CI !== undefined,
  retries: process.env.CI === undefined ? 0 : 1,
  reporter: process.env.CI === undefined ? "list" : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `touch database/e2e.sqlite && php artisan migrate:fresh --seed --force && php artisan serve --host=127.0.0.1 --port=${port}`,
    url: `${baseURL}/up`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      APP_ENV: "testing",
      APP_URL: baseURL,
      DB_CONNECTION: "sqlite",
      DB_DATABASE: "database/e2e.sqlite",
      SESSION_DRIVER: "file",
      CACHE_STORE: "array",
      SANCTUM_STATEFUL_DOMAINS: `127.0.0.1:${port}`,
    },
  },
});

export default config;
