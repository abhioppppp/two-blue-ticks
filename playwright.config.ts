import { defineConfig, devices } from "@playwright/test";

/** Own port, so the suite never tests a stale server left on 3000. Builds and starts the app itself. */
const PORT = Number(process.env.E2E_PORT ?? 3210);
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 2,
  reporter: "list",
  timeout: 90_000,
  // Installed Google Chrome: Playwright 1.66's own Chromium build is not downloaded on this machine.
  use: { baseURL: BASE_URL, trace: "retain-on-failure", channel: "chrome", launchOptions: { args: ["--ignore-gpu-blocklist"] } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
    },
  ],
  webServer: {
    command: process.env.E2E_SKIP_BUILD ? `npm run start -- -p ${PORT}` : `npm run build && npm run start -- -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
