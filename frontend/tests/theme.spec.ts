import { expect, test } from "@playwright/test";
import { administrator, agendaAgent, caseFileAgent, getCaseFilePath, getMyCaseFilePath, signInAsBeneficiary, signInAsStaff } from "./sign-in";

/** Thème : préférence du système, choix gardé ; contrastes lisibles (WCAG AA) en mode clair et en mode sombre. */

test("sans choix, le thème suit le système ; le bouton change le thème et le choix est gardé", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "sombre");
  // En mode sombre, le bouton montre le soleil (cercle) et propose le mode clair.
  const versClair = page.getByRole("button", { name: "Passer en mode clair" });
  await expect(versClair.locator("circle")).toHaveCount(1);

  await versClair.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "clair");
  // En mode clair, la lune (sans cercle) propose le mode sombre.
  const versSombre = page.getByRole("button", { name: "Passer en mode sombre" });
  await expect(versSombre.locator("circle")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "clair"); // le choix l'emporte sur le système
  await expect(page.getByRole("button", { name: "Passer en mode sombre" })).toBeVisible();
});

test("le thème est posé avant l'affichage, par un script dans <head>", async ({ request }) => {
  const html = await (await request.get("/")).text();
  expect(html.indexOf("data-theme")).toBeGreaterThan(-1);
  expect(html.indexOf("appliquerTheme")).toBeLessThan(html.indexOf("<body"));
});

/** Textes dont le contraste avec leur fond est insuffisant (exécuté dans le navigateur). */
function contrastesInsuffisants(): string[] {
  const pinceau = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  // Toute couleur CSS (rgb, oklch, color-mix…) ramenée à [rouge, vert, bleu, opacité] par le navigateur lui-même.
  const enRgba = (couleur: string): number[] => {
    pinceau.clearRect(0, 0, 1, 1);
    pinceau.fillStyle = couleur;
    pinceau.fillRect(0, 0, 1, 1);
    const [rouge, vert, bleu, opacite] = pinceau.getImageData(0, 0, 1, 1).data;
    return [rouge, vert, bleu, opacite / 255];
  };
  const superposer = (dessus: number[], dessous: number[]) => dessus.slice(0, 3).map((canal, index) => canal * dessus[3] + dessous[index] * (1 - dessus[3])).concat(1);
  const luminance = ([rouge, vert, bleu]: number[]) => {
    const lineaire = (canal: number) => (canal / 255 <= 0.03928 ? canal / 255 / 12.92 : ((canal / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lineaire(rouge) + 0.7152 * lineaire(vert) + 0.0722 * lineaire(bleu);
  };
  // Fond réel : couleurs des ancêtres superposées ; un dégradé ou une image rend le fond inconnu (élément ignoré).
  const fondDe = (element: Element | null): number[] | null => {
    const couches: number[][] = [];
    for (let courant = element; courant; courant = courant.parentElement) {
      const style = getComputedStyle(courant);
      if (style.backgroundImage !== "none") return null;
      const couleur = enRgba(style.backgroundColor);
      if (couleur[3] > 0) couches.push(couleur);
      if (couleur[3] === 1) break;
    }
    return couches.reverse().reduce((fond, couche) => superposer(couche, fond), [255, 255, 255, 1]);
  };

  const trouves: string[] = [];
  const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud; noeud = parcours.nextNode()) {
    const element = noeud.parentElement;
    if (!element || !noeud.textContent?.trim() || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (element.closest("[aria-hidden='true'], [disabled], .texte-masque, svg")) continue;
    const style = getComputedStyle(element);
    const fond = fondDe(element);
    if (!fond) continue;
    const texte = superposer(enRgba(style.color), fond);
    const [claire, sombre] = [luminance(texte), luminance(fond)].sort((premiere, seconde) => seconde - premiere);
    const contraste = (claire + 0.05) / (sombre + 0.05);
    const grand = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
    if (contraste < (grand ? 3 : 4.5)) trouves.push(`${contraste.toFixed(2)}:1 « ${noeud.textContent.trim().slice(0, 40)} » (${element.className || element.tagName})`);
  }
  return [...new Set(trouves)];
}

const pagesContraste = [
  "/", "/services", "/rendez-vous", "/contact", "/connexion", "/espace-beneficiaire", "/espace-beneficiaire/rendez-vous",
  "/depot/lien-de-test-consultation", "/avis/avis-de-test-consultation", "/espace-pro",
  "/espace-admin", "/espace-admin/comptes", "/espace-admin/journal", "/espace-admin/statistiques",
  "/espace-admin/envois", "/espace-admin/securite", "/espace-admin/parametrage",
];

for (const [theme, colorScheme] of [["clair", "light"], ["sombre", "dark"]] as const) for (const chemin of pagesContraste) {
  test(`contrastes en mode ${theme} : ${chemin}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto(chemin);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
}

for (const [theme, colorScheme] of [["clair", "light"], ["sombre", "dark"]] as const) {
  test(`contrastes en mode ${theme}, connecté : /espace-pro/agendas`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsStaff(page, agendaAgent, "/espace-pro/agendas");
    await expect(page.locator(".agenda-appointment").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
  test(`contrastes en mode ${theme}, connecté : dossier`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsStaff(page, caseFileAgent, getCaseFilePath(103));
    await expect(page.locator(".piece").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
  test(`contrastes en mode ${theme}, connecté : démarche et documents du bénéficiaire`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsBeneficiary(page, getMyCaseFilePath(109));
    await expect(page.locator(".demande").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
    await page.goto("/espace-beneficiaire/documents");
    await expect(page.locator(".file:visible").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
  test(`contrastes en mode ${theme}, connecté : notifications du bénéficiaire`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsBeneficiary(page, "/espace-beneficiaire/notifications", "penda@exemple.fr");
    await expect(page.locator(".notification").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
  test(`contrastes en mode ${theme}, connecté : conversation de l'agent`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsStaff(page, agendaAgent, "/espace-pro/messagerie");
    await page.locator(".conversation", { hasText: "Pièces à fournir" }).click();
    await expect(page.locator(".message-bubble").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
  test(`contrastes en mode ${theme}, connecté : ateliers et présences`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsStaff(page, administrator, "/espace-admin/ateliers");
    await expect(page.locator(".workshop").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
    await page.getByRole("tab", { name: /Terminées et annulées/ }).click();
    await page.locator(".workshop", { hasText: "Préparer son rendez-vous" }).getByRole("button", { name: /^Présences/ }).click();
    await expect(page.locator(".participant").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
  test(`contrastes en mode ${theme}, connecté : satisfaction, témoignages, annonces et paramétrage`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsStaff(page, administrator, "/espace-admin/satisfaction");
    await expect(page.locator(".comment-text").first()).toBeVisible();
    await expect(page.locator(".barre").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
    await page.goto("/espace-admin/temoignages");
    await expect(page.locator(".testimonial-row").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
    await page.goto("/espace-admin/annonces");
    await expect(page.locator(".announcement-row").first()).toBeVisible();
    await expect(page.locator(".announcements .announcement-text").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
    for (const [path, selector] of [["agence", ".apercu-modele"], ["horaires", ".week-day"], ["fermetures", ".file"], ["tarifs", ".demande"]]) {
      await page.goto(`/espace-admin/parametrage/${path}`);
      await expect(page.locator(selector).first()).toBeVisible();
      expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
    }
  });
  test(`contrastes en mode ${theme}, connecté : /espace-beneficiaire/rendez-vous`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await signInAsBeneficiary(page, "/espace-beneficiaire/rendez-vous");
    await expect(page.locator(".my-appointment").first()).toBeVisible();
    expect(await page.evaluate(contrastesInsuffisants)).toEqual([]);
  });
}
