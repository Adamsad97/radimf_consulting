"use client";

import { useId, useState } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";

type Props = {
  ouvert: boolean;
  onFermer: () => void;
  onCloturer: (resume: string) => void;
};

/** Confirmation de clôture d'un accompagnement, avec un résumé pour le bénéficiaire. */
export default function FenetreCloture({ ouvert, onFermer, onCloturer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titreId={titreId}>
      <Contenu titreId={titreId} onFermer={onFermer} onCloturer={onCloturer} />
    </Fenetre>
  );
}

function Contenu({ titreId, onFermer, onCloturer }: Omit<Props, "ouvert"> & { titreId: string }) {
  const resumeId = useId();
  const [resume, setResume] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);

  return (
    <>
      <h2 id={titreId}>Clôturer l&apos;accompagnement ?</h2>
      <p>
        Le dossier passera dans « Clôturés » et ne pourra plus être modifié. Le résumé sera
        publié comme dernier compte rendu, visible par le bénéficiaire.
      </p>
      <Champ id={resumeId} label="Résumé de clôture" requis>
        <textarea id={resumeId} placeholder="Ex. : demande déposée, récépissé obtenu…" value={resume}
          onChange={(evenement) => { setResume(evenement.target.value); setErreur(null); }} />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <CaseConfirmation libelle="Je confirme la clôture de ce dossier" coche={confirme} onChange={setConfirme} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="btn btn-danger" disabled={!confirme}
          onClick={() => (resume.trim() ? onCloturer(resume.trim()) : setErreur("Rédigez un court résumé de clôture."))}>
          Clôturer le dossier
        </button>
      </div>
    </>
  );
}
