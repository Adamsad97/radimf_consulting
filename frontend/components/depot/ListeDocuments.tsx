import Image from "next/image";
import IconeOeil from "@/components/icones/IconeOeil";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import { formatTaille, type DocumentLocal } from "@/lib/fichiers";
import Pictogramme from "@/components/icones/Pictogramme";

type Props = {
  documents: DocumentLocal[];
  onVoir: (document: DocumentLocal) => void;
  onRetirer: (document: DocumentLocal) => void;
};

/** Liste des documents à envoyer, avec miniature, taille, « Voir » et « Retirer ». */
export default function ListeDocuments({ documents, onVoir, onRetirer }: Props) {
  return (
    <ul className="files" aria-label="Documents à envoyer">
      {documents.map((document) => (
        <li key={document.cle} className="file">
          <span className="file-thumb">
            {document.estImage ? (
              <Image src={document.url} alt="" fill sizes="48px" className="file-thumb-image" />
            ) : (
              <Pictogramme nom="document" className="file-thumb-icone" />
            )}
          </span>
          <span className="file-name">{document.fichier.name}</span>
          <span className="file-size">{formatTaille(document.fichier.size)}</span>
          <button
            type="button"
            className="file-action"
            aria-label={`Voir ${document.fichier.name}`}
            onClick={() => onVoir(document)}
          >
            <IconeOeil />
            <span className="file-action-label">Voir</span>
          </button>
          <BoutonRetirer description={`le fichier « ${document.fichier.name} »`} onClick={() => onRetirer(document)} />
        </li>
      ))}
    </ul>
  );
}
