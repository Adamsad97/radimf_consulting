import { expect, test } from "@playwright/test";
import { dateDemo } from "@/lib/dates-demo";

/** Tableaux de bord : contenu utile (pas une copie du menu), activité paginée et filtrable. */

test("le tableau de bord administrateur signale les dossiers d'un agent désactivé", async ({ page }) => {
  await page.goto("/espace-admin");
  await expect(page.locator(".alerte-titre", { hasText: "Paul R. suit encore 1 dossier en cours" })).toBeVisible();
  await page.locator(".alerte", { hasText: "dossier en cours" }).getByRole("link", { name: "Réaffecter" }).click();
  await expect(page).toHaveURL(/\/espace-admin\/dossiers\?agent=agent-4/);
  await expect(page.locator("ul.demandes")).toContainText("RAD-2026-0149");
});

test("l'activité récente se parcourt 5 par 5 et se filtre par date", async ({ page }) => {
  await page.goto("/espace-admin");
  await page.waitForLoadState("networkidle");
  const bloc = page.locator(".liste-tableau-ton-creme", { hasText: "Activité récente" });
  await expect(bloc.locator(".activite-entree")).toHaveCount(5);
  await expect(bloc.getByRole("button", { name: "Page précédente" })).toBeDisabled();
  await bloc.getByRole("button", { name: "Page suivante" }).click();
  await expect(bloc).toContainText(/6–10 sur \d+/);
  await bloc.getByLabel("Afficher le").fill(dateDemo("2026-11-10"));
  await expect(bloc).toContainText(dateDemo("Aucune action enregistrée le mardi 10 novembre 2026."));
  await bloc.getByRole("button", { name: "Toutes les dates" }).click();
  await expect(bloc).toContainText(/1–5 sur \d+/);
});

test("un prochain rendez-vous ouvre directement sa fiche", async ({ page }) => {
  await page.goto("/espace-pro");
  await page.getByRole("link", { name: "Ibrahim D. : Fiche du rendez-vous" }).click();
  await expect(page).toHaveURL(/\/espace-pro\/agendas\?rdv=/);
  await expect(page.getByRole("dialog")).toContainText("Ibrahim D.");
});

test("le bénéficiaire voit son agent et le changement d'agent", async ({ page }) => {
  await page.goto("/espace-beneficiaire/mes-demarches/RAD-2026-0142");
  await expect(page.getByText(/votre dossier est suivi par Aïcha D\. \(auparavant Fatou S\.\)/)).toBeVisible();
  await expect(page.locator(".mockrow", { hasText: "Votre agent" })).toContainText("Aïcha D.");
});

test("les bénéficiaires par agent s'affichent 5 par 5", async ({ page }) => {
  await page.goto("/espace-admin");
  await page.waitForLoadState("networkidle");
  const bloc = page.locator("section", { hasText: "Bénéficiaires par agent" });
  await expect(bloc.locator(".barre-ligne")).toHaveCount(5);
  await expect(bloc).toContainText("1–5 sur 8");
  await bloc.getByRole("button", { name: "Page suivante" }).click();
  await expect(bloc.locator(".barre-ligne")).toHaveCount(3);
  await expect(bloc).toContainText("Sans agent référent");
});

test("les points d'attention s'affichent 4 par 4, les urgents d'abord", async ({ page }) => {
  await page.goto("/espace-admin");
  await page.waitForLoadState("networkidle");
  const bloc = page.locator("section", { hasText: "Points d'attention" });
  await expect(bloc.locator("li.alerte")).toHaveCount(4);
  await expect(bloc.locator("li.alerte").first()).toHaveClass(/alerte-urgent/);
  await expect(bloc).toContainText("1–4 sur 6");
  await bloc.getByRole("button", { name: "Page suivante" }).click();
  await expect(bloc.locator("li.alerte")).toHaveCount(2);
});
