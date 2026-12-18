"use client";

import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Interrupteur from "@/components/ui/Interrupteur";
import { heureLisible, nouvelId, ouverture, type JourTravail, type Plage } from "@/lib/disponibilites";

type Props = {
  jour: JourTravail;
  onChange: (jour: JourTravail) => void;
  /** « Travaillé / Non travaillé » (agent) ou « Ouvert / Fermé » (agence). */
  libelles?: { actif: string; inactif: string };
  /** Bornes des champs horaires (horaires d'ouverture pour un agent ; aucune pour l'agence). */
  bornes?: { debut: string; fin: string } | null;
};

/** Une journée : active ou non (travaillée / ouverte), et ses plages horaires. */
export default function LigneJour({
  jour,
  onChange,
  libelles = { actif: "Travaillé", inactif: "Non travaillé" },
  bornes = ouverture,
}: Props) {
  function modifierPlage(id: string, changements: Partial<Plage>) {
    onChange({ ...jour, plages: jour.plages.map((plage) => (plage.id === id ? { ...plage, ...changements } : plage)) });
  }

  return (
    <div className="jour-travail">
      <Interrupteur libelle={<strong>{jour.jour}</strong>} actif={jour.actif} etats={libelles}
        onChange={(actif) => onChange({
          ...jour,
          actif,
          // Un jour activé sans plage reçoit une plage par défaut (horaires d'ouverture).
          plages: actif && jour.plages.length === 0 ? [{ id: nouvelId("plage"), debut: bornes?.debut ?? "09:00", fin: bornes?.fin ?? "17:00" }] : jour.plages,
        })} />

      {jour.actif && (
        <ul className="plages">
          {jour.plages.map((plage) => (
            <li key={plage.id} className="plage">
              <label className="plage-champ">
                De
                <input
                  type="time"
                  step={900}
                  min={bornes?.debut}
                  max={bornes?.fin}
                  value={plage.debut}
                  onChange={(evenement) => modifierPlage(plage.id, { debut: evenement.target.value })}
                />
              </label>
              <label className="plage-champ">
                à
                <input
                  type="time"
                  step={900}
                  min={bornes?.debut}
                  max={bornes?.fin}
                  value={plage.fin}
                  onChange={(evenement) => modifierPlage(plage.id, { fin: evenement.target.value })}
                />
              </label>
              <BoutonRetirer
                description={`la plage ${heureLisible(plage.debut)} – ${heureLisible(plage.fin)} du ${jour.jour.toLowerCase()}`}
                onClick={() => onChange({ ...jour, plages: jour.plages.filter((plageDeLaListe) => plageDeLaListe.id !== plage.id) })}
              />
            </li>
          ))}
          <li>
            <button
              type="button"
              className="file-action"
              onClick={() =>
                onChange({
                  ...jour,
                  plages: [...jour.plages, { id: nouvelId("plage"), debut: "14:00", fin: "17:00" }],
                })
              }
            >
              + Ajouter une plage
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
