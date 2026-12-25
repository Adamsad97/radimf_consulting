import DocumentButton from "@/components/documents/DocumentButton";
import Section from "@/components/ui/Section";
import { getDocumentUrl, type CaseFile } from "@/lib/case-files";
import { formatDate } from "@/lib/format-date-time";

/** Documents envoyés par le bénéficiaire de lui-même ; rien ne s'affiche s'il n'en a envoyé aucun. */
export default function AdditionalDocumentSection({ caseFile: { id, additionalDocuments } }: { caseFile: CaseFile }) {
  if (additionalDocuments.length === 0) return null;
  return (
    <Section titre="Documents complémentaires" aide="Envoyés par le bénéficiaire sans avoir été demandés.">
      <ul className="demandes">
        {additionalDocuments.map((document) => (
          <li key={document.id} className="demande">
            <span className="file-infos">
              <span className="file-name">{document.name}</span>
              <span className="file-meta">Envoyé le {formatDate(document.receivedAt)}</span>
            </span>
            {document.isFileAvailable
              ? <DocumentButton name={document.name} url={getDocumentUrl(id, document.id)} mediaType={document.mediaType} />
              : <span className="pill pill-neutre">Fichier supprimé</span>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
