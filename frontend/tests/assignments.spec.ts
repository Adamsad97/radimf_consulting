import { expect, test, type Page } from "@playwright/test";
import { readLatestEmail } from "./read-email";
import { administrator, signInAsStaff } from "./sign-in";

/** Affectations (administrateur), avec la vraie API (données : backend/src/commands/prepare-test-database.ts). */

// Un test à la fois : ils partagent les mêmes agents.
test.describe.configure({ mode: "default" });
test.beforeEach(() => test.slow());

const workloadCard = (page: Page, agentName: string) => page.locator(".workload-card", { hasText: agentName });
const confirmationDialog = (page: Page) => page.getByRole("dialog", { name: "Confirmer la réaffectation" });

/** Lundi des rendez-vous de test, comme dans prepare-test-database.ts. */
function getAppointmentDay(): { month: string; label: string } {
  const day = new Date(`${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date())}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 14 - ((day.getUTCDay() + 6) % 7));
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(day);
  return { month: format({ month: "long", year: "numeric" }), label: format({ dateStyle: "full" }) };
}

test("réaffecter un groupe : créneau gardé, créneau déplacé et nouveau rendez-vous", async ({ page }) => {
  const { month, label } = getAppointmentDay();
  await signInAsStaff(page, administrator, "/espace-admin/affectations");
  await expect(workloadCard(page, "Paul Girard").locator(".workload-count")).toHaveText("1");
  await workloadCard(page, "Awa Ndiaye").click();
  await expect(page.getByRole("heading", { name: "Bénéficiaires suivis par Awa Ndiaye" })).toBeVisible();
  await page.getByLabel("Filtrer la liste").fill("fanta");
  await expect(page.locator(".assignment-row")).toHaveCount(1);
  await page.getByLabel("Filtrer la liste").fill("");
  await page.getByLabel("Tout sélectionner (3)").check();
  await page.getByLabel("Confier la sélection à").selectOption("Paul Girard");
  await page.getByRole("button", { name: "Réaffecter (3)" }).click();

  const dialog = confirmationDialog(page);
  const row = (name: string) => dialog.locator("li.demande", { hasText: name });
  const confirm = dialog.getByRole("button", { name: "Réaffecter", exact: true });
  await expect(dialog).toContainText("3 bénéficiaires de « Awa Ndiaye » seront confiés à Paul Girard.");
  await expect(row("Fanta Kouyaté")).toContainText(`Créneau retenu avec Paul Girard : ${label} à 9 h 00`);
  await expect(row("Issa Kouyaté")).toContainText("Ce créneau est déjà pris chez Paul Girard.");
  await expect(confirm).toBeDisabled();

  /** Affiche le jour des rendez-vous de test dans le calendrier d'une ligne. */
  async function openDay(name: string) {
    const calendar = row(name).locator(".calendar");
    await expect(calendar).toHaveAttribute("aria-busy", "false");
    if ((await calendar.locator(".calendar-title").innerText()).toLowerCase() !== month) await calendar.getByRole("button", { name: "Mois suivant" }).click();
    await calendar.getByRole("button", { name: label }).click();
  }
  await openDay("Issa Kouyaté");
  // Pris par le créneau retenu juste au-dessus, puis par un rendez-vous déjà enregistré.
  await expect(row("Issa Kouyaté").getByRole("button", { name: "9 h 00", exact: true })).toBeDisabled();
  await expect(row("Issa Kouyaté").getByRole("button", { name: "10 h 00", exact: true })).toBeDisabled();
  await row("Issa Kouyaté").getByRole("button", { name: "11 h 00", exact: true }).click();
  await expect(confirm).toBeEnabled();

  await row("Rokia Kouyaté").getByRole("button", { name: "Programmer un rendez-vous avec Paul Girard" }).click();
  await expect(confirm).toBeDisabled();
  await row("Rokia Kouyaté").getByLabel("Type de consultation").selectOption({ index: 1 });
  await openDay("Rokia Kouyaté");
  await row("Rokia Kouyaté").locator(".slot:enabled").last().click();
  await expect(dialog.locator(".scheduled-appointments li")).toHaveCount(3);

  const startedAt = new Date();
  await confirm.click();
  await expect(page.getByText("3 bénéficiaires confiés à Paul Girard. 2 rendez-vous à venir transférés, dont 1 sur un nouveau créneau. 1 nouveau rendez-vous programmé.")).toBeVisible();
  await expect(page.locator(".scheduled-appointments:visible li")).toHaveCount(3);
  await expect(page.getByText(`Issa Kouyaté : ${label} à 11 h 00, avec Paul Girard`)).toBeVisible();
  await expect(workloadCard(page, "Paul Girard").locator(".workload-count")).toHaveText("4");
  await expect(workloadCard(page, "Awa Ndiaye").locator(".workload-count")).toHaveText("0");
  expect(await readLatestEmail("issa.kouyate@exemple.fr", startedAt)).toContain("11 h 00");
  expect(await readLatestEmail("rokia.kouyate@exemple.fr", startedAt)).toContain("Rokia");

  // Aucun nom dans l'adresse : le récapitulatif disparaît au rechargement.
  expect(page.url()).not.toMatch(/Kouyat|Girard/i);
  await page.reload();
  await expect(workloadCard(page, "Paul Girard")).toBeVisible();
  await expect(page.locator(".scheduled-appointments")).toHaveCount(0);
});

test("après un départ définitif, les rendez-vous partent avec les bénéficiaires", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/beneficiaires");
  await page.getByLabel("Rechercher").fill("sekou");
  await page.locator(".directory-row", { hasText: "Sekou Kouyaté" }).getByRole("link", { name: "Voir la fiche" }).click();
  await page.getByRole("link", { name: "Réaffecter" }).click();
  await expect(page.getByRole("heading", { name: "Bénéficiaires suivis par Jean Morel" })).toBeVisible();
  await expect(page.getByText(/Ce compte est désactivé : confiez ses bénéficiaires/)).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Sekou Kouyaté" })).toBeChecked();
  await expect(page.getByLabel(/Transférer aussi leurs rendez-vous/)).toBeChecked();
  await expect(page.getByLabel(/Transférer aussi leurs rendez-vous/)).toBeDisabled();
  await page.getByLabel("Confier la sélection à").selectOption("Nadia Brun");
  await page.getByRole("button", { name: "Réaffecter (1)" }).click();
  await expect(confirmationDialog(page)).toContainText("Créneau retenu avec Nadia Brun");
  await confirmationDialog(page).getByRole("button", { name: "Réaffecter", exact: true }).click();
  await expect(page.getByText("1 bénéficiaire confié à Nadia Brun. 1 rendez-vous à venir transféré, aux mêmes créneaux.")).toBeVisible();
  // Plus personne à confier : l'agent parti n'apparaît plus.
  await expect(workloadCard(page, "Nadia Brun")).toBeVisible();
  await expect(workloadCard(page, "Jean Morel")).toHaveCount(0);
});

test("retrouver une personne non affectée, et agent inconnu", async ({ page }) => {
  await signInAsStaff(page, administrator, "/espace-admin/affectations");
  await page.getByPlaceholder("Nom, prénom ou numéro de dossier").fill("zoé");
  await page.getByRole("link", { name: /Zoé Sanogo/ }).click();
  await expect(page.getByRole("heading", { name: "Bénéficiaires non affectés" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Zoé Sanogo" })).toBeChecked();
  await expect(page.getByLabel(/Transférer aussi leurs rendez-vous/)).toHaveCount(0);
  await page.getByRole("button", { name: "Réaffecter (1)" }).click();
  await expect(confirmationDialog(page)).toContainText("Aucun rendez-vous à transférer.");
  await confirmationDialog(page).getByRole("button", { name: "Annuler" }).click();
  await expect(confirmationDialog(page)).toHaveCount(0);

  await page.goto("/espace-admin/affectations/agent-1");
  await expect(page.getByRole("heading", { name: "Agent introuvable" })).toBeVisible();
});
