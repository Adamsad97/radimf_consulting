import IconeTelechargement from "@/components/icones/IconeTelechargement";
import BoutonApercu from "@/components/ui/BoutonApercu";
import Vide from "@/components/ui/Vide";
import { trierParDate } from "@/lib/dates";
import type { DocumentRadimf } from "@/lib/mes-documents";
import Pictogramme from "@/components/icones/Pictogramme";

/** Documents mis à disposition par RADIMF : à voir dans le site ou à télécharger. */
export default function DocumentsDisponibles({ documents }: { documents: DocumentRadimf[] }) {
  if (documents.length === 0) {
    return <Vide>Aucun document mis à disposition pour le moment.</Vide>;
  }
  return (
    <ul className="files" aria-label="Documents mis à disposition par RADIMF">
      {trierParDate(documents, (document) => document.date).map((document) => (
        <li key={document.id} className="file">
          <span className="file-thumb">
            <Pictogramme nom="document" className="file-thumb-icone" />
          </span>
          <span className="file-infos">
            <span className="file-name">{document.titre}</span>
            <span className="file-meta">
              Dossier {document.dossier} · {document.date} · PDF, {document.taille}
            </span>
          </span>
          <BoutonApercu nom={document.titre} url={document.url} />
          {/* Fichier à télécharger : lien simple (et non <Link>, réservé aux pages). */}
          <a
            href={document.url}
            download
            className="file-action"
            aria-label={`Télécharger ${document.titre}`}
          >
            <IconeTelechargement />
            <span className="file-action-label">Télécharger</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
