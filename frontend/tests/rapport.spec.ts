import { expect, test } from "@playwright/test";

/** Rapport d'activité : période nommée, document complet, export CSV. */
test("le rapport d'activité nomme sa période et s'exporte en CSV", async ({ page }) => {
  await page.goto("/espace-admin/rapports");
  await page.waitForLoadState("networkidle");
  const rapport = page.locator("article.rapport");
  await expect(rapport).toContainText("Rapport d'activité");
  await expect(rapport.locator(".rapport-periode")).toHaveText(/^[a-zéû]+ \d{4}$/i);
  await page.getByRole("tab", { name: "Cette année" }).click();
  await expect(rapport.locator(".rapport-periode")).toHaveText(/^année \d{4}$/);
  await expect(rapport.getByRole("rowheader", { name: "Total" })).toBeVisible();

  const telechargement = page.waitForEvent("download");
  await page.getByRole("button", { name: /Exporter \(CSV\)/ }).click();
  expect((await telechargement).suggestedFilename()).toMatch(/^rapport-activite-radimf-année-\d{4}\.csv$/);
});
