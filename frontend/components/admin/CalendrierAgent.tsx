"use client";

import { useState } from "react";
import ChoixCreneau from "@/components/rendez-vous/ChoixCreneau";
import { creneauxDeLAgent } from "@/lib/creneaux-agent";
import { depuisDateIso, versDateIso } from "@/lib/dates";
import type { Periode } from "@/lib/rendez-vous";

export type CreneauRetenu = { date: string; heure: string };

type Props = {
  agendaId: string;
  nomAgent: string;
  duree: number;
  periode: Periode;
  /** Créneau déjà retenu (présélectionné dans le calendrier). */
  retenu: CreneauRetenu | null;
  /** Un clic sur un créneau libre le retient aussitôt (utile au téléphone avec le bénéficiaire). */
  onRetenir: (creneau: CreneauRetenu) => void;
};

/** Calendrier des créneaux libres d'un agent précis. */
export default function CalendrierAgent({ agendaId, nomAgent, duree, periode, retenu, onRetenir }: Props) {
  const [jour, setJour] = useState<Date | null>(() => (retenu ? depuisDateIso(retenu.date) : null));
  const heure = jour && retenu?.date === versDateIso(jour) ? retenu.heure : null;

  return (
    <div className="calendrier-agent">
      <p className="hint">Créneaux libres de {nomAgent} (les créneaux barrés sont déjà pris) :</p>
      <ChoixCreneau
        duree={duree}
        periode={periode}
        jour={jour}
        heure={heure}
        onJour={setJour}
        onHeure={(heureChoisie) => jour && onRetenir({ date: versDateIso(jour), heure: heureChoisie })}
        creneaux={(date) => creneauxDeLAgent(agendaId, date, duree)}
      />
    </div>
  );
}
