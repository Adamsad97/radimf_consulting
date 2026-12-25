import { expect, test, type Page } from "@playwright/test";
import { agendaAgent, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** Aucun débordement horizontal sur les pages des espaces (lancé aussi en mobile). */

const pages = [
  "/espace-admin",
  "/espace-admin/dossiers",
  "/espace-pro",
  "/espace-pro/dossiers/RAD-2026-0142",
  "/espace-beneficiaire",
  "/rendez-vous",
];

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

for (const chemin of pages) {
  test(`pas de débordement horizontal : ${chemin}`, async ({ page }) => {
    await page.goto(chemin);
    await page.waitForLoadState("networkidle");
    await expectNoOverflow(page);
  });
}

for (const path of ["/espace-pro/agendas", "/espace-pro/agendas/disponibilites", "/espace-pro/agendas/programmer", "/espace-beneficiaire/rendez-vous"]) {
  test(`pas de débordement horizontal, connecté : ${path}`, async ({ page }) => {
    test.slow();
    await (path.startsWith("/espace-pro") ? signInAsStaff(page, agendaAgent, path) : signInAsBeneficiary(page, path));
    await page.reload();
    await expect(page.getByText("Chargement")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    await expectNoOverflow(page);
  });
}
