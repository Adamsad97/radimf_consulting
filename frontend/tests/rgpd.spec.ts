import { expect, test } from "@playwright/test";

/** Durées de conservation des données (export et anonymisation : beneficiaries.spec.ts). */

test("les durées de conservation sont vides tant qu'elles ne sont pas fixées, et contrôlées", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/conservation");
  await page.waitForLoadState("networkidle");
  const dossiers = page.getByLabel("Dossiers clôturés");
  await expect(dossiers).toHaveValue("");
  await expect(page.getByText("rien n'est archivé ni supprimé automatiquement")).toBeVisible();
  await dossiers.fill("0");
  await page.getByRole("button", { name: "Enregistrer les durées" }).click();
  await expect(page.getByText("Dossiers clôturés : laissez vide, ou indiquez un nombre entier de mois entre 1 et 240.")).toBeVisible();
  await dossiers.fill("60");
  await page.getByRole("button", { name: "Enregistrer les durées" }).click();
  await expect(page.getByText("Les durées de conservation ont été enregistrées.")).toBeVisible();
});
