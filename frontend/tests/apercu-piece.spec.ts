import { expect, test } from "@playwright/test";

test("le bénéficiaire peut voir un document mis à disposition sans quitter le site", async ({ page }) => {
  await page.goto("/espace-beneficiaire/documents");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Voir / }).first().click();
  await expect(page.getByRole("dialog").locator("iframe")).toHaveAttribute("src", /documents-exemple/);
});
