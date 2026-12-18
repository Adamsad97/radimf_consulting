"use client";

import { useId, useState, type ReactNode } from "react";
import Champ from "@/components/ui/Champ";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Message from "@/components/ui/Message";

type Props = {
  titreId: string;
  /** Rappel du rendez-vous concerné. */
  resume: ReactNode;
  /** Motifs proposés (agent, administrateur) : le motif devient obligatoire. Sans liste : texte libre facultatif. */
  motifs?: string[];
  onGarder: () => void;
  onConfirmer: (motif: string) => void;
};

/** Confirmation d'annulation d'un rendez-vous, avec son motif. */
export default function FormAnnulation({ titreId, resume, motifs, onGarder, onConfirmer }: Props) {
  const motifId = useId();
  const [choix, setChoix] = useState({ motif: "", precision: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);

  function confirmer() {
    const motif = motifs ? motifRetenu(choix.motif, choix.precision) : choix.precision.trim();
    if (motifs && !motif) return setErreur(choix.motif ? "Précisez le motif de l’annulation." : "Choisissez le motif de l’annulation.");
    onConfirmer(motif);
  }

  return (
    <>
      <h2 id={titreId}>Annuler le rendez-vous ?</h2>
      <p>{resume}</p>
      {motifs ? (
        <ChoixMotif options={enOptions(motifs)} motif={choix.motif} precision={choix.precision} exemple="Ex. : démarche faite en préfecture"
          onChange={(changements) => { setChoix({ ...choix, ...changements }); setErreur(null); }} />
      ) : (
        <Champ id={motifId} label="Motif (facultatif)">
          <textarea id={motifId} placeholder="Indiquez si vous le souhaitez la raison de l’annulation" value={choix.precision}
            onChange={(evenement) => setChoix({ ...choix, precision: evenement.target.value })} />
        </Champ>
      )}
      {erreur && <Message type="erreur">{erreur}</Message>}
      <CaseConfirmation libelle="Je confirme l'annulation de ce rendez-vous" coche={confirme} onChange={setConfirme} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onGarder}>
          Garder le rendez-vous
        </button>
        <button type="button" className="btn btn-danger" disabled={!confirme} onClick={confirmer}>
          Confirmer l&apos;annulation
        </button>
      </div>
    </>
  );
}
