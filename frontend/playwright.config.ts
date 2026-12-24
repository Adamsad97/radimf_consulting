import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout du site RADIMF (navigateur Chrome installé sur la machine) : `npm run test:e2e`.
 * Ils lancent leur propre site et leur propre API, sur la base « radimf_test » (créée au premier lancement) :
 * les serveurs de développement et la base de travail ne sont pas touchés.
 */
const SITE_URL = "http://localhost:3100";
const API_URL = "http://localhost:3101";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  // 3 tests à la fois : au-delà, le serveur de développement (compilation à la demande) ralentit et des tests échouent par délai.
  workers: 3,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: SITE_URL,
    channel: "chrome",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  },
  projects: [
    { name: "ordinateur", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
  ],
  webServer: [
    {
      command: "npm run start:test",
      cwd: "../backend",
      url: `${API_URL}/health`,
      // E-mails écrits dans backend/var/mail, jamais envoyés, même si le fichier .env du poste règle un vrai envoi.
      env: { PORT: new URL(API_URL).port, DATABASE_NAME: "radimf_test", FRONTEND_URL: SITE_URL, MAIL_TRANSPORT: "file", DOCUMENTS_DIRECTORY: "var/test-documents" },
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${new URL(SITE_URL).port}`,
      url: SITE_URL,
      env: { API_URL, NEXT_DIST_DIR: ".next/test" },
      timeout: 120_000,
    },
  ],
});
