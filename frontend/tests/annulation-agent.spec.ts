import { expect, test } from "@playwright/test";
import { dateDemo } from "@/lib/dates-demo";

/** Un agent annule un rendez-vous (quel que soit le délai) : motif obligatoire, « Autre » à préciser. */
test("annuler un rendez-vous demande un motif, « Autre » se précise", async ({ page }) => {
  await page.goto("/espace-pro/agendas?rdv=a8");
  await page.waitForLoadState("networkidle");
  const fenetre = page.getByRole("dialog");
  await fenetre.getByRole("button", { name: "Annuler" }).click();

  // Rien ne part sans cocher la case de confirmation.
  await expect(fenetre.getByRole("button", { name: "Confirmer l'annulation" })).toBeDisabled();
  await fenetre.getByLabel("Je confirme l'annulation de ce rendez-vous").check();
  await fenetre.getByRole("button", { name: "Confirmer l'annulation" }).click();
  await expect(fenetre).toContainText("Choisissez le motif de l’annulation.");

  await fenetre.locator("select").selectOption("autre");
  await fenetre.getByRole("button", { name: "Confirmer l'annulation" }).click();
  await expect(fenetre).toContainText("Précisez le motif de l’annulation.");

  await fenetre.getByPlaceholder("Ex. : démarche faite en préfecture").fill("Rendez-vous pris en double");
  await fenetre.getByRole("button", { name: "Confirmer l'annulation" }).click();
  await expect(page.getByText("Rendez-vous avec Ibrahim D. annulé (Rendez-vous pris en double).")).toBeVisible();
});

test("la liste des motifs d'annulation se règle dans le paramétrage", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/motifs-annulation");
  await expect(page.getByRole("heading", { name: "Motifs d'annulation d'un rendez-vous" })).toBeVisible();
  await expect(page.locator('input[value="À la demande du bénéficiaire"]')).toBeVisible();
});

test("un rendez-vous déjà passé n'est plus « à venir » et ne se modifie plus", async ({ page }) => {
  await page.goto("/espace-beneficiaire/rendez-vous");
  const passe = page.locator("li.rdv", { hasText: dateDemo("25 novembre 2026") });
  await expect(passe).toContainText("Passé");
  await expect(passe.getByRole("button")).toHaveCount(0);
});
