import { expect, test, type Page } from "@playwright/test";
import { getTestDay } from "./calendar";
import { readLatestEmail } from "./read-email";
import { administrator, agendaAgent, setOwnIpAddress, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** Ateliers : inscription, liste d'attente qui avance seule, présences, relance, programmation et annulation (données : insert-test-workshops.ts). */

const getSession = (page: Page, title: string) => page.locator(".workshop:visible", { hasText: title });

test("le bénéficiaire s'inscrit, rejoint la liste d'attente d'une session complète, puis se désinscrit", async ({ page }) => {
  test.slow();
  await signInAsBeneficiary(page, "/espace-beneficiaire/ateliers");
  const session = getSession(page, "Comprendre ses courriers");
  await session.getByRole("button", { name: "M'inscrire" }).click();
  // Coordonnées connues par le compte ; le besoin particulier est facultatif.
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel(/Adresse e-mail/)).toHaveCount(0);
  await dialog.getByLabel(/Besoin particulier/).fill("Interprète en bambara");
  await dialog.getByRole("button", { name: "Confirmer l'inscription" }).click();
  await expect(page.getByText(/Inscription confirmée à « Comprendre ses courriers/)).toBeVisible();
  await expect(session.getByText("Inscrit(e)")).toBeVisible();
  await expect(session).toContainText("6 places restantes sur 10");

  const fullSession = getSession(page, "Créer sa messagerie");
  await expect(fullSession).toContainText("Complet");
  await fullSession.getByRole("button", { name: "Rejoindre la liste d'attente" }).click();
  await dialog.getByRole("button", { name: "Rejoindre la liste d'attente" }).click();
  await expect(fullSession.getByText("Liste d'attente : 1ʳᵉ")).toBeVisible();
  await fullSession.getByRole("button", { name: "Quitter la liste" }).click();
  const confirmation = page.getByRole("dialog", { name: "Quitter la liste d'attente ?" });
  await confirmation.getByLabel("Je confirme quitter la liste d'attente").check();
  await confirmation.getByRole("button", { name: "Quitter la liste" }).click();
  await expect(fullSession.getByRole("button", { name: "Rejoindre la liste d'attente" })).toBeVisible();

  // L'inscription est enregistrée : elle reste après un rechargement. Ordre inversable.
  await page.reload();
  await expect(session.getByText("Inscrit(e)")).toBeVisible();
  await expect(page.locator(".workshop-title:visible").first()).toHaveText("Mes démarches en ligne");
  await page.getByRole("button", { name: /Ordre : du plus proche/ }).click();
  await expect(page.locator(".workshop-title:visible").first()).not.toHaveText("Mes démarches en ligne");
});

test("l'agent animateur relance, désinscrit (la place va au premier en attente) et inscrit une personne", async ({ page }) => {
  test.slow();
  await signInAsStaff(page, agendaAgent, "/espace-pro/ateliers");
  await expect(getSession(page, "Protéger ses informations")).toBeVisible();
  await expect(getSession(page, "Comprendre ses courriers")).toHaveCount(0); // animé par une autre agente
  await expect(page.getByRole("tab", { name: "À venir (2)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "+ Programmer une session" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Modifier" })).toHaveCount(0);
  await getSession(page, "Mes démarches en ligne").getByRole("button", { name: "Participants (2)" }).click();
  const dialog = page.getByRole("dialog", { name: /Participants/ });
  await expect(dialog.getByRole("heading", { name: "Liste d'attente (2)" })).toBeVisible();

  await dialog.getByRole("button", { name: "Relancer par e-mail" }).click();
  const reminder = page.getByRole("dialog", { name: "Relancer par e-mail" });
  await expect(reminder.getByRole("button", { name: "Envoyer à 2 personnes" })).toBeVisible();
  await expect(reminder.getByLabel("Message")).toHaveValue(/Nous vous rappelons l'atelier « Mes démarches en ligne »/);
  await reminder.getByLabel("La liste d'attente (2)").check();
  await expect(reminder.getByLabel("Message")).toHaveValue(/Vous êtes toujours en liste d'attente/);
  await reminder.getByLabel("Les inscrits et la liste d'attente (4)").check();
  await reminder.getByRole("button", { name: "Envoyer à 4 personnes" }).click();
  await expect(dialog).toContainText("Relance envoyée par e-mail à 4 personnes.");
  await dialog.getByRole("button", { name: "Relancer par e-mail" }).click();
  await expect(reminder).toContainText(/Dernière relance : le .* \(4 personnes\)/);
  await reminder.getByRole("button", { name: "Annuler" }).click();

  // Confirmation : la case doit être cochée pour pouvoir désinscrire ; Annuler ne change rien.
  const askToRemove = () => dialog.locator(".participant", { hasText: "Ibrahim Sarr" }).getByRole("button", { name: "Désinscrire" }).click();
  await askToRemove();
  const confirmation = page.getByRole("dialog", { name: "Désinscrire cette personne ?" });
  await expect(confirmation).toContainText("Bakary Sy, premier(e) de la liste d'attente, obtiendra la place.");
  const confirmButton = confirmation.getByRole("button", { name: "Désinscrire" });
  await expect(confirmButton).toBeDisabled();
  await confirmation.getByRole("button", { name: "Annuler" }).click();
  await expect(dialog.getByRole("heading", { name: "Liste d'attente (2)" })).toBeVisible();
  await askToRemove();
  await expect(confirmButton).toBeDisabled(); // la case est décochée à nouveau
  await confirmation.getByLabel("Je confirme la désinscription de Ibrahim Sarr").check();
  await confirmButton.click();
  await expect(dialog).toContainText("Ibrahim Sarr est désinscrit(e). Bakary Sy obtient la place libérée");
  await expect(dialog.getByRole("heading", { name: "Liste d'attente (1)" })).toBeVisible();

  // Coordonnées masquées : l'œil les affiche.
  const participant = dialog.locator(".participant", { hasText: "Bakary Sy" });
  await expect(participant).not.toContainText("06 00 00 00 92");
  await participant.getByRole("button", { name: "Afficher le téléphone de Bakary Sy" }).click();
  await expect(participant).toContainText("06 00 00 00 92");

  // Inscription par l'agence : la session est complète, la personne passe en liste d'attente ; jamais deux fois.
  for (const expectedText of ["Session complète : Marie Lô est en liste d'attente.", "Cette personne est déjà sur la liste"]) {
    await dialog.getByRole("button", { name: "+ Inscrire une personne" }).click();
    await dialog.getByRole("button", { name: "Inscrire", exact: true }).click();
    await expect(dialog).toContainText("Renseignez le nom, le prénom et l'adresse e-mail.");
    await dialog.getByLabel(/^Nom/).fill("Lô");
    await dialog.getByLabel(/^Prénom/).fill("Marie");
    await dialog.getByLabel(/Adresse e-mail/).fill("marie.lo@exemple.fr");
    await dialog.getByRole("button", { name: "Inscrire", exact: true }).click();
    await expect(dialog).toContainText(expectedText);
  }
});

test("l'agent animateur pointe les présences d'une session terminée", async ({ page }) => {
  test.slow();
  await signInAsStaff(page, agendaAgent, "/espace-pro/ateliers");
  await page.getByRole("tab", { name: "Terminées et annulées (1)" }).click();
  await getSession(page, "Préparer son rendez-vous").getByRole("button", { name: "Présences (3)" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("0 présent · 0 absent · 3 à pointer");
  const attendance = dialog.getByRole("group", { name: "Présence de Ousmane Tall" });
  await attendance.getByRole("button", { name: "Présent" }).click();
  await expect(dialog).toContainText("1 présent · 0 absent · 2 à pointer");
  await attendance.getByRole("button", { name: "Absent" }).click();
  await expect(dialog).toContainText("0 présent · 1 absent · 2 à pointer");
  await expect(dialog.getByRole("button", { name: /Désinscrire|Inscrire|Relancer/ })).toHaveCount(0);
});

test("l'administrateur programme une session (contrôles du formulaire), la modifie, puis l'annule", async ({ page }) => {
  test.slow();
  const title = "Préparer sa déclaration de revenus";
  await signInAsStaff(page, administrator, "/espace-admin/ateliers");
  await page.getByRole("button", { name: "+ Programmer une session" }).click();
  const dialog = page.getByRole("dialog");
  const save = dialog.getByRole("button", { name: "Programmer la session" });
  await save.click();
  await expect(dialog).toContainText("Donnez un titre à l'atelier.");
  await dialog.getByLabel(/Titre de l'atelier/).fill(title);
  await dialog.getByLabel(/^Date/).fill(getTestDay(35).iso);
  await dialog.getByLabel(/^À/).fill("13:00");
  await save.click();
  await expect(dialog).toContainText("L'heure de fin doit être après l'heure de début.");
  await dialog.getByLabel(/^À/).fill("16:00");
  await save.click();
  await expect(dialog).toContainText("Choisissez l'agent qui anime l'atelier.");
  await dialog.getByLabel(/Animé par/).selectOption({ label: "Inès Martin" });
  await save.click();
  await expect(page.getByText("La session est programmée : les inscriptions sont ouvertes.")).toBeVisible();

  const session = getSession(page, title);
  await expect(session).toContainText("8 places restantes sur 8");
  await session.getByRole("button", { name: "Modifier" }).click();
  await dialog.getByLabel(/^Places/).fill("12");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(session).toContainText("12 places restantes sur 12");

  await session.getByRole("button", { name: "Annuler" }).click();
  const confirmation = page.getByRole("dialog", { name: "Annuler cette session ?" });
  await confirmation.getByLabel(`Je confirme l'annulation de la session « ${title} »`).check();
  await confirmation.getByRole("button", { name: "Annuler la session" }).click();
  await expect(page.getByText(`La session « ${title} » est annulée.`)).toBeVisible();
  await expect(session).toHaveCount(0);
  await page.getByRole("tab", { name: /Terminées et annulées/ }).click();
  await expect(page.locator(".workshop-cancelled", { hasText: title })).toBeVisible();
});

test("sur la page publique, on s'inscrit sans compte en donnant ses coordonnées", async ({ page }) => {
  const startedAt = new Date();
  await setOwnIpAddress(page);
  await page.goto("/ateliers");
  const session = getSession(page, "Protéger ses informations");
  await expect(session).toContainText("12 places restantes sur 12");
  await expect(page.getByText("Budget et aides au logement")).toHaveCount(0); // annulée

  await session.getByRole("button", { name: "S'inscrire" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Nom/).fill("Traoré");
  await dialog.getByLabel(/^Prénom/).fill("Awa");
  const register = dialog.getByRole("button", { name: "Confirmer l'inscription" });
  await register.click();
  await expect(dialog).toContainText("Renseignez le nom, le prénom et l'adresse e-mail."); // e-mail obligatoire en ligne
  await dialog.getByLabel(/Adresse e-mail/).fill("awa.traore@");
  await dialog.getByLabel(/Adresse e-mail/).blur(); // l'erreur de format s'affiche en quittant le champ
  await register.click();
  await expect(dialog).toContainText("Corrigez les champs signalés en rouge.");
  await dialog.getByLabel(/Adresse e-mail/).fill("awa.traore@exemple.fr");
  await register.click();
  await expect(page.getByText("Inscription confirmée à « Protéger ses informations personnelles ». Un e-mail de confirmation est envoyé à awa.traore@exemple.fr, puis un rappel la veille.")).toBeVisible();
  await expect(session).toContainText("11 places restantes sur 12");
  expect(await readLatestEmail("awa.traore@exemple.fr", startedAt)).toContain("ses informations personnelles");

  await page.getByRole("button", { name: /Ordre : du plus proche/ }).click();
  await expect(page.locator(".workshop-title:visible").first()).toHaveText("Protéger ses informations personnelles");
});
