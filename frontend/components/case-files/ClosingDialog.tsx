"use client";

import { useId, useState } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  /** Clôture le dossier avec ce résumé ; renvoie l'erreur à afficher, ou null. */
  onConfirm: (summary: string) => Promise<string | null>;
};

/** Confirmation de clôture d'un accompagnement, avec un résumé pour le bénéficiaire. */
export default function ClosingDialog({ isOpen, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={isOpen} onFermer={props.onClose} titreId={titleId}>
      <DialogContent {...props} titleId={titleId} />
    </Fenetre>
  );
}

function DialogContent({ titleId, onClose, onConfirm }: Omit<Props, "isOpen"> & { titleId: string }) {
  const summaryId = useId();
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function close() {
    if (!summary.trim()) return setError("Rédigez un court résumé de clôture.");
    setIsSaving(true);
    setError(await onConfirm(summary.trim()));
    setIsSaving(false);
  }

  return (
    <>
      <h2 id={titleId}>Clôturer l&apos;accompagnement ?</h2>
      <p>
        Le dossier passera dans « Clôturés » et ne pourra plus être modifié. Le résumé sera
        publié comme dernier compte rendu, visible par le bénéficiaire.
      </p>
      <Champ id={summaryId} label="Résumé de clôture" requis>
        <textarea id={summaryId} placeholder="Ex. : demande déposée, récépissé obtenu…" value={summary}
          onChange={(event) => { setSummary(event.target.value); setError(null); }} />
      </Champ>
      {error && <Message type="erreur">{error}</Message>}
      <CaseConfirmation libelle="Je confirme la clôture de ce dossier" coche={isConfirmed} onChange={setIsConfirmed} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="button" className="btn btn-danger" disabled={!isConfirmed || isSaving} onClick={close}>
          Clôturer le dossier
        </button>
      </div>
    </>
  );
}
