"use client";

import Link from "next/link";
import IconeTableau from "@/components/icones/IconeTableau";
import BlocTableau from "@/components/ui/BlocTableau";
import Pagination from "@/components/ui/Pagination";
import type { Alerte } from "@/lib/tableau-de-bord";
import { useListe } from "@/components/ui/useListe";

const niveaux = {
  urgent: { libelle: "Urgent", icone: "alerte" },
  attention: { libelle: "À surveiller", icone: "horloge" },
} as const;

const PAR_PAGE = 4;

/** Points d'attention, 4 par page (les urgents d'abord) : niveau, constat et bouton pour agir. */
export default function PointsAttention({ alertes }: { alertes: Alerte[] }) {
  const liste = useListe(alertes, { parPage: PAR_PAGE });
  return (
    <BlocTableau titre="Points d'attention" ton="sable" compteur={alertes.length}>
      {alertes.length === 0 ? (
        <p className="alertes-ok">
          <span className="alerte-icone">
            <IconeTableau nom="coche" className="alerte-icone-trace" />
          </span>
          Tout est en ordre : aucun point d&apos;attention.
        </p>
      ) : (
        <ul key={liste.cle} className="alertes liste-paginee">
          {liste.visibles.map((alerte) => (
            <li key={alerte.id} className={`alerte alerte-${alerte.niveau}`}>
              <span className="alerte-icone">
                <IconeTableau nom={niveaux[alerte.niveau].icone} className="alerte-icone-trace" />
              </span>
              <span className="alerte-texte">
                <span className="alerte-niveau">{niveaux[alerte.niveau].libelle}</span>
                <span className="alerte-titre">{alerte.titre}</span>
                <span className="alerte-detail">{alerte.detail}</span>
              </span>
              <Link href={alerte.lien.href} className="alerte-action">
                {alerte.lien.libelle}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination compacte {...liste.pagination} libelle="points d'attention" />
    </BlocTableau>
  );
}
