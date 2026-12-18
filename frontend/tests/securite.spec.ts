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

test("inactivité : avertissement 2 minutes avant, puis déconnexion", async ({ page }) => {
  // Connexion puis déconnexion par actions serveur : plus lentes quand toute la suite tourne en parallèle.
  test.slow();
  await page.goto("/connexion-pro");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("12345678D").fill("60418257 v"); // minuscule et espace acceptés
  await page.locator('input[name="motDePasse"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  // Double authentification (obligatoire pour le personnel) : code de démonstration 246810.
  await page.getByLabel("Code de vérification").fill("246810");
  await page.getByRole("button", { name: "Valider le code" }).click();
  await expect(page).toHaveURL(/\/espace-admin$/, { timeout: 15_000 });
  // La veille démarre une fois la session confirmée par le serveur.
  await page.waitForFunction(() => localStorage.getItem("radimf-derniere-activite") !== null);

  // 28 min 30 s sans activité : l'avertissement s'affiche ; « Rester connecté » le referme.
  await page.evaluate(() => localStorage.setItem("radimf-derniere-activite", String(Date.now() - 28.5 * 60 * 1000)));
  const avertissement = page.getByRole("dialog", { name: "Toujours là ?" });
  await expect(avertissement).toContainText("vous serez déconnecté dans 1 min");
  await avertissement.getByRole("button", { name: "Rester connecté" }).click();
  await expect(avertissement).toBeHidden();

  // 31 minutes sans activité : déconnexion et message sur la page de connexion.
  await page.evaluate(() => localStorage.setItem("radimf-derniere-activite", String(Date.now() - 31 * 60 * 1000)));
  await expect(page).toHaveURL(/\/connexion-pro\?inactif=1/, { timeout: 15_000 });
  await expect(page.getByText("Vous avez été déconnecté après 30 minutes d'inactivité")).toBeVisible();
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

test("double authentification : le personnel saisit le code reçu par e-mail avant d'entrer", async ({ page }) => {
  test.slow();
  await page.goto("/connexion-pro");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("12345678D").fill("48271936D");
  await page.locator('input[name="motDePasse"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("un code à 6 chiffres vient d'être envoyé à a••••@radimf.exemple")).toBeVisible({ timeout: 15_000 });

  // Mot de passe correct mais pas encore de code : aucune session n'est ouverte.
  expect((await page.context().cookies()).map((cookie) => cookie.name)).not.toContain("radimf_session");

  await page.getByLabel("Code de vérification").fill("111111");
  await page.getByRole("button", { name: "Valider le code" }).click();
  await expect(page.getByText("Code incorrect.")).toBeVisible();
  await page.getByLabel("Code de vérification").fill("246810");
  await page.getByRole("button", { name: "Valider le code" }).click();
  await expect(page).toHaveURL(/\/espace-pro$/, { timeout: 15_000 });
});
