import { expect, test, type Page } from "@playwright/test";
import { administrator, agendaAgent, caseFileAgent, getCaseFilePath, getMyCaseFilePath, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** Aucun débordement horizontal sur les pages des espaces (lancé aussi en mobile), du téléphone pliable à l'écran 4K. */

const pages = [
  "/",
  "/services",
  "/ateliers",
  "/espace-admin",
  "/espace-pro",
  "/espace-beneficiaire",
  "/rendez-vous",
  "/avis/avis-de-test-consultation",
];

/** Pliable fermé, petit téléphone, Android, iPhone, téléphone couché, iPad, iPad couché, portable, écran incurvé, 4K. */
const screens = [[280, 653], [320, 568], [360, 780], [390, 844], [844, 390], [820, 1180], [1024, 768], [1366, 768], [3440, 1440], [3840, 2160]] as const;

async function expectNoOverflow(page: Page) {
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height });
    // `width` et non `innerWidth` : sur mobile, le navigateur élargit la fenêtre d'une page qui déborde.
    expect(await page.evaluate((screenWidth) => document.documentElement.scrollWidth * (document.documentElement.currentCSSZoom ?? 1) - screenWidth, width), `${width} px`).toBeLessThanOrEqual(1);
  }
}

for (const chemin of pages) {
  test(`pas de débordement horizontal : ${chemin}`, async ({ page }) => {
    await page.goto(chemin);
    await page.waitForLoadState("networkidle");
    await expectNoOverflow(page);
  });
}

for (const path of ["/espace-pro/agendas", "/espace-pro/agendas/disponibilites", "/espace-pro/agendas/programmer", "/espace-beneficiaire/rendez-vous",
  getMyCaseFilePath(109), "/espace-beneficiaire/documents", "/espace-pro/messagerie", "/espace-pro/notifications", "/espace-beneficiaire/deposer-une-piece", "/espace-beneficiaire/ateliers", "/espace-pro/ateliers", "/espace-beneficiaire/avis"]) {
  test(`pas de débordement horizontal, connecté : ${path}`, async ({ page }) => {
    test.slow();
    await (path.startsWith("/espace-pro") ? signInAsStaff(page, agendaAgent, path) : signInAsBeneficiary(page, path));
    await page.reload();
    await expect(page.getByText("Chargement")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    await expectNoOverflow(page);
  });
}

for (const [person, path] of [[caseFileAgent, "/espace-pro/dossiers"], [caseFileAgent, getCaseFilePath(103)], [administrator, "/espace-admin/dossiers"], [administrator, "/espace-admin/ateliers"], [administrator, "/espace-admin/satisfaction"], [administrator, "/espace-admin/satisfaction/questionnaire"], [administrator, "/espace-admin/temoignages"], [administrator, "/espace-admin/annonces"],
  [administrator, "/espace-admin/parametrage/agence"], [administrator, "/espace-admin/parametrage/horaires"], [administrator, "/espace-admin/parametrage/fermetures"], [administrator, "/espace-admin/parametrage/tarifs"]] as const) {
  test(`pas de débordement horizontal, listes : ${path}`, async ({ page }) => {
    test.slow();
    await signInAsStaff(page, person, path);
    await expect(page.locator(".case-file-card, .piece, .demande, .workshop, .apercu-modele, .week-day, .file").first()).toBeVisible();
    await expectNoOverflow(page);
  });
}

test("téléphone : le menu de l'espace est replié, s'ouvre au doigt et se referme après un choix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAsStaff(page, agendaAgent, "/espace-pro/agendas");
  const menu = page.getByRole("navigation", { name: "Mon travail" });
  const toggle = menu.getByRole("button", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Messagerie" })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await menu.getByRole("link", { name: "Messagerie" }).click();
  await expect(page).toHaveURL(/messagerie$/);
  await expect(menu.getByRole("link", { name: "Messagerie" })).toBeHidden();
});
