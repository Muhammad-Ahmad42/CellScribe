import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "live-*.spec.ts",
  outputDir: "./test-results/live",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 240000,
  expect: { timeout: 15000 },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report/live" }],
  ],
  use: {
    baseURL: "http://localhost:8088",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "live", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
  ],
});
// Playwright for the smoke flows on the local live stack: the web app on port 8088, started by hand, no web server.
