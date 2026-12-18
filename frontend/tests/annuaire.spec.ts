import { expect, test } from "@playwright/test";

/** Annuaire des bénéficiaires (administration) : recherche, filtres, fiche complète. */

test("rechercher et filtrer les bénéficiaires", async ({ page }) => {
  await page.goto("/espace-admin/beneficiaires");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("123 bénéficiaires")).toBeVisible();

  await page.getByLabel("Rechercher").fill("aminata");
  await expect(page.getByText("1 bénéficiaire", { exact: true })).toBeVisible();
  await expect(page.locator(".annuaire-ligne mark")).toHaveText("Aminata");

  await page.getByLabel("Rechercher").fill("RAD-2026-0151");
  await expect(page.locator(".annuaire-ligne")).toHaveCount(1);
  await expect(page.locator(".annuaire-ligne")).toContainText("Ibrahim D.");

  await page.getByLabel("Rechercher").fill("");
  await page.getByLabel("Situation").selectOption("sans-email");
  for (const ligne of await page.locator(".annuaire-ligne").all()) await expect(ligne).toContainText("Sans e-mail");
  await page.getByLabel("Situation").selectOption("toutes");
  await page.getByLabel("Agent référent").selectOption({ label: "Non affectés" });
  for (const ligne of await page.locator(".annuaire-ligne").all()) await expect(ligne).toContainText("Non affecté");
});

test("la fiche montre tous les dossiers, les ateliers et l'historique, avec la réaffectation", async ({ page }) => {
  await page.goto("/espace-admin/beneficiaires");
  await page.getByLabel("Rechercher").fill("aminata");
  await page.getByRole("link", { name: "Voir la fiche" }).click();
  await expect(page).toHaveURL(/\/espace-admin\/beneficiaires\/b-1$/);
  await expect(page.getByRole("heading", { name: "Aminata K." })).toBeVisible();
  await expect(page.getByText("RAD-2026-0142 · Aïcha D.")).toBeVisible();
  await expect(page.getByText("Préparer son rendez-vous à la préfecture")).toBeVisible();
  await expect(page.getByRole("link", { name: "Réaffecter" })).toHaveAttribute("href", "/espace-admin/affectations/agent-1");
});
