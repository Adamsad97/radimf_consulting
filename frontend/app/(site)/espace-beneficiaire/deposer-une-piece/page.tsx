import type { Metadata } from "next";
import DocumentsDemandes from "@/components/demarches/DocumentsDemandes";
import DepotForm from "@/components/depot/DepotForm";
import Vide from "@/components/ui/Vide";
import { mesDossiers } from "@/lib/mes-dossiers";

export const metadata: Metadata = {
  title: "Déposer une pièce",
};

export default function DeposerUnePiecePage() {
  // Documents encore attendus, dossier par dossier : ils se joignent directement sur leur ligne.
  const attendus = mesDossiers()
    .filter((dossier) => dossier.statut === "en-cours")
    .map((dossier) => ({ dossier, documents: dossier.documents.filter((documentDemande) => documentDemande.etat === "a-envoyer") }))
    .filter(({ documents }) => documents.length > 0);

  return (
    <>
      <h2>Déposer une pièce</h2>

      <h3>Documents demandés par RADIMF</h3>
      {attendus.length > 0 ? (
        attendus.map(({ dossier, documents }) => (
          <DocumentsDemandes key={dossier.id} dossierId={dossier.id} documents={documents} dossierTitre={dossier.titre} />
        ))
      ) : (
        <Vide>Aucun document demandé pour le moment.</Vide>
      )}

      <h3>Autre document</h3>
      <DepotForm />
    </>
  );
}
