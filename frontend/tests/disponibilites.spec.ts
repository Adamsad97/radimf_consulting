import { expect, test } from "@playwright/test";

test("retirer un élément demande toujours une confirmation cochée (bouton Retirer commun)", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/motifs-annulation");
  await page.waitForLoadState("networkidle");
  const motif = page.locator('input[value="À la demande du bénéficiaire"]');
  await page.getByRole("button", { name: "Retirer le motif « À la demande du bénéficiaire »" }).click();
  const confirmation = page.getByRole("dialog", { name: "Retirer le motif « À la demande du bénéficiaire » ?" });
  await expect(confirmation.getByRole("button", { name: "Retirer" })).toBeDisabled();
  await confirmation.getByRole("button", { name: "Annuler" }).click();
  await expect(motif).toBeVisible(); // rien n'a été retiré

  await page.getByRole("button", { name: "Retirer le motif « À la demande du bénéficiaire »" }).click();
  await confirmation.getByLabel("Je confirme le retrait du motif « À la demande du bénéficiaire »").check();
  await confirmation.getByRole("button", { name: "Retirer" }).click();
  await expect(motif).toHaveCount(0);
});
