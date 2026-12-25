import { expect, test, type Page } from "@playwright/test";
import { administrator, agent, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** Annonces : chaque public voit les siennes ; l'administrateur les publie ; chacun peut les fermer (données : insert-test-announcements.ts). */

const getBanner = (page: Page, text: string | RegExp) => page.locator(".announcements .announcement-text:visible", { hasText: text });

test("chaque public voit ses annonces, et peut les fermer", async ({ page }) => {
  test.slow();
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  // Site public : seulement « tout le monde », en cours aujourd'hui.
  await expect(getBanner(page, "L'agence sera fermée")).toBeVisible();
  await expect(getBanner(page, /inscriptions sont ouvertes|Réunion d'équipe|Nouveaux horaires|Permanence/)).toHaveCount(0);
  await page.locator(".announcement", { hasText: "L'agence sera fermée" }).getByRole("button", { name: "Fermer l'annonce" }).click();
  await expect(getBanner(page, "L'agence sera fermée")).toHaveCount(0);

  await signInAsBeneficiary(page, "/espace-beneficiaire/ateliers");
  await expect(getBanner(page, "L'agence sera fermée")).toBeVisible();
  await expect(getBanner(page, "inscriptions sont ouvertes").getByRole("link", { name: "Voir les ateliers" })).toHaveAttribute("href", "/ateliers");
  await expect(getBanner(page, "Réunion d'équipe")).toHaveCount(0);
  // De retour sur le site public, plus d'annonce réservée à un public.
  await page.goto("/");
  await expect(getBanner(page, "L'agence sera fermée")).toBeVisible();
  await expect(getBanner(page, "inscriptions sont ouvertes")).toHaveCount(0);
});

test("le personnel voit ses annonces dès la connexion", async ({ page }) => {
  await signInAsStaff(page, agent, "/espace-pro/ateliers");
  await expect(getBanner(page, "Réunion d'équipe")).toBeVisible();
  await expect(getBanner(page, "inscriptions sont ouvertes")).toHaveCount(0);
});

test("l'administrateur publie une annonce, la modifie puis la supprime : le bandeau suit aussitôt", async ({ page }) => {
  test.slow();
  await signInAsStaff(page, administrator, "/espace-admin/annonces");
  await expect(page.locator(".announcement-row", { hasText: "Nouveaux horaires" })).toContainText("Programmée");
  await page.getByRole("button", { name: "+ Nouvelle annonce" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Publier l'annonce" }).click();
  await expect(dialog).toContainText("Écrivez le texte de l'annonce.");

  await dialog.getByLabel(/Texte de l'annonce/).fill("Badges à renouveler à l'accueil.");
  await expect(dialog.locator(".preview-box")).toContainText("Badges à renouveler");
  await dialog.getByLabel("Afficher pour").selectOption("staff"); // les autres tests ne la voient pas sur le site
  await dialog.getByLabel(/^Au/).fill(await dialog.getByLabel(/^Du/).inputValue());
  await dialog.getByLabel("Adresse de la page").fill("https://exemple.fr");
  await dialog.getByRole("button", { name: "Publier l'annonce" }).click();
  await expect(dialog).toContainText("Le lien doit avoir un texte et une adresse du site");
  await dialog.getByLabel("Adresse de la page").fill("");
  await dialog.getByRole("button", { name: "Publier l'annonce" }).click();
  await expect(page.getByText("L'annonce est publiée : elle s'affichera aux dates choisies.")).toBeVisible();
  await expect(getBanner(page, "Badges à renouveler")).toBeVisible();

  const row = page.locator(".announcement-row", { hasText: "Badges" });
  await expect(row).toContainText("Personnel · Information");
  await expect(row).toContainText("En cours");
  await row.getByRole("button", { name: "Modifier" }).click();
  await dialog.getByLabel(/Texte de l'annonce/).fill("Badges disponibles à l'accueil.");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("L'annonce a été modifiée.")).toBeVisible();
  await expect(getBanner(page, "Badges disponibles")).toBeVisible();

  // Six annonces : la plus ancienne est sur la seconde page.
  await page.getByRole("button", { name: "Page 2" }).click();
  await expect(page.locator(".announcement-row")).toHaveCount(1);
  await expect(page.locator(".announcement-row")).toContainText("Terminée");
  await page.getByRole("button", { name: "Page 1" }).click();
  await row.getByRole("button", { name: "Supprimer" }).click();
  await expect(dialog.getByRole("button", { name: "Supprimer" })).toBeDisabled();
  await dialog.getByLabel("Je confirme la suppression de cette annonce").check();
  await dialog.getByRole("button", { name: "Supprimer" }).click();
  await expect(page.getByText("L'annonce a été supprimée.")).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(getBanner(page, "Badges")).toHaveCount(0);
});
