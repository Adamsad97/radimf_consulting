import { expect, test } from "@playwright/test";
import { dateDemo } from "@/lib/dates-demo";

/** Journal : les actions des bénéficiaires ont leur propre onglet, jamais mélangées à celles du personnel. */
test("le journal sépare l'activité du personnel et celle des bénéficiaires", async ({ page }) => {
  await page.goto("/espace-admin/journal");
  await page.waitForLoadState("networkidle");
  const filtrePersonne = page.getByLabel("Personne");

  // Onglet Personnel (par défaut) : aucun bénéficiaire dans la liste ni dans le filtre.
  await expect(page.getByRole("tab", { name: /Personnel/ })).toHaveAttribute("aria-selected", "true");
  await expect(filtrePersonne.locator("option", { hasText: "Aminata K." })).toHaveCount(0);
  await expect(page.getByText("· Bénéficiaire")).toHaveCount(0);

  // Onglet Bénéficiaires : seulement leurs actions, et un filtre limité aux bénéficiaires.
  await page.getByRole("tab", { name: /Bénéficiaires/ }).click();
  await expect(page.getByText("Document envoyé en ligne")).toBeVisible();
  await expect(filtrePersonne.locator("option", { hasText: "Aminata K." })).toHaveCount(1);
  await expect(filtrePersonne.locator("option", { hasText: "Aïcha D." })).toHaveCount(0);
  await expect(page.getByText("· Agent")).toHaveCount(0);
});

test("le journal va toujours du plus récent au plus ancien, sur toutes les pages", async ({ page }) => {
  await page.goto("/espace-admin/journal");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Période").selectOption("tout");
  for (const onglet of [/Personnel/, /Bénéficiaires/]) {
    await page.getByRole("tab", { name: onglet }).click();
    await page.getByLabel("Période").selectOption("tout");
    const horodatages: string[] = [];
    // Toutes les pages, dans l'ordre.
    for (;;) {
      horodatages.push(...(await page.locator("time.journal-heure").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime") ?? ""))));
      const suivant = page.getByRole("button", { name: "Page suivante" });
      if ((await suivant.count()) === 0 || (await suivant.isDisabled())) break;
      await suivant.click();
    }
    expect(horodatages.length).toBeGreaterThan(0);
    expect(horodatages).toEqual([...horodatages].sort().reverse());
  }
});

test("le journal peut aussi se lire du plus ancien au plus récent", async ({ page }) => {
  await page.goto("/espace-admin/journal");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Période").selectOption("tout");
  await page.getByRole("button", { name: /Inverser l'ordre/ }).click();
  await expect(page.getByRole("button", { name: /Inverser l'ordre/ })).toContainText("Du plus ancien");
  const horodatages = await page.locator("time.journal-heure").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime") ?? ""));
  expect(horodatages.length).toBeGreaterThan(1);
  expect(horodatages).toEqual([...horodatages].sort());
  // La plus ancienne action du personnel ouvre la liste.
  await expect(page.locator("time.journal-heure").first()).toHaveAttribute("datetime", dateDemo("2026-10-28T15:30"));
});

test("la recherche du journal surligne le terme, sans tenir compte des accents", async ({ page }) => {
  await page.goto("/espace-admin/journal");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Rechercher").fill("aicha");
  await expect(page.locator(".journal-contenu mark").first()).toHaveText("Aïcha");
});
