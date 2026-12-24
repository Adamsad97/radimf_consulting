import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { readLatestEmail } from "./read-email";

/** Connexion, mot de passe et sécurité des comptes, avec la vraie API (comptes : backend/src/commands/prepare-test-database.ts). */

// Un test à la fois : ils partagent les mêmes comptes, et une nouvelle connexion annule le code précédent.
test.describe.configure({ mode: "default" });

const PASSWORD = "Radimf2026!";
const beneficiary = { signInPath: "/connexion", identifier: "aminata@exemple.fr", email: "aminata@exemple.fr", spacePath: "/espace-beneficiaire" };
const agent = { signInPath: "/connexion-pro", identifier: "48271936d", email: "aicha.d@radimf.exemple", spacePath: "/espace-pro" };
const administrator = { signInPath: "/connexion-pro", identifier: "60418257 v", email: "admin@radimf.exemple", spacePath: "/espace-admin" };

test.beforeEach(async ({ context }) => {
  test.slow();
  // Une adresse IP par test : l'API limite les essais de connexion par compte et par adresse.
  await context.setExtraHTTPHeaders({ "X-Forwarded-For": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
});

async function submitPassword(page: Page, person: typeof beneficiary, password = PASSWORD) {
  await page.goto(person.signInPath);
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="identifier"]').fill(person.identifier);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

async function submitCode(page: Page, code: string) {
  await page.getByLabel("Code de vérification").fill(code);
  await page.getByRole("button", { name: "Valider le code" }).click();
}

async function readCode(email: string, sentAfter: Date): Promise<string> {
  return (await readLatestEmail(email, sentAfter)).match(/code de connexion est : (\d{6})/)![1];
}

const expectSpace = (page: Page, { spacePath }: typeof beneficiary) => expect(page).toHaveURL(new RegExp(`${spacePath}$`), { timeout: 15_000 });

async function signIn(page: Page, person: typeof beneficiary) {
  const startedAt = new Date();
  await submitPassword(page, person);
  if (person !== beneficiary) {
    await expect(page.getByLabel("Code de vérification")).toBeVisible({ timeout: 15_000 });
    await submitCode(page, await readCode(person.email, startedAt));
  }
  await expectSpace(page, person);
}

const twoFactorSwitch = (page: Page) => page.getByRole("switch", { name: "Code par e-mail à chaque connexion" });

test("un mot de passe faux et un compte inconnu reçoivent la même réponse", async ({ page }) => {
  await submitPassword(page, beneficiary, "Mauvais2026!");
  await expect(page.getByText("Identifiant ou mot de passe incorrect.")).toBeVisible();
  await submitPassword(page, { ...beneficiary, identifier: "inconnu@exemple.fr" });
  await expect(page.getByText("Identifiant ou mot de passe incorrect.")).toBeVisible();
});

test("la connexion du personnel demande le code, pas l'e-mail", async ({ page }) => {
  await page.goto("/connexion-pro");
  await page.waitForLoadState("networkidle");
  const identifierField = page.getByPlaceholder("12345678D");
  await identifierField.fill("aicha@radimf.fr");
  await identifierField.blur();
  await expect(page.getByText("Saisissez votre identifiant : 8 chiffres suivis de la première lettre de votre nom (ex. : 12345678D).")).toBeVisible();
});

test("le bénéficiaire se connecte, reste dans son espace, puis se déconnecte", async ({ page }) => {
  await signIn(page, beneficiary);
  // Ni l'espace du personnel, ni la page de connexion : retour dans le sien.
  for (const path of ["/espace-pro", "/espace-admin", "/connexion"]) {
    await page.goto(path);
    await expectSpace(page, beneficiary);
  }
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  expect(await page.context().cookies()).toEqual([]);
});

test("le personnel saisit le code reçu par e-mail avant d'entrer", async ({ page }) => {
  const startedAt = new Date();
  await submitPassword(page, agent);
  await expect(page.getByText("un code à 6 chiffres vient d'être envoyé à a••••@radimf.exemple")).toBeVisible({ timeout: 15_000 });
  // Mot de passe correct mais pas encore de code : aucune session n'est ouverte.
  expect((await page.context().cookies()).map((cookie) => cookie.name)).not.toContain("__Host-sid");

  const firstCode = await readCode(agent.email, startedAt);
  await submitCode(page, firstCode === "111111" ? "222222" : "111111");
  await expect(page.getByText("Code incorrect.")).toBeVisible();

  const resentAt = new Date();
  await page.getByRole("button", { name: "Recevoir un nouveau code" }).click();
  await expect(page.getByText("Un nouveau code a été envoyé à a••••@radimf.exemple.")).toBeVisible();
  await submitCode(page, await readCode(agent.email, resentAt));
  await expectSpace(page, agent);
});

test("mot de passe oublié : le lien reçu par e-mail sert une seule fois", async ({ page }) => {
  const startedAt = new Date();
  await page.goto("/mot-de-passe-oublie");
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="identifier"]').fill(beneficiary.email);
  await page.getByRole("button", { name: "Recevoir un lien" }).click();
  await expect(page.getByText("Si un compte correspond à")).toBeVisible();

  const linkPath = (await readLatestEmail(beneficiary.email, startedAt)).match(/\/nouveau-mot-de-passe\?jeton=[\w-]+/)![0];
  await page.goto(linkPath);
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Choisissez un nouveau mot de passe pour le compte de Aminata Koné.")).toBeVisible();
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.locator('input[name="confirmation"]').fill("Autre2026!");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByText("Les deux mots de passe ne sont pas identiques.")).toBeVisible();
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.locator('input[name="confirmation"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByText("Votre mot de passe a été modifié.")).toBeVisible({ timeout: 15_000 });

  await page.goto(linkPath);
  await expect(page.getByRole("heading", { name: "Ce lien n'est pas valable" })).toBeVisible();
});

test("invitation : le mot de passe choisi active le compte et ouvre l'espace", async ({ page }) => {
  await page.goto("/activer-compte?jeton=test-invitation-expired");
  await expect(page.getByRole("heading", { name: "Ce lien a expiré" })).toBeVisible();

  await page.goto("/activer-compte?jeton=test-invitation");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Bienvenue, Marie Laurent" })).toBeVisible();
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.locator('input[name="confirmation"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Activer mon compte" }).click();
  await expectSpace(page, beneficiary);
});

test("inactivité du personnel : avertissement 2 minutes avant, puis déconnexion", async ({ page }) => {
  await signIn(page, administrator);
  // La veille démarre une fois la session confirmée par le serveur.
  await page.waitForFunction(() => localStorage.getItem("radimf-last-activity") !== null);
  const simulateIdleMinutes = (minutes: number) =>
    page.evaluate((idleMinutes) => localStorage.setItem("radimf-last-activity", String(Date.now() - idleMinutes * 60 * 1000)), minutes);

  await simulateIdleMinutes(28.5);
  const warning = page.getByRole("dialog", { name: "Toujours là ?" });
  await expect(warning).toContainText("vous serez déconnecté dans 1 min");
  await warning.getByRole("button", { name: "Rester connecté" }).click();
  await expect(warning).toBeHidden();

  await simulateIdleMinutes(31);
  await expect(page).toHaveURL(/\/connexion-pro\?inactif=1/, { timeout: 15_000 });
  await expect(page.getByText("Vous avez été déconnecté après 30 minutes d'inactivité")).toBeVisible();
});

test("le bénéficiaire active la double authentification, puis la désactive avec confirmation", async ({ page }) => {
  await signIn(page, beneficiary);
  await page.goto("/espace-beneficiaire/securite");
  await page.waitForLoadState("networkidle");
  await expect(twoFactorSwitch(page)).toHaveAttribute("aria-checked", "false");
  const warning = page.getByRole("alert").filter({ hasText: "Double authentification désactivée" });
  await expect(warning).toContainText("Votre compte n'est protégé que par votre mot de passe.");
  await warning.getByRole("button", { name: "Fermer l'avertissement" }).click();
  await expect(warning).toHaveCount(0);
  await twoFactorSwitch(page).click();
  await expect(page.getByText("Double authentification activée : un code vous sera demandé")).toBeVisible();
  await expect(twoFactorSwitch(page)).toHaveAttribute("aria-checked", "true");

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  const startedAt = new Date();
  await submitPassword(page, beneficiary);
  await expect(page.getByText("un code à 6 chiffres vient d'être envoyé à a••••@exemple.fr")).toBeVisible({ timeout: 15_000 });
  await submitCode(page, await readCode(beneficiary.email, startedAt));
  await expectSpace(page, beneficiary);

  await page.goto("/espace-beneficiaire/securite");
  await page.waitForLoadState("networkidle");
  await twoFactorSwitch(page).click();
  const confirmation = page.getByRole("dialog", { name: "Désactiver la double authentification ?" });
  await confirmation.getByLabel("Je confirme la désactivation de la double authentification").check();
  await confirmation.getByRole("button", { name: "Désactiver" }).click();
  await expect(page.getByText("Double authentification désactivée.", { exact: true })).toBeVisible();
  await expect(twoFactorSwitch(page)).toHaveAttribute("aria-checked", "false");
});

test("l'administrateur déconnecte la session d'un agent, qui doit se reconnecter", async ({ page, browser }) => {
  const agentContext = await browser.newContext({ extraHTTPHeaders: { "X-Forwarded-For": `10.${randomInt(256)}.0.1` } });
  const agentPage = await agentContext.newPage();
  await signIn(agentPage, agent);
  await signIn(page, administrator);
  await page.goto("/espace-admin/securite");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Cet appareil").first()).toBeVisible();

  await page.getByLabel("Rechercher").fill("aïcha");
  const agentSessions = page.locator("li", { hasText: "Aïcha Diallo · Ordinateur · Chrome sur Windows" });
  await expect(agentSessions.first()).toBeVisible();
  const sessionCount = await agentSessions.count();
  await agentSessions.first().getByRole("button", { name: "Déconnecter" }).click();
  const confirmation = page.getByRole("dialog", { name: "Déconnecter cette session ?" });
  await confirmation.getByLabel("Je confirme la déconnexion de Aïcha Diallo sur cet appareil").check();
  await confirmation.getByRole("button", { name: "Déconnecter" }).click();
  await expect(page.getByText("Aïcha Diallo est déconnecté(e) de cet appareil.")).toBeVisible();
  await expect(agentSessions).toHaveCount(sessionCount - 1);

  // La page de connexion s'affiche : une session encore ouverte renverrait dans l'espace.
  await agentPage.goto("/connexion-pro");
  await expect(agentPage.getByRole("button", { name: "Se connecter" })).toBeVisible();
  await agentContext.close();
});
