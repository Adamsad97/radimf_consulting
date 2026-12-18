import { expect, test } from "@playwright/test";

/** Témoignages : visibles par les visiteurs seulement si l'administrateur le décide ; correction de l'orthographe. */

test("l'administrateur corrige un témoignage puis le rend visible : il apparaît sur l'accueil", async ({ page }) => {
  await page.goto("/espace-admin/temoignages");
  await page.waitForLoadState("networkidle");
  const ligne = page.locator(".temoignage-ligne", { hasText: "vottre aide" });
  await ligne.getByRole("button", { name: "Corriger" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel(/^Témoignage/).fill("Merci beaucoup pour votre aide, j'ai enfin compris le courrier de la CAF et mon dossier est à jour.");
  await expect(fenetre).toContainText("Texte d'origine");
  await fenetre.getByRole("button", { name: "Enregistrer la correction" }).click();
  await expect(page.getByText("Le témoignage a été corrigé.")).toBeVisible();
  const corrige = page.locator(".temoignage-ligne", { hasText: "votre aide" });
  await expect(corrige).toContainText("orthographe corrigée");

  // Rendre visible : confirmation avec case à cocher.
  await corrige.getByRole("switch", { name: "Visible sur le site" }).click();
  const confirmation = page.getByRole("dialog");
  await expect(confirmation.getByRole("button", { name: "Rendre visible" })).toBeDisabled();
  await confirmation.getByLabel("Je confirme la publication de ce témoignage").check();
  await confirmation.getByRole("button", { name: "Rendre visible" }).click();
  await expect(corrige.getByRole("switch", { name: "Visible sur le site" })).toHaveAttribute("aria-checked", "true");

  // Accueil (navigation dans le site) : le témoignage corrigé est visible, en premier (le plus récent).
  await page.getByRole("link", { name: "Accueil" }).first().click();
  await expect(page.locator(".section-temoignages .temoignage:not(.defilement-copie)").first()).toContainText("Merci beaucoup pour votre aide");
  await expect(page.locator(".section-temoignages .temoignage:not(.defilement-copie)")).toHaveCount(4);
});

test("un témoignage masqué disparaît de l'accueil ; un ajout de l'agence exige l'accord de la personne", async ({ page }) => {
  await page.goto("/espace-admin/temoignages");
  await page.waitForLoadState("networkidle");
  await page.locator(".temoignage-ligne", { hasText: "Ousmane D." }).getByRole("switch").click();
  await page.getByRole("dialog").getByLabel("Je confirme le masquage de ce témoignage").check();
  await page.getByRole("dialog").getByRole("button", { name: "Masquer" }).click();
  await expect(page.getByRole("tab", { name: "Visibles sur le site (2)" })).toBeVisible();

  await page.getByRole("button", { name: "+ Ajouter un témoignage reçu à l'agence" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel(/^Témoignage/).fill("Merci pour votre patience au téléphone.");
  await fenetre.getByRole("button", { name: "Ajouter" }).click();
  await expect(fenetre).toContainText("Le témoignage ne peut être ajouté qu'avec l'accord de la personne.");
  await fenetre.getByLabel(/La personne a donné son accord/).check();
  await fenetre.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByRole("tab", { name: "Non visibles (3)" })).toBeVisible();

  await page.getByRole("link", { name: "Accueil" }).first().click();
  await expect(page.locator(".section-temoignages .temoignage:not(.defilement-copie)")).toHaveCount(2);
  await expect(page.locator(".section-temoignages")).not.toContainText("Ousmane D.");
});

test("dans l'enquête, le bénéficiaire peut proposer son commentaire comme témoignage", async ({ page }) => {
  await page.goto("/avis/AVIS-DEMO");
  await page.waitForLoadState("networkidle");
  await page.locator("label.etoile", { hasText: "5 sur 5" }).click();
  await page.getByRole("group", { name: /Avez-vous obtenu l'aide attendue/ }).getByLabel("Oui").check();
  await page.getByLabel(/J'accepte que mon commentaire soit publié/).check();
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText(/Écrivez un commentaire pour qu'il puisse être publié/)).toBeVisible();
  await page.getByLabel(/Un commentaire/).fill("Très bon accueil.");
  await page.getByLabel(/Nom affiché sous le témoignage/).fill("Awa");
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText("Merci pour votre avis !")).toBeVisible();
});

test("photo facultative : publiée seulement avec l'accord de la personne, affichée sur l'accueil", async ({ page }) => {
  const photo = { name: "claire.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") };
  await page.goto("/espace-admin/temoignages");
  await page.waitForLoadState("networkidle");
  await page.locator(".temoignage-ligne", { hasText: "Claire" }).getByRole("button", { name: "Corriger" }).click();
  const fenetre = page.getByRole("dialog");
  await fenetre.getByLabel("Photo (facultatif)").setInputFiles({ ...photo, name: "claire.pdf", mimeType: "application/pdf" });
  await expect(fenetre).toContainText("La photo doit être au format JPG, PNG ou WebP.");
  // Clic sur le cercle : ouvre le choix du fichier.
  const [choix] = await Promise.all([page.waitForEvent("filechooser"), fenetre.locator(".photo-cercle").click()]);
  await choix.setFiles(photo);
  await fenetre.getByRole("button", { name: "Enregistrer la correction" }).click();
  await expect(fenetre).toContainText("La photo ne peut être publiée qu'avec l'accord de la personne.");
  await fenetre.getByLabel(/accord pour que sa photo/).check();
  await fenetre.getByRole("button", { name: "Enregistrer la correction" }).click();
  await expect(page.locator(".temoignage-ligne", { hasText: "Claire" }).getByRole("img", { name: "Photo de Claire" })).toBeVisible();

  await page.getByRole("link", { name: "Accueil" }).first().click();
  await expect(page.locator(".section-temoignages .temoignage:not(.defilement-copie)").getByRole("img", { name: "Photo de Claire" })).toBeVisible();
});

test("accueil : défilement continu, arrêté seulement sur un témoignage ; flèches pour revenir ou avancer", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.mouse.move(0, 0);
  const defilement = page.locator(".defilement");
  const position = () => defilement.evaluate((element) => element.scrollLeft);
  await expect.poll(position).toBeGreaterThan(20);
  // Les copies servent seulement à boucler : cachées aux lecteurs d'écran et hors du parcours clavier.
  await expect(page.locator(".defilement-copie").first()).toHaveAttribute("aria-hidden", "true");

  // Le pointeur sur le titre ne l'arrête pas ; sur un témoignage, si.
  await page.getByRole("heading", { name: "Ils nous ont fait confiance." }).hover();
  const avant = await position();
  await expect.poll(position).toBeGreaterThan(avant);
  const carte = await page.locator(".temoignage").nth(1).boundingBox();
  await page.mouse.move((carte?.x ?? 0) + 40, (carte?.y ?? 0) + 40);
  const arretee = await position();
  await page.waitForTimeout(600);
  expect(await position()).toBe(arretee);

  const largeurCarte = await page.locator(".temoignage").first().evaluate((carte: HTMLElement) => carte.offsetWidth + parseFloat(getComputedStyle(carte).marginRight));
  await page.getByRole("button", { name: "Témoignage suivant" }).click();
  await expect.poll(position).toBe(Math.round(arretee / largeurCarte + 1) * largeurCarte);
  await page.getByRole("button", { name: "Témoignage précédent" }).click();
  await page.getByRole("button", { name: "Témoignage précédent" }).click();
  // Avant le premier témoignage : la boucle ramène au dernier.
  await expect.poll(position).toBeGreaterThan(0);
});

test("accueil : immobile si le visiteur réduit les animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  expect(await page.locator(".defilement").evaluate((element) => element.scrollLeft)).toBe(0);
  await expect(page.locator(".defilement-copie:visible")).toHaveCount(0);
});
