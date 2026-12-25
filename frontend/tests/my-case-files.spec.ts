import path from "node:path";
import { expect as baseExpect, test, type Page } from "@playwright/test";
import { getMyCaseFilePath, signInAsBeneficiary } from "./sign-in";

/** En développement, la première action de chaque page attend sa compilation. */
const expect = baseExpect.configure({ timeout: 15_000 });

/** Démarches et documents de Nina Faye (109 : consultation et envois, 110 : « Déposer une pièce », 111 : terminée). */
test.slow();

const sampleFile = path.join(__dirname, "..", "public", "documents-exemple", "liste-pieces-titre-sejour.pdf");
const createFile = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });
const getRow = (page: Page, name: string) => page.locator("li.demande", { hasText: name });

test("la liste, puis une démarche : agent, étapes et comptes rendus, sans les observations internes", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/mes-demarches");
  await expect(page.locator(".case-file-card")).toHaveCount(3);
  await expect(page.locator(".case-file-card", { hasText: "RAD-2026-9111" })).toContainText("Clôturé le");
  await page.locator(".case-file-card", { hasText: "RAD-2026-9109" }).click();

  await expect(page.getByText(/votre dossier est suivi par Sonia P\. \(auparavant Julie P\.\)/)).toBeVisible();
  await expect(page.locator(".mockrow", { hasText: "Votre agent" })).toContainText("Sonia P.");
  await expect(page.locator(".timeline-current")).toContainText("Constitution du dossier");
  await page.getByText("Premier rendez-vous").click();
  await expect(page.getByText("Liste des pièces à réunir remise.")).toBeVisible();
  await expect(page.getByText("Observation réservée aux agents.")).toHaveCount(0);
});

test("la démarche d'une autre personne, ou une adresse erronée, est introuvable", async ({ page }) => {
  await signInAsBeneficiary(page, getMyCaseFilePath(101));
  await expect(page.getByRole("heading", { name: "Dossier introuvable" })).toBeVisible();
  await page.goto("/espace-beneficiaire/mes-demarches/RAD-2026-0142");
  await expect(page.getByRole("heading", { name: "Dossier introuvable" }).last()).toBeVisible();
});

test("sans connexion, rien n'est affiché", async ({ page }) => {
  await page.goto(getMyCaseFilePath(109));
  await expect(page.getByRole("link", { name: "Connectez-vous" })).toBeVisible();
  await expect(page.getByText("RAD-2026-9109")).toHaveCount(0);
});

test("une pièce refusée se joint, se vérifie puis s'envoie de nouveau", async ({ page }) => {
  await signInAsBeneficiary(page, getMyCaseFilePath(109));
  await expect(getRow(page, "Titre de séjour").getByRole("button")).toHaveCount(0);
  const row = getRow(page, "Photos d'identité");
  await expect(row).toContainText("Refusé : Document illisible");
  await row.locator('input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("texte") });
  await expect(row).toContainText("notes.txt");
  await expect(row.getByRole("button", { name: "Envoyer" })).toHaveCount(0);

  await row.locator('input[type="file"]').setInputFiles(sampleFile);
  await expect(row.getByRole("button", { name: "Remplacer" })).toBeVisible();
  await row.getByRole("button", { name: "Voir" }).click();
  await expect(page.getByRole("dialog")).toContainText("liste-pieces-titre-sejour.pdf");
  await page.keyboard.press("Escape");
  await row.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("« Photos d'identité » envoyé. RADIMF va le vérifier.")).toBeVisible();
  await expect(row).toContainText("Reçu");
  await expect(row.getByRole("button")).toHaveCount(0);
});

test("un document complémentaire s'ajoute à la démarche", async ({ page }) => {
  await signInAsBeneficiary(page, getMyCaseFilePath(109));
  const addedRow = page.locator("li.demande").last();
  await addedRow.locator('input[type="file"]').setInputFiles(sampleFile);
  await expect(addedRow.getByRole("button", { name: "Annuler" })).toBeVisible();
  await addedRow.getByRole("button", { name: "Envoyer" }).click();
  await expect(getRow(page, "liste-pieces-titre-sejour.pdf").filter({ hasText: "Envoyé le" })).toContainText("Reçu");
  await expect(page.getByRole("button", { name: "Ajouter un document" })).toBeVisible();
});

test("une démarche terminée se consulte sans rien pouvoir envoyer", async ({ page }) => {
  await signInAsBeneficiary(page, getMyCaseFilePath(111));
  await expect(getRow(page, "Photos d'identité")).toBeVisible();
  await expect(page.getByRole("button", { name: /Joindre|Ajouter un document/ })).toHaveCount(0);
});

test("« Déposer une pièce » : pièce attendue, puis autre document rattaché à une démarche choisie", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/deposer-une-piece");
  // Deux démarches attendent des photos : celle de la 110 est la dernière.
  await getRow(page, "Photos d'identité").last().locator('input[type="file"]').setInputFiles(sampleFile);
  await getRow(page, "Photos d'identité").last().getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("« Photos d'identité » envoyé. RADIMF va le vérifier.")).toBeVisible();

  await page.locator('.dropzone input[type="file"]').setInputFiles([createFile("attestation.pdf"), createFile("facture.pdf")]);
  const sendButton = page.getByRole("button", { name: "Envoyer 2 documents" });
  await sendButton.click();
  await expect(page.getByText("Vérifiez vos documents, puis cochez la case de confirmation.")).toBeVisible();
  await page.getByLabel(/J'ai vérifié mes documents/).check();
  await sendButton.click();
  await expect(page.getByText(/Choisissez d'abord la démarche concernée/)).toBeVisible();
  await page.getByLabel(/Démarche concernée/).selectOption({ label: await getOptionLabel(page, "RAD-2026-9110") });
  await sendButton.click();
  await expect(page.getByText("2 documents envoyés à RADIMF.")).toBeVisible();
  await page.goto(getMyCaseFilePath(110));
  await expect(getRow(page, "attestation.pdf").last()).toContainText("Envoyé le");
});

const getOptionLabel = async (page: Page, reference: string) =>
  (await page.locator("option", { hasText: reference }).textContent()) ?? "";

test("« Mes documents » : lire et télécharger ceux de RADIMF, sans pouvoir rouvrir ses envois", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/documents");
  const providedDocument = page.getByLabel("Documents mis à disposition par RADIMF").locator("li", { hasText: "RAD-2026-9111" });
  await providedDocument.getByRole("button", { name: /^Voir / }).click();
  const url = (await page.getByRole("dialog").locator("iframe").getAttribute("src")) ?? "";
  expect(url).toMatch(/^\/espace-beneficiaire\/documents\//);
  const response = await page.request.get(url);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["cache-control"]).toContain("no-store");
  await page.keyboard.press("Escape");

  const history = page.getByLabel("Historique de mes envois");
  await expect(history.locator("li")).toHaveCount(5);
  await expect(history.getByRole("button")).toHaveCount(0);
  await expect(history.getByRole("link")).toHaveCount(0);
});
