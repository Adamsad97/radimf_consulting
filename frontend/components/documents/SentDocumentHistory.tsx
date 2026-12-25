"use client";

import Pictogramme from "@/components/icones/Pictogramme";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { formatDateTime } from "@/lib/format-date-time";
import type { MyDocuments } from "@/lib/my-case-files";

const statusLabels = {
  received: { text: "Reçu par RADIMF", className: "pill pill-neutre" },
  verified: { text: "Vérifié", className: "pill" },
  refused: { text: "Refusé", className: "pill pill-a-faire" },
};

/** Trace des documents envoyés : un document envoyé ne peut plus être ouvert ni téléchargé par le bénéficiaire. */
export default function SentDocumentHistory({ documents }: { documents: MyDocuments["sentDocuments"] }) {
  const list = useListe(documents, { parPage: 5, dateDe: ({ sentAt }) => sentAt });
  if (documents.length === 0) return <Vide>Aucun document transmis.</Vide>;
  return (
    <>
      <BoutonTri {...list.tri} />
      <ul key={list.cle} className="files liste-paginee" aria-label="Historique de mes envois">
        {list.visibles.map(({ id, name, requestedDocumentName, status, sentAt, caseFileReference }) => (
          <li key={id} className="file">
            <span className="file-thumb">
              <Pictogramme nom={status === "refused" ? "alerte" : "coche"} className="file-thumb-icone" />
            </span>
            <span className="file-infos">
              <span className="file-name">{requestedDocumentName ?? name}</span>
              <span className="file-meta">
                Envoyé le {formatDateTime(sentAt)} · dossier {caseFileReference}
              </span>
            </span>
            <span className={statusLabels[status].className}>{statusLabels[status].text}</span>
          </li>
        ))}
      </ul>
      <Pagination {...list.pagination} libelle="envois" />
    </>
  );
}
