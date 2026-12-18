"use client";

import { useId, useState } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import { useMotifsRefus } from "@/lib/motifs-refus";

const AUTRE = "__autre__";

type Props = {
  onAnnuler: () => void;
  onRefuser: (motif: string) => void;
};

/** Refus d'une pièce : motif choisi dans la liste de l'administrateur, ou « Autre motif… » écrit par l'agent, puis case de confirmation. */
export default function FormRefusPiece({ onAnnuler, onRefuser }: Props) {
  const ids = { liste: useId(), autre: useId() };
  const motifs = useMotifsRefus();
  const [choix, setChoix] = useState("");
  const [autre, setAutre] = useState("");
  const [confirme, setConfirme] = useState(false);
  const motif = choix === AUTRE ? autre.trim() : choix;

  return (
    <div className="piece-refus">
      <label htmlFor={ids.liste} className="texte-masque">Motif du refus</label>
      <select id={ids.liste} value={choix} onChange={(evenement) => setChoix(evenement.target.value)}>
        <option value="">Choisir le motif du refus…</option>
        {motifs.map((motifDeLaListe) => (
          <option key={motifDeLaListe} value={motifDeLaListe}>
            {motifDeLaListe}
          </option>
        ))}
        <option value={AUTRE}>Autre motif…</option>
      </select>
      {choix === AUTRE && (
        <>
          <label htmlFor={ids.autre} className="texte-masque">Autre motif</label>
          <input id={ids.autre} placeholder="Précisez le motif (transmis au bénéficiaire)" value={autre} autoFocus
            onChange={(evenement) => setAutre(evenement.target.value)} />
        </>
      )}
      <CaseConfirmation libelle="Je confirme le refus de cette pièce : le bénéficiaire sera prévenu par e-mail, avec le motif"
        coche={confirme} onChange={setConfirme} />
      <button type="button" className="file-action" onClick={onAnnuler}>
        Annuler
      </button>
      <button type="button" className="file-action file-action-danger" disabled={!motif || !confirme} onClick={() => onRefuser(motif)}>
        Confirmer le refus
      </button>
    </div>
  );
}
