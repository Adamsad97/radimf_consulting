import { expect, test } from "@playwright/test";

/** Aucun débordement horizontal sur les pages des espaces (lancé aussi en mobile). */

const pages = [
  "/espace-admin",
  "/espace-admin/dossiers",
  "/espace-pro",
  "/espace-pro/agendas",
  "/espace-pro/dossiers/RAD-2026-0142",
  "/espace-pro/agendas/disponibilites",
  "/espace-beneficiaire",
];

for (const chemin of pages) {
  test(`pas de débordement horizontal : ${chemin}`, async ({ page }) => {
    await page.goto(chemin);
    await page.waitForLoadState("networkidle");
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(largeur).toBeLessThanOrEqual(0);
  });
}
