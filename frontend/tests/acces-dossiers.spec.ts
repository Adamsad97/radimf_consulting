import { expect, test } from "@playwright/test";

/** Règle : un agent n'accède qu'à ses dossiers, et à ceux qu'un collègue lui partage (consultation seule). */

test("le dossier non partagé d'un autre agent est introuvable", async ({ page }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0160");
  await expect(page.getByRole("heading", { name: "Dossier introuvable" })).toBeVisible();
});

test("la liste ne montre que ses dossiers, plus ceux partagés avec lui", async ({ page }) => {
  await page.goto("/espace-pro/dossiers");
  const liste = page.locator(".dossiers-agent");
  await expect(liste).toContainText("RAD-2026-0142");
  await expect(liste).not.toContainText("RAD-2026-0160");
  await page.getByRole("tab", { name: /Partagés avec moi/ }).click();
  await expect(liste).toContainText("RAD-2026-0158");
  await expect(liste).toContainText("Suivi par Karim M.");
});

test("un dossier partagé s'ouvre en consultation seule, documents consultables", async ({ page }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0158");
  await expect(page.getByText(/partagé avec vous pour avis : consultation/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Voir Bulletins de salaire/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Valider/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Transférer/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Donner mon avis" })).toBeVisible();
});

test("transférer un dossier exige un agent et une note de transmission", async ({ page }) => {
  await page.goto("/espace-pro/dossiers/RAD-2026-0151");
  await expect(page.getByText("Dossier transmis par Fatou S.")).toBeVisible();
  await page.getByRole("button", { name: "Transférer à un autre agent" }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre.getByRole("option", { name: "Aïcha D." })).toHaveCount(0); // pas soi-même
  await fenetre.getByRole("button", { name: "Transférer le dossier" }).click();
  await expect(fenetre).toContainText("Choisissez l'agent qui reprend le dossier.");
  await fenetre.getByLabel(/Agent qui reprend/).selectOption({ label: "Karim M." });
  await fenetre.getByLabel(/Note de transmission/).fill("Trop court.");
  await fenetre.getByRole("button", { name: "Transférer le dossier" }).click();
  await expect(fenetre).toContainText("au moins 30 caractères");
  await fenetre.getByLabel(/Note de transmission/).fill("Absente deux semaines : reste l'acte de naissance à recevoir, vérifier l'hébergement.");
  await fenetre.getByRole("button", { name: "Transférer le dossier" }).click();
  await expect(page.getByRole("heading", { name: "Dossier transféré" })).toBeVisible();
});
