"use client";

import type { CSSProperties } from "react";
import Pagination from "@/components/ui/Pagination";
import type { LigneValeur } from "@/lib/statistiques";
import { useListe } from "@/components/ui/useListe";

type Props = {
  /** Titre lu par les lecteurs d'écran (la section porte déjà le titre visible). */
  description: string;
  lignes: LigneValeur[];
  /** Lignes par page (sans : tout est affiché) et nom des lignes au pluriel pour la pagination (« agents »). */
  pagination?: { parPage: number; libelle: string };
};

/**
 * Barres horizontales d'une seule série : une barre par ligne, valeur écrite au bout.
 * La largeur dépend de la donnée (seule propriété fixée en ligne : --part) ; avec la pagination,
 * l'échelle reste celle de toutes les lignes, pour comparer les barres d'une page à l'autre.
 */
export default function BarresHorizontales({ description, lignes, pagination }: Props) {
  const liste = useListe(lignes, { parPage: pagination?.parPage });
  const max = Math.max(1, ...lignes.map((ligneValeur) => ligneValeur.valeur));

  return (
    <>
      <ul key={liste.cle} className="barres liste-paginee" aria-label={description}>
        {liste.visibles.map((ligneValeur) => (
          <li key={ligneValeur.libelle} className="barre-ligne" title={`${ligneValeur.libelle} : ${ligneValeur.valeur}`}>
            <span className="barre-libelle">{ligneValeur.libelle}</span>
            <span className="barre-piste">
              {/* Place réservée à la valeur (3 rem) : la plus longue barre et son chiffre tiennent sur la ligne. */}
              <span className="barre" style={{ "--part": `calc((100% - 3rem) * ${ligneValeur.valeur / max})` } as CSSProperties} />
              <span className="barre-valeur">{ligneValeur.valeur}</span>
            </span>
          </li>
        ))}
      </ul>
      {pagination && (
        <Pagination compacte {...liste.pagination} libelle={pagination.libelle} />
      )}
    </>
  );
}
