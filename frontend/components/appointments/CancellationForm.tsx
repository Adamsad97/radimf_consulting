"use client";

import { useId, useState, type ReactNode } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import Champ from "@/components/ui/Champ";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Message from "@/components/ui/Message";

type Props = {
  titleId: string;
  /** Rappel du rendez-vous concerné. */
  summary: ReactNode;
  /** Motifs proposés au personnel : le motif devient obligatoire. Sans liste : texte libre facultatif. */
  reasons?: string[];
  /** Refus de l'API. */
  error?: string | null;
  isSaving?: boolean;
  onKeep: () => void;
  onConfirm: (reason: string) => void;
};

/** Confirmation d'annulation d'un rendez-vous, avec son motif. */
export default function CancellationForm({ titleId, summary, reasons, error = null, isSaving = false, onKeep, onConfirm }: Props) {
  const reasonFieldId = useId();
  const [choice, setChoice] = useState({ motif: "", precision: "" });
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const displayedError = reasonError ?? error;

  function confirm() {
    const reason = reasons ? motifRetenu(choice.motif, choice.precision) : choice.precision.trim();
    if (reasons && !reason) return setReasonError(choice.motif ? "Précisez le motif de l’annulation." : "Choisissez le motif de l’annulation.");
    onConfirm(reason);
  }

  return (
    <>
      <h2 id={titleId}>Annuler le rendez-vous ?</h2>
      <p>{summary}</p>
      {reasons ? (
        <ChoixMotif options={enOptions(reasons)} motif={choice.motif} precision={choice.precision} exemple="Ex. : démarche faite en préfecture"
          onChange={(changes) => { setChoice({ ...choice, ...changes }); setReasonError(null); }} />
      ) : (
        <Champ id={reasonFieldId} label="Motif (facultatif)">
          <textarea id={reasonFieldId} placeholder="Indiquez si vous le souhaitez la raison de l’annulation" value={choice.precision}
            onChange={(event) => setChoice({ ...choice, precision: event.target.value })} />
        </Champ>
      )}
      {displayedError && <Message type="erreur">{displayedError}</Message>}
      <CaseConfirmation libelle="Je confirme l'annulation de ce rendez-vous" coche={isConfirmed} onChange={setIsConfirmed} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onKeep}>
          Garder le rendez-vous
        </button>
        <button type="button" className="btn btn-danger" disabled={!isConfirmed || isSaving} onClick={confirm}>
          Confirmer l&apos;annulation
        </button>
      </div>
    </>
  );
}
