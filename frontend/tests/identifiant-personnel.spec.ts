import { expect, test } from "@playwright/test";

/** Le personnel se connecte avec un code personnel généré à la création du compte, pas avec son e-mail. */

test("créer un compte génère un identifiant unique, affiché sur sa carte", async ({ page }) => {
  await page.goto("/espace-admin/comptes");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "+ Créer un compte" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByPlaceholder("Prénom", { exact: true }).fill("Salif");
  await fenetre.getByPlaceholder("Nom", { exact: true }).fill("Keita");
  await fenetre.getByPlaceholder("adresse e-mail de contact").fill("salif.keita@exemple.fr");
  await fenetre.getByRole("button", { name: /Créer|Enregistrer/ }).last().click();

  const message = page.getByText(/Compte créé pour Salif Keita\. Identifiant de connexion : \d{8}K,/);
  await expect(message).toBeVisible();
  const code = (await message.textContent())?.match(/\d{8}K/)?.[0] ?? "";
  // Masqué sur la carte (seule la lettre du nom est visible) ; « Afficher » le révèle, et aucun autre compte ne l'a.
  const carte = page.locator("li.compte", { hasText: "Salif Keita" });
  await expect(carte).toContainText("••••••••K");
  await expect(carte).not.toContainText(code);
  await carte.getByRole("button", { name: "Afficher l'identifiant de Salif Keita" }).click();
  await expect(page.locator("li.compte", { hasText: code })).toHaveCount(1);
  await carte.getByRole("button", { name: "Renvoyer l'identifiant de Salif Keita" }).click();
  await expect(page.getByText("L'identifiant de connexion de Salif Keita a été renvoyé à son adresse de contact (s••••@exemple.fr).")).toBeVisible();
  // L'e-mail est masqué lui aussi, et se révèle avec l'œil.
  await expect(carte).not.toContainText("salif.keita@exemple.fr");
  await carte.getByRole("button", { name: "Afficher l'adresse e-mail de Salif Keita" }).click();
  await expect(carte).toContainText("salif.keita@exemple.fr");
});

test("la connexion du personnel demande le code, pas l'e-mail", async ({ page }) => {
  await page.goto("/connexion-pro");
  await page.waitForLoadState("networkidle");
  const champ = page.getByPlaceholder("12345678D");
  await champ.fill("aicha@radimf.fr");
  await champ.blur();
  await expect(page.getByText("Saisissez votre identifiant : 8 chiffres suivis de la première lettre de votre nom (ex. : 12345678D).")).toBeVisible();
});

test("comptes : recherche par nom ou identifiant, et tri du plus récent au plus ancien", async ({ page }) => {
  await page.goto("/espace-admin/comptes");
  await page.waitForLoadState("networkidle");
  const recherche = page.getByPlaceholder("Nom, rôle, identifiant ou e-mail");
  await recherche.fill("karim");
  await expect(page.locator("li.compte")).toHaveCount(1);
  await expect(page.locator("li.compte")).toContainText("Karim M.");
  await recherche.fill("48271936D"); // identifiant d'Aïcha D.
  await expect(page.locator("li.compte")).toHaveCount(1);
  await expect(page.locator("li.compte")).toContainText("Aïcha D.");
  await recherche.fill("");

  // Du plus récent (compte créé le plus récemment en tête) ; le bouton inverse l'ordre.
  await expect(page.locator("li.compte .file-name").first()).toContainText("Inès L."); // créé le 28 novembre 2026
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(page.locator("li.compte .file-name").first()).toContainText("Vous"); // créé le 2 janvier 2026
});
