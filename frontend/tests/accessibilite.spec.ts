import { expect, test } from "@playwright/test";
import { administrator, agendaAgent, agent, caseFileAgent, getCaseFilePath, getMyCaseFilePath, signInAsBeneficiary, signInAsStaff, type StaffMember } from "./sign-in";

/**
 * Audit d'accessibilité écrit à la main (aucune librairie) : les règles essentielles des
 * normes RGAA / WCAG, vérifiées sur chaque page importante.
 */
const pages = [
  "/", "/qui-sommes-nous", "/services", "/nos-publics", "/ateliers", "/tarifs", "/contact", "/rendez-vous",
  "/mentions-legales", "/confidentialite", "/connexion", "/connexion-pro", "/mot-de-passe-oublie",
  "/espace-beneficiaire", "/espace-beneficiaire/rendez-vous",
  "/espace-pro", "/espace-pro/agendas",
  "/espace-pro/beneficiaires", "/espace-admin", "/espace-admin/parametrage",
  "/espace-admin/journal", "/espace-admin/statistiques", "/espace-admin/rapports", "/espace-admin/beneficiaires", "/espace-admin/envois", "/avis/avis-de-test-consultation", "/espace-admin/parametrage/conservation", "/espace-admin/securite", "/espace-beneficiaire/securite", "/espace-pro/securite", "/depot/lien-de-test-consultation", "/maintenance", "/page-qui-n-existe-pas",
];

/** Pages lues dans l'API : vérifiées avec une session. */
const signedInPages: [StaffMember | "beneficiary", string][] = [
  [administrator, "/espace-admin/comptes"], [administrator, "/espace-admin/beneficiaires"],
  [administrator, "/espace-admin/beneficiaires/00000000-0000-4000-8000-000000000010"],
  [administrator, "/espace-admin/affectations"], [administrator, "/espace-admin/affectations/00000000-0000-4000-8000-000000000009"],
  [agent, "/espace-pro/beneficiaires"], [agent, "/espace-pro/beneficiaires/nouveau"],
  [agent, "/espace-pro/beneficiaires/00000000-0000-4000-8000-000000000012"],
  [agent, "/espace-pro/agendas"], [agent, "/espace-pro/agendas/disponibilites"], [agent, "/espace-pro/agendas/programmer"],
  [caseFileAgent, "/espace-pro/dossiers"], [caseFileAgent, getCaseFilePath(103)], [administrator, "/espace-admin/dossiers"],
  [administrator, "/espace-admin/agendas"], ["beneficiary", "/espace-beneficiaire/rendez-vous"], ["beneficiary", "/rendez-vous"],
  ["beneficiary", "/espace-beneficiaire/mes-demarches"], ["beneficiary", getMyCaseFilePath(109)], ["beneficiary", "/espace-beneficiaire/documents"], ["beneficiary", "/espace-beneficiaire/deposer-une-piece"],
  [agendaAgent, "/espace-pro/messagerie"], [agendaAgent, "/espace-pro/notifications"], ["beneficiary", "/espace-beneficiaire/messagerie"], ["beneficiary", "/espace-beneficiaire/notifications"],
  [administrator, "/espace-admin/ateliers"], [agendaAgent, "/espace-pro/ateliers"], ["beneficiary", "/espace-beneficiaire/ateliers"],
  [administrator, "/espace-admin/satisfaction"], [administrator, "/espace-admin/satisfaction/questionnaire"], [administrator, "/espace-admin/temoignages"], [administrator, "/espace-admin/annonces"],
  [administrator, "/espace-admin/parametrage/agence"], [administrator, "/espace-admin/parametrage/horaires"], [administrator, "/espace-admin/parametrage/fermetures"], [administrator, "/espace-admin/parametrage/tarifs"], ["beneficiary", "/espace-beneficiaire/avis"],
];

/** Problèmes d'accessibilité trouvés dans la page affichée (exécuté dans le navigateur). */
function problemes(): string[] {
  const trouves: string[] = [];
  const visible = (element: Element) => (element as HTMLElement).offsetParent !== null || getComputedStyle(element).position === "fixed";
  const nom = (element: Element) =>
    (element.getAttribute("aria-label") ?? "").trim() ||
    (element.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join("").trim() ||
    (element.textContent ?? "").trim() ||
    (element.getAttribute("title") ?? "").trim() ||
    [...element.querySelectorAll("img[alt]")].map((image) => image.getAttribute("alt")).join("").trim();
  const decrire = (element: Element) => element.outerHTML.slice(0, 90);

  if (document.documentElement.lang !== "fr") trouves.push("Langue de la page absente ou différente de « fr »");
  if (!document.querySelector("main")) trouves.push("Pas de zone principale <main>");
  const titres = [...document.querySelectorAll("h1")];
  if (titres.length !== 1) trouves.push(`${titres.length} titres <h1> (il en faut un seul)`);
  if (!document.title.trim()) trouves.push("Titre de l'onglet vide");

  // Hiérarchie des titres : pas de niveau sauté (h2 → h4)
  let precedent = 0;
  for (const titre of document.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const niveau = Number(titre.tagName[1]);
    if (precedent && niveau > precedent + 1) trouves.push(`Niveau de titre sauté : h${precedent} → ${decrire(titre)}`);
    precedent = niveau;
  }

  for (const image of document.querySelectorAll("img")) if (!image.hasAttribute("alt")) trouves.push(`Image sans texte alternatif : ${decrire(image)}`);
  for (const dessin of document.querySelectorAll("svg")) {
    const masque = dessin.closest("[aria-hidden='true']");
    if (!masque && !dessin.getAttribute("aria-label") && !dessin.closest("[aria-label], [role='img']")) trouves.push(`Dessin SVG ni masqué ni décrit : ${decrire(dessin)}`);
  }

  for (const element of document.querySelectorAll("button, a[href], [role='button']")) {
    if (visible(element) && !nom(element)) trouves.push(`Bouton ou lien sans nom : ${decrire(element)}`);
  }

  // Les champs retirés de l'accessibilité (aria-hidden, ex. : sélecteur de fichier derrière un bouton « Joindre ») sont exclus.
  for (const champ of document.querySelectorAll("input:not([type='hidden']):not([aria-hidden='true']), select, textarea")) {
    const etiquete = (champ.id && document.querySelector(`label[for="${CSS.escape(champ.id)}"]`)) || champ.closest("label") ||
      champ.getAttribute("aria-label") || champ.getAttribute("aria-labelledby") || champ.getAttribute("title");
    if (!etiquete && (visible(champ) || (champ as HTMLInputElement).type === "file")) trouves.push(`Champ sans libellé : ${decrire(champ)}`);
  }

  const identifiants = [...document.querySelectorAll("[id]")].map((element) => element.id);
  const doublons = identifiants.filter((id, index) => identifiants.indexOf(id) !== index);
  if (doublons.length) trouves.push(`Identifiants en double : ${[...new Set(doublons)].join(", ")}`);
  return trouves;
}

for (const chemin of pages) {
  test(`accessibilité : ${chemin}`, async ({ page }) => {
    await page.goto(chemin);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(problemes)).toEqual([]);
  });
}

for (const [person, path] of signedInPages) {
  test(`accessibilité, connecté : ${path}`, async ({ page }) => {
    test.slow();
    await (person === "beneficiary" ? signInAsBeneficiary(page, path) : signInAsStaff(page, person, path));
    // Après une navigation, Next.js garde la page précédente cachée dans le document : on contrôle la page seule.
    await page.reload();
    await expect(page.getByText("Chargement")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(problemes)).toEqual([]);
  });
}

test("au clavier : le lien d'évitement apparaît en premier et mène au contenu", async ({ page }) => {
  await page.goto("/services");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  const lien = page.getByRole("link", { name: "Aller au contenu" });
  await expect(lien).toBeFocused();
  await expect(lien).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenu$/);
});

test("au clavier : l'élément actif est toujours entouré d'un contour visible", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  for (let appui = 0; appui < 8; appui++) {
    await page.keyboard.press("Tab");
    const contour = await page.evaluate(() => {
      const actif = document.activeElement as HTMLElement;
      const style = getComputedStyle(actif);
      return { element: actif.outerHTML.slice(0, 60), visible: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 };
    });
    expect(contour.visible, `Contour absent sur ${contour.element}`).toBe(true);
  }
});
