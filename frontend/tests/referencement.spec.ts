import { expect, test } from "@playwright/test";

test("robots.txt et sitemap : pages publiques connues, espaces privés exclus", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  for (const prive of ["/espace-beneficiaire", "/espace-pro", "/espace-admin", "/depot", "/avis"]) expect(robots).toContain(`Disallow: ${prive}`);
  expect(robots).toContain("/sitemap.xml");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/services</loc>");
  expect(sitemap).not.toContain("/espace-");
});

test("chaque page publique a sa description ; les espaces privés ne sont pas indexés", async ({ page }) => {
  await page.goto("/services");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /prestations de RADIMF/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
  await page.goto("/espace-pro");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("l'accueil contient la fiche entreprise locale pour les moteurs de recherche", async ({ page }) => {
  await page.goto("/");
  const fiche = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(fiche["@type"]).toBe("ProfessionalService");
  expect(fiche.areaServed.name).toBe("France");
});
