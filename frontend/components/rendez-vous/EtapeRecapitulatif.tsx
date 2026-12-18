import type { ReactNode } from "react";
import type { Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import LigneInfo from "@/components/ui/LigneInfo";
import { jourLong, type Consultation } from "@/lib/rendez-vous";

type Props = {
  consultation: Consultation;
  jour: Date;
  heure: string;
  coordonnees: Coordonnees;
  /** Lignes ajoutées après le contact (ex. l'agent, côté espace pro). */
  complements?: ReactNode;
  onModifier: () => void;
  onConfirmer: () => void;
};

/** Étape 4 : récapitulatif avant confirmation. */
export default function EtapeRecapitulatif({
  consultation,
  jour,
  heure,
  coordonnees,
  complements,
  onModifier,
  onConfirmer,
}: Props) {
  return (
    <>
      <h2>Récapitulatif</h2>
      <LigneInfo label="Consultation">
        <strong>{consultation.title}</strong>
      </LigneInfo>
      <LigneInfo label="Durée · tarif">
        <strong>
          {consultation.durationLabel} · {consultation.price}
        </strong>
      </LigneInfo>
      <LigneInfo label="Date">
        <strong>{jourLong(jour)}</strong>
      </LigneInfo>
      <LigneInfo label="Heure">
        <strong>{heure}</strong>
      </LigneInfo>
      <LigneInfo label="Nom">
        <strong>
          {coordonnees.prenoms} {coordonnees.nom}
        </strong>
      </LigneInfo>
      <LigneInfo label="Contact">
        <strong>
          {[coordonnees.email, coordonnees.telephone].filter(Boolean).join(" · ")}
        </strong>
      </LigneInfo>
      {complements}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onModifier}>
          Modifier
        </button>
        <button type="button" className="btn" onClick={onConfirmer}>
          Confirmer le rendez-vous
        </button>
      </div>
    </>
  );
}
