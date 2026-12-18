"use client";

import { useVueAdmin } from "@/components/agenda/VueAgenda";
import LigneInfo from "@/components/ui/LigneInfo";
import { libellesStatutAgent, nomAgent, type RdvAgent, type StatutRdvAgent } from "@/lib/agenda";
import { depuisDateIso } from "@/lib/dates";
import { consultationDuRdv, jourLong } from "@/lib/rendez-vous";

export type Action = "deplacer" | "reaffecter" | "annuler";

type Props = {
  rdv: RdvAgent;
  titreId: string;
  passe: boolean;
  onAction: (action: Action) => void;
  onStatut: (statut: StatutRdvAgent) => void;
  onFermer: () => void;
};

/** Fiche d'un rendez-vous et actions possibles selon son état. */
export default function DetailRdvAgent({ rdv, titreId, passe, onAction, onStatut, onFermer }: Props) {
  const vueAdmin = useVueAdmin();
  const consultation = consultationDuRdv(rdv);
  const actif = rdv.statut === "confirme";
  return (
    <>
      <h2 id={titreId} className="fiche-titre">
        {jourLong(depuisDateIso(rdv.date))} à {rdv.heure}
      </h2>
      <LigneInfo label="Consultation">
        <strong>
          {consultation.title} · {consultation.durationLabel}
        </strong>
      </LigneInfo>
      <LigneInfo label="Bénéficiaire">
        <strong>
          {rdv.beneficiaire.nom}
          {!rdv.beneficiaire.aUnCompte && <span className="pill pill-neutre pill-apres">Sans compte</span>}
        </strong>
      </LigneInfo>
      <LigneInfo label="Contact">
        <span>
          {rdv.beneficiaire.telephone} · {rdv.beneficiaire.email}
        </span>
      </LigneInfo>
      {rdv.dossier && (
        <LigneInfo label="Dossier">
          <strong>{rdv.dossier}</strong>
        </LigneInfo>
      )}
      <LigneInfo label="Agent">
        <strong>{nomAgent(rdv.agentId, vueAdmin)}</strong>
      </LigneInfo>
      <LigneInfo label="Statut">
        <span className={rdv.statut === "confirme" || rdv.statut === "effectue" ? "pill" : "pill pill-neutre"}>
          {libellesStatutAgent[rdv.statut]}
        </span>
      </LigneInfo>
      {rdv.motifAnnulation && <LigneInfo label="Motif d'annulation"><span>{rdv.motifAnnulation}</span></LigneInfo>}

      <div className="booking-actions">
        {actif && !passe && (
          <>
            <button type="button" className="btn btn-outline" onClick={() => onAction("deplacer")}>
              Déplacer
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onAction("reaffecter")}>
              Réaffecter
            </button>
            <button type="button" className="btn btn-outline-danger" onClick={() => onAction("annuler")}>
              Annuler
            </button>
          </>
        )}
        {actif && passe && (
          <>
            <button type="button" className="btn" onClick={() => onStatut("effectue")}>
              Marquer effectué
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onStatut("absent")}>
              Marquer absent
            </button>
          </>
        )}
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Fermer
        </button>
      </div>
    </>
  );
}
