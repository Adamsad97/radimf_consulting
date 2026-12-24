import { expect, test } from "@playwright/test";

/** Enquête de satisfaction : questions définies par l'administrateur, réponse avec ou sans compte, résultats anonymes. */

test("sans compte, par le lien reçu : les questions obligatoires sont exigées, puis merci", async ({ page }) => {
  await page.goto("/avis/AVIS-DEMO");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Rendez-vous : Orientation initiale" })).toBeVisible();
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText(/Répondez aux questions obligatoires : « Comment évaluez-vous votre accompagnement \? »/)).toBeVisible();
  await page.locator("label.etoile", { hasText: "4 sur 5" }).click(); // la 4ᵉ étoile
  await expect(page.getByLabel("4 sur 5")).toBeChecked();
  await page.getByRole("group", { name: /Avez-vous obtenu l'aide attendue/ }).getByLabel("Oui").check();
  await page.getByLabel(/Un commentaire/).fill("Très bon accueil.");
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText("Merci pour votre avis !")).toBeVisible();

  // Par le lien : « Fermer sans répondre » ramène à l'accueil (le lien reste valable).
  await page.goto("/avis/AVIS-DEMO");
  await page.getByRole("button", { name: "Fermer sans répondre" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);

  await page.goto("/avis/LIEN-INCONNU");
  await expect(page.getByRole("heading", { name: "Lien indisponible" })).toBeVisible();
});

test("depuis l'espace bénéficiaire : un avis donné disparaît de la liste", async ({ page }) => {
  await page.goto("/espace-beneficiaire/avis");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "Donner mon avis" })).toHaveCount(2);
  // Ouvrir puis fermer sans répondre : rien n'est envoyé, le questionnaire reste proposé.
  await page.getByRole("button", { name: "Donner mon avis" }).first().click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByRole("button", { name: "Fermer sans répondre" }).click();
  await expect(fenetre).toBeHidden();
  await expect(page.getByRole("button", { name: "Donner mon avis" })).toHaveCount(2);

  await page.getByRole("button", { name: "Donner mon avis" }).first().click();
  await fenetre.locator("label.etoile", { hasText: "5 sur 5" }).click();
  await fenetre.getByLabel("En partie").check();
  await fenetre.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText("Merci pour votre avis !")).toBeVisible();
  await expect(page.getByRole("button", { name: "Donner mon avis" })).toHaveCount(1);
});

test("l'administrateur ajoute une question : elle est posée aux bénéficiaires et a ses résultats", async ({ page }) => {
  await page.goto("/espace-admin/satisfaction/questionnaire");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("4 questions envoyées aux bénéficiaires, dans cet ordre.")).toBeVisible();
  await page.getByRole("button", { name: "+ Ajouter une question" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel(/^Question/).fill("Le délai pour obtenir un rendez-vous vous a-t-il convenu ?");
  await fenetre.getByLabel("Type de réponse").selectOption("choix");
  await fenetre.getByLabel(/Options proposées/).fill("Oui, rapide");
  await fenetre.getByRole("button", { name: "Ajouter la question" }).click();
  await expect(fenetre).toContainText("Indiquez au moins deux options (une par ligne).");
  await fenetre.getByLabel(/Options proposées/).fill("Oui, rapide\nCorrect\nTrop long");
  await fenetre.getByRole("button", { name: "Ajouter la question" }).click();
  await expect(page.getByText("5 questions envoyées aux bénéficiaires, dans cet ordre.")).toBeVisible();

  // Aperçu : la nouvelle question apparaît telle que la verra le bénéficiaire.
  await page.getByRole("button", { name: "Aperçu" }).click();
  await expect(page.getByRole("dialog").getByRole("group", { name: /Le délai pour obtenir un rendez-vous/ })).toContainText("Trop long");
  await page.keyboard.press("Escape");

  // Résultats (navigation dans le site, sans rechargement) : un bloc par question.
  await page.locator(".retour", { hasText: "Satisfaction" }).click();
  await expect(page.getByRole("link", { name: "Modifier le questionnaire (5 questions)" })).toBeVisible();
  await expect(page.locator(".chiffres")).toContainText("3,8 / 5");
  await expect(page.locator("section", { hasText: "Le délai pour obtenir un rendez-vous" })).toContainText("0 réponse");
  await page.getByLabel("Notes").selectOption("basses");
  await expect(page.locator(".avis-negatif")).toHaveCount(2);
  const envoiAtelier = page.getByRole("switch", { name: "Après un atelier suivi" });
  await envoiAtelier.click();
  await expect(envoiAtelier).toHaveAttribute("aria-checked", "false");
});

test("l'administrateur envoie le questionnaire par e-mail : visible dans le suivi des envois", async ({ page }) => {
  await page.goto("/espace-admin/satisfaction");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Envoyer le questionnaire par e-mail" }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre).toContainText("Votre avis sur votre accompagnement");
  await fenetre.getByLabel("Un bénéficiaire").check();
  await fenetre.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(fenetre).toContainText("Choisissez un bénéficiaire de l'annuaire qui a une adresse e-mail.");
  const nom = await fenetre.locator("datalist option").first().getAttribute("value");
  await fenetre.getByLabel(/^Bénéficiaire/).fill(nom ?? "");
  await expect(fenetre).toContainText("1 personne recevra l'e-mail.");
  await fenetre.getByRole("button", { name: "Envoyer à 1 personne" }).click();
  await expect(page.getByText(/Questionnaire envoyé par e-mail à 1 personne/)).toBeVisible();

  await page.getByRole("link", { name: "E-mails envoyés" }).first().click();
  await expect(page.locator(".file-name", { hasText: "Votre avis sur votre accompagnement" }).first()).toBeVisible();
});
