import { expect as baseExpect, test, type Page } from "@playwright/test";
import { readLatestEmail } from "./read-email";
import { administrator, agendaAgent, caseFileAgent, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** En développement, la première action de chaque page attend sa compilation. */
const expect = baseExpect.configure({ timeout: 15_000 });

/** Messagerie de Mariam Touré avec Inès Martin (backend/src/commands/insert-test-messages.ts). */
test.slow();

const MESSAGING_EMAIL = "mariam@exemple.fr";
const createFile = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
const openConversation = async (page: Page, subject: string) => {
  await page.locator(".conversation:visible", { hasText: subject }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();
};

test("bénéficiaire : lire une réponse, ouvrir le fichier joint de l'agence, puis répondre", async ({ page, browser }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/messagerie", MESSAGING_EMAIL);
  const conversation = page.locator(".conversation", { hasText: "Pièces à fournir" });
  await expect(conversation).toContainText("Dossier RAD-2026-9113");
  await openConversation(page, "Pièces à fournir");
  await expect(page.locator(".message-bubble", { hasText: "voici la liste des pièces" })).toContainText("RADIMF ·");
  // Le nom de l'agent n'est pas donné.
  await expect(page.getByText("Inès Martin")).toHaveCount(0);
  await page.getByRole("button", { name: "Voir Liste des pièces.pdf" }).click();
  const url = (await page.getByRole("dialog").locator("iframe").getAttribute("src")) ?? "";
  const file = await page.request.get(url);
  expect(file.headers()["content-type"]).toBe("application/pdf");
  await page.keyboard.press("Escape");

  const text = `Merci, je prépare tout. ${Date.now()}`;
  await page.getByLabel("Votre message").fill(text);
  await page.getByLabel("Votre message").press("Control+Enter");
  await expect(page.locator(".message-bubble-mine", { hasText: text })).toContainText("Vous ·");
  await expect(page.getByLabel("Votre message")).toHaveValue("");
  // Lue : plus de pastille, même après un rechargement.
  await page.reload();
  await expect(conversation).toContainText(`Vous : ${text}`);
  await expect(conversation.locator(".unread-badge")).toHaveCount(0);

  // Une autre personne n'ouvre ni la conversation ni son fichier.
  const otherPage = await browser.newPage();
  await signInAsBeneficiary(otherPage, "/espace-beneficiaire/messagerie");
  await expect(otherPage.getByText("Aucune conversation pour le moment.").or(otherPage.locator(".conversation").first())).toBeVisible();
  await expect(otherPage.getByText("Pièces à fournir")).toHaveCount(0);
  expect((await otherPage.request.get(url)).status()).toBe(404);
  await otherPage.close();
});

test("bénéficiaire : un document joint part dans la démarche choisie, après vérification", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/messagerie", MESSAGING_EMAIL);
  await openConversation(page, "Question sur les ateliers");
  await page.locator('.composer input[type="file"]').setInputFiles(createFile("bail.pdf"));
  const sendButton = page.getByRole("button", { name: "Envoyer", exact: true });
  await sendButton.click();
  await expect(page.getByText("Choisissez la démarche concernée par ce document.")).toBeVisible();
  const option = await page.locator(".composer option", { hasText: "RAD-2026-9114" }).textContent();
  await page.getByLabel(/Démarche concernée/).selectOption({ label: option ?? "" });
  await sendButton.click();
  await expect(page.getByText("Vérifiez votre document, puis cochez la case de confirmation.")).toBeVisible();
  await page.getByLabel(/J'ai vérifié mon document/).check();
  await sendButton.click();
  await expect(page.getByText(/« bail\.pdf » a bien été transmis à RADIMF/)).toBeVisible();
  await expect(page.locator(".message-bubble-mine", { hasText: "bail.pdf" }).last()).toContainText("reçu par RADIMF");
  await expect(page.getByRole("button", { name: "Voir bail.pdf" })).toHaveCount(0);
  await page.goto("/espace-beneficiaire/documents");
  await expect(page.getByLabel("Historique de mes envois").locator("li", { hasText: "bail.pdf" }).first()).toContainText("RAD-2026-9114");
});

test("bénéficiaire : écrire à l'agence ouvre une conversation que l'agent lit et à laquelle il répond", async ({ page, browser }) => {
  const subject = `Changement d'adresse ${Date.now()}`;
  await signInAsBeneficiary(page, "/espace-beneficiaire/messagerie", MESSAGING_EMAIL);
  await page.getByRole("button", { name: "Nouvelle conversation" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Indiquez un sujet et votre message.")).toBeVisible();
  await page.getByLabel(/^Sujet/).fill(subject);
  await page.getByLabel(/^Message/).fill("J'ai déménagé.");
  await page.getByRole("dialog").getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();

  const agentPage = await browser.newPage();
  await signInAsStaff(agentPage, agendaAgent, "/espace-pro/messagerie");
  const conversation = agentPage.locator(".conversation", { hasText: subject });
  await expect(conversation).toContainText("Mariam Touré");
  await expect(conversation.locator(".unread-badge")).toContainText("1");
  await conversation.click();
  await expect(agentPage.locator(".message-bubble", { hasText: "J'ai déménagé." })).toContainText("Mariam Touré ·");
  await expect(conversation.locator(".unread-badge")).toHaveCount(0);
  await agentPage.locator('.composer input[type="file"]').setInputFiles(createFile("formulaire.pdf"));
  await agentPage.getByLabel("Votre message").fill("À remplir et à signer.");
  const answeredAt = new Date();
  await agentPage.getByRole("button", { name: "Envoyer", exact: true }).click();
  await expect(agentPage.locator(".message-bubble-mine", { hasText: "À remplir" })).toContainText("Inès Martin ·");
  await expect(agentPage.getByRole("button", { name: "Voir formulaire.pdf" })).toBeVisible();
  // L'e-mail prévient, sans donner le contenu.
  const email = await readLatestEmail(MESSAGING_EMAIL, answeredAt);
  expect(email).not.toContain("signer");
  // L'agent a été prévenu dans ses notifications.
  await agentPage.goto("/espace-pro/notifications");
  await expect(agentPage.locator(".notification", { hasText: subject })).toBeVisible();
  await agentPage.close();
});

test("agent : nouvelle conversation, seulement avec une personne qui a un compte", async ({ page }) => {
  await signInAsStaff(page, caseFileAgent, "/espace-pro/messagerie");
  await page.getByRole("button", { name: "Nouvelle conversation" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("modou");
  await dialog.getByRole("button", { name: /Modou Sarr/ }).click();
  await expect(dialog.getByRole("button", { name: /Nouveau bénéficiaire/ })).toHaveCount(0);
  await expect(dialog.getByLabel(/Démarche concernée/)).toBeVisible();
  await dialog.getByLabel(/^Sujet/).fill("Bonjour");
  await dialog.getByLabel(/^Message/).fill("Bonjour");
  await dialog.getByRole("button", { name: "Envoyer" }).click();
  await expect(dialog.getByText("Modou Sarr n'a pas de compte en ligne et ne pourrait pas lire votre message.")).toBeVisible();
});

test("agent : nouvelle conversation et notification, reçue dans l'espace et par e-mail", async ({ page, browser }) => {
  const subject = `Point sur votre dossier ${Date.now()}`;
  await signInAsStaff(page, agendaAgent, "/espace-pro/messagerie");
  await page.getByRole("button", { name: "Nouvelle conversation" }).click();
  await page.getByRole("dialog").getByRole("searchbox").fill("mariam");
  await page.getByRole("dialog").getByRole("button", { name: /Mariam Touré/ }).click();
  await page.getByLabel(/^Sujet/).fill(subject);
  await page.getByLabel(/^Message/).fill("Où en êtes-vous ?");
  await page.getByRole("dialog").getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();

  const text = `Pensez à votre attestation ${Date.now()}`;
  const sentAt = new Date();
  await page.getByRole("button", { name: "Envoyer une notification" }).click();
  await page.getByRole("dialog").getByRole("searchbox").fill("mariam");
  await page.getByRole("dialog").getByRole("button", { name: /Mariam Touré/ }).click();
  await page.getByLabel(/^Notification/).fill(text);
  await page.getByLabel("Envoyer aussi par e-mail").check();
  await page.getByRole("button", { name: "Envoyer la notification" }).click();
  await expect(page.getByText("Notification envoyée à Mariam Touré (son espace personnel et e-mail).")).toBeVisible();
  await readLatestEmail(MESSAGING_EMAIL, sentAt);

  const beneficiaryPage = await browser.newPage();
  await signInAsBeneficiary(beneficiaryPage, "/espace-beneficiaire/notifications", MESSAGING_EMAIL);
  await expect(beneficiaryPage.locator(".notification-unread", { hasText: text })).toBeVisible();
  await beneficiaryPage.close();
});

test("notifications : tri, lecture au clic, puis toutes lues", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/notifications", "penda@exemple.fr");
  const notifications = page.locator(".notification:visible");
  await expect(page.getByText("5 notifications non lues")).toBeVisible();
  await expect(notifications).toHaveCount(5);
  await expect(notifications.first()).toContainText("Information n° 7");
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(notifications.first()).toContainText("Information n° 1");
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(notifications.first()).toContainText("Information n° 7");

  await notifications.first().click();
  await expect(page).toHaveURL(/\/espace-beneficiaire\/rendez-vous$/);
  await page.goto("/espace-beneficiaire/notifications");
  await expect(page.getByText("4 notifications non lues")).toBeVisible();
  await page.getByRole("button", { name: "Tout marquer comme lu" }).click();
  await expect(page.getByText("Toutes vos notifications sont lues.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Toutes vos notifications sont lues.")).toBeVisible();
});

test("la messagerie est réservée aux bénéficiaires et aux agents", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/comptes");
  await page.goto("/espace-pro/messagerie");
  await expect(page.locator(".conversation")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Nouvelle conversation" })).toHaveCount(0);
});
