import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { readLatestEmail } from "./read-email";
import { administrator, agent, signInAsStaff } from "./sign-in";

/** Bénéficiaires, côté agent et côté administrateur, avec la vraie API (données : backend/src/commands/prepare-test-database.ts). */

// Un test à la fois : ils partagent les mêmes fiches.
test.describe.configure({ mode: "default" });
test.beforeEach(() => test.slow());

const createEmail = () => `beneficiaire-${randomInt(1_000_000_000)}@cree-par-les-tests.exemple`;
const directoryRows = (page: Page) => page.locator(".directory-row");

/** Recherche de l'agent, puis ouverture de la fiche trouvée. */
async function openAgentRecord(page: Page, fullName: string) {
  await signInAsStaff(page, agent, "/espace-pro/beneficiaires");
  await page.getByPlaceholder("Nom, prénom ou numéro de dossier").fill(fullName);
  await page.getByRole("link", { name: fullName }).click();
  await expect(page.getByRole("heading", { name: fullName })).toBeVisible();
}

async function openAdministratorRecord(page: Page, fullName: string) {
  await signInAsStaff(page, administrator, "/espace-admin/beneficiaires");
  await page.getByLabel("Rechercher").fill(fullName);
  await directoryRows(page).filter({ hasText: fullName }).getByRole("link", { name: "Voir la fiche" }).click();
  await expect(page.getByRole("heading", { name: fullName })).toBeVisible();
}

test("annuaire : recherche par nom ou dossier, filtres et pages", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/beneficiaires");
  await page.getByLabel("Rechercher").fill("rad-2026-9002");
  await expect(directoryRows(page)).toHaveCount(1);
  await expect(directoryRows(page)).toContainText("Salimata Cissé");
  await expect(directoryRows(page)).toContainText("Suivi par Nadia Brun");
  await expect(directoryRows(page).locator("mark")).toHaveText("RAD-2026-9002");

  await page.getByLabel("Rechercher").fill("sanogo");
  await expect(page.getByText("6 bénéficiaires", { exact: true })).toBeVisible();
  await expect(directoryRows(page)).toHaveCount(5);
  await expect(directoryRows(page).first()).toContainText("Adama Sanogo");
  await expect(directoryRows(page).first()).toContainText("Aucun dossier · Non affecté");
  await page.getByRole("button", { name: "Page suivante" }).click();
  await expect(directoryRows(page)).toHaveCount(1);
  await expect(directoryRows(page)).toContainText("Zoé Sanogo");

  // Un filtre ramène à la première page.
  await page.getByLabel("Situation").selectOption("Sans adresse e-mail");
  await expect(directoryRows(page)).toHaveCount(5);
  await expect(directoryRows(page).first()).toContainText("Sans e-mail");
  await page.getByLabel("Agent référent").selectOption("Nadia Brun");
  await expect(page.getByText("Aucun bénéficiaire ne correspond à cette recherche.")).toBeVisible();
  await page.getByLabel("Rechercher").fill("oumar");
  await expect(directoryRows(page)).toHaveCount(1);
});

test("fiche de l'administrateur : dossiers, ateliers, historique, puis export et anonymisation", async ({ page }) => {
  await openAdministratorRecord(page, "Ibrahim Diop");
  await expect(page.getByText("RAD-2026-9001 · Nadia Brun")).toBeVisible();
  await expect(page.getByText("Jeudi 15 janvier 2026 · 14 h – 16 h")).toBeVisible();
  await expect(page.getByText("Présent(e)")).toBeVisible();
  await expect(page.getByText(/Ouverture du dossier RAD-2026-9001/)).toBeVisible();

  const downloadStarted = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter ses données" }).click();
  const download = await downloadStarted;
  expect(download.suggestedFilename()).toBe("donnees-personnelles-radimf.json");
  const personalData = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(personalData.Coordonnées).toMatchObject({ Prénom: "Ibrahim", "E-mail": "ibrahim.diop@exemple.fr" });
  expect(personalData.Dossiers[0].Référence).toBe("RAD-2026-9001");

  await page.getByRole("button", { name: "Anonymiser la fiche" }).click();
  const confirmation = page.getByRole("dialog", { name: "Anonymiser cette fiche ?" });
  await expect(confirmation).toContainText("Cette action ne peut pas être annulée.");
  await expect(confirmation.getByRole("button", { name: "Anonymiser" })).toBeDisabled();
  await confirmation.getByLabel("Je confirme l'anonymisation de la fiche de Ibrahim Diop").check();
  await confirmation.getByRole("button", { name: "Anonymiser" }).click();
  await expect(page.getByRole("heading", { name: "Bénéficiaire anonymisé" })).toBeVisible();
  await expect(page.getByText(/Fiche anonymisée le .* : nom et coordonnées effacés/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Modifier les coordonnées" })).toHaveCount(0);
});

test("anonymisation refusée tant qu'un dossier est en cours", async ({ page }) => {
  await openAdministratorRecord(page, "Salimata Cissé");
  await page.getByRole("button", { name: "Anonymiser la fiche" }).click();
  await page.getByLabel(/Je confirme l'anonymisation/).check();
  await page.getByRole("button", { name: "Anonymiser", exact: true }).click();
  await expect(page.getByText(/Cette personne a encore un dossier en cours/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Salimata Cissé" })).toBeVisible();
});

test("fiche de l'administrateur : coordonnées masquées (œil), modifiables, adresse déjà utilisée refusée", async ({ page }) => {
  await openAdministratorRecord(page, "Salimata Cissé");
  const revealEmail = page.getByRole("button", { name: "Afficher l'e-mail de Salimata Cissé" });
  await expect(page.getByText("•• •• •• •• 33")).toBeVisible();
  await expect(page.getByText("salimata.cisse@exemple.fr")).toHaveCount(0);
  await revealEmail.click();
  await expect(page.getByText("salimata.cisse@exemple.fr")).toBeVisible();

  await page.getByRole("button", { name: "Modifier les coordonnées" }).click();
  const dialog = page.getByRole("dialog", { name: "Modifier les coordonnées" });
  const emailField = dialog.getByLabel(/Adresse e-mail/);
  await expect(emailField).toHaveValue("salimata.cisse@exemple.fr");
  await expect(dialog.getByLabel(/Numéro de téléphone/)).toHaveValue("0600000033");
  await emailField.fill("aminata@exemple.fr");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog.getByText("Cette adresse e-mail est déjà utilisée par un autre bénéficiaire.")).toBeVisible();
  const newEmail = createEmail();
  await emailField.fill(newEmail);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Les coordonnées ont été mises à jour.")).toBeVisible();
  // L'ancienne adresse affichée avec l'œil a disparu.
  await revealEmail.click();
  await expect(page.getByText(newEmail)).toBeVisible();
  // Adresse remise : celles des comptes créés par les tests sont effacées au lancement suivant.
  await page.getByRole("button", { name: "Modifier les coordonnées" }).click();
  await emailField.fill("salimata.cisse@exemple.fr");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toHaveCount(0);
});

test("recherche de l'agent : seulement ses bénéficiaires, et le nom tapé pré-remplit la création", async ({ page }) => {
  await signInAsStaff(page, agent, "/espace-pro/beneficiaires");
  const searchField = page.getByPlaceholder("Nom, prénom ou numéro de dossier");
  await searchField.fill("cissé");
  await expect(page.locator(".recherche-resultat")).toHaveCount(2);
  await expect(page.getByRole("link", { name: /Salimata Cissé/ })).toContainText("Dossier RAD-2026-9002 · 06 00 00 00 33");
  await searchField.fill("Aminata Koné");
  await expect(page.getByText("Aucun bénéficiaire ne correspond à « Aminata Koné ».")).toBeVisible();

  const lastName = `Touré${String.fromCharCode(97 + randomInt(26))}`;
  await searchField.fill(`Mariam ${lastName}`);
  await page.getByRole("button", { name: `+ Créer « Mariam ${lastName} » comme nouveau bénéficiaire` }).click();
  await expect(page).toHaveURL(/\/espace-pro\/beneficiaires\/nouveau$/);
  await expect(page.getByLabel(/^Prénom/)).toHaveValue("Mariam");
  await expect(page.getByLabel(/^Nom/)).toHaveValue(lastName);
  await expect(page.getByLabel("Agent référent")).toHaveCount(0);

  const startedAt = new Date();
  const email = createEmail();
  await page.getByLabel(/Numéro de téléphone/).fill("06 11 22 33 44");
  await page.getByLabel(/Adresse e-mail/).fill(email);
  await page.getByLabel("Par e-mail").check();
  await page.getByRole("button", { name: "Créer la fiche" }).click();
  await expect(page.getByText(`La fiche de Mariam ${lastName} a été créée : vous en êtes l'agent référent. Une invitation à créer son compte lui a été envoyée par e-mail.`)).toBeVisible();
  expect(await readLatestEmail(email, startedAt)).toContain("Mariam");
  await page.getByRole("link", { name: "Voir la fiche" }).click();
  await expect(page.getByText("Invitation envoyée", { exact: true })).toBeVisible();
  await expect(page.getByText("06 11 22 33 44")).toBeVisible();
  await page.getByRole("button", { name: "Renvoyer l'invitation" }).click();
  await expect(page.getByText("L'invitation à créer un compte a été envoyée.")).toBeVisible();
});

test("fiche de l'agent, sans e-mail : avertissement, et pas d'invitation", async ({ page }) => {
  await openAgentRecord(page, "Oumar Ba");
  await expect(page.getByText(/Sans e-mail : aucun message automatique/)).toBeVisible();
  await expect(page.getByRole("button", { name: /[Ii]nvit/ })).toHaveCount(0);
  await expect(page.getByText("Aucun dossier pour le moment.")).toBeVisible();
});

test("fiche de l'agent : associer à un dossier existant, puis en ouvrir un nouveau", async ({ page }) => {
  await openAgentRecord(page, "Binta Cissé");
  await page.getByRole("button", { name: "Associer à un dossier" }).click();
  await page.getByLabel(/^Dossier\*?$/).selectOption({ label: await page.locator("option", { hasText: "RAD-2026-9002" }).innerText() });
  await page.getByRole("button", { name: "Associer", exact: true }).click();
  await expect(page.getByText("Bénéficiaire associé au dossier RAD-2026-9002.")).toBeVisible();
  await expect(page.locator("li.demande", { hasText: "RAD-2026-9002" })).toContainText("En cours");

  await page.getByRole("button", { name: "Associer à un dossier" }).click();
  await page.getByText("Nouveau dossier", { exact: true }).click();
  await page.getByRole("button", { name: "Ouvrir le dossier" }).click();
  await expect(page.getByText(/Nouveau dossier RAD-\d{4}-\d{4} ouvert : /)).toBeVisible();
  await expect(page.locator("li.demande")).toHaveCount(2);
  await expect(page.getByText(/Ouverture du dossier RAD-/)).toBeVisible();
});

test("un agent n'ouvre pas la fiche d'une personne qu'il ne suit pas", async ({ page }) => {
  await signInAsStaff(page, agent, "/espace-pro/beneficiaires");
  for (const id of ["00000000-0000-4000-8000-000000000008", "b-1"]) {
    await page.goto(`/espace-pro/beneficiaires/${id}`);
    await expect(page.getByRole("heading", { name: "Fiche introuvable" })).toBeVisible();
  }
});

test("l'administrateur crée une fiche et la confie à un agent", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/affectations/nouveau");
  await page.getByLabel(/^Prénom/).fill("Penda");
  await page.getByLabel(/^Nom/).fill("Faye");
  await page.getByLabel(/Numéro de téléphone/).fill("0611223355");
  await page.getByLabel(/Adresse e-mail/).fill(createEmail());
  await page.getByLabel("Agent référent").selectOption("Nadia Brun");
  await page.getByRole("button", { name: "Créer la fiche et l'affecter" }).click();
  await expect(page.getByText("La fiche de Penda Faye a été créée et confiée à Nadia Brun.")).toBeVisible();
  await page.getByRole("link", { name: "Voir la fiche" }).click();
  await expect(page.getByText("Nadia Brun", { exact: true })).toBeVisible();
});
