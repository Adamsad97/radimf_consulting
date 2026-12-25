import { expect, test } from "@playwright/test";

/** Agent suspendu : ce que voit l'administrateur (la suspension elle-même : staff-accounts.spec.ts ; la suppléance : case-files.spec.ts). */

test("le tableau de bord signale la suspension et son suppléant", async ({ page }) => {
  await page.goto("/espace-admin");
  await expect(page.getByText("Nadia B. : compte suspendu (arrêt maladie)")).toBeVisible();
  await expect(page.getByText(/suppléance assurée par Aïcha D\./)).toBeVisible();
});
