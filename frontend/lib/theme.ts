/**
 * Thème clair ou sombre (guide Next.js « Preventing flash before hydration », partie Themes) :
 * le choix est gardé dans le navigateur ; sans choix, le thème suit la préférence du système.
 * Le thème est posé sur <html data-theme="…"> par un script en ligne, avant le premier affichage.
 */

type Theme = "clair" | "sombre";

const CLE_THEME = "radimf-theme";

/**
 * Applique sur <html> le thème choisi, sinon celui du système. Fonction autonome (aucune référence extérieure) :
 * son texte sert aussi de script en ligne dans <head> (SCRIPT_THEME).
 */
function appliquerTheme(cle: string) {
  try {
    const choix = localStorage.getItem(cle);
    const systemeSombre = matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", choix === "clair" || choix === "sombre" ? choix : systemeSombre ? "sombre" : "clair");
  } catch {
    // Stockage indisponible (navigation privée stricte) : le thème clair par défaut reste affiché.
  }
}

export const SCRIPT_THEME = `(${appliquerTheme})(${JSON.stringify(CLE_THEME)})`;
export const appliquerThemeEnregistre = () => appliquerTheme(CLE_THEME);

export function choisirTheme(theme: Theme): void {
  localStorage.setItem(CLE_THEME, theme);
  appliquerThemeEnregistre();
}

/** Thème affiché ; suit aussi la préférence du système tant que la personne n'a rien choisi. */
export function abonnerTheme(abonne: () => void) {
  const observateur = new MutationObserver(abonne);
  observateur.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const systeme = matchMedia("(prefers-color-scheme: dark)");
  systeme.addEventListener("change", appliquerThemeEnregistre);
  return () => {
    observateur.disconnect();
    systeme.removeEventListener("change", appliquerThemeEnregistre);
  };
}

export const themeAffiche = (): Theme => (document.documentElement.getAttribute("data-theme") === "sombre" ? "sombre" : "clair");
