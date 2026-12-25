import { expect, test, type Page } from "@playwright/test";
import { administrator, setOwnIpAddress, signInAsStaff } from "./sign-in";

/** Témoignages : visibles par les visiteurs seulement si l'administrateur le décide ; correction de l'orthographe (données : insert-test-satisfaction.ts). */

const getRow = (page: Page, text: string) => page.locator(".testimonial-row", { hasText: text });
/** Sur l'accueil, sans les copies qui servent à boucler. */
const getCards = (page: Page) => page.locator(".testimonials-section .testimonial:not(.testimonial-copy)");

test("l'administrateur corrige un témoignage puis le rend visible : il apparaît sur l'accueil", async ({ page }) => {
  test.slow();
  await signInAsStaff(page, administrator, "/espace-admin/temoignages");
  await getRow(page, "vottre aide").getByRole("button", { name: "Corriger" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Témoignage/).fill("Merci beaucoup pour votre aide, j'ai enfin compris.");
  await expect(dialog).toContainText("Texte d'origine");
  await dialog.getByRole("button", { name: "Enregistrer la correction" }).click();
  await expect(page.getByText("Le témoignage a été corrigé.")).toBeVisible();
  const row = getRow(page, "votre aide");
  await expect(row).toContainText("orthographe corrigée");

  // Rendre visible : confirmation avec case à cocher.
  await row.getByRole("switch", { name: "Visible sur le site" }).click();
  await expect(dialog.getByRole("button", { name: "Rendre visible" })).toBeDisabled();
  await dialog.getByLabel("Je confirme la publication de ce témoignage").check();
  await dialog.getByRole("button", { name: "Rendre visible" }).click();
  await expect(row.getByRole("switch", { name: "Visible sur le site" })).toHaveAttribute("aria-checked", "true");

  // Accueil : le témoignage corrigé est visible, en premier (le plus récent).
  await page.goto("/");
  await expect(getCards(page).first()).toContainText("Merci beaucoup pour votre aide");
});

test("un témoignage masqué disparaît de l'accueil ; un ajout de l'agence exige l'accord de la personne, puis se supprime", async ({ page }) => {
  test.slow();
  const text = "Merci pour votre patience au téléphone.";
  await signInAsStaff(page, administrator, "/espace-admin/temoignages");
  await getRow(page, "Ousmane D.").getByRole("switch").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Je confirme le masquage de ce témoignage").check();
  await dialog.getByRole("button", { name: "Masquer" }).click();
  await expect(page.getByText("Le témoignage n'est plus visible sur le site.")).toBeVisible();

  await page.getByRole("button", { name: "+ Ajouter un témoignage reçu à l'agence" }).click();
  await dialog.getByLabel(/^Témoignage/).fill(text);
  await dialog.getByRole("button", { name: "Ajouter" }).click();
  await expect(dialog).toContainText("Le témoignage ne peut être ajouté qu'avec l'accord de la personne.");
  await dialog.getByLabel(/La personne a donné son accord/).check();
  await dialog.getByRole("button", { name: "Ajouter" }).click();
  await page.getByRole("tab", { name: /^Non visibles/ }).click();
  await expect(getRow(page, text)).toContainText("Reçu à l'agence");
  await expect(getRow(page, "Ousmane D.")).toBeVisible();

  await page.goto("/");
  await expect(getCards(page).first()).toBeVisible();
  await expect(page.locator(".testimonials-section")).not.toContainText(/Ousmane D\.|patience au téléphone/);

  await page.goto("/espace-admin/temoignages");
  await getRow(page, text).getByRole("button", { name: "Retirer ce témoignage" }).click();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Retirer", exact: true }).click();
  await expect(page.getByText("Le témoignage a été supprimé.")).toBeVisible();
  await expect(getRow(page, text)).toHaveCount(0);
});

test("photo facultative : publiée seulement avec l'accord de la personne, affichée sur l'accueil, puis retirée", async ({ page }) => {
  test.slow();
  const photo = { name: "claire.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") };
  await signInAsStaff(page, administrator, "/espace-admin/temoignages");
  await getRow(page, "Claire").getByRole("button", { name: "Corriger" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Photo (facultatif)").setInputFiles({ ...photo, name: "claire.pdf", mimeType: "application/pdf" });
  await expect(dialog).toContainText("La photo doit être au format JPG, PNG ou WebP.");
  await dialog.getByLabel("Photo (facultatif)").setInputFiles({ ...photo, buffer: Buffer.from("illisible") });
  await expect(dialog).toContainText("Cette photo ne peut pas être lue");
  // Clic sur le cercle : ouvre le choix du fichier.
  const [fileChooser] = await Promise.all([page.waitForEvent("filechooser"), dialog.locator(".photo-circle").click()]);
  await fileChooser.setFiles(photo);
  await expect(dialog.getByRole("img", { name: "Photo de Claire" })).toBeVisible();
  await dialog.getByRole("button", { name: "Enregistrer la correction" }).click();
  await expect(dialog).toContainText("La photo ne peut être publiée qu'avec l'accord de la personne.");
  await dialog.getByLabel(/accord pour que sa photo/).check();
  await dialog.getByRole("button", { name: "Enregistrer la correction" }).click();

  /** Vraiment chargée, et pas seulement présente dans la page (le navigateur attend qu'elle arrive à l'écran). */
  const isLoaded = (image: HTMLImageElement) => {
    image.scrollIntoView();
    return image.complete && image.naturalWidth > 0;
  };
  const staffPhoto = getRow(page, "Claire").getByRole("img", { name: "Photo de Claire" });
  await expect.poll(() => staffPhoto.evaluate(isLoaded)).toBe(true);
  await page.goto("/");
  const publicPhoto = getCards(page).getByRole("img", { name: "Photo de Claire" });
  await expect.poll(() => publicPhoto.evaluate(isLoaded)).toBe(true);

  await page.goto("/espace-admin/temoignages");
  await getRow(page, "Claire").getByRole("button", { name: "Corriger" }).click();
  await dialog.getByRole("button", { name: "Retirer la photo" }).click();
  const confirmation = page.getByRole("dialog", { name: "Retirer la photo ?" });
  await confirmation.getByLabel("Je confirme le retrait de la photo").check();
  await confirmation.getByRole("button", { name: "Retirer", exact: true }).click();
  await dialog.getByRole("button", { name: "Enregistrer la correction" }).click();
  await expect(page.getByText("Le témoignage a été corrigé.")).toBeVisible();
  await expect(staffPhoto).toHaveCount(0);
});

test("dans l'enquête, le bénéficiaire peut proposer son commentaire comme témoignage", async ({ page }) => {
  test.slow();
  await setOwnIpAddress(page);
  await page.goto("/avis/avis-de-test-temoignage");
  await page.waitForLoadState("networkidle");
  await page.locator("label.star", { hasText: "5 sur 5" }).click();
  await page.getByRole("group", { name: /Avez-vous obtenu l'aide attendue/ }).getByLabel("Oui").check();
  await page.getByLabel(/J'accepte que mon commentaire soit publié/).check();
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText(/Écrivez un commentaire pour qu'il puisse être publié/)).toBeVisible();
  await page.getByLabel(/Un commentaire/).fill("Des conseils simples et précis.");
  await page.getByLabel(/Nom affiché sous le témoignage/).fill("Awa");
  await page.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(page.getByText("Merci pour votre avis !")).toBeVisible();

  // Proposé à l'administrateur, jamais publié d'emblée.
  await signInAsStaff(page, administrator, "/espace-admin/temoignages");
  const row = getRow(page, "Des conseils simples et précis.");
  await expect(row).toContainText("Awa · Orientation initiale");
  await expect(row.getByRole("switch")).toHaveAttribute("aria-checked", "false");
});

test("accueil : défilement continu, arrêté seulement sur un témoignage ; flèches pour revenir ou avancer", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.mouse.move(0, 0);
  const carousel = page.locator(".testimonial-carousel");
  const position = () => carousel.evaluate((element) => element.scrollLeft);
  await expect.poll(position).toBeGreaterThan(20);
  // Les copies servent seulement à boucler : cachées aux lecteurs d'écran et hors du parcours clavier.
  await expect(page.locator(".testimonial-copy").first()).toHaveAttribute("aria-hidden", "true");

  // Le pointeur sur le titre ne l'arrête pas ; sur un témoignage, si.
  await page.getByRole("heading", { name: "Ils nous ont fait confiance." }).hover();
  const positionBefore = await position();
  await expect.poll(position).toBeGreaterThan(positionBefore);
  const card = await page.locator(".testimonial").nth(1).boundingBox();
  await page.mouse.move((card?.x ?? 0) + 40, (card?.y ?? 0) + 40);
  const stoppedPosition = await position();
  await page.waitForTimeout(600);
  expect(await position()).toBe(stoppedPosition);

  const cardWidth = await page.locator(".testimonial").first().evaluate((card: HTMLElement) => card.offsetWidth + parseFloat(getComputedStyle(card).marginRight));
  await page.getByRole("button", { name: "Témoignage suivant" }).click();
  await expect.poll(position).toBe(Math.round(stoppedPosition / cardWidth + 1) * cardWidth);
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
  expect(await page.locator(".testimonial-carousel").evaluate((element) => element.scrollLeft)).toBe(0);
  await expect(page.locator(".testimonial-copy:visible")).toHaveCount(0);
});
