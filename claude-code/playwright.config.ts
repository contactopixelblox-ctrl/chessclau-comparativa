import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: [["list"]],
  use: { ...devices["Pixel 5"], baseURL: "http://localhost:4173/chess-clau/", serviceWorkers: "allow" },
  webServer: { command: "node scripts/serve-subdir.mjs 4173 /chess-clau/", url: "http://localhost:4173/chess-clau/", reuseExistingServer: true, timeout: 20_000 },
});
