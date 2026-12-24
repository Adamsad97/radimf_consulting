import { expect, test } from "@playwright/test";
import { dateDemo } from "@/lib/dates-demo";

/** Annonces : chaque public voit les siennes ; l'administrateur les publie ; chacun peut les fermer. */

test("chaque public voit ses annonces, et peut les fermer", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const annonces = page.locator(".annonce-texte");
  await expect(annonces).toHaveCount(1); // site public : seulement « tout le monde »
  await page.getByRole("button", { name: "Fermer l'annonce" }).click();
  await expect(annonces).toHaveCount(0);

  await page.goto("/espace-beneficiaire");
  await expect(page.locator(".annonce-texte")).toHaveCount(2);
  await expect(page.getByText(/Nouvel atelier « Mes démarches en ligne »/)).toBeVisible();
  await expect(page.getByText(/Réunion d'équipe/)).toHaveCount(0);

  await page.goto("/espace-pro");
  await expect(page.getByText(/Réunion d'équipe/)).toBeVisible();
  await expect(page.getByText(/Nouvel atelier/)).toHaveCount(0);
});

test("l'administrateur publie une annonce : texte obligatoire, aperçu, puis affichage", async ({ page }) => {
  await page.goto("/espace-admin/annonces");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "+ Nouvelle annonce" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByRole("button", { name: "Publier l'annonce" }).click();
  await expect(fenetre).toContainText("Écrivez le texte de l'annonce.");

  await fenetre.getByLabel(/Texte de l'annonce/).fill("Fermeture exceptionnelle de l'agence le 18 décembre.");
  await expect(fenetre.locator(".annonce-apercu")).toContainText("Fermeture exceptionnelle");
  await fenetre.getByLabel(/^Au/).fill(dateDemo("2026-12-31"));
  await fenetre.getByRole("button", { name: "Publier l'annonce" }).click();
  await expect(page.getByText("L'annonce est publiée : elle s'affichera aux dates choisies.")).toBeVisible();
  // Le bandeau du site l'affiche aussitôt (même visite).
  await expect(page.locator(".annonce-texte", { hasText: "Fermeture exceptionnelle" })).toBeVisible();
});
