import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;
const next = "node ./node_modules/next/dist/bin/next";

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "**/live-*.spec.ts",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "production", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `${next} build && ${next} start --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300000,
    env: {
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE: "mock",
    },
  },
});
// Playwright for the web app: Chromium, no retries (11 §4), against the production build it starts.
