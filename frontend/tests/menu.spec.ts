import { expect, test } from "@playwright/test";

/** Menu principal : sous-menus déroulants sur ordinateur, liste à plat dans le menu « burger » sur mobile. */

test("ordinateur : un sous-menu s'ouvre au clic, se parcourt au clavier et se ferme avec Échap", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/tarifs");
  const titre = page.getByRole("button", { name: "Nos services" });
  await expect(titre).toHaveClass(/active/); // page Tarifs : son groupe est mis en évidence
  await expect(page.getByRole("link", { name: "Ateliers", exact: true })).toBeHidden();

  await titre.click();
  await expect(titre).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: "Ateliers", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(titre).toHaveAttribute("aria-expanded", "false");
  await expect(titre).toBeFocused();

  // Flèche bas : ouvre et place le focus sur le premier lien ; un clic ailleurs referme.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("link", { name: "Services", exact: true })).toBeFocused();
  await page.mouse.click(5, 600);
  await expect(titre).toHaveAttribute("aria-expanded", "false");

  // Survol seul (sans clic) : les options s'affichent, et se masquent quand le pointeur s'en va.
  await page.getByRole("button", { name: "À propos" }).hover();
  await expect(page.getByRole("link", { name: "Nos publics" })).toBeVisible();
  await page.mouse.move(5, 600);
  await expect(page.getByRole("link", { name: "Nos publics" })).toBeHidden();

  await page.getByRole("button", { name: "À propos" }).hover();
  await page.getByRole("link", { name: "Nos publics" }).click();
  await expect(page).toHaveURL(/\/nos-publics$/);
  await expect(page.getByRole("button", { name: "À propos" })).toHaveAttribute("aria-expanded", "false");
});

test("mobile : le menu « burger » montre tous les liens à plat, sans sous-menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  const menu = page.getByRole("navigation", { name: "Menu principal" });
  await expect(menu.getByRole("button", { name: "Nos services" })).toBeHidden();
  for (const lien of ["Accueil", "Qui sommes-nous", "Nos publics", "Services", "Ateliers", "Tarifs", "Contact", "Espace bénéficiaire"]) {
    await expect(menu.getByRole("link", { name: lien, exact: true })).toBeVisible();
  }
});
