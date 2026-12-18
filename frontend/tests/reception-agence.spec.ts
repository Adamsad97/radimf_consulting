import path from "node:path";
import { expect, test } from "@playwright/test";

/** Pièce apportée à l'agence : copie numérisée obligatoire, remplaçable en cas d'erreur. */

const fichierPdf = (nom: string) => path.join(__dirname, "..", "public", "documents-exemple", nom);

test("la réception exige une copie, que l'agent peut remplacer avant et après l'enregistrement", async ({ page }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0142");
  await page.waitForLoadState("networkidle");
  const piece = page.locator("li.piece", { hasText: "Trois photos d'identité" });
  await piece.getByRole("button", { name: /Reçue à l'agence/ }).click();

  const enregistrer = piece.getByRole("button", { name: /Enregistrer la réception/ });
  await expect(enregistrer).toBeDisabled();

  await piece.locator('input[type="file"]').setInputFiles(fichierPdf("compte-rendu-premier-rendez-vous.pdf"));
  await expect(piece).toContainText("compte-rendu-premier-rendez-vous.pdf");
  await expect(enregistrer).toBeEnabled();

  // Erreur de choix : on remplace avant d'enregistrer.
  await expect(piece.getByRole("button", { name: "Remplacer le fichier" })).toBeVisible();
  await piece.locator('input[type="file"]').setInputFiles(fichierPdf("liste-pieces-titre-sejour.pdf"));
  await expect(piece).toContainText("liste-pieces-titre-sejour.pdf");
  await expect(piece).not.toContainText("compte-rendu-premier-rendez-vous.pdf");

  await enregistrer.click();
  await expect(piece).toContainText("À vérifier");
  await expect(piece.getByRole("button", { name: /Voir Trois photos/ })).toBeVisible();

  // Après l'enregistrement, tant que la pièce n'est pas vérifiée, la copie reste remplaçable.
  await piece.locator('input[type="file"]').setInputFiles(fichierPdf("compte-rendu-premier-rendez-vous.pdf"));
  await expect(page.getByText("Copie de « Trois photos d'identité aux normes » remplacée")).toBeVisible();

  // Une fois vérifiée, elle ne l'est plus.
  await piece.getByRole("button", { name: /Valider/ }).click();
  await expect(piece.getByRole("button", { name: "Remplacer le fichier" })).toHaveCount(0);
});
