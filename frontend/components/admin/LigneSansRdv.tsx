"use client";

import { useId } from "react";
import CalendrierAgent, { type CreneauRetenu } from "@/components/admin/CalendrierAgent";
import { depuisDateIso } from "@/lib/dates";
import { consultations, jourLong, type Periode } from "@/lib/rendez-vous";
import { finirPhrase } from "@/lib/texte";

export type NouveauRdv = {
  beneficiaireId: string;
  nom: string;
  consultationId: string;
  retenu: CreneauRetenu | null;
};

type Props = {
  nom: string;
  /** Rendez-vous en préparation (null : aucun rendez-vous programmé). */
  programme: NouveauRdv | null;
  agendaDestination: string;
  nomDestination: string;
  periode: Periode;
  onProgrammer: () => void;
  onChange: (programme: NouveauRdv | null) => void;
};

/** Bénéficiaire sans rendez-vous à venir : possibilité d'en programmer un avec le nouvel agent. */
export default function LigneSansRdv({ nom, programme, agendaDestination, nomDestination, periode, onProgrammer, onChange }: Props) {
  const typeId = useId();
  const consultation = consultations.find((consultationDeLaListe) => consultationDeLaListe.id === programme?.consultationId) ?? consultations[0];

  return (
    <li className="demande transfert">
      <span className="file-infos">
        <span className="file-name">{nom}</span>
        {!programme ? (
          <span className="file-meta">Aucun rendez-vous à venir.</span>
        ) : programme.retenu ? (
          <span className="transfert-retenu">
            Nouveau rendez-vous avec {nomDestination} : {jourLong(depuisDateIso(programme.retenu.date))} à{" "}
            {programme.retenu.heure}
          </span>
        ) : (
          <span className="piece-motif">{finirPhrase(`Choisissez un créneau libre de ${nomDestination}`)}</span>
        )}
      </span>
      {programme ? (
        <button type="button" className="file-action" onClick={() => onChange(null)}>
          Ne pas programmer
        </button>
      ) : (
        <button type="button" className="file-action" onClick={onProgrammer}>
          Programmer un rendez-vous avec {nomDestination}
        </button>
      )}

      {programme && (
        <div className="calendrier-agent">
          <label htmlFor={typeId} className="recherche-label">Type de consultation</label>
          <select id={typeId} className="transfert-type" value={programme.consultationId}
            onChange={(evenement) => onChange({ ...programme, consultationId: evenement.target.value, retenu: null })}>
            {consultations.map((consultationDeLaListe) => (
              <option key={consultationDeLaListe.id} value={consultationDeLaListe.id}>
                {consultationDeLaListe.title} ({consultationDeLaListe.durationLabel})
              </option>
            ))}
          </select>
          <CalendrierAgent key={programme.consultationId} agendaId={agendaDestination} nomAgent={nomDestination}
            duree={consultation.duration} periode={periode} retenu={programme.retenu}
            onRetenir={(creneau) => onChange({ ...programme, retenu: creneau })} />
        </div>
      )}
    </li>
  );
}
