import { libellesStatutAgent, type RdvAgent } from "@/lib/agenda";
import { libelleDureeCourte } from "@/lib/prestations";

import { consultationDuRdv } from "@/lib/rendez-vous";
/** Rendez-vous dans la grille de la semaine (ouvre la fiche au clic). */
export default function CarteRdvAgenda({ rdv, onOuvrir }: { rdv: RdvAgent; onOuvrir: () => void }) {
  const consultation = consultationDuRdv(rdv);
  return (
    <li>
      <button type="button" className={`agenda-rdv agenda-rdv-${rdv.statut}`} onClick={onOuvrir}
        title={`${rdv.heure} · ${rdv.beneficiaire.nom} · ${consultation.title} (${consultation.durationLabel}) · ${libellesStatutAgent[rdv.statut]}`}>
        <span className="agenda-rdv-ligne">
          <span className="agenda-rdv-heure">{rdv.heure}</span>
          <span className="agenda-rdv-duree">{libelleDureeCourte(consultation.duration)}</span>
        </span>
        <span className="agenda-rdv-nom">{rdv.beneficiaire.nom}</span>
        <span className="agenda-rdv-meta">{consultation.title}</span>
        {rdv.statut !== "confirme" && <span className="agenda-rdv-statut">{libellesStatutAgent[rdv.statut]}</span>}
      </button>
    </li>
  );
}
