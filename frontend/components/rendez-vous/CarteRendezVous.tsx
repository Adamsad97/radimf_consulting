import { jourDe, libellesStatut, type RendezVousBeneficiaire } from "@/lib/mes-rendez-vous";
import { consultationDuRdv, jourLong } from "@/lib/rendez-vous";

const classesStatut: Record<RendezVousBeneficiaire["statut"], string> = {
  confirme: "pill",
  effectue: "pill pill-neutre",
  annule: "pill pill-neutre",
};

type Props = {
  rdv: RendezVousBeneficiaire;
  /** Confirmé mais déjà passé (en attendant que l'agent indique « Effectué ») : affiché « Passé ». */
  passe?: boolean;
  /** Sans ces actions, la carte est en lecture seule (historique). */
  onModifier?: () => void;
  onAnnuler?: () => void;
};

/** Carte d'un rendez-vous : date, consultation, statut et actions. */
export default function CarteRendezVous({ rdv, passe, onModifier, onAnnuler }: Props) {
  const consultation = consultationDuRdv(rdv);
  return (
    <li className="rdv">
      <div className="rdv-infos">
        <p className="rdv-date">
          {jourLong(jourDe(rdv))} à {rdv.heure}
        </p>
        <p className="rdv-meta">
          {consultation.title} · {consultation.durationLabel}
        </p>
        <span className={passe ? "pill pill-neutre" : classesStatut[rdv.statut]}>{passe ? "Passé" : libellesStatut[rdv.statut]}</span>
      </div>
      {onModifier && onAnnuler && (
        <div className="rdv-actions">
          <button type="button" className="btn btn-outline" onClick={onModifier}>
            Modifier
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={onAnnuler}>
            Annuler
          </button>
        </div>
      )}
    </li>
  );
}
