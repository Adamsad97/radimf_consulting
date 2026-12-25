import { expect, test } from "@playwright/test";

/** Listes datées : du plus récent par défaut, et un bouton pour inverser l'ordre. */

test("messages automatiques : 5 par page, du dernier modifié, ordre inversable", async ({ page }) => {
  await page.goto("/espace-admin/parametrage/messages");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("li.demande")).toHaveCount(5);
  await expect(page.locator("li.demande").first()).toContainText("modifié le 2 décembre 2026"); // questionnaire de satisfaction
  await expect(page.getByText("Messages 1 à 5 sur 8")).toBeVisible();
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(page.locator("li.demande").first()).toContainText("modifié le 2 septembre 2026");
  await page.getByRole("button", { name: "Page suivante" }).click();
  await expect(page.locator("li.demande")).toHaveCount(3);
});

test("charge des agents : tri par colonne, 5 agents par page", async ({ page }) => {
  await page.goto("/espace-admin/statistiques");
  await page.waitForLoadState("networkidle");
  const bloc = page.locator("section", { hasText: "Charge des agents" });
  await expect(bloc.locator("tbody tr")).toHaveCount(5);
  await expect(bloc.getByRole("columnheader", { name: /Bénéficiaires/ })).toHaveAttribute("aria-sort", "descending");
  await expect(bloc.locator("tbody tr").first()).toContainText("Aïcha D.");

  const rendezVous = bloc.getByRole("columnheader", { name: /Rendez-vous/ });
  await rendezVous.getByRole("button").click();
  await expect(rendezVous).toHaveAttribute("aria-sort", "descending");
  await rendezVous.getByRole("button").click();
  await expect(rendezVous).toHaveAttribute("aria-sort", "ascending");
  await expect(bloc.locator("tbody tr").first().locator("td").nth(1)).toHaveText("0");
});
