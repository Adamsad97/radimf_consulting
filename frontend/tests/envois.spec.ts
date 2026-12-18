import { expect, test } from "@playwright/test";

/** Suivi des e-mails (administration) : statuts, renvoi d'un échec, annulation d'un envoi en attente, contenu. */

test("renvoyer un e-mail en échec, annuler un envoi en attente, voir le message", async ({ page }) => {
  await page.goto("/espace-admin/envois");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("tab", { name: "Échecs (3)" })).toBeVisible();

  await page.getByRole("tab", { name: "Échecs (3)" }).click();
  const karim = page.locator(".envoi", { hasText: "Karim D." });
  await expect(karim).toContainText("Adresse introuvable");
  await expect(karim.getByRole("link", { name: "Fiche" })).toHaveAttribute("href", "/espace-admin/beneficiaires/bf-51");
  // Corriger l'adresse : format vérifié, puis le message repart et la fiche est mise à jour.
  await karim.getByRole("button", { name: "Corriger l'adresse" }).click();
  const correction = page.getByRole("dialog", { name: "Corriger l'adresse de Karim D." });
  await correction.getByLabel(/Nouvelle adresse e-mail/).fill("karim.d@exemple");
  await correction.getByRole("button", { name: "Enregistrer et renvoyer" }).click();
  await expect(correction).toContainText("Saisissez une adresse e-mail valide");
  await correction.getByLabel(/Nouvelle adresse e-mail/).fill("karim.diallo@exemple.fr");
  await correction.getByRole("button", { name: "Enregistrer et renvoyer" }).click();
  await expect(page.getByText("Adresse de Karim D. corrigée (aussi sur sa fiche) : le message est reparti.")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Échecs (2)" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "En attente (3)" })).toBeVisible();

  await page.getByRole("tab", { name: "En attente (3)" }).click();
  await page.locator(".envoi", { hasText: "Ibrahim D." }).getByRole("button", { name: "Annuler l'envoi" }).click();
  const confirmation = page.getByRole("dialog", { name: "Annuler cet envoi ?" });
  await confirmation.getByLabel("Je confirme l'annulation de l'envoi à Ibrahim D.").check();
  await confirmation.getByRole("button", { name: "Annuler l'envoi" }).click();
  await expect(page.getByText("L'envoi à Ibrahim D. est annulé.")).toBeVisible();
  await expect(page.getByRole("tab", { name: "En attente (2)" })).toBeVisible();

  await page.getByRole("tab", { name: /^Tous/ }).click();
  await expect(page.locator(".envoi", { hasText: "Karim D." })).toContainText("k••••@exemple.fr"); // nouvelle adresse, masquée
  await page.getByLabel("Rechercher").fill("mariam");
  await page.getByRole("button", { name: "Voir le message" }).click();
  await expect(page.getByRole("dialog", { name: "Créez votre espace RADIMF" })).toContainText("Bonjour Mariam");
});

test("le tableau de bord signale les e-mails non remis", async ({ page }) => {
  await page.goto("/espace-admin");
  await expect(page.getByText("3 e-mails n'ont pas pu être remis")).toBeVisible();
  await expect(page.getByRole("link", { name: "Voir les envois" })).toHaveAttribute("href", "/espace-admin/envois");
});

test("la fiche d'un bénéficiaire : coordonnées masquées (œil) et modifiables", async ({ page }) => {
  await page.goto("/espace-admin/beneficiaires/b-2");
  await expect(page.getByText("ibrahim.d@exemple.fr")).toHaveCount(0);
  await page.getByRole("button", { name: "Afficher l'e-mail de Ibrahim D." }).click();
  await expect(page.getByText("ibrahim.d@exemple.fr")).toBeVisible();

  await page.getByRole("button", { name: "Modifier les coordonnées" }).click();
  const fenetre = page.getByRole("dialog", { name: "Modifier les coordonnées" });
  await fenetre.getByLabel(/Adresse e-mail/).fill("ibrahim.diallo@exemple.fr");
  await fenetre.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Les coordonnées ont été mises à jour.")).toBeVisible();
  await expect(page.getByText("ibrahim.diallo@exemple.fr")).toBeVisible();
});
