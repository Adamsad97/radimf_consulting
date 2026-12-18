"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import IconeCroix from "@/components/icones/IconeCroix";
import IconeMenu from "@/components/icones/IconeMenu";
import ChoixTheme from "@/components/layout/ChoixTheme";
import LienMenu from "@/components/layout/LienMenu";
import SousMenu from "@/components/layout/SousMenu";
import { menuPrincipal, type LienMenu as LienMenuType } from "@/lib/site";

/**
 * Menu principal : sur ordinateur, en ligne avec ses sous-menus déroulants ; sur mobile, menu « burger »
 * avec tous les liens à plat. Sans `pathname`, aucun lien n'est mis en évidence (affichage pendant le chargement).
 */
export default function MenuPrincipal({ pathname = null }: { pathname?: string | null }) {
  const menuId = useId();
  const [ouvert, setOuvert] = useState(false);
  const lienMisEnAvant = menuPrincipal.find((entree): entree is LienMenuType => "href" in entree && Boolean(entree.misEnAvant));
  const fermer = () => setOuvert(false);

  // Échap referme le menu mobile.
  useEffect(() => {
    if (!ouvert) return;
    function surTouche(event: KeyboardEvent) {
      if (event.key === "Escape") setOuvert(false);
    }
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  return (
    <>
      {/* Barre mobile : rendez-vous toujours visible + bouton du menu */}
      <div className="nav-mobile-bar">
        {lienMisEnAvant && (
          <Link href={lienMisEnAvant.href} className="nav-cta-mobile" onClick={fermer}>
            <span className="nav-cta-long">{lienMisEnAvant.label}</span>
            <span className="nav-cta-court" aria-hidden="true">
              Rendez-vous
            </span>
          </Link>
        )}
        <button
          type="button"
          className="burger"
          aria-expanded={ouvert}
          aria-controls={menuId}
          aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setOuvert((actuel) => !actuel)}
        >
          {ouvert ? <IconeCroix className="burger-icon" strokeWidth={2} /> : <IconeMenu className="burger-icon" />}
        </button>
      </div>

      <nav id={menuId} className={ouvert ? "site-nav open" : "site-nav"} aria-label="Menu principal">
        {menuPrincipal.map((entree) =>
          "liens" in entree ? (
            <SousMenu key={entree.label} groupe={entree} pathname={pathname} onNaviguer={fermer} />
          ) : (
            <LienMenu key={entree.href} lien={entree} pathname={pathname} onClick={fermer} />
          ),
        )}
        <ChoixTheme />
      </nav>
    </>
  );
}
