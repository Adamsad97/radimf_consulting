"use client";

import { useId, useState, type FormEvent } from "react";
import { findOpenCaseFiles, startConversation } from "@/app/actions/conversations";
import BeneficiarySearch from "@/components/beneficiaries/BeneficiarySearch";
import CaseFileSelect from "@/components/messaging/CaseFileSelect";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { Beneficiary } from "@/lib/beneficiaries";
import { MAXIMUM_MESSAGE_LENGTH, type CaseFileChoice } from "@/lib/conversations";
import { getFullName } from "@/lib/person";

type Props = {
  isOpen: boolean;
  /** Démarches en cours du bénéficiaire connecté ; absent pour un agent, qui choisit d'abord le destinataire. */
  myCaseFiles?: CaseFileChoice[];
  onClose: () => void;
  onStarted: (conversationId: string) => void;
};

/** Fenêtre « Nouvelle conversation » : (destinataire,) démarche, sujet et premier message. */
export default function NewConversationDialog({ isOpen, myCaseFiles, onClose, onStarted }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={isOpen} onFermer={onClose} titreId={titleId} className={myCaseFiles ? "modal" : "modal modal-large"}>
      <NewConversationForm titleId={titleId} myCaseFiles={myCaseFiles} onClose={onClose} onStarted={onStarted} />
    </Fenetre>
  );
}

/** Formulaire remonté à chaque ouverture : il repart vide. */
function NewConversationForm({ titleId, myCaseFiles, onClose, onStarted }: Omit<Props, "isOpen"> & { titleId: string }) {
  const subjectId = useId();
  const textId = useId();
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [foundCaseFiles, setFoundCaseFiles] = useState<{ beneficiaryId: string; caseFiles: CaseFileChoice[] } | null>(null);
  const [caseFileId, setCaseFileId] = useState("");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const isStaff = !myCaseFiles;
  // Une autre personne a pu être choisie pendant la lecture de ses dossiers.
  const caseFiles = myCaseFiles ?? (foundCaseFiles?.beneficiaryId === beneficiary?.id ? foundCaseFiles?.caseFiles : undefined) ?? [];

  async function chooseBeneficiary(newBeneficiary: Beneficiary) {
    setBeneficiary(newBeneficiary);
    setCaseFileId("");
    setError(null);
    setFoundCaseFiles({ beneficiaryId: newBeneficiary.id, caseFiles: await findOpenCaseFiles(newBeneficiary.id) });
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isStaff && !beneficiary) return setError("Choisissez le bénéficiaire destinataire.");
    if (beneficiary && !beneficiary.hasAccount) return setError(`${getFullName(beneficiary)} n'a pas de compte en ligne et ne pourrait pas lire votre message.`);
    if (!subject.trim() || !text.trim()) return setError("Indiquez un sujet et votre message.");
    setIsSending(true);
    const result = await startConversation({
      beneficiaryId: beneficiary?.id, caseFileId: caseFileId || undefined, subject: subject.trim(), text: text.trim(),
    });
    setIsSending(false);
    if (result.error === null) onStarted(result.data.id);
    else setError(result.error);
  }

  return (
    <form onSubmit={start} noValidate>
      <h2 id={titleId}>Nouvelle conversation</h2>
      {isStaff && <BeneficiarySearch selection={{ chosenBeneficiary: beneficiary, onChoose: chooseBeneficiary }} />}
      {caseFiles.length > 0 && <CaseFileSelect label="Démarche concernée (facultatif)" caseFiles={caseFiles} value={caseFileId} onChange={setCaseFileId} />}
      <Champ id={subjectId} label="Sujet" requis>
        <input id={subjectId} placeholder="Ex. : question sur le dossier" maxLength={200} value={subject}
          onChange={(event) => { setSubject(event.target.value); setError(null); }} />
      </Champ>
      <Champ id={textId} label="Message" requis>
        <textarea id={textId} placeholder="Écrivez votre message…" maxLength={MAXIMUM_MESSAGE_LENGTH} value={text}
          onChange={(event) => { setText(event.target.value); setError(null); }} />
      </Champ>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="submit" className="btn" disabled={isSending}>
          Envoyer
        </button>
      </div>
    </form>
  );
}
