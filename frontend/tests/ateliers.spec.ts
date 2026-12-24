import { expect, test } from "@playwright/test";
import { dateDemo } from "@/lib/dates-demo";

/** Ateliers : inscription, liste d'attente qui avance seule, présences, programmation et annulation. */

test("le bénéficiaire s'inscrit, rejoint la liste d'attente d'une session complète, puis se désinscrit", async ({ page }) => {
  await page.goto("/espace-beneficiaire/ateliers");
  await page.waitForLoadState("networkidle");
  const courriers = page.locator(".atelier", { hasText: "Comprendre ses courriers" });
  await courriers.getByRole("button", { name: "M'inscrire" }).click();
  // Coordonnées du compte déjà remplies ; le besoin particulier est facultatif.
  const fenetre = page.getByRole("dialog");
  await expect(fenetre.getByLabel(/Adresse e-mail/)).toHaveValue("aminata@exemple.fr");
  await fenetre.getByLabel(/Besoin particulier/).fill("Interprète en bambara");
  await fenetre.getByRole("button", { name: "Confirmer l'inscription" }).click();
  await expect(page.getByText(/Inscription confirmée à « Comprendre ses courriers/)).toBeVisible();
  await expect(courriers.getByText("Inscrit(e)")).toBeVisible();
  await expect(courriers).toContainText("6 places restantes sur 10");

  const complete = page.locator(".atelier", { hasText: "Mes démarches en ligne" });
  await complete.getByRole("button", { name: "Rejoindre la liste d'attente" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Rejoindre la liste d'attente" }).click();
  await expect(complete.getByText("Liste d'attente : 3ᵉ")).toBeVisible();
  await complete.getByRole("button", { name: "Quitter la liste" }).click();
  const quitter = page.getByRole("dialog", { name: "Quitter la liste d'attente ?" });
  await quitter.getByLabel("Je confirme quitter la liste d'attente").check();
  await quitter.getByRole("button", { name: "Quitter la liste" }).click();
  await expect(complete.getByRole("button", { name: "Rejoindre la liste d'attente" })).toBeVisible();
});

test("une désinscription donne la place au premier de la liste d'attente", async ({ page }) => {
  await page.goto("/espace-admin/ateliers");
  await page.waitForLoadState("networkidle");
  await page.locator(".atelier", { hasText: "Mes démarches en ligne" }).getByRole("button", { name: /^Participants/ }).click();
  const fenetre = page.getByRole("dialog", { name: /Participants/ });
  await expect(fenetre.getByRole("heading", { name: "Liste d'attente (2)" })).toBeVisible();
  await fenetre.locator(".participant", { hasText: "Ibrahim D." }).getByRole("button", { name: "Désinscrire" }).click();

  // Confirmation : la case doit être cochée pour pouvoir désinscrire ; Annuler ne change rien.
  const confirmation = page.getByRole("dialog", { name: "Désinscrire cette personne ?" });
  await expect(confirmation).toContainText("Bakary M., premier(e) de la liste d'attente, obtiendra la place.");
  const bouton = confirmation.getByRole("button", { name: "Désinscrire" });
  await expect(bouton).toBeDisabled();
  await confirmation.getByRole("button", { name: "Annuler" }).click();
  await expect(fenetre.getByRole("heading", { name: "Liste d'attente (2)" })).toBeVisible();

  await fenetre.locator(".participant", { hasText: "Ibrahim D." }).getByRole("button", { name: "Désinscrire" }).click();
  await expect(bouton).toBeDisabled(); // la case est décochée à nouveau
  await confirmation.getByLabel("Je confirme la désinscription de Ibrahim D.").check();
  await bouton.click();
  await expect(fenetre).toContainText("Ibrahim D. est désinscrit(e). Bakary M. obtient la place libérée");
  await expect(fenetre.getByRole("heading", { name: "Liste d'attente (1)" })).toBeVisible();

  // Coordonnées masquées : l'œil les affiche.
  const bakary = fenetre.locator(".participant", { hasText: "Bakary M." });
  await expect(bakary).not.toContainText("06 28 45 78 38");
  await bakary.getByRole("button", { name: "Afficher le téléphone de Bakary M." }).click();
  await expect(bakary).toContainText("06 28 45 78 38");

  // Inscription par l'agence : nom, prénom et e-mail obligatoires ; la session est complète, la personne passe en liste d'attente.
  await fenetre.getByRole("button", { name: "+ Inscrire une personne" }).click();
  await fenetre.getByRole("button", { name: "Inscrire", exact: true }).click();
  await expect(fenetre).toContainText("Renseignez le nom, le prénom et l'adresse e-mail.");
  await fenetre.getByLabel(/^Nom/).fill("L.");
  await fenetre.getByLabel(/^Prénom/).fill("Marie");
  await fenetre.getByLabel(/Adresse e-mail/).fill("marie.l@exemple.fr");
  await fenetre.getByRole("button", { name: "Inscrire", exact: true }).click();
  await expect(fenetre).toContainText("Session complète : Marie L. est en liste d'attente.");
});

test("l'administrateur pointe les présences d'une session terminée", async ({ page }) => {
  await page.goto("/espace-admin/ateliers");
  await page.waitForLoadState("networkidle");
  await page.getByRole("tab", { name: /Terminées et annulées/ }).click();
  await page.locator(".atelier", { hasText: "Préparer son rendez-vous" }).getByRole("button", { name: /^Présences/ }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre).toContainText("4 présents · 1 absent · 0 à pointer");
  await fenetre.getByRole("group", { name: "Présence de Ousmane T." }).getByRole("button", { name: "Présent" }).click();
  await expect(fenetre).toContainText("5 présents · 0 absent · 0 à pointer");
});

test("programmer une session (contrôles du formulaire), puis l'annuler", async ({ page }) => {
  await page.goto("/espace-admin/ateliers");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "+ Programmer une session" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByRole("button", { name: "Programmer la session" }).click();
  await expect(fenetre).toContainText("Donnez un titre à l'atelier.");
  await fenetre.getByLabel(/Titre de l'atelier/).fill("Préparer sa déclaration de revenus");
  await fenetre.getByLabel(/^Date/).fill(dateDemo("2027-02-04"));
  await fenetre.getByLabel(/^À/).fill("13:00");
  await fenetre.getByRole("button", { name: "Programmer la session" }).click();
  await expect(fenetre).toContainText("L'heure de fin doit être après l'heure de début.");
  await fenetre.getByLabel(/^À/).fill("16:00");
  await fenetre.getByRole("button", { name: "Programmer la session" }).click();
  await expect(page.getByText("La session est programmée : les inscriptions sont ouvertes.")).toBeVisible();

  const nouvelle = page.locator(".atelier", { hasText: "Préparer sa déclaration de revenus" });
  await expect(nouvelle).toContainText("8 places restantes sur 8");
  await nouvelle.getByRole("button", { name: "Annuler" }).click();
  const annulation = page.getByRole("dialog", { name: "Annuler cette session ?" });
  await annulation.getByLabel("Je confirme l'annulation de la session « Préparer sa déclaration de revenus »").check();
  await annulation.getByRole("button", { name: "Annuler la session" }).click();
  await expect(page.getByText("La session « Préparer sa déclaration de revenus » est annulée.")).toBeVisible();
  await page.getByRole("tab", { name: /Terminées et annulées \(4\)/ }).click();
  await expect(page.locator(".atelier-annule", { hasText: "Préparer sa déclaration de revenus" })).toBeVisible();
});

test("sur la page publique, on s'inscrit sans compte en donnant ses coordonnées", async ({ page }) => {
  await page.goto("/ateliers");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".atelier")).toHaveCount(3);
  await expect(page.getByText("Budget et aides au logement")).toHaveCount(0); // annulée

  await page.locator(".atelier", { hasText: "Comprendre ses courriers" }).getByRole("button", { name: "S'inscrire" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel(/^Nom/).fill("Traoré");
  await fenetre.getByLabel(/^Prénom/).fill("Awa");
  await fenetre.getByRole("button", { name: "Confirmer l'inscription" }).click();
  await expect(fenetre).toContainText("Renseignez le nom, le prénom et l'adresse e-mail."); // e-mail obligatoire en ligne
  await fenetre.getByLabel(/Adresse e-mail/).fill("awa.traore@");
  await fenetre.getByLabel(/Adresse e-mail/).blur(); // l'erreur de format s'affiche en quittant le champ
  await fenetre.getByRole("button", { name: "Confirmer l'inscription" }).click();
  await expect(fenetre).toContainText("Corrigez les champs signalés en rouge.");
  await fenetre.getByLabel(/Adresse e-mail/).fill("awa.traore@exemple.fr");
  await fenetre.getByRole("button", { name: "Confirmer l'inscription" }).click();
  await expect(page.getByText("Inscription confirmée à « Comprendre ses courriers administratifs ». Un e-mail de confirmation est envoyé à awa.traore@exemple.fr, puis un rappel la veille.")).toBeVisible();
  await expect(page.locator(".atelier", { hasText: "Comprendre ses courriers" })).toContainText("6 places restantes sur 10");

  // Même personne une seconde fois : refusée.
  await page.locator(".atelier", { hasText: "Comprendre ses courriers" }).getByRole("button", { name: "S'inscrire" }).click();
  await fenetre.getByLabel(/^Nom/).fill("Traoré");
  await fenetre.getByLabel(/^Prénom/).fill("Awa");
  await fenetre.getByLabel(/Adresse e-mail/).fill("awa.traore@exemple.fr");
  await fenetre.getByRole("button", { name: "Confirmer l'inscription" }).click();
  await expect(fenetre).toContainText("Cette personne est déjà inscrite à cette session.");
});

test("sessions à venir : la plus proche d'abord, ordre inversable", async ({ page }) => {
  await page.goto("/espace-beneficiaire/ateliers");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".atelier-titre").first()).toHaveText("Mes démarches en ligne");
  await page.getByRole("button", { name: /Ordre : du plus proche/ }).click();
  await expect(page.locator(".atelier-titre").first()).toHaveText("Protéger ses informations personnelles");
});

test("l'agent animateur voit seulement ses ateliers et pointe les présences", async ({ page }) => {
  await page.goto("/espace-pro/ateliers");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".atelier")).toHaveCount(2); // animés par Aïcha D.
  await expect(page.getByText("Comprendre ses courriers")).toHaveCount(0); // animé par Karim M.
  await expect(page.getByRole("button", { name: "+ Programmer une session" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Modifier" })).toHaveCount(0);

  await page.getByRole("tab", { name: /Terminées/ }).click();
  await page.locator(".atelier", { hasText: "Mes démarches en ligne" }).getByRole("button", { name: /^Présences/ }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre).toContainText("0 présent · 0 absent · 3 à pointer");
  await fenetre.getByRole("group", { name: "Présence de Abdoulaye C." }).getByRole("button", { name: "Présent" }).click();
  await expect(fenetre).toContainText("1 présent · 0 absent · 2 à pointer");
});

test("relance manuelle par e-mail : destinataires au choix, message adapté, dernière relance affichée", async ({ page }) => {
  await page.goto("/espace-admin/ateliers");
  await page.waitForLoadState("networkidle");
  await page.locator(".atelier", { hasText: "Mes démarches en ligne" }).getByRole("button", { name: /^Participants/ }).click();
  const fenetre = page.getByRole("dialog", { name: /Participants/ });

  await fenetre.getByRole("button", { name: "Relancer par e-mail" }).click();
  const relance = page.getByRole("dialog", { name: "Relancer par e-mail" });
  await expect(relance.getByRole("button", { name: "Envoyer à 8 personnes" })).toBeVisible();
  await expect(relance.getByLabel("Message")).toHaveValue(/nous vous rappelons l'atelier « Mes démarches en ligne »/);
  await relance.getByLabel("La liste d'attente (2)").check();
  await expect(relance.getByLabel("Message")).toHaveValue(/vous êtes toujours en liste d'attente/);
  await relance.getByLabel("Les inscrits et la liste d'attente (10)").check();
  await relance.getByRole("button", { name: "Envoyer à 10 personnes" }).click();
  await expect(fenetre).toContainText("Relance envoyée par e-mail à 10 personnes.");

  await fenetre.getByRole("button", { name: "Relancer par e-mail" }).click();
  await expect(relance).toContainText(/Dernière relance : le .* par Vous \(10 personnes\)/);
});
