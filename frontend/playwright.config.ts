import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout du front RADIMF (navigateur Chrome installé sur la machine).
 * Lancer : `npm run test:e2e` (démarre `npm run dev` s'il ne tourne pas déjà).
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  // 3 tests à la fois : au-delà, le serveur de développement (compilation à la demande) ralentit et des tests échouent par délai.
  workers: 3,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    channel: "chrome",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  },
  projects: [
    { name: "ordinateur", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
