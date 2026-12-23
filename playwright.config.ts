import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        channel: "msedge",
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 5"],
        channel: "msedge",
        viewport: { width: 375, height: 812 },
      },
    },
    {
      name: "mobile-320",
      use: {
        ...devices["Pixel 5"],
        channel: "msedge",
        viewport: { width: 320, height: 568 },
      },
    },
  ],
  webServer: {
    command: "npm.cmd run start",
    url: "http://127.0.0.1:3000/api/health",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
