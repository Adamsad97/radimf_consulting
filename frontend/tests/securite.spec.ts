import { expect, test } from "@playwright/test";

test("le site envoie ses en-têtes de sécurité", async ({ request }) => {
  const reponse = await request.get("/");
  const enTetes = reponse.headers();
  expect(enTetes["content-security-policy"]).toContain("default-src 'self'");
  expect(enTetes["content-security-policy"]).toContain("object-src 'none'");
  expect(enTetes["x-frame-options"]).toBe("SAMEORIGIN");
  expect(enTetes["x-content-type-options"]).toBe("nosniff");
  expect(enTetes["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(enTetes["x-powered-by"]).toBeUndefined();
});

test("le nom tapé dans la recherche pré-remplit la création sans passer par l'adresse", async ({ page }) => {
  await page.goto("/espace-pro/beneficiaires");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("Nom, prénom ou numéro de dossier").fill("Mariam Touré");
  await page.getByRole("button", { name: /Créer « Mariam Touré »/ }).click();
  await expect(page).toHaveURL(/\/espace-pro\/beneficiaires\/nouveau$/);
  await expect(page.locator('input[value="Mariam"]')).toBeVisible();
  await expect(page.locator('input[value="Touré"]')).toBeVisible();
});
