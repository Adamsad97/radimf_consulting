import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

/** Données personnelles (RGPD) : export, anonymisation, durées de conservation à définir. */

test("exporter les données d'un bénéficiaire, puis anonymiser sa fiche", async ({ page }) => {
  await page.goto("/espace-admin/beneficiaires/b-2");
  await page.waitForLoadState("networkidle");

  const telechargement = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter ses données" }).click();
  const fichier = await telechargement;
  expect(fichier.suggestedFilename()).toBe("donnees-b-2.json");
  const donnees = JSON.parse(readFileSync(await fichier.path(), "utf8"));
  expect(donnees.coordonnees).toMatchObject({ prenoms: "Ibrahim", email: "ibrahim.d@exemple.fr" });
  expect(donnees.dossiers[0].reference).toBe("RAD-2026-0151");

  await page.getByRole("button", { name: "Anonymiser la fiche" }).click();
  const confirmation = page.getByRole("dialog", { name: "Anonymiser cette fiche ?" });
  await expect(confirmation).toContainText("Cette action ne peut pas être annulée.");
  await expect(confirmation.getByRole("button", { name: "Anonymiser" })).toBeDisabled();
  await confirmation.getByLabel("Je confirme l'anonymisation de la fiche de Ibrahim D.").check();
  await confirmation.getByRole("button", { name: "Anonymiser" }).click();
  await expect(page.getByRole("heading", { name: "Bénéficiaire anonymisé" })).toBeVisible();
  await expect(page.getByText(/Fiche anonymisée le .* : nom et coordonnées effacés/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Modifier les coordonnées" })).toHaveCount(0);
});

test("les durées de conservation sont vides tant qu'elles ne sont pas fixées, et contrôlées", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/conservation");
  await page.waitForLoadState("networkidle");
  const dossiers = page.getByLabel("Dossiers clôturés");
  await expect(dossiers).toHaveValue("");
  await expect(page.getByText("rien n'est archivé ni supprimé automatiquement")).toBeVisible();
  await dossiers.fill("0");
  await page.getByRole("button", { name: "Enregistrer les durées" }).click();
  await expect(page.getByText("Dossiers clôturés : laissez vide, ou indiquez un nombre entier de mois entre 1 et 240.")).toBeVisible();
  await dossiers.fill("60");
  await page.getByRole("button", { name: "Enregistrer les durées" }).click();
  await expect(page.getByText("Les durées de conservation ont été enregistrées.")).toBeVisible();
});
