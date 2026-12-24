import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { readLatestEmail } from "./read-email";

/** Comptes du personnel, avec la vraie API (comptes : backend/src/commands/prepare-test-database.ts). */

// Un test à la fois : ils partagent les mêmes comptes.
test.describe.configure({ mode: "default" });

test.beforeEach(async ({ page, context }) => {
  test.slow();
  await context.setExtraHTTPHeaders({ "X-Forwarded-For": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  // Administratrice sans double authentification.
  await page.goto("/connexion-pro?suite=/espace-admin/comptes");
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="identifier"]').fill("29470631V");
  await page.locator('input[name="password"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/espace-admin\/comptes$/, { timeout: 15_000 });
  await expect(page.getByRole("tab", { name: /Actifs/ })).toBeVisible({ timeout: 15_000 });
});

const accountCard = (page: Page, fullName: string) =>
  page.locator("li.demande").filter({ has: page.getByRole("button", { name: `l'identifiant de ${fullName}`, exact: false }).first() });
const searchField = (page: Page) => page.getByPlaceholder("Nom, rôle, identifiant ou e-mail");

test("créer un compte : l'invitation part par e-mail, l'identifiant n'est montré qu'à la demande", async ({ page }) => {
  const lastName = `K${Array.from({ length: 6 }, () => String.fromCharCode(97 + randomInt(26))).join("")}`;
  const fullName = `Salif ${lastName}`;
  const email = `${lastName.toLowerCase()}@cree-par-les-tests.exemple`;
  const startedAt = new Date();
  await page.getByRole("button", { name: "+ Créer un compte" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("Prénom", { exact: true }).fill("Salif");
  await dialog.getByPlaceholder("Nom", { exact: true }).fill(lastName);
  await dialog.getByPlaceholder("adresse e-mail de contact").fill(email);
  await dialog.getByRole("button", { name: "Créer le compte" }).click();
  await expect(page.getByText(`Compte créé pour ${fullName}. L'invitation, avec son identifiant de connexion, est envoyée à ${email}.`)).toBeVisible();

  const staffCode = (await readLatestEmail(email, startedAt)).match(/\b\d{8}K\b/)![0];
  const card = accountCard(page, fullName);
  await expect(card).toContainText("Invitation en attente");
  await expect(card).toContainText("••••••••K");
  await expect(card).not.toContainText(staffCode);
  await card.getByRole("button", { name: `Afficher l'identifiant de ${fullName}` }).click();
  await expect(card).toContainText(staffCode);
  await card.getByRole("button", { name: `Afficher l'adresse e-mail de ${fullName}` }).click();
  await expect(card).toContainText(email);
  await card.getByRole("button", { name: `Renvoyer l'invitation de ${fullName}` }).click();
  await expect(page.getByText(`L'invitation de ${fullName} a été renvoyée à son adresse de contact (k••••@cree-par-les-tests.exemple).`)).toBeVisible();

  // Pas encore activé : il se désactive, sans suppléant à choisir.
  await card.getByRole("button", { name: "Désactiver" }).click();
  await expect(dialog.getByText("Type de blocage")).toHaveCount(0);
  await dialog.locator("select").selectOption("Démission");
  await dialog.getByLabel(`Je confirme le départ définitif de ${fullName} et la désactivation de son compte`).check();
  await dialog.getByRole("button", { name: "Désactiver le compte" }).click();
  await expect(page.getByText(`Le compte de ${fullName} est désactivé.`)).toBeVisible();
  await expect(page.getByRole("tab", { name: /Désactivés/ })).toHaveAttribute("aria-selected", "true");
  await expect(accountCard(page, fullName)).toBeVisible();
});

test("modifier un compte : coordonnées complètes, rôle verrouillé, permissions enregistrées", async ({ page }) => {
  await searchField(page).fill("karim");
  const edit = async () => {
    await accountCard(page, "Karim Mendy").getByRole("button", { name: "Modifier" }).click();
    await expect(page.getByRole("dialog", { name: "Modifier le compte" })).toBeVisible();
  };
  const dialog = page.getByRole("dialog");
  const permission = dialog.getByRole("switch", { name: "Clôturer un dossier" });
  await edit();
  await expect(dialog.getByPlaceholder("adresse e-mail de contact")).toHaveValue("karim.m@radimf.exemple");
  await expect(dialog.getByRole("radio", { name: /Administrateur/ })).toBeDisabled();
  await expect(permission).toHaveAttribute("aria-checked", "false");
  await permission.click();
  await dialog.locator('input[type="tel"]').fill("06 12");
  await dialog.locator('input[type="tel"]').blur();
  await expect(dialog.getByText("Numéro invalide")).toBeVisible();
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog.getByText("Corrigez les champs signalés en rouge.")).toBeVisible();
  await dialog.locator('input[type="tel"]').fill("06 12 34 56 78");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Le compte de Karim Mendy a été mis à jour.")).toBeVisible();

  await edit();
  await expect(permission).toHaveAttribute("aria-checked", "true");
  await expect(dialog.locator('input[type="tel"]')).toHaveValue("0612345678");
});

test("rechercher par nom, rôle ou identifiant complet, et inverser l'ordre", async ({ page }) => {
  const names = page.locator("li.demande .file-name");
  await searchField(page).fill("48271936d");
  await expect(names).toHaveText(["Aïcha Diallo"]);
  await searchField(page).fill("vasseur");
  await expect(names).toHaveText(["Lucie VasseurVotre compte"]);
  await expect(page.locator("li.demande").getByRole("button", { name: /Bloquer|Désactiver/ })).toHaveCount(0);
  await searchField(page).fill("introuvable");
  await expect(page.getByText("Aucun compte ne correspond à cette recherche.")).toBeVisible();
  await searchField(page).fill("administrateur");
  await expect(names).toHaveCount(2);
  const [firstName] = await names.allTextContents();
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(names.last()).toHaveText(firstName);
});

test("suspendre un agent : motif et suppléant obligatoires, puis réactivation", async ({ page }) => {
  await searchField(page).fill("karim");
  await accountCard(page, "Karim Mendy").getByRole("button", { name: "Bloquer" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Suspendre le compte" })).toBeDisabled();
  await dialog.getByLabel("Je confirme la suspension du compte de Karim Mendy").check();
  await dialog.getByRole("button", { name: "Suspendre le compte" }).click();
  await expect(dialog).toContainText("Choisissez le motif.");
  await dialog.locator("select").first().selectOption("Congé");
  await dialog.getByLabel(/Suppléant/).selectOption({ label: "Aïcha Diallo" });
  await dialog.getByRole("button", { name: "Suspendre le compte" }).click();
  await expect(page.getByText("Le compte de Karim Mendy est suspendu. Aïcha Diallo reprend ses dossiers.")).toBeVisible();

  const card = accountCard(page, "Karim Mendy");
  await expect(card).toContainText("(Congé) · suppléance : Aïcha Diallo");
  await card.getByRole("button", { name: "Réactiver" }).click();
  const confirmation = page.getByRole("dialog", { name: "Réactiver ce compte ?" });
  await expect(confirmation).toContainText("Karim Mendy pourra de nouveau se connecter. Ses dossiers lui reviennent : Aïcha Diallo n'y aura plus accès.");
  await confirmation.getByLabel("Je confirme la réactivation du compte de Karim Mendy").check();
  await confirmation.getByRole("button", { name: "Réactiver le compte" }).click();
  await expect(page.getByText("Le compte de Karim Mendy est réactivé. Il retrouve ses dossiers ; Aïcha Diallo n'y a plus accès.")).toBeVisible();
});

test("départ définitif : l'administrateur sait combien de bénéficiaires restent à confier", async ({ page }) => {
  await searchField(page).fill("fatou");
  const card = accountCard(page, "Fatou Sow");
  await expect(card).toContainText("1 bénéficiaire suivi");
  await card.getByRole("button", { name: "Bloquer" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Départ définitif :/).check();
  await dialog.locator("select").selectOption("Fin de contrat");
  await dialog.getByLabel("Je confirme le départ définitif de Fatou Sow et la désactivation de son compte").check();
  await dialog.getByRole("button", { name: "Désactiver le compte" }).click();
  await expect(page.getByText("Le compte de Fatou Sow est désactivé. 1 bénéficiaire est à confier à d'autres agents dans « Affectations ».")).toBeVisible();
});
