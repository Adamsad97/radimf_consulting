"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import IconeChevron from "@/components/icones/IconeChevron";
import LienMenu from "@/components/layout/LienMenu";
import { estLienActif, type GroupeMenu } from "@/lib/site";

/**
 * Sous-menu déroulant (ordinateur) : s'ouvre au survol ou au clic, se ferme avec Échap, un clic ailleurs ou le choix d'un lien ;
 * flèches haut / bas pour passer d'un lien à l'autre. Sur mobile, le titre est masqué et les liens s'affichent
 * à plat dans le menu « burger » (styles/header.css).
 */
export default function SousMenu({ groupe, pathname, onNaviguer }: { groupe: GroupeMenu; pathname: string | null; onNaviguer: () => void }) {
  const listeId = useId();
  const conteneur = useRef<HTMLDivElement>(null);
  const [ouvert, setOuvert] = useState(false);
  const actif = groupe.liens.some((lien) => estLienActif(lien.href, pathname));

  useEffect(() => {
    if (!ouvert) return;
    const fermerSiDehors = (event: PointerEvent) => {
      if (!conteneur.current?.contains(event.target as Node)) setOuvert(false);
    };
    const fermerSurEchap = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOuvert(false);
      conteneur.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", fermerSiDehors);
    document.addEventListener("keydown", fermerSurEchap);
    return () => {
      document.removeEventListener("pointerdown", fermerSiDehors);
      document.removeEventListener("keydown", fermerSurEchap);
    };
  }, [ouvert]);

  function parcourir(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const liens = [...(conteneur.current?.querySelectorAll<HTMLAnchorElement>(".sous-menu-liste a") ?? [])];
    if (!ouvert) {
      setOuvert(true);
      requestAnimationFrame(() => liens[0]?.focus());
      return;
    }
    const position = liens.indexOf(document.activeElement as HTMLAnchorElement);
    const suivante = event.key === "ArrowDown" ? position + 1 : position - 1;
    liens[(suivante + liens.length) % liens.length]?.focus();
  }

  return (
    // Quitter le sous-menu avec le pointeur le referme, même s'il avait été ouvert d'un clic (le survol l'ouvre aussi : header.css).
    <div ref={conteneur} className={ouvert ? "sous-menu sous-menu-ouvert" : "sous-menu"} onKeyDown={parcourir} onMouseLeave={() => setOuvert(false)}>
      <button type="button" className={actif ? "sous-menu-titre active" : "sous-menu-titre"} aria-expanded={ouvert} aria-controls={listeId}
        onClick={() => setOuvert(!ouvert)}>
        {groupe.label}
        <IconeChevron sens="bas" className="sous-menu-chevron" />
      </button>
      <div id={listeId} className="sous-menu-liste">
        {groupe.liens.map((lien) => (
          <LienMenu key={lien.href} lien={lien} pathname={pathname} onClick={() => { setOuvert(false); onNaviguer(); }} />
        ))}
      </div>
    </div>
  );
}
