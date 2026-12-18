import { expect, test } from "@playwright/test";

/** Page de maintenance (visible en développement pour la régler ; voir lib/maintenance.ts). */
test("la page de maintenance garde les coordonnées de l'agence", async ({ page }) => {
  await page.goto("/maintenance");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Maintenance en cours");
  await expect(page.getByText("Merci pour votre patience.")).toBeVisible();
  await expect(page.locator('.maintenance-contact a[href^="tel:"]')).toBeVisible();
  await expect(page.locator('.maintenance-contact a[href^="mailto:"]')).toBeVisible();
});

test("hors maintenance, le site reste accessible", async ({ page }) => {
  await page.goto("/services");
  await expect(page.locator(".maintenance")).toHaveCount(0);
});
