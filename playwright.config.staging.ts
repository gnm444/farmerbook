import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.FARMERBOOK_STAGING_URL;
if (
  !baseURL ||
  !/^https:\/\/farmerbook-[a-z0-9-]+-staging\.[a-z0-9-]+\.workers\.dev$/.test(baseURL)
) {
  throw new Error("Set FARMERBOOK_STAGING_URL to a dedicated FarmerBook staging Worker.");
}

export default defineConfig({
  testDir: "./tests/configured-e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  expect: { timeout: 15_000 },
  use: { baseURL, actionTimeout: 15_000, navigationTimeout: 25_000 },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 5"] } },
  ],
});
