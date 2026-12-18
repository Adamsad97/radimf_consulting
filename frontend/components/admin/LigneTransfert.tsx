"use client";

import { useState } from "react";
import CalendrierAgent, { type CreneauRetenu } from "@/components/admin/CalendrierAgent";
import { type RdvAgent } from "@/lib/agenda";
import { depuisDateIso } from "@/lib/dates";
import { finirPhrase } from "@/lib/texte";
import { consultationDuRdv, jourLong, type Periode } from "@/lib/rendez-vous";

export type Transfert = {
  rdv: RdvAgent;
  /** Le même créneau est-il libre chez le nouvel agent ? */
  libre: boolean;
  /** Créneau retenu chez le nouvel agent (le même s'il est libre, sinon à choisir). */
  retenu: CreneauRetenu | null;
};

type Props = {
  transfert: Transfert;
  agendaDestination: string;
  nomDestination: string;
  periode: Periode;
  /** Calendrier ouvert d'emblée (créneau occupé, ou un seul bénéficiaire). */
  ouvert: boolean;
  onChange: (transfert: Transfert) => void;
};

/** Un rendez-vous à venir : créneau actuel, créneaux libres du nouvel agent, créneau retenu. */
export default function LigneTransfert({ transfert, agendaDestination, nomDestination, periode, ouvert, onChange }: Props) {
  const { rdv, libre, retenu } = transfert;
  const consultation = consultationDuRdv(rdv);
  const [calendrier, setCalendrier] = useState(ouvert);

  return (
    <li className="demande transfert">
      <span className="file-infos">
        <span className="file-name">{rdv.beneficiaire.nom}</span>
        <span className="file-meta">
          {consultation.title} ({consultation.durationLabel}) · rendez-vous actuel : {jourLong(depuisDateIso(rdv.date))} à{" "}
          {rdv.heure}
        </span>
        {!libre && <span className="piece-motif">{finirPhrase(`Ce créneau est déjà pris chez ${nomDestination}`)}</span>}
        {retenu ? (
          <span className="transfert-retenu">
            Créneau retenu avec {nomDestination} : {jourLong(depuisDateIso(retenu.date))} à {retenu.heure}
          </span>
        ) : (
          <span className="piece-motif">{finirPhrase(`Choisissez un créneau libre de ${nomDestination}`)}</span>
        )}
      </span>
      <button type="button" className="file-action" onClick={() => setCalendrier(!calendrier)} aria-expanded={calendrier}>
        {calendrier ? "Masquer les créneaux" : `Voir les créneaux de ${nomDestination}`}
      </button>

      {calendrier && (
        <CalendrierAgent agendaId={agendaDestination} nomAgent={nomDestination} duree={consultation.duration}
          periode={periode} retenu={retenu} onRetenir={(creneau) => onChange({ ...transfert, retenu: creneau })} />
      )}
    </li>
  );
}
