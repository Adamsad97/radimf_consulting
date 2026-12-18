import DocumentDemande from "@/components/demarches/DocumentDemande";
import Vide from "@/components/ui/Vide";
import type { Dossier } from "@/lib/mes-dossiers";

type Props = {
  dossierId: string;
  documents: Dossier["documents"];
  /** Rappelle le dossier sur chaque ligne (liste qui regroupe plusieurs dossiers). */
  dossierTitre?: string;
};

/** Documents demandés par RADIMF pour un dossier ; ceux à envoyer se joignent directement. */
export default function DocumentsDemandes({ dossierId, documents, dossierTitre }: Props) {
  if (documents.length === 0) return <Vide>Aucun document demandé.</Vide>;
  return (
    <ul className="demandes demandes-groupees">
      {documents.map((document) => (
        <DocumentDemande key={document.nom} dossierId={dossierId} document={document} dossierTitre={dossierTitre} />
      ))}
    </ul>
  );
}
