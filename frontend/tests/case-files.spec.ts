import path from "node:path";
import { expect as baseExpect, test, type Page } from "@playwright/test";
import { administrator, agendaAgent, caseFileAgent, getCaseFilePath, signInAsStaff } from "./sign-in";

/** En développement, la première action de chaque page attend sa compilation. */
const expect = baseExpect.configure({ timeout: 15_000 });

/** Dossiers du personnel, lus dans l'API. Chaque test qui modifie un dossier a le sien (101 à 108). */
test.slow();

const getSampleFile = (name: string) => path.join(__dirname, "..", "public", "documents-exemple", name);
const getDocument = (page: Page, name: string) => page.locator("li.piece", { hasText: name });

test("la liste : ses dossiers, la suppléance, la recherche et le tri", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, "/espace-pro/dossiers");
  const list = page.locator(".agent-case-files");
  await expect(list.locator("li")).toHaveCount(5);
  await expect(page.getByRole("tab", { name: /En cours \(\d+\)/ })).toBeVisible();
  const search = page.getByLabel("Rechercher un dossier");
  // Dossier d'une autre agente.
  await search.fill("9002");
  await expect(page.getByText("Aucun dossier ne correspond.")).toBeVisible();
  await search.fill("9105");
  await expect(list).toContainText("Suppléance");
  await expect(list).toContainText("Repris pendant la suspension de Julie Petit");

  await search.fill("sarr");
  await expect(list.locator("li").first()).toContainText("RAD-2026-9101");
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(page.getByRole("button", { name: /Inverser l'ordre/ })).toContainText("Du plus ancien");
  await expect(list.locator("li").first()).toContainText(/RAD-2026-910[78]/);
});

test("le dossier non partagé d'un autre agent est introuvable, son document aussi", async ({ page }) => {
  await signInAsStaff(page, agendaAgent, getCaseFilePath(101));
  await expect(page.getByRole("heading", { name: "Dossier introuvable" })).toBeVisible();
  const response = await page.request.get(`${getCaseFilePath(101)}/documents/00000000-0000-4000-8000-000000000101`);
  expect(response.status()).toBe(404);
});

test("un dossier partagé s'ouvre en consultation seule, avec un avis à donner", async ({ page }) => {
  await signInAsStaff(page, agendaAgent, "/espace-pro/dossiers");
  await page.getByRole("tab", { name: /Partagés avec moi/ }).click();
  const card = page.locator(".agent-case-files li", { hasText: "RAD-2026-9103" });
  await expect(card).toContainText("Suivi par Sonia Perrin");
  await card.getByRole("link").click();
  await expect(page.getByText(/partagé avec vous pour avis : consultation/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Voir Titre de séjour" })).toBeVisible();
  for (const name of [/Valider/, /Refuser/, /Transférer/, /Clôturer/, /Remettre un document/, /Reçue à l'agence/])
    await expect(page.getByRole("button", { name })).toHaveCount(0);

  await page.getByLabel("Votre avis").fill("Les trois derniers bulletins suffisent.");
  await page.getByRole("button", { name: "Donner mon avis" }).click();
  await expect(page.getByText("Votre avis a été transmis au responsable du dossier.")).toBeVisible();
  await expect(page.locator(".observation", { hasText: "Les trois derniers bulletins" }).first()).toContainText("Vous");
});

test("le suppléant complète le dossier, sans pouvoir le transférer ni le clôturer", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(105));
  await expect(page.getByText("Vous reprenez ce dossier pendant la suspension de")).toBeVisible();
  await expect(page.getByRole("button", { name: "Valider", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Transférer|Clôturer/ })).toHaveCount(0);
});

test("consulter une pièce sans nouvel onglet, la valider, refuser l'autre avec un motif", async ({ page, context }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(101));
  await expect(page.getByText("3 pièces restent à recevoir ou à vérifier")).toBeVisible();
  const proof = getDocument(page, "Justificatif de domicile");
  await proof.getByRole("button", { name: "Voir Justificatif de domicile" }).click();
  const preview = page.getByRole("dialog");
  const documentUrl = await preview.locator("iframe").getAttribute("src");
  const response = await page.request.get(documentUrl!);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect((await response.body()).toString()).toContain("%PDF");
  expect(context.pages()).toHaveLength(1);
  await preview.getByRole("button", { name: "Valider" }).click();
  await expect(preview).toBeHidden();
  await expect(proof).toContainText("Vérifié");

  const permit = getDocument(page, "Titre de séjour");
  await permit.getByRole("button", { name: "Refuser" }).click();
  const confirm = permit.getByRole("button", { name: "Confirmer le refus" });
  await permit.getByLabel("Motif du refus").selectOption({ index: 1 });
  await expect(confirm).toBeDisabled(); // motif choisi, mais case non cochée
  await permit.getByLabel(/Je confirme le refus de cette pièce/).check();
  await confirm.click();
  await expect(permit).toContainText("En attente d'un nouvel envoi");
  await expect(page.locator("section", { hasText: "Documents complémentaires" }).getByRole("button", { name: "Voir Attestation d'hébergement.pdf" })).toBeVisible();
});

test("pièce apportée à l'agence : copie obligatoire, remplaçable jusqu'à la vérification, puis étape validée", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(102));
  const photos = getDocument(page, "Photos d'identité");
  await photos.getByRole("button", { name: "Reçue à l'agence" }).click();
  const save = photos.getByRole("button", { name: "Enregistrer la réception" });
  await expect(save).toBeDisabled();
  const fileInput = photos.locator('input[type="file"]');
  await fileInput.setInputFiles({ name: "photo.exe", mimeType: "application/octet-stream", buffer: Buffer.from("contenu") });
  await expect(photos).toContainText("format non accepté");
  await fileInput.setInputFiles(getSampleFile("compte-rendu-premier-rendez-vous.pdf"));
  await expect(photos).toContainText("compte-rendu-premier-rendez-vous.pdf");
  await save.click();
  await expect(photos).toContainText("À vérifier");
  await expect(photos).toContainText("à l'agence");

  await fileInput.setInputFiles(getSampleFile("liste-pieces-titre-sejour.pdf"));
  await expect(page.getByText("Copie de « Photos d'identité » remplacée par « liste-pieces-titre-sejour.pdf ».")).toBeVisible();
  for (const name of ["Photos d'identité", "Justificatif de domicile", "Titre de séjour"]) {
    await getDocument(page, name).getByRole("button", { name: "Valider", exact: true }).click();
    await expect(getDocument(page, name)).toContainText("Vérifié");
  }
  await expect(photos.getByRole("button", { name: "Remplacer le fichier" })).toHaveCount(0);
  await page.getByRole("button", { name: "Valider cette étape" }).click();
  await expect(page.getByText("Le dossier passe à l'étape : Dépôt de la demande.")).toBeVisible();
});

test("une copie de plus d'un mégaoctet (limite habituelle de Next.js) est acceptée", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(105));
  const photos = getDocument(page, "Photos d'identité");
  await photos.getByRole("button", { name: "Reçue à l'agence" }).click();
  await photos.locator('input[type="file"]').setInputFiles({ name: "photos.pdf", mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(2 * 1024 * 1024)]) });
  await photos.getByRole("button", { name: "Enregistrer la réception" }).click();
  await expect(photos).toContainText("À vérifier");
});

test("demander, retirer, remettre un document, suivre et rédiger", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(107));
  await expect(page.locator("section", { hasText: "Autres personnes concernées" })).toContainText("Khady Sarr");

  await page.getByRole("button", { name: "+ Acte de naissance" }).click();
  await expect(getDocument(page, "Acte de naissance")).toContainText("relance le");
  await getDocument(page, "Acte de naissance").getByRole("button", { name: /^Retirer la demande/ }).click();
  const confirmation = page.getByRole("dialog");
  await confirmation.getByRole("checkbox").check();
  await confirmation.getByRole("button", { name: "Retirer", exact: true }).click();
  await expect(getDocument(page, "Acte de naissance")).toHaveCount(0);

  const provided = page.locator("section", { hasText: "Documents remis au bénéficiaire" });
  await provided.getByRole("button", { name: "Remettre un document" }).click();
  await provided.locator('input[type="file"]').setInputFiles(getSampleFile("compte-rendu-premier-rendez-vous.pdf"));
  await provided.getByRole("button", { name: "Remettre au bénéficiaire" }).click();
  await expect(provided.getByRole("button", { name: "Voir compte-rendu-premier-rendez-vous.pdf" })).toBeVisible();

  await page.getByLabel("Date", { exact: true }).fill("2027-02-01");
  await page.getByLabel("Action", { exact: true }).fill("Relancer pour les photos");
  await page.getByRole("button", { name: "+ Programmer une action" }).click();
  await page.getByRole("checkbox", { name: /1 février 2027 · Relancer/ }).click();
  await expect(page.getByText("Action marquée comme faite.")).toBeVisible();

  await page.getByLabel("Nouvelle observation interne").fill("Préfère être joint le matin.");
  await page.getByRole("button", { name: "+ Ajouter l'observation" }).click();
  await expect(page.locator(".observation")).toContainText("Préfère être joint le matin.");

  await page.getByRole("button", { name: "Rédiger un compte rendu" }).click();
  await page.getByRole("textbox", { name: "Titre" }).fill("Premier rendez-vous");
  await page.getByRole("textbox", { name: "Contenu" }).fill("Le dossier est presque complet.");
  await page.getByRole("button", { name: "Publier le compte rendu" }).click();
  await expect(page.locator("details", { hasText: "Premier rendez-vous" })).toBeVisible();

  // La demande de document a déjà envoyé un premier lien par e-mail.
  await page.getByRole("button", { name: "Créer un autre lien" }).click();
  await expect(page.getByLabel(/Lien d'envoi sécurisé/)).toHaveValue(/\/depot\/.{20,}/);
  await page.getByRole("button", { name: "Révoquer le lien" }).click();
  await confirmation.getByRole("checkbox").check();
  await confirmation.getByRole("button", { name: "Révoquer le lien" }).click();
  await expect(page.getByText("Lien d'envoi révoqué.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Générer un lien d'envoi sécurisé" })).toBeVisible();
});

test("transférer un dossier exige un agent et une note, puis retire l'accès", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(104));
  await expect(page.getByText("Dossier transmis par Julie Petit à Sonia Perrin")).toBeVisible();
  await page.getByRole("button", { name: "Transférer à un autre agent" }).click();
  const dialog = page.getByRole("dialog");
  const transfer = dialog.getByRole("button", { name: "Transférer le dossier" });
  await expect(dialog.getByRole("option", { name: "Sonia Perrin" })).toHaveCount(0); // pas soi-même
  await transfer.click();
  await expect(dialog).toContainText("Choisissez l'agent qui reprend le dossier.");
  await dialog.getByLabel(/Agent qui reprend/).selectOption({ label: "Inès Martin" });
  await dialog.getByLabel(/Note de transmission/).fill("Trop court.");
  await transfer.click();
  await expect(dialog).toContainText("au moins 30 caractères");
  await dialog.getByLabel(/Note de transmission/).fill("Absente deux semaines : reste l'acte de naissance à recevoir.");
  await transfer.click();
  await expect(page.getByRole("heading", { name: "Dossier transféré" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Dossier introuvable" })).toBeVisible();
});

test("clôturer exige un résumé et une confirmation, puis fige le dossier", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, getCaseFilePath(106));
  await page.getByRole("button", { name: "Clôturer l'accompagnement" }).click();
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button", { name: "Clôturer le dossier" });
  await expect(close).toBeDisabled();
  await dialog.getByRole("checkbox").check();
  await close.click();
  await expect(dialog).toContainText("Rédigez un court résumé de clôture.");
  await dialog.getByLabel(/Résumé de clôture/).fill("Demande déposée, récépissé obtenu.");
  await close.click();
  await expect(page.getByText("Accompagnement clôturé.")).toBeVisible();
  await expect(page.locator("details", { hasText: "Clôture de l'accompagnement" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Valider|Transférer|Remettre un document/ })).toHaveCount(0);
});

test("l'administrateur filtre par agent et réaffecte, sans ouvrir le contenu", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/dossiers");
  await page.getByLabel("Agent", { exact: true }).selectOption({ label: "Julie Petit" });
  await page.getByLabel("Rechercher").fill("9108");
  const row = page.locator("li.demande", { hasText: "RAD-2026-9108" });
  await expect(row).toContainText("Agent suspendu");
  await expect(row.getByRole("link")).toHaveCount(0);
  await row.getByRole("button", { name: /Réaffecter/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Agent qui reprend/).selectOption({ label: "Inès Martin" });
  await dialog.getByLabel(/Note de transmission/).fill("Agente en arrêt : merci de reprendre l'accompagnement.");
  await dialog.getByRole("button", { name: "Réaffecter le dossier" }).click();
  await expect(page.getByText("Le dossier RAD-2026-9108 (Modou Sarr) est désormais suivi par Inès Martin.")).toBeVisible();
  await expect(page.getByText("Aucun dossier ne correspond.")).toBeVisible();
});
