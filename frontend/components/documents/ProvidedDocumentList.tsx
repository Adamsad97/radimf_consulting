import DocumentButton from "@/components/documents/DocumentButton";
import IconeTelechargement from "@/components/icones/IconeTelechargement";
import Pictogramme from "@/components/icones/Pictogramme";
import Vide from "@/components/ui/Vide";
import { formatFileSize, isPreviewable } from "@/lib/accepted-documents";
import { formatDate } from "@/lib/format-date-time";
import type { MyDocuments } from "@/lib/my-case-files";

/** Documents remis par RADIMF, du plus récent au plus ancien : à voir dans le site ou à télécharger. */
export default function ProvidedDocumentList({ documents }: { documents: MyDocuments["providedDocuments"] }) {
  if (documents.length === 0) return <Vide>Aucun document mis à disposition pour le moment.</Vide>;
  return (
    <ul className="files" aria-label="Documents mis à disposition par RADIMF">
      {documents.map(({ id, name, mediaType, sizeInBytes, providedAt, caseFileReference }) => {
        const url = `/espace-beneficiaire/documents/${id}`;
        return (
          <li key={id} className="file">
            <span className="file-thumb">
              <Pictogramme nom="document" className="file-thumb-icone" />
            </span>
            <span className="file-infos">
              <span className="file-name">{name}</span>
              <span className="file-meta">
                Dossier {caseFileReference} · {formatDate(providedAt)} · {formatFileSize(sizeInBytes)}
              </span>
            </span>
            {isPreviewable(mediaType) && <DocumentButton name={name} url={url} mediaType={mediaType} />}
            {/* Fichier à télécharger : lien simple (et non <Link>, réservé aux pages). */}
            <a href={url} download className="file-action" aria-label={`Télécharger ${name}`}>
              <IconeTelechargement />
              <span className="file-action-label">Télécharger</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
