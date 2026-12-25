import { expect, test } from "@playwright/test";

test("la liste des motifs d'annulation se règle dans le paramétrage", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/motifs-annulation");
  await expect(page.getByRole("heading", { name: "Motifs d'annulation d'un rendez-vous" })).toBeVisible();
  await expect(page.locator('input[value="À la demande du bénéficiaire"]')).toBeVisible();
});
