"use client";

import { useId, useState } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import { AUTRE, motifRetenu } from "@/components/ui/ChoixMotif";

type Props = {
  /** Motifs réglés par l'administrateur. */
  reasons: string[];
  isSaving: boolean;
  onCancel: () => void;
  onRefuse: (reason: string) => void;
};

/** Refus d'une pièce : motif choisi dans la liste de l'administrateur, ou « Autre motif… » écrit par l'agent, puis case de confirmation. */
export default function RefusalForm({ reasons, isSaving, onCancel, onRefuse }: Props) {
  const reasonId = useId();
  const otherReasonId = useId();
  const [choice, setChoice] = useState("");
  const [otherReason, setOtherReason] = useState("");
  const [isConfirmed, setIsConfirmed] = useState(false);
  const reason = motifRetenu(choice, otherReason);

  return (
    <div className="document-form">
      <label htmlFor={reasonId} className="texte-masque">Motif du refus</label>
      <select id={reasonId} value={choice} onChange={(event) => setChoice(event.target.value)}>
        <option value="">Choisir le motif du refus…</option>
        {reasons.map((possibleReason) => <option key={possibleReason} value={possibleReason}>{possibleReason}</option>)}
        <option value={AUTRE}>Autre motif…</option>
      </select>
      {choice === AUTRE && (
        <>
          <label htmlFor={otherReasonId} className="texte-masque">Autre motif</label>
          <input id={otherReasonId} placeholder="Précisez le motif (transmis au bénéficiaire)" maxLength={200} value={otherReason} autoFocus
            onChange={(event) => setOtherReason(event.target.value)} />
        </>
      )}
      <CaseConfirmation libelle="Je confirme le refus de cette pièce : le bénéficiaire sera prévenu par e-mail, avec le motif"
        coche={isConfirmed} onChange={setIsConfirmed} />
      <button type="button" className="file-action" onClick={onCancel}>
        Annuler
      </button>
      <button type="button" className="file-action file-action-danger" disabled={!reason || !isConfirmed || isSaving} onClick={() => onRefuse(reason)}>
        Confirmer le refus
      </button>
    </div>
  );
}
