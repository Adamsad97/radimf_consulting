import { expect, test, type Locator, type Page } from "@playwright/test";
import { readLatestEmail } from "./read-email";
import { administrator, agendaAgent, agent, signInAsStaff } from "./sign-in";

/** Agendas, disponibilités et programmation, avec la vraie API (données : backend/src/commands/prepare-test-database.ts). */

// Un test à la fois : ils partagent le même agenda.
test.describe.configure({ mode: "default" });
test.beforeEach(() => test.slow());

/** Jour de la semaine des rendez-vous de test (`weekday` : 0 pour lundi), comme dans prepare-test-database.ts. */
function getTestDay(weekday: number) {
  const day = new Date(`${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date())}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 14 - ((day.getUTCDay() + 6) % 7) + weekday);
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(day);
  return { iso: day.toISOString().slice(0, 10), month: format({ month: "long", year: "numeric" }), label: format({ dateStyle: "full" }) };
}

const dialog = (page: Page) => page.getByRole("dialog");
const appointment = (page: Page, name: string) => page.locator(".agenda-appointment:visible", { hasText: name });

async function openTestWeek(page: Page) {
  await page.getByRole("button", { name: "Semaine suivante" }).click();
  await page.getByRole("button", { name: "Semaine suivante" }).click();
  await expect(page.locator(".agenda-grid:visible")).toHaveAttribute("aria-busy", "false");
}

/** Affiche un jour dans le calendrier des créneaux. */
async function openCalendarDay(container: Locator, { month, label }: { month: string; label: string }) {
  const calendar = container.locator(".calendar");
  await expect(calendar).toHaveAttribute("aria-busy", "false");
  if ((await calendar.locator(".calendar-title").innerText()).toLowerCase() !== month) await calendar.getByRole("button", { name: "Mois suivant" }).click();
  await expect(calendar).toHaveAttribute("aria-busy", "false");
  return calendar.getByRole("button", { name: label });
}

test("semaine type, créneau bloqué et absence retirent les créneaux proposés", async ({ page }) => {
  const [monday, tuesday, wednesday] = [0, 1, 2].map(getTestDay);
  await signInAsStaff(page, agendaAgent, "/espace-pro/agendas/disponibilites");

  const saturday = page.locator(".week-day", { hasText: "Samedi" });
  await saturday.getByRole("switch", { name: "Samedi" }).click();
  await expect(saturday.locator(".time-period")).toHaveCount(1);
  await saturday.locator('input[type="time"]').nth(1).fill("08:00");
  await page.getByRole("button", { name: "Enregistrer la semaine type" }).click();
  await expect(page.getByText(/Samedi : la plage .* se termine avant de commencer/)).toBeVisible();
  await saturday.locator('input[type="time"]').nth(1).fill("12:00");
  await page.getByRole("button", { name: "Enregistrer la semaine type" }).click();
  await expect(page.getByText("Votre semaine type a bien été enregistrée.")).toBeVisible();

  const blockedSlotForm = page.locator("form", { hasText: "Bloquer ce créneau" });
  await blockedSlotForm.locator('input[type="date"]').fill(tuesday.iso);
  await blockedSlotForm.locator('input[type="time"]').nth(0).fill("14:00");
  await blockedSlotForm.locator('input[type="time"]').nth(1).fill("15:00");
  await blockedSlotForm.getByRole("button").click();
  await expect(blockedSlotForm).toContainText("Choisissez le motif du créneau bloqué.");
  await blockedSlotForm.locator("select").selectOption("autre");
  await blockedSlotForm.getByRole("button").click();
  await expect(blockedSlotForm).toContainText("Précisez le motif du créneau bloqué.");
  await blockedSlotForm.getByPlaceholder("Ex. : visite à domicile").fill("Visite à domicile");
  await blockedSlotForm.getByRole("button").click();
  await expect(page.locator("li.file", { hasText: "Visite à domicile" })).toContainText("14 h 00 – 15 h 00");

  const absenceForm = page.locator("form", { hasText: "Ajouter l'absence" });
  await absenceForm.locator('input[type="date"]').nth(0).fill(wednesday.iso);
  await absenceForm.locator('input[type="date"]').nth(1).fill(wednesday.iso);
  await absenceForm.locator("select").selectOption("Formation");
  await absenceForm.getByRole("button").click();
  const absence = page.locator("li.file", { hasText: "Formation" });
  await expect(absence).toContainText(wednesday.label);

  await page.reload();
  await expect(saturday.getByRole("switch", { name: "Samedi" })).toBeChecked();

  // Déplacer un rendez-vous : ni le créneau bloqué, ni le jour d'absence ; le samedi est travaillé.
  await page.getByRole("link", { name: "Agenda", exact: true }).click();
  await openTestWeek(page);
  await expect(page.locator(".agenda-day:visible")).toHaveCount(6);
  await appointment(page, "Hawa Traoré").click();
  await dialog(page).getByRole("button", { name: "Déplacer" }).click();
  await expect(await openCalendarDay(dialog(page), wednesday)).toBeDisabled();
  await dialog(page).getByRole("button", { name: "Valider le nouveau créneau" }).click();
  await expect(dialog(page)).toContainText("Choisissez un jour puis un créneau.");
  await (await openCalendarDay(dialog(page), tuesday)).click();
  await expect(dialog(page).getByRole("button", { name: "14 h 00" })).toBeDisabled();
  await dialog(page).getByRole("button", { name: "15 h 00" }).click();
  const startedAt = new Date();
  await dialog(page).getByRole("button", { name: "Valider le nouveau créneau" }).click();
  await expect(page.getByText(`Rendez-vous avec Hawa Traoré déplacé au ${tuesday.label} à 15 h 00.`)).toBeVisible();
  await expect(appointment(page, "Hawa Traoré")).toContainText("15 h 00");
  expect(await readLatestEmail("agenda-0@exemple.fr", startedAt)).toContain("15 h 00");
  expect(monday.iso < tuesday.iso).toBe(true);

  await page.getByRole("link", { name: "Mes disponibilités" }).click();
  await page.getByRole("button", { name: /Retirer l'absence/ }).click();
  await dialog(page).getByRole("checkbox").check();
  await dialog(page).getByRole("button", { name: "Retirer" }).click();
  await expect(page.getByText("Aucune absence prévue.")).toBeVisible();
});

test("réaffecter à un collègue, le retrouver dans son agenda, puis annuler avec un motif", async ({ page }) => {
  await signInAsStaff(page, agendaAgent, "/espace-pro/agendas");
  await openTestWeek(page);
  await appointment(page, "Omar Traoré").click();
  await dialog(page).getByRole("button", { name: "Réaffecter" }).click();
  // Paul Girard a déjà un rendez-vous à cette heure-là.
  await dialog(page).getByLabel("Nouvel agent").selectOption("Paul Girard");
  await dialog(page).getByRole("button", { name: "Réaffecter", exact: true }).click();
  await expect(dialog(page)).toContainText("Cet agent n'est pas libre à ce moment-là");
  await dialog(page).getByRole("button", { name: "Choisir aussi un autre créneau" }).click();
  await (await openCalendarDay(dialog(page), getTestDay(3))).click();
  await dialog(page).getByRole("button", { name: "9 h 00", exact: true }).click();
  await dialog(page).getByRole("button", { name: "Réaffecter", exact: true }).click();
  await expect(page.getByText(/Rendez-vous avec Omar Traoré réaffecté à Paul Girard et déplacé au jeudi/)).toBeVisible();
  await expect(appointment(page, "Omar Traoré")).toHaveCount(0);

  await page.getByLabel("Agenda de l'agent").selectOption("Paul Girard");
  await appointment(page, "Omar Traoré").click();
  await dialog(page).getByRole("button", { name: "Annuler" }).click();
  const confirm = dialog(page).getByRole("button", { name: "Confirmer l'annulation" });
  await expect(confirm).toBeDisabled();
  await dialog(page).getByLabel("Je confirme l'annulation de ce rendez-vous").check();
  await confirm.click();
  await expect(dialog(page)).toContainText("Choisissez le motif de l’annulation.");
  await dialog(page).locator("select").selectOption("autre");
  await confirm.click();
  await expect(dialog(page)).toContainText("Précisez le motif de l’annulation.");
  await dialog(page).getByPlaceholder("Ex. : démarche faite en préfecture").fill("Rendez-vous pris en double");
  await confirm.click();
  await expect(page.getByText("Rendez-vous avec Omar Traoré annulé (Rendez-vous pris en double).")).toBeVisible();
  await expect(appointment(page, "Omar Traoré")).toContainText("Annulé");
});

test("un rendez-vous commencé se marque effectué, et ne se modifie plus", async ({ page }) => {
  await signInAsStaff(page, agendaAgent, "/espace-pro/agendas");
  await appointment(page, "Léa Traoré").click();
  await expect(dialog(page).getByRole("button", { name: "Déplacer" })).toHaveCount(0);
  await dialog(page).getByRole("button", { name: "Marquer effectué" }).click();
  await expect(page.getByText("Rendez-vous avec Léa Traoré marqué « effectué ».")).toBeVisible();
  await expect(appointment(page, "Léa Traoré")).toContainText("Effectué");
});

test("programmer pour une personne suivie, depuis sa fiche, puis pour une nouvelle", async ({ page }) => {
  await signInAsStaff(page, agent, "/espace-pro/beneficiaires/00000000-0000-4000-8000-000000000012");
  await page.getByRole("link", { name: "Programmer un rendez-vous" }).click();
  await expect(page.locator(".recherche-resultat-choisi")).toBeVisible();
  // Sans la permission de gérer les autres agendas, pas de choix d'agent.
  await expect(page.locator("select:visible")).toHaveCount(0);

  await page.getByPlaceholder("Nom, prénom ou numéro de dossier").fill("Samba Fall");
  await page.getByRole("button", { name: "+ Créer « Samba Fall » comme nouveau bénéficiaire" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Renseignez le nom, le prénom et le téléphone de la personne.")).toBeVisible();
  await page.locator('input[type="tel"]:visible').fill("06 12 34 56 78");
  await page.locator('input[type="email"]:visible').fill(`samba-${Date.now()}@cree-par-les-tests.exemple`);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: /Orientation initiale/ }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await (await openCalendarDay(page.locator(".booking:visible"), getTestDay(4))).click();
  await page.getByRole("button", { name: "9 h 15" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Nouveau · fiche créée à la confirmation")).toBeVisible();
  await page.getByRole("button", { name: "Confirmer le rendez-vous" }).click();
  await expect(page.getByRole("heading", { name: "Rendez-vous programmé" })).toBeVisible();
  await expect(page.getByText(/Samba Fall · Orientation initiale le vendredi .* à 9\sh\s15\./)).toBeVisible();
  await expect(page.getByText("La confirmation est envoyée à cette personne par e-mail.")).toBeVisible();

  await page.getByRole("link", { name: "Retour à l'agenda" }).click();
  await openTestWeek(page);
  await expect(appointment(page, "Samba Fall")).toContainText("9 h 15");
});

test("l'administrateur choisit l'agent ; un lien vers un rendez-vous ouvre sa fiche", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/agendas");
  await expect(page.getByRole("link", { name: "Mes disponibilités" })).toHaveCount(0);
  await page.getByLabel("Agenda de l'agent").selectOption("Paul Girard");
  await openTestWeek(page);
  await appointment(page, "Mory Kouyaté").click();
  await expect(dialog(page)).toContainText("m•");
  await expect(dialog(page)).toContainText("Paul Girard");
});

test("le lien d'une notification ouvre la fiche, ou dit qu'elle n'est plus accessible", async ({ page }) => {
  await signInAsStaff(page, agendaAgent, "/espace-pro/agendas");
  await page.goto("/espace-pro/agendas?rdv=00000000-0000-4000-8000-000000000052");
  await expect(dialog(page)).toContainText("Mory Kouyaté");
  await expect(page.getByLabel("Agenda de l'agent")).toHaveValue("00000000-0000-4000-8000-000000000015");
  await page.goto("/espace-pro/agendas?rdv=00000000-0000-4000-8000-000000000099");
  await expect(page.getByText("Ce rendez-vous n'est plus accessible")).toBeVisible();
});
