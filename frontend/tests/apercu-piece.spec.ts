import { expect, test } from "@playwright/test";

/** L'agent ouvre une pièce dans le site (sans nouvel onglet), la ferme, ou la valide depuis l'aperçu. */
test("voir une pièce dans l'aperçu, la fermer puis la valider sans quitter l'aperçu", async ({ page, context }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0142");
  await page.waitForLoadState("networkidle");
  const piece = page.locator("li.piece", { hasText: "Justificatif de domicile" });

  await piece.getByRole("button", { name: /Voir Justificatif de domicile/ }).click();
  const apercu = page.getByRole("dialog");
  await expect(apercu).toContainText("Justificatif de domicile de moins de 3 mois");
  await expect(apercu.locator("iframe")).toHaveAttribute("src", /liste-pieces-titre-sejour\.pdf/);
  expect(context.pages()).toHaveLength(1);
  await apercu.getByRole("button", { name: "Fermer" }).click();
  await expect(apercu).toBeHidden();

  await piece.getByRole("button", { name: /Voir Justificatif de domicile/ }).click();
  await apercu.getByRole("button", { name: /Valider/ }).click();
  await expect(apercu).toBeHidden();
  await expect(piece).toContainText("Vérifié");
});

test("l'agent voit les documents complémentaires envoyés par le bénéficiaire, dans l'aperçu", async ({ page }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0142");
  await page.waitForLoadState("networkidle");
  const section = page.locator("section", { hasText: "Documents complémentaires" });
  await expect(section).toContainText("Attestation d'hébergement.pdf");
  await section.getByRole("button", { name: "Voir Attestation d'hébergement.pdf" }).click();
  await expect(page.getByRole("dialog")).toContainText("Attestation d'hébergement.pdf");
});

test("le bénéficiaire peut voir un document mis à disposition sans quitter le site", async ({ page }) => {
  await page.goto("/espace-beneficiaire/documents");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Voir / }).first().click();
  await expect(page.getByRole("dialog").locator("iframe")).toHaveAttribute("src", /documents-exemple/);
});

test("refuser une pièce : motif obligatoire, puis case de confirmation cochée", async ({ page }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0142");
  await page.waitForLoadState("networkidle");
  const piece = page.locator("li.piece", { hasText: "Justificatif de domicile" });
  await piece.getByRole("button", { name: "Refuser" }).click();
  const confirmer = piece.getByRole("button", { name: "Confirmer le refus" });
  await expect(confirmer).toBeDisabled();

  await piece.getByLabel("Motif du refus").selectOption({ index: 1 });
  await expect(confirmer).toBeDisabled(); // motif choisi, mais case non cochée
  await piece.getByLabel(/Je confirme le refus de cette pièce/).check();
  await confirmer.click();
  await expect(piece).toContainText("En attente");
});
