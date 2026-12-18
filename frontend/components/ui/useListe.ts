import { useState } from "react";
import { libellesAVenir } from "@/components/ui/BoutonTri";
import { trierParDate, type OrdreTri } from "@/lib/dates";

type Options<T> = {
  /** Éléments par page (5, 4…) ; sans : tout est affiché. */
  parPage?: number;
  /** Date de chaque élément : la liste est triée du plus récent, ordre inversable avec BoutonTri. */
  dateDe?: (element: T) => string;
  /** Dates à venir : la plus proche d'abord au départ, libellés « Du plus proche / lointain ». */
  aVenir?: boolean;
};

/**
 * Logique commune des listes : tri par date et affichage page par page.
 * À brancher sur les composants : <BoutonTri {...liste.tri} /> et <Pagination {...liste.pagination} libelle="…" />.
 * Changer l'ordre ramène à la page 1 ; si un filtre réduit la liste, la page affichée reste valide.
 */
export function useListe<T>(elements: T[], { parPage, dateDe, aVenir = false }: Options<T> = {}) {
  const ordreDeDepart: OrdreTri = aVenir ? "ancien" : "recent";
  const [ordre, setOrdre] = useState<OrdreTri>(ordreDeDepart);
  const [page, setPage] = useState(1);
  const triees = dateDe ? trierParDate(elements, dateDe, ordre) : elements;
  const pageAffichee = parPage ? Math.min(page, Math.max(1, Math.ceil(triees.length / parPage))) : 1;
  return {
    /** Toute la liste triée (export, compteurs). */
    triees,
    /** Éléments de la page affichée. */
    visibles: parPage ? triees.slice((pageAffichee - 1) * parPage, pageAffichee * parPage) : triees,
    /** Clé de la liste affichée : change avec l'ordre ou la page (apparition en douceur). */
    cle: `${ordre}-${pageAffichee}`,
    /** Aller à une page (1 après un changement de filtre). */
    allerA: setPage,
    /** Retour à l'état de départ (ordre de départ, page 1) : changement d'onglet. */
    reinitialiser: (ordreVoulu = ordreDeDepart) => { setOrdre(ordreVoulu); setPage(1); },
    tri: { ordre, onChange: (nouvelOrdre: OrdreTri) => { setOrdre(nouvelOrdre); setPage(1); }, libelles: aVenir ? libellesAVenir : undefined },
    pagination: { page: pageAffichee, parPage: parPage ?? Math.max(1, triees.length), total: triees.length, onPage: setPage },
  };
}
