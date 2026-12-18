import Link from "next/link";
import type { ReactNode } from "react";

export type Ton = "vert" | "sable" | "creme" | "sombre";

type Props = {
  titre: string;
  /** Couleur de l'en-tête : vert pâle (défaut), sable pâle, crème ou vert de la charte. */
  ton?: Ton;
  /** Petit compteur après le titre. */
  compteur?: number;
  /** Précision à droite de l'en-tête (ex. « +3 vs semaine dernière »). */
  precision?: string;
  lien?: { href: string; libelle: string };
  /** Contenu avec une marge intérieure (graphiques) ; les listes vont bord à bord. */
  avecMarge?: boolean;
  /** Toute la largeur de la grille (2 colonnes) au lieu d'une colonne. */
  large?: boolean;
  children: ReactNode;
};

/** Carte d'un tableau de bord : en-tête compact, puis liste ou graphique. */
export default function BlocTableau({ titre, ton = "vert", compteur, precision, lien, avecMarge, large, children }: Props) {
  return (
    <section className={`liste-tableau liste-tableau-ton-${ton}${large ? " liste-tableau-large" : ""}`}>
      <div className="liste-tableau-entete">
        <h3>{titre}</h3>
        {compteur !== undefined && compteur > 0 && <span className="liste-tableau-compteur">{compteur}</span>}
        {precision && <span className="liste-tableau-precision">{precision}</span>}
        {lien && (
          <Link href={lien.href} className="liste-tableau-lien">
            {lien.libelle}
          </Link>
        )}
      </div>
      {avecMarge ? <div className="liste-tableau-corps">{children}</div> : children}
    </section>
  );
}
