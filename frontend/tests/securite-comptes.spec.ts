import { expect, test } from "@playwright/test";

/** Sécurité des comptes : appareils connectés, déconnexion à distance, double authentification du bénéficiaire. */

test("l'administrateur déconnecte un de ses appareils, puis la session d'un agent", async ({ page }) => {
  await page.goto("/espace-admin/securite");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("switch", { name: "Code par e-mail à chaque connexion" })).toHaveAttribute("aria-checked", "true"); // activée par défaut pour le personnel

  const telephone = page.locator("li", { hasText: "Safari sur iPhone" });
  await telephone.getByRole("button", { name: "Déconnecter" }).click();
  const confirmation = page.getByRole("dialog", { name: "Déconnecter cet appareil ?" });
  await confirmation.getByLabel("Je confirme la déconnexion de cet appareil").check();
  await confirmation.getByRole("button", { name: "Déconnecter" }).click();
  await expect(page.getByText("L'appareil a été déconnecté.")).toBeVisible();
  await expect(page.locator("li", { hasText: "Safari sur iPhone" })).toHaveCount(0);

  // Connexions du personnel : seul l'appareil de l'administrateur est « Cet appareil ».
  await page.getByLabel("Rechercher").fill("lyon");
  const karim = page.locator("li", { hasText: "Karim M. · Téléphone" });
  await karim.getByRole("button", { name: "Déconnecter" }).click();
  const fenetre = page.getByRole("dialog", { name: "Déconnecter cette session ?" });
  await fenetre.getByLabel("Je confirme la déconnexion de Karim M. sur cet appareil").check();
  await fenetre.getByRole("button", { name: "Déconnecter" }).click();
  await expect(page.getByText("Karim M. est déconnecté(e) de cet appareil.")).toBeVisible();
  await page.getByLabel("Rechercher").fill("aïcha");
  await expect(page.locator("li", { hasText: "Aïcha D. · Ordinateur" }).getByRole("button", { name: "Déconnecter" })).toBeVisible();
});

test("le bénéficiaire active la double authentification : le code est demandé à la connexion suivante", async ({ page }) => {
  test.slow();
  await page.goto("/espace-beneficiaire/securite");
  await page.waitForLoadState("networkidle");
  const interrupteur = page.getByRole("switch", { name: "Code par e-mail à chaque connexion" });
  await expect(interrupteur).toHaveAttribute("aria-checked", "false"); // désactivée par défaut pour les bénéficiaires
  const avertissement = page.getByRole("alert").filter({ hasText: "Double authentification désactivée" });
  await expect(avertissement).toContainText("Votre compte n'est protégé que par votre mot de passe.");
  // Petite fenêtre : elle se ferme d'un clic.
  await avertissement.getByRole("button", { name: "Fermer l'avertissement" }).click();
  await expect(avertissement).toHaveCount(0);
  await interrupteur.click();
  await expect(page.getByText("Double authentification activée : un code vous sera demandé")).toBeVisible();
  await expect(interrupteur).toHaveAttribute("aria-checked", "true");
  await expect(avertissement).toHaveCount(0);

  await page.goto("/connexion");
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="identifiant"]').fill("aminata@exemple.fr");
  await page.locator('input[name="motDePasse"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("un code à 6 chiffres vient d'être envoyé à a••••@exemple.fr")).toBeVisible({ timeout: 15_000 });
  await page.getByLabel("Code de vérification").fill("246810");
  await page.getByRole("button", { name: "Valider le code" }).click();
  await expect(page).toHaveURL(/\/espace-beneficiaire$/, { timeout: 15_000 });

  // Désactiver : confirmation obligatoire (le compte devient moins protégé).
  await page.goto("/espace-beneficiaire/securite");
  await page.getByRole("switch", { name: "Code par e-mail à chaque connexion" }).click();
  const confirmation = page.getByRole("dialog", { name: "Désactiver la double authentification ?" });
  await confirmation.getByLabel("Je confirme la désactivation de la double authentification").check();
  await confirmation.getByRole("button", { name: "Désactiver" }).click();
  await expect(page.getByText("Double authentification désactivée.")).toBeVisible();
});

test("un agent désactive la double authentification (avec confirmation), puis la réactive", async ({ page }) => {
  test.slow();
  await page.goto("/espace-pro/securite");
  await page.waitForLoadState("networkidle");
  const interrupteur = page.getByRole("switch", { name: "Code par e-mail à chaque connexion" });
  await expect(interrupteur).toHaveAttribute("aria-checked", "true"); // activée par défaut pour le personnel
  await interrupteur.click();
  const confirmation = page.getByRole("dialog", { name: "Désactiver la double authentification ?" });
  await expect(confirmation).toContainText("Déconseillé");
  await confirmation.getByLabel("Je confirme la désactivation de la double authentification").check();
  await confirmation.getByRole("button", { name: "Désactiver" }).click();
  await expect(page.getByText("Double authentification désactivée.")).toBeVisible();
  await expect(interrupteur).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("alert").filter({ hasText: "Double authentification désactivée" })).toContainText("ouvrir les dossiers des bénéficiaires");

  // Connexion sans code.
  await page.goto("/connexion-pro");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("12345678D").fill("48271936D");
  await page.locator('input[name="motDePasse"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/espace-pro$/, { timeout: 15_000 });

  await page.goto("/espace-pro/securite");
  await page.getByRole("switch", { name: "Code par e-mail à chaque connexion" }).click();
  await expect(page.getByText("Double authentification activée : un code vous sera demandé")).toBeVisible();
});
