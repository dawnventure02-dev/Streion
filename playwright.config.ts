import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/**
 * End-to-end checks against a production build (`npm run test:e2e`).
 * Uses the installed Microsoft Edge (channel "msedge"), so no browser download is needed.
 * On CI, switch the channel to "chromium" and run `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // One server handles every browser, and the first save also starts the in-memory database.
  // With a browser per CPU core that took over 5 seconds and failed the form tests.
  workers: 4,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    env: { STREION_TEST_DATES: "1" },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Edge"], channel: "msedge", viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "msedge" } },
  ],
});
