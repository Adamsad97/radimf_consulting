import { expect, test } from "@playwright/test";

/** Blocage guidé d'un agent : suspension avec suppléant, ou départ définitif avec réaffectation. */

test("le suppléant reprend le dossier de l'agente suspendue, sans pouvoir le transférer", async ({ page }) => {
  await page.goto("/espace-pro/dossiers");
  const carte = page.locator("li", { hasText: "RAD-2026-0163" });
  await expect(carte).toContainText("Suppléance");
  await expect(carte).toContainText("Repris pendant la suspension de Nadia B.");
  await carte.getByRole("link").click();
  await expect(page.getByText("Vous reprenez ce dossier pendant la suspension de")).toBeVisible();
  await expect(page.getByRole("button", { name: /Valider/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Transférer à un autre agent" })).toHaveCount(0);
});

test("suspendre un agent : motif et suppléant obligatoires, puis réactivation", async ({ page }) => {
  await page.goto("/espace-admin/comptes");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("tab", { name: "Suspendus (1)" })).toBeVisible();

  await page.locator("li.compte", { hasText: "Karim M." }).getByRole("button", { name: "Bloquer" }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre.getByRole("button", { name: "Suspendre le compte" })).toBeDisabled();
  await fenetre.getByLabel("Je confirme la suspension du compte de Karim M.").check();
  await fenetre.getByRole("button", { name: "Suspendre le compte" }).click();
  await expect(fenetre).toContainText("Choisissez le motif.");
  await fenetre.locator("select").first().selectOption("Congé");
  await fenetre.getByLabel(/Suppléant/).selectOption({ label: "Fatou S." });
  await fenetre.getByRole("button", { name: "Suspendre le compte" }).click();
  await expect(page.getByText(/Le compte de Karim M\. est suspendu\. Fatou S\. reprend ses dossiers/)).toBeVisible();

  const carte = page.locator("li.compte", { hasText: "Karim M." });
  await expect(carte).toContainText("suppléance : Fatou S.");
  await carte.getByRole("button", { name: "Réactiver" }).click();
  const confirmation = page.getByRole("dialog", { name: "Réactiver ce compte ?" });
  await expect(confirmation).toContainText("Karim M. pourra de nouveau se connecter. Ses dossiers lui reviennent : Fatou S. n'y aura plus accès.");
  await confirmation.getByLabel("Je confirme la réactivation du compte de Karim M.").check();
  await confirmation.getByRole("button", { name: "Réactiver le compte" }).click();
  await expect(page.getByText("Le compte de Karim M. est réactivé. Il retrouve ses dossiers ; Fatou S. n'y a plus accès.")).toBeVisible();
});

test("départ définitif : l'administrateur confie aussitôt les bénéficiaires et rendez-vous", async ({ page }) => {
  await page.goto("/espace-admin/comptes");
  await page.waitForLoadState("networkidle");
  await page.locator("li.compte", { hasText: "Fatou S." }).getByRole("button", { name: "Bloquer" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel(/Départ définitif/).check();
  await fenetre.locator("select").first().selectOption("Fin de contrat");
  await fenetre.getByLabel("Je confirme le départ définitif de Fatou S. et la désactivation de son compte").check();
  await fenetre.getByRole("button", { name: "Désactiver et réaffecter" }).click();
  await expect(page).toHaveURL(/\/espace-admin\/affectations\/agent-2$/, { timeout: 15_000 });
  await expect(page.getByText("Ce compte est désactivé : confiez ses bénéficiaires à un agent actif, avec leurs rendez-vous.")).toBeVisible();
});

test("le tableau de bord signale la suspension et son suppléant", async ({ page }) => {
  await page.goto("/espace-admin");
  await expect(page.getByText("Nadia B. : compte suspendu (arrêt maladie)")).toBeVisible();
  await expect(page.getByText(/suppléance assurée par Aïcha D\./)).toBeVisible();
});
