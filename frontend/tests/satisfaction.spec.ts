import { expect, test } from "@playwright/test";
import { readLatestEmail } from "./read-email";
import { administrator, setOwnIpAddress, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** Enquête de satisfaction : questions définies par l'administrateur, réponse avec ou sans compte, résultats anonymes (données : insert-test-satisfaction.ts). */

test("sans compte, par le lien reçu : les questions obligatoires sont exigées, puis merci ; le lien ne sert qu'une fois", async ({ page }) => {
  await setOwnIpAddress(page);
  await page.goto("/avis/avis-de-test-reponse");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Rendez-vous : Orientation initiale" })).toBeVisible();

  // « Fermer sans répondre » ramène à l'accueil : le lien reste valable.
  await page.getByRole("button", { name: "Fermer sans répondre" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await page.goto("/avis/avis-de-test-reponse");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText(/Répondez aux questions obligatoires : « Comment évaluez-vous votre accompagnement \? »/)).toBeVisible();
  await page.locator("label.star", { hasText: "4 sur 5" }).click(); // la 4ᵉ étoile
  await expect(page.getByLabel("4 sur 5")).toBeChecked();
  await page.getByRole("group", { name: /Avez-vous obtenu l'aide attendue/ }).getByLabel("Oui").check();
  await page.getByRole("group", { name: /Recommanderiez-vous/ }).getByLabel("Non").check();
  await page.getByLabel(/Un commentaire/).fill("Très bon accueil.");
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText("Merci pour votre avis !")).toBeVisible();

  for (const token of ["avis-de-test-reponse", "lien-inconnu"]) {
    await page.goto(`/avis/${token}`);
    await expect(page.getByRole("heading", { name: "Lien indisponible" })).toBeVisible();
  }
});

test("depuis l'espace bénéficiaire : un avis donné disparaît de la liste", async ({ page }) => {
  test.slow();
  await signInAsBeneficiary(page, "/espace-beneficiaire/avis");
  const openButtons = page.getByRole("button", { name: "Donner mon avis" });
  await expect(openButtons).toHaveCount(2);
  // Ouvrir puis fermer sans répondre : rien n'est envoyé, le questionnaire reste proposé.
  await openButtons.first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Fermer sans répondre" }).click();
  await expect(dialog).toBeHidden();
  await expect(openButtons).toHaveCount(2);

  await openButtons.first().click();
  await dialog.locator("label.star", { hasText: "5 sur 5" }).click();
  await dialog.getByLabel("En partie").check();
  await dialog.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText("Merci pour votre avis !")).toBeVisible();
  await expect(openButtons).toHaveCount(1);
});

test("l'administrateur ajoute une question, la déplace et la retire ; résultats, réponses écrites et envoi automatique", async ({ page }) => {
  test.slow();
  const question = "Le délai pour obtenir un rendez-vous vous a-t-il convenu ?";
  await signInAsStaff(page, administrator, "/espace-admin/satisfaction/questionnaire");
  await expect(page.getByText("4 questions envoyées aux bénéficiaires, dans cet ordre.")).toBeVisible();
  await page.getByRole("button", { name: "+ Ajouter une question" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Question/).fill(question);
  await dialog.getByLabel("Type de réponse").selectOption("choice");
  await dialog.getByLabel(/Options proposées/).fill("Oui, rapide");
  // Facultative : les autres tests répondent au même questionnaire pendant ce temps.
  await dialog.getByRole("switch", { name: "Réponse obligatoire" }).click();
  await dialog.getByRole("button", { name: "Ajouter la question" }).click();
  await expect(dialog).toContainText("Indiquez au moins deux options (une par ligne).");
  await dialog.getByLabel(/Options proposées/).fill("Oui, rapide\nCorrect\nTrop long");
  await dialog.getByRole("button", { name: "Ajouter la question" }).click();
  await expect(page.getByText("5 questions envoyées aux bénéficiaires, dans cet ordre.")).toBeVisible();
  await page.getByRole("button", { name: "Monter la question 5" }).click();
  await expect(page.locator(".demande").nth(3)).toContainText(question);

  // Aperçu : la nouvelle question apparaît telle que la verra le bénéficiaire.
  await page.getByRole("button", { name: "Aperçu" }).click();
  await expect(dialog.getByRole("group", { name: question })).toContainText("Trop long");
  await page.keyboard.press("Escape");

  // Résultats : un bloc par question.
  await page.locator(".retour", { hasText: "Satisfaction" }).click();
  await expect(page.getByRole("link", { name: "Modifier le questionnaire (5 questions)" })).toBeVisible();
  await expect(page.locator(".chiffres")).toContainText(/\d(,\d)? \/ 5/);
  await expect(page.locator("section", { hasText: question })).toContainText("0 réponse");
  await page.getByLabel("Notes").selectOption("low");
  await expect(page.locator(".comment-text")).toHaveCount(2);
  await expect(page.locator(".comment-low-rating")).toHaveCount(2);
  await page.getByRole("tab", { name: "Ateliers" }).click();
  await expect(page.locator(".comment-text", { hasText: "Accueil chaleureux." })).toBeVisible();
  await expect(page.locator(".comment-text", { hasText: "Rapide et efficace." })).toHaveCount(0);

  const workshopSwitch = page.getByRole("switch", { name: "Après un atelier suivi" });
  await workshopSwitch.click();
  await expect(workshopSwitch).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(workshopSwitch).toHaveAttribute("aria-checked", "false");
  await workshopSwitch.click();
  await expect(workshopSwitch).toHaveAttribute("aria-checked", "true");

  await page.goto("/espace-admin/satisfaction/questionnaire");
  await page.getByRole("button", { name: `Retirer la question « ${question} »` }).click();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Retirer", exact: true }).click();
  await expect(page.getByText("4 questions envoyées aux bénéficiaires, dans cet ordre.")).toBeVisible();
});

test("l'administrateur envoie le questionnaire par e-mail aux présents d'un atelier, puis à un bénéficiaire", async ({ page }) => {
  test.slow();
  const startedAt = new Date();
  await signInAsStaff(page, administrator, "/espace-admin/satisfaction");
  const openButton = page.getByRole("button", { name: "Envoyer le questionnaire par e-mail" });
  await openButton.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Votre avis sur votre accompagnement");
  await expect(dialog.getByLabel("Atelier", { exact: true })).toContainText("Lire ses factures");
  await dialog.getByRole("button", { name: "Envoyer à 2 personnes" }).click();
  await expect(page.getByText("Questionnaire envoyé par e-mail à 2 personnes.")).toBeVisible();
  const email = await readLatestEmail("atelier-0@exemple.fr", startedAt);

  // Déjà envoyé : l'atelier n'est plus proposé.
  await openButton.click();
  await dialog.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(dialog).toContainText("pointez d'abord les présences");
  await dialog.getByLabel("Un bénéficiaire").check();
  await dialog.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(dialog).toContainText("Choisissez un bénéficiaire qui a une adresse e-mail.");
  await dialog.getByRole("searchbox").fill("Ibrahim Diop");
  await dialog.getByRole("button", { name: /Ibrahim Diop/ }).click();
  await expect(dialog).toContainText("1 personne recevra l'e-mail.");
  await dialog.getByRole("button", { name: "Envoyer à 1 personne" }).click();
  await expect(page.getByText("Questionnaire envoyé par e-mail à 1 personne.")).toBeVisible();

  // Le lien reçu ouvre bien le questionnaire de l'atelier.
  await page.goto(/\/avis\/[\w-]+/.exec(email)?.[0] ?? "");
  await expect(page.getByRole("heading", { name: "Atelier : Lire ses factures" })).toBeVisible();
});
