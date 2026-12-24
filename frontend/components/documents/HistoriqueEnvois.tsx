"use client";

import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import Vide from "@/components/ui/Vide";
import { libellesEtatEnvoi, type Envoi } from "@/lib/mes-documents";
import { useListe } from "@/components/ui/useListe";
import Pictogramme from "@/components/icones/Pictogramme";

/**
 * Trace des documents envoyés : nom, date, heure et confirmation de réception.
 * Un document envoyé ne peut plus être ouvert ni téléchargé par le bénéficiaire.
 */
export default function HistoriqueEnvois({ envois }: { envois: Envoi[] }) {
  const liste = useListe(envois, { parPage: 5, dateDe: (envoi) => envoi.dateHeure });
  if (envois.length === 0) return <Vide>Aucun document transmis.</Vide>;
  return (
    <>
    <BoutonTri {...liste.tri} />
    <ul key={liste.cle} className="files liste-paginee" aria-label="Historique de mes envois">
      {liste.visibles.map((envoi) => (
        <li key={envoi.id} className="file">
          <span className="file-thumb">
            <Pictogramme nom="coche" className="file-thumb-icone" />
          </span>
          <span className="file-infos">
            <span className="file-name">{envoi.nom}</span>
            <span className="file-meta">
              Envoyé le {envoi.dateHeure} · dossier {envoi.dossier}
            </span>
          </span>
          <span className={envoi.etat === "verifie" ? "pill" : "pill pill-neutre"}>
            {libellesEtatEnvoi[envoi.etat]}
          </span>
        </li>
      ))}
    </ul>
    <Pagination {...liste.pagination} libelle="envois" />
    </>
  );
}
