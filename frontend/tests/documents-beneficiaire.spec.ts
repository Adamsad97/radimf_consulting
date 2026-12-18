import path from "node:path";
import { expect, test } from "@playwright/test";

/** Bénéficiaire : chaque document à envoyer se joint directement sur sa ligne. */

const fichierPdf = path.join(__dirname, "..", "public", "documents-exemple", "liste-pieces-titre-sejour.pdf");

test("joindre, voir puis envoyer un document demandé depuis la démarche", async ({ page }) => {
  await page.goto("/espace-beneficiaire/mes-demarches/RAD-2026-0142");
  await page.waitForLoadState("networkidle");
  const ligne = page.locator("li.demande", { hasText: "Trois photos d'identité" });
  await expect(ligne.getByRole("button", { name: "Joindre" })).toBeVisible();
  await expect(ligne.getByRole("button", { name: /Envoyer/ })).toHaveCount(0);
  // Un document déjà reçu n'a pas de bouton.
  await expect(page.locator("li.demande", { hasText: "Justificatif de domicile" }).getByRole("button")).toHaveCount(0);

  await ligne.locator('input[type="file"]').setInputFiles(fichierPdf);
  await expect(ligne).toContainText("liste-pieces-titre-sejour.pdf");
  await expect(ligne.getByRole("button", { name: "Remplacer" })).toBeVisible();
  await ligne.getByRole("button", { name: "Voir" }).click();
  await expect(page.getByRole("dialog")).toContainText("liste-pieces-titre-sejour.pdf");
  await page.keyboard.press("Escape");

  await ligne.getByRole("button", { name: /Envoyer/ }).click();
  await expect(ligne).toContainText("Reçu");
  await expect(ligne).toContainText("Document envoyé.");
  await expect(ligne.getByRole("button")).toHaveCount(0);
});

test("la page Déposer une pièce liste les documents attendus", async ({ page }) => {
  await page.goto("/espace-beneficiaire/deposer-une-piece");
  await expect(page.locator("li.demande", { hasText: "Dernier titre de séjour" })).toContainText("Renouvellement de titre de séjour");
  await expect(page.locator("li.demande", { hasText: "Trois photos d'identité" }).getByRole("button", { name: "Joindre" })).toBeVisible();
});

test("joindre un document complémentaire, facultatif", async ({ page }) => {
  await page.goto("/espace-beneficiaire/mes-demarches/RAD-2026-0142");
  await page.waitForLoadState("networkidle");
  // La ligne d'ajout est la dernière ligne qui permet de choisir un fichier.
  const ajout = page.locator("li.demande").filter({ has: page.locator('input[type="file"]') }).last();
  await expect(ajout.getByRole("button", { name: "Ajouter un document" })).toBeVisible();
  await ajout.locator('input[type="file"]').setInputFiles(fichierPdf);
  await expect(ajout.getByRole("button", { name: "Annuler" })).toBeVisible();
  await ajout.getByRole("button", { name: /Envoyer/ }).click();
  await expect(page.locator("li.demande", { hasText: "liste-pieces-titre-sejour.pdf" })).toContainText(/Envoyé le .*Reçu/);
  await expect(page.getByRole("button", { name: "Ajouter un document" })).toBeVisible();
});
