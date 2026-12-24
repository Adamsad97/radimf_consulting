import { expect, test } from "@playwright/test";

/** Agent suspendu : ce que voient son suppléant et l'administrateur (la suspension elle-même : staff-accounts.spec.ts). */

test("le suppléant reprend le dossier de l'agente suspendue, sans pouvoir le transférer", async ({ page }) => {
  await page.goto("/espace-pro/dossiers");
  const carte = page.locator("li", { hasText: "RAD-2026-0163" });
  await expect(carte).toContainText("Suppléance");
  await expect(carte).toContainText("Repris pendant la suspension de Nadia B.");
  await carte.getByRole("link").click();
  await expect(page.getByText("Vous reprenez ce dossier pendant la suspension de")).toBeVisible();
  await expect(page.getByRole("button", { name: /Valider/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Transférer à un autre agent" })).toHaveCount(0);
});

test("le tableau de bord signale la suspension et son suppléant", async ({ page }) => {
  await page.goto("/espace-admin");
  await expect(page.getByText("Nadia B. : compte suspendu (arrêt maladie)")).toBeVisible();
  await expect(page.getByText(/suppléance assurée par Aïcha D\./)).toBeVisible();
});
