import { expect, test, type Page } from "@playwright/test";
import { administrator, agent, signInAsStaff } from "./sign-in";

/** Paramétrage : coordonnées, horaires, fermetures, prestations (données : insert-test-settings.ts). Chaque test remet les réglages d'origine. */

const settingsPath = "/espace-admin/parametrage";
/** Enregistre et attend la confirmation de cet enregistrement, pas celle du précédent. */
async function save(page: Page, buttonName: string, confirmation: RegExp) {
  await expect(page.getByText(confirmation)).toHaveCount(0);
  await page.getByRole("button", { name: buttonName }).click();
  await expect(page.getByText(confirmation)).toBeVisible();
}

test("coordonnées de l'agence : contrôlées, puis affichées sur tout le site", async ({ page }) => {
  test.slow();
  const address = "12 rue des Essais, 86000 Poitiers";
  const confirmation = /Les coordonnées ont été enregistrées/;
  await signInAsStaff(page, administrator, `${settingsPath}/agence`);
  await page.getByLabel(/^Téléphone/).fill("12 34");
  await page.getByLabel(/^Zone d'intervention/).fill(" ");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Téléphone : numéro invalide (ex. : 06 12 34 56 78).")).toBeVisible();
  await expect(page.getByText("Zone d'intervention : obligatoire.")).toBeVisible();

  await page.getByLabel(/^Zone d'intervention/).fill("Poitiers · partout en France");
  await page.getByLabel(/^Téléphone/).fill("0658007928");
  await page.getByLabel(/^Adresse postale/).fill(address);
  await save(page, "Enregistrer", confirmation);
  await expect(page.getByLabel(/^Téléphone/)).toHaveValue("06 58 00 79 28"); // mis en forme par l'API
  await expect(page.locator(".site-footer")).toContainText(address);
  await page.goto("/contact");
  await expect(page.locator("main").getByText(address)).toBeVisible();

  await page.goto(`${settingsPath}/agence`);
  await expect(page.getByLabel(/^Adresse postale/)).toHaveValue(address);
  await page.getByLabel(/^Adresse postale/).fill("");
  await save(page, "Enregistrer", confirmation);
  await expect(page.locator(".site-footer")).not.toContainText(address);
});

test("horaires d'ouverture : une plage inversée est refusée, puis l'ouverture du samedi est gardée", async ({ page }) => {
  test.slow();
  const confirmation = /Les horaires d'ouverture ont été enregistrés/;
  await signInAsStaff(page, administrator, `${settingsPath}/horaires`);
  const saturday = page.locator(".week-day", { hasText: "Samedi" });
  await saturday.getByRole("switch").click();
  await saturday.getByLabel("De").fill("18:00");
  await page.getByRole("button", { name: "Enregistrer les horaires" }).click();
  await expect(page.getByText(/Samedi : la plage .* se termine avant de commencer/)).toBeVisible();
  await saturday.getByLabel("De").fill("10:00");
  await save(page, "Enregistrer les horaires", confirmation);

  await page.reload();
  await expect(saturday.getByLabel("De")).toHaveValue("10:00");
  await saturday.getByRole("switch").click();
  await save(page, "Enregistrer les horaires", confirmation);
  await page.reload();
  await expect(saturday.getByRole("switch")).toHaveAttribute("aria-checked", "false");
});

test("fermetures : rendez-vous à déplacer signalés, jours fériés ajoutés une seule fois, ajout et retrait", async ({ page }) => {
  test.slow();
  const nextYear = new Date().getFullYear() + 1;
  await signInAsStaff(page, administrator, `${settingsPath}/fermetures`);
  // La plus lointaine d'abord : Noël, Armistice, Toussaint, le séminaire.
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  const seminar = page.locator(".file", { hasText: "Séminaire d'équipe" });
  await expect(seminar).toContainText(`14 septembre ${nextYear} au`);
  await expect(seminar).toContainText("1 rendez-vous déjà pris : à déplacer depuis les agendas des agents.");

  const addHolidays = page.getByRole("button", { name: `+ Jours fériés ${nextYear}` });
  await addHolidays.click();
  await expect(page.getByText(`1 jour férié ${nextYear} ajouté.`)).toBeVisible();
  await expect(page.locator(".file", { hasText: "Assomption" })).toBeVisible();
  await addHolidays.click();
  await expect(page.getByText(`Aucun jour férié ${nextYear} à ajouter : ils sont passés ou déjà fermés.`)).toBeVisible();

  // Un seul jour, sans date de fin.
  const firstDay = page.locator('input[type="date"]').first();
  const add = page.getByRole("button", { name: "Ajouter la fermeture" });
  await page.getByLabel(/^Motif/).fill("Inventaire");
  await add.click();
  await expect(page.getByText("Indiquez le premier jour de fermeture.")).toBeVisible();
  await firstDay.fill("2025-01-02");
  await add.click();
  await expect(page.getByText("Cette période est déjà passée.")).toBeVisible();
  await firstDay.fill(`${nextYear}-12-30`);
  await add.click();
  await expect(page.getByText("La fermeture « Inventaire » a été ajoutée.")).toBeVisible();

  for (const reason of ["Inventaire", "Assomption"]) {
    const closure = page.locator(".file", { hasText: reason });
    await closure.getByRole("button", { name: "Retirer" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(`Je confirme le retrait de la fermeture « ${reason} »`).check();
    await dialog.getByRole("button", { name: "Retirer", exact: true }).click();
    await expect(closure).toHaveCount(0);
  }
});

test("prestations : ajout, modification et retrait se voient sur la page Tarifs", async ({ page }) => {
  test.slow();
  const title = "Médiation de test";
  await signInAsStaff(page, administrator, `${settingsPath}/tarifs`);
  await page.getByRole("button", { name: "+ Ajouter une prestation" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Intitulé/).fill(title);
  await dialog.getByLabel(/^Durée/).selectOption("90");
  await dialog.getByLabel(/^Prix/).fill("quarante");
  // Non réservable : les tests de prise de rendez-vous ne la voient pas.
  await dialog.getByRole("switch", { name: "Réservable en ligne par le public" }).click();
  await dialog.getByRole("button", { name: "Ajouter la prestation" }).click();
  await expect(dialog).toContainText("Indiquez un prix entre 0,01 € et 10 000 €");
  await dialog.getByLabel(/^Prix/).fill("55,50");
  await dialog.getByRole("button", { name: "Ajouter la prestation" }).click();
  await expect(page.getByText(`« ${title} » a été ajoutée.`)).toBeVisible();
  const row = page.locator(".demande", { hasText: title });
  await expect(row).toContainText("1 h 30 · 55,50 €");
  await expect(row).toContainText("Non réservable en ligne");

  await row.getByRole("button", { name: "Modifier" }).click();
  await expect(dialog.getByLabel(/^Prix/)).toHaveValue("55,50");
  await dialog.getByRole("switch", { name: "Gratuit" }).click();
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(row).toContainText("1 h 30 · Gratuit");
  await page.goto("/tarifs");
  await expect(page.locator(".card", { hasText: title })).toContainText("Gratuit");
  await expect(page.locator(".card", { hasText: "Accompagnement administratif" })).toContainText("40 €");

  await page.goto(`${settingsPath}/tarifs`);
  await row.getByRole("button", { name: "Retirer" }).click();
  await dialog.getByLabel(`Je confirme le retrait de la prestation « ${title} »`).check();
  await dialog.getByRole("button", { name: "Retirer la prestation" }).click();
  await expect(page.getByText(`« ${title} » a été retirée.`)).toBeVisible();
  await expect(row).toHaveCount(0);
});

test("un agent ne peut pas ouvrir le paramétrage", async ({ page }) => {
  await signInAsStaff(page, agent, "/espace-pro/ateliers");
  await page.goto(`${settingsPath}/tarifs`);
  await expect(page).not.toHaveURL(/parametrage/);
});
