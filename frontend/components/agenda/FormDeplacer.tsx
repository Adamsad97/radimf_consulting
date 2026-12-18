"use client";

import { useState } from "react";
import ChoixCreneau from "@/components/rendez-vous/ChoixCreneau";
import Message from "@/components/ui/Message";
import { creneauxDeLAgent } from "@/lib/creneaux-agent";
import type { Periode } from "@/lib/rendez-vous";

type Props = {
  titreId: string;
  duree: number;
  periode: Periode;
  /** Agent du rendez-vous : seuls ses créneaux libres sont proposés. */
  agentId: string;
  /** Rendez-vous déplacé : son créneau actuel ne compte pas comme occupé. */
  rdvId: string;
  onRetour: () => void;
  onValider: (jour: Date, heure: string) => void;
};

/** Choix d'un nouveau créneau pour déplacer un rendez-vous. */
export default function FormDeplacer({ titreId, duree, periode, agentId, rdvId, onRetour, onValider }: Props) {
  const [jour, setJour] = useState<Date | null>(null);
  const [heure, setHeure] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  return (
    <>
      <h2 id={titreId}>Déplacer le rendez-vous</h2>
      <ChoixCreneau
        duree={duree}
        periode={periode}
        creneaux={(date) => creneauxDeLAgent(agentId, date, duree, rdvId)}
        jour={jour}
        heure={heure}
        onJour={(choix) => {
          setJour(choix);
          setHeure(null);
          setErreur(null);
        }}
        onHeure={(choix) => {
          setHeure(choix);
          setErreur(null);
        }}
      />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onRetour}>
          Retour
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => (jour && heure ? onValider(jour, heure) : setErreur("Choisissez un jour puis un créneau."))}
        >
          Valider le nouveau créneau
        </button>
      </div>
    </>
  );
}
