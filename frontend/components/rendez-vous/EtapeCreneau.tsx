import ChoixCreneau from "@/components/rendez-vous/ChoixCreneau";
import type { Consultation, Periode, SourceCreneaux } from "@/lib/rendez-vous";

type Props = {
  consultation: Consultation;
  periode: Periode;
  jour: Date | null;
  heure: string | null;
  onJour: (jour: Date) => void;
  onHeure: (heure: string) => void;
  onRetour: () => void;
  onContinuer: () => void;
  /** Créneaux d'un agent précis (programmation par un agent) ; par défaut, ceux de l'agence. */
  creneaux?: SourceCreneaux;
};

/** Étape 2 : choix du jour et du créneau. */
export default function EtapeCreneau({
  consultation,
  periode,
  jour,
  heure,
  onJour,
  onHeure,
  onRetour,
  onContinuer,
  creneaux,
}: Props) {
  return (
    <>
      <h2>Jour et créneau</h2>
      <p className="hint">
        {consultation.title} · {consultation.durationLabel}
      </p>

      <ChoixCreneau
        duree={consultation.duration}
        periode={periode}
        jour={jour}
        heure={heure}
        onJour={onJour}
        onHeure={onHeure}
        creneaux={creneaux}
      />

      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onRetour}>
          Retour
        </button>
        <button type="button" className="btn" disabled={!heure} onClick={onContinuer}>
          Continuer
        </button>
      </div>
    </>
  );
}
