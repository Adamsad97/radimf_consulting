import { expect, test, type Page } from "@playwright/test";
import { getTestDay, openCalendarDay } from "./calendar";
import { readLatestEmail } from "./read-email";
import { signInAsBeneficiary, setOwnIpAddress } from "./sign-in";

/** Prise de rendez-vous en ligne et « Mes rendez-vous », avec la vraie API (données : backend/src/commands/prepare-test-database.ts). */

// Un test à la fois : ceux de « Mes rendez-vous » partagent les mêmes rendez-vous.
test.describe.configure({ mode: "default" });
test.beforeEach(() => test.slow());

const dialog = (page: Page) => page.getByRole("dialog");
const appointments = (page: Page) => page.locator(".my-appointment:visible");
const next = (page: Page) => page.getByRole("button", { name: "Continuer" }).click();

/** Étapes 1 et 2 : la première consultation, puis un créneau bien après ceux des tests des agendas. */
async function chooseOfferingAndSlot(page: Page, weekday: number) {
  const day = getTestDay(weekday);
  await page.getByRole("button", { name: /Orientation initiale/ }).click();
  await next(page);
  await (await openCalendarDay(page.locator(".booking:visible"), day)).click();
  await page.locator(".slot:visible", { hasText: "9 h 00" }).click();
  await next(page);
  return day;
}

test("un visiteur réserve : coordonnées contrôlées, confirmation immédiate et e-mail", async ({ page }) => {
  await setOwnIpAddress(page);
  await page.goto("/rendez-vous");
  await page.waitForLoadState("networkidle");
  const day = await chooseOfferingAndSlot(page, 21);

  await next(page);
  await expect(page.getByText("Renseignez votre nom, votre prénom, votre adresse e-mail et votre téléphone.")).toBeVisible();
  const email = `nora-${Date.now()}@cree-par-les-tests.exemple`;
  await page.getByLabel("Nom", { exact: false }).first().fill("Bensaid");
  await page.getByLabel("Prénom(s)").fill("Nora");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Numéro de téléphone").fill("06 12");
  await page.getByLabel("Numéro de téléphone").press("Enter");
  await expect(page.getByText("Corrigez les champs signalés en rouge.")).toBeVisible();
  await page.getByLabel("Numéro de téléphone").fill("06 12 34 56 78");
  await page.getByLabel("Précisions (facultatif)").fill("Renouvellement de titre de séjour");
  await next(page);
  await expect(page.getByText(`${email} · 06 12 34 56 78`)).toBeVisible();

  const startedAt = new Date();
  await page.getByRole("button", { name: "Confirmer le rendez-vous" }).click();
  await expect(page.getByRole("heading", { name: "Rendez-vous confirmé" })).toBeVisible();
  await expect(page.getByText(`Orientation initiale le ${day.label} à 9 h 00.`)).toBeVisible();
  await expect(page.getByText(/appelez l'agence au/)).toBeVisible();
  expect(await readLatestEmail(email, startedAt)).toContain("9 h 00");

  await page.getByRole("button", { name: "Prendre un autre rendez-vous" }).click();
  await expect(page.getByRole("button", { name: /Orientation initiale/ })).toHaveAttribute("aria-pressed", "false");
});

test("un créneau pris entre-temps : retour au choix du créneau, sans perdre la saisie", async ({ page }) => {
  await setOwnIpAddress(page);
  await page.goto("/rendez-vous");
  await page.waitForLoadState("networkidle");
  // La demande envoyée porte sur une heure où aucun agent n'est libre, comme si le créneau venait d'être pris.
  await chooseOfferingAndSlot(page, 22);
  await page.getByLabel("Nom", { exact: false }).first().fill("Bensaid");
  await page.getByLabel("Prénom(s)").fill("Nora");
  await page.getByLabel("Adresse e-mail").fill(`nora-${Date.now()}@cree-par-les-tests.exemple`);
  await page.getByLabel("Numéro de téléphone").fill("06 12 34 56 78");
  await next(page);
  await page.route("**/rendez-vous", (route) =>
    route.request().method() === "POST" ? route.continue({ postData: route.request().postData()?.replace('"09:00"', '"03:00"') }) : route.continue());
  await page.getByRole("button", { name: "Confirmer le rendez-vous" }).click();
  await expect(page.getByText("Ce créneau n'est plus libre : choisissez-en un autre.")).toBeVisible();
  await expect(page.locator(".calendar:visible")).toBeVisible();
});

test("connectée : ses coordonnées ne sont pas redemandées, et le rendez-vous apparaît dans son espace", async ({ page }) => {
  await signInAsBeneficiary(page, "/rendez-vous");
  const day = await chooseOfferingAndSlot(page, 23);
  await expect(page.getByLabel("Adresse e-mail")).toHaveCount(0);
  await page.getByLabel("Précisions (facultatif)").fill("Première demande");
  await next(page);
  await expect(page.getByText("Nina Faye")).toBeVisible();
  await page.getByRole("button", { name: "Confirmer le rendez-vous" }).click();
  await page.getByRole("link", { name: "Voir mes rendez-vous" }).click();
  await expect(appointments(page).filter({ hasText: day.label })).toContainText("Confirmé");
});

test("mes rendez-vous : trop tard à moins de 24 h, rien à modifier dans l'historique", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/rendez-vous");
  await expect(appointments(page).first()).toContainText("0 h 00");
  await appointments(page).first().getByRole("button", { name: "Modifier" }).click();
  await expect(page.getByText(/a lieu dans moins de 24 h : il ne peut plus être modifié ni annulé en ligne/)).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);

  const pastAppointment = appointments(page).filter({ hasText: "Passé" });
  await expect(pastAppointment).toContainText("10 h 00");
  await expect(pastAppointment.getByRole("button")).toHaveCount(0);
});

test("mes rendez-vous : modifier, puis annuler avec confirmation cochée", async ({ page }) => {
  await signInAsBeneficiary(page, "/espace-beneficiaire/rendez-vous");
  const [tuesday, wednesday] = [1, 2].map(getTestDay);
  await appointments(page).filter({ hasText: tuesday.label }).getByRole("button", { name: "Modifier" }).click();
  await expect(dialog(page)).toContainText(`Actuellement : ${tuesday.label} à 14 h 00`);
  await dialog(page).getByRole("button", { name: "Valider le nouveau créneau" }).click();
  await expect(dialog(page)).toContainText("Choisissez un jour puis un créneau.");
  await (await openCalendarDay(dialog(page), wednesday)).click();
  await dialog(page).locator(".slot", { hasText: "15 h 00" }).click();
  const startedAt = new Date();
  await dialog(page).getByRole("button", { name: "Valider le nouveau créneau" }).click();
  await expect(page.getByText(`Votre rendez-vous a bien été déplacé au ${wednesday.label} à 15 h 00. Il est confirmé.`)).toBeVisible();
  expect(await readLatestEmail("nina@exemple.fr", startedAt)).toContain("15 h 00");

  await appointments(page).filter({ hasText: wednesday.label }).getByRole("button", { name: "Annuler" }).click();
  const confirm = dialog(page).getByRole("button", { name: "Confirmer l'annulation" });
  await expect(confirm).toBeDisabled();
  await dialog(page).getByRole("checkbox").check();
  await confirm.click();
  await expect(page.getByText(`Votre rendez-vous du ${wednesday.label} à 15 h 00 a bien été annulé.`)).toBeVisible();
  const cancelled = appointments(page).filter({ hasText: wednesday.label });
  await expect(cancelled).toContainText("Annulé");
  await expect(cancelled.getByRole("button")).toHaveCount(0);
});
