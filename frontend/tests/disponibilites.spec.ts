import { expect, test } from "@playwright/test";
import { dateDemo } from "@/lib/dates-demo";

/** Disponibilités de l'agent : 7 jours, motifs obligatoires, créneaux bloqués exclus des rendez-vous. */

test("la semaine type compte les 7 jours et le samedi peut être travaillé", async ({ page }) => {
  await page.goto("/espace-pro/agendas/disponibilites");
  for (const jour of ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]) {
    await expect(page.getByRole("switch", { name: jour })).toBeVisible();
  }
  const samedi = page.locator(".jour-travail", { hasText: "Samedi" });
  await samedi.getByRole("switch", { name: "Samedi" }).click();
  await expect(samedi.locator(".plage")).toHaveCount(1);
  await page.getByRole("button", { name: "Enregistrer la semaine type" }).click();
  await expect(page.getByText("Votre semaine type a bien été enregistrée.")).toBeVisible();
});

test("le motif d'un créneau bloqué est obligatoire, « Autre » demande de le préciser", async ({ page }) => {
  await page.goto("/espace-pro/agendas/disponibilites");
  // Attendre que React ait pris la main : une saisie faite avant serait perdue.
  await page.waitForLoadState("networkidle");
  const formulaire = page.locator("form", { hasText: "Bloquer ce créneau" });
  // Les libellés portent l'astérisque des champs obligatoires : on cible les champs par leur type.
  await formulaire.locator('input[type="date"]').fill(dateDemo("2026-12-03"));
  await formulaire.locator('input[type="time"]').nth(0).fill("10:00");
  await formulaire.locator('input[type="time"]').nth(1).fill("11:00");
  await formulaire.getByRole("button", { name: "Bloquer ce créneau" }).click();
  await expect(formulaire).toContainText("Choisissez le motif du créneau bloqué.");
  await formulaire.locator("select").selectOption("autre");
  await formulaire.getByRole("button", { name: "Bloquer ce créneau" }).click();
  await expect(formulaire).toContainText("Précisez le motif du créneau bloqué.");
  await formulaire.getByPlaceholder("Ex. : visite à domicile").fill("Visite à domicile");
  await formulaire.getByRole("button", { name: "Bloquer ce créneau" }).click();
  await expect(page.getByText("Visite à domicile")).toBeVisible();
});

test("déplacer un rendez-vous ne propose ni créneau bloqué ni jour d'absence", async ({ page }) => {
  await page.goto("/espace-pro/agendas?rdv=a8");
  const fenetre = page.getByRole("dialog");
  await fenetre.getByRole("button", { name: "Déplacer" }).click();
  // Le calendrier s'ouvre sur le premier mois réservable : avancer jusqu'au mois du jour cherché.
  const jourDuCalendrier = async (date: string) => {
    const [, , mois, annee] = dateDemo(date).split(" ");
    const titre = fenetre.locator(".calendar-title");
    for (let tentative = 0; tentative < 12 && !(await titre.textContent())?.toLowerCase().includes(`${mois} ${annee}`); tentative++) {
      await fenetre.getByRole("button", { name: "Mois suivant" }).click();
    }
    return fenetre.getByRole("button", { name: dateDemo(date), exact: true });
  };
  await (await jourDuCalendrier("mardi 8 décembre 2026")).click();
  await expect(fenetre.getByRole("button", { name: "14 h 00" })).toBeDisabled(); // réunion d'équipe
  await expect(fenetre.getByRole("button", { name: "9 h 00" })).toBeEnabled();
  await expect(await jourDuCalendrier("mardi 22 décembre 2026")).toBeDisabled(); // congés
});

test("retirer un élément demande toujours une confirmation cochée (bouton Retirer commun)", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/motifs-annulation");
  await page.waitForLoadState("networkidle");
  const motif = page.locator('input[value="À la demande du bénéficiaire"]');
  await page.getByRole("button", { name: "Retirer le motif « À la demande du bénéficiaire »" }).click();
  const confirmation = page.getByRole("dialog", { name: "Retirer le motif « À la demande du bénéficiaire » ?" });
  await expect(confirmation.getByRole("button", { name: "Retirer" })).toBeDisabled();
  await confirmation.getByRole("button", { name: "Annuler" }).click();
  await expect(motif).toBeVisible(); // rien n'a été retiré

  await page.getByRole("button", { name: "Retirer le motif « À la demande du bénéficiaire »" }).click();
  await confirmation.getByLabel("Je confirme le retrait du motif « À la demande du bénéficiaire »").check();
  await confirmation.getByRole("button", { name: "Retirer" }).click();
  await expect(motif).toHaveCount(0);
});
