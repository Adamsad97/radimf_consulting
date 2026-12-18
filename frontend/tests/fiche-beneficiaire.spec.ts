import { expect, test } from "@playwright/test";

/** Fiche bénéficiaire : l'e-mail reste facultatif ; sans e-mail, la fiche dit ce que cela empêche. */

test("sans e-mail : avertissement, et pas d'invitation à créer un compte", async ({ page }) => {
  await page.goto("/espace-pro/beneficiaires/bf-3");
  await expect(page.getByRole("heading", { name: "Amadou D." })).toBeVisible();
  await expect(page.getByText(/Sans e-mail : aucun message automatique/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Inviter à créer son compte" })).toHaveCount(0);
});

test("avec e-mail : pas d'avertissement, invitation possible", async ({ page }) => {
  await page.goto("/espace-pro/beneficiaires/b-3");
  await expect(page.getByText(/Sans e-mail/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Inviter à créer son compte" })).toBeVisible();
});
