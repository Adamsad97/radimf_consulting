"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import IconeTheme from "@/components/icones/IconeTheme";
import { abonnerTheme, appliquerThemeEnregistre, choisirTheme, themeAffiche } from "@/lib/theme";

/**
 * Bouton du thème : lune en mode clair (passer en sombre), soleil en mode sombre (passer en clair).
 * Pendant le rendu serveur, le thème n'est pas connu : le bouton s'affiche comme en mode clair.
 */
export default function ChoixTheme() {
  const sombre = useSyncExternalStore(abonnerTheme, () => themeAffiche() === "sombre", () => false);
  // En développement, le double montage (Strict Mode) efface l'attribut posé par le script : on le remet avant l'affichage.
  useLayoutEffect(appliquerThemeEnregistre, []);
  const action = sombre ? "Passer en mode clair" : "Passer en mode sombre";
  return (
    <button type="button" className="choix-theme" aria-label={action} title={action} onClick={() => choisirTheme(sombre ? "clair" : "sombre")}>
      <IconeTheme soleil={sombre} className="choix-theme-icone" />
      <span className="choix-theme-libelle" aria-hidden="true">{sombre ? "Mode clair" : "Mode sombre"}</span>
    </button>
  );
}
