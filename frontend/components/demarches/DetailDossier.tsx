import Link from "next/link";
import ComptesRendus from "@/components/demarches/ComptesRendus";
import DocumentsComplementaires from "@/components/demarches/DocumentsComplementaires";
import DocumentsDemandes from "@/components/demarches/DocumentsDemandes";
import FriseEtapes from "@/components/demarches/FriseEtapes";
import ObservationsDossier from "@/components/demarches/ObservationsDossier";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import type { Dossier } from "@/lib/mes-dossiers";

/** Détail d'un dossier : étapes, documents demandés, observations, comptes rendus. */
export default function DetailDossier({ dossier }: { dossier: Dossier }) {
  const enCours = dossier.statut === "en-cours";
  return (
    <>
      <Link href="/espace-beneficiaire/mes-demarches" className="retour">
        ← Mes démarches
      </Link>
      <h2>{dossier.titre}</h2>
      {enCours && dossier.changementReferent && (
        <Message type="info">
          Depuis le {dossier.changementReferent.date}, votre dossier est suivi par <strong>{dossier.referent}</strong>{" "}
          (auparavant {dossier.changementReferent.precedent}). Rien ne change pour vous : votre dossier, vos
          documents et vos rendez-vous sont conservés.
        </Message>
      )}
      <LigneInfo label="Dossier">
        <strong>{dossier.reference}</strong>
      </LigneInfo>
      <LigneInfo label="Votre agent">
        <strong>{dossier.referent}</strong>
      </LigneInfo>
      <LigneInfo label="Statut">
        <span className={enCours ? "pill" : "pill pill-neutre"}>
          {enCours ? "En cours" : "Clôturé"}
        </span>
      </LigneInfo>

      <h3 className="section-titre">Étapes de l&apos;accompagnement</h3>
      <FriseEtapes etapes={dossier.etapes} />

      <h3 className="section-titre">Documents demandés</h3>
      <DocumentsDemandes dossierId={dossier.id} documents={dossier.documents} />

      {enCours && (
        <>
          <h3 className="section-titre">Documents complémentaires (facultatif)</h3>
          <DocumentsComplementaires dossierId={dossier.id} envoyes={dossier.complementaires ?? []} />
        </>
      )}

      <h3 className="section-titre">Observations de votre agent</h3>
      <ObservationsDossier observations={dossier.observations} />

      <h3 className="section-titre">Comptes rendus</h3>
      <ComptesRendus comptesRendus={dossier.comptesRendus} />
    </>
  );
}
