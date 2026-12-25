"use client";

import { useId, useState, type FormEvent } from "react";
import FileButton from "@/components/documents/FileButton";
import { useDocumentDraft } from "@/components/documents/useDocumentDraft";
import IconeTrombone from "@/components/icones/IconeTrombone";
import CaseFileSelect from "@/components/messaging/CaseFileSelect";
import ChosenAttachment from "@/components/messaging/ChosenAttachment";
import Message from "@/components/ui/Message";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { MAXIMUM_MESSAGE_LENGTH, type CaseFileChoice } from "@/lib/conversations";

type Props = {
  rules: AcceptedDocuments;
  /**
   * Démarches en cours qui peuvent recevoir le document d'un bénéficiaire : il y est rattaché
   * et n'est plus consultable ensuite, comme dans « Déposer une pièce ».
   * Absent pour un agent : son fichier reste dans la conversation, où les deux côtés l'ouvrent.
   */
  receivingCaseFiles?: CaseFileChoice[];
  /** Renvoie l'erreur à afficher, ou null. */
  onSend: (form: FormData, fileName?: string) => Promise<string | null>;
};

/** Zone de rédaction d'un message, avec pièce jointe (Ctrl + Entrée pour envoyer). */
export default function MessageComposer({ rules, receivingCaseFiles, onSend }: Props) {
  const textId = useId();
  const [text, setText] = useState("");
  const { draft, choose, clear } = useDocumentDraft();
  const [isChecked, setIsChecked] = useState(false);
  const [chosenCaseFileId, setChosenCaseFileId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const isConfidential = receivingCaseFiles !== undefined;
  const caseFileId = receivingCaseFiles?.length === 1 ? receivingCaseFiles[0].id : chosenCaseFileId;

  function changeDocument(file: File | null) {
    if (file) choose(file);
    else clear();
    setIsChecked(false);
    setError(null);
  }

  async function send(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (isSending) return;
    if (!text.trim() && !draft) return setError("Écrivez votre message avant de l’envoyer.");
    if (draft && isConfidential && !caseFileId) return setError("Choisissez la démarche concernée par ce document.");
    if (draft && isConfidential && !isChecked) return setError("Vérifiez votre document, puis cochez la case de confirmation.");
    const form = new FormData();
    form.append("text", text.trim());
    if (draft && caseFileId) form.append("caseFileId", caseFileId);
    if (draft) form.append("file", draft.file);
    setIsSending(true);
    const sendError = await onSend(form, draft?.name);
    setIsSending(false);
    if (sendError !== null) return setError(sendError);
    setText("");
    changeDocument(null);
  }

  return (
    <form className="composer" onSubmit={send} noValidate>
      <label htmlFor={textId} className="texte-masque">Votre message</label>
      <textarea id={textId} placeholder="Écrivez votre message…" maxLength={MAXIMUM_MESSAGE_LENGTH} value={text}
        onKeyDown={(event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) void send(); }}
        onChange={(event) => { setText(event.target.value); setError(null); }} />
      {draft && (
        <>
          {receivingCaseFiles && receivingCaseFiles.length > 1 && (
            <CaseFileSelect label="Démarche concernée" isRequired caseFiles={receivingCaseFiles} value={chosenCaseFileId}
              onChange={(newCaseFileId) => { setChosenCaseFileId(newCaseFileId); setError(null); }} />
          )}
          <ChosenAttachment draft={draft} isConfidential={isConfidential} isChecked={isChecked}
            onCheck={(newIsChecked) => { setIsChecked(newIsChecked); setError(null); }} onRemove={() => changeDocument(null)} />
        </>
      )}
      {error && <Message type="erreur">{error}</Message>}
      <div className="composer-foot">
        {receivingCaseFiles?.length !== 0 && (
          <FileButton rules={rules} isDisabled={isSending} onChoose={changeDocument} onError={setError}>
            <IconeTrombone />
            Joindre un document
          </FileButton>
        )}
        <button type="submit" className="btn" disabled={isSending}>
          {isSending ? "Envoi en cours…" : "Envoyer"}
        </button>
      </div>
      {isConfidential && (
        <p className="hint composer-help">
          {receivingCaseFiles.length > 0
            ? "Le document sera rattaché à votre dossier et vérifié par RADIMF. Une fois envoyé, vous ne pourrez plus l'ouvrir."
            : "Sans démarche en cours, aucun document ne peut être joint : contactez l'agence pour en transmettre un."}
        </p>
      )}
    </form>
  );
}
