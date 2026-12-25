"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import DocumentDraftList from "@/components/documents/DocumentDraftList";
import DocumentDropzone from "@/components/documents/DocumentDropzone";
import DocumentPreview from "@/components/documents/DocumentPreview";
import Message from "@/components/ui/Message";
import { getFileError, type AcceptedDocuments } from "@/lib/accepted-documents";
import { createDraft, getDraftKey, type DocumentDraft } from "@/lib/document-draft";
import { nombre } from "@/lib/texte";

const OTHER_DOCUMENT = "other";

type Props = {
  rules: AcceptedDocuments;
  /** Pièces demandées : chaque fichier dit alors à laquelle il correspond. */
  requestedDocuments?: { id: string; name: string }[];
  /** Envoie un fichier ; renvoie l'erreur à afficher, ou null. */
  onSend: (file: File, requestedDocumentId?: string) => Promise<string | null>;
  /** Tous les fichiers sont partis. Renvoie l'erreur à afficher, ou null. */
  onFinish: (names: string[]) => Promise<string | null>;
};

/**
 * Envoi de documents : glisser-déposer ou sélection, aperçu de chaque document
 * et confirmation avant l'envoi (un document envoyé n'est plus consultable).
 */
export default function DocumentSendForm({ rules, requestedDocuments = [], onSend, onFinish }: Props) {
  const confirmationId = useId();
  const choiceId = useId();
  const [drafts, setDrafts] = useState<DocumentDraft[]>([]);
  /** Pièce demandée choisie pour chaque fichier, ou OTHER_DOCUMENT. */
  const [choices, setChoices] = useState<Record<string, string>>({});
  /** Déjà envoyés : gardés si l'envoi d'un fichier suivant échoue. */
  const [sentNames, setSentNames] = useState<string[]>([]);
  const [previewedDraft, setPreviewedDraft] = useState<DocumentDraft | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Libère les adresses locales des aperçus quand on quitte la page.
  const draftsRef = useRef(drafts);
  useEffect(() => { draftsRef.current = drafts; }, [drafts]);
  useEffect(() => () => draftsRef.current.forEach(({ url }) => URL.revokeObjectURL(url)), []);

  function add(files: File[]) {
    const errors = files.map((file) => getFileError(file, rules)).filter((fileError) => fileError !== null);
    const newFiles = files.filter((file, index) => getFileError(file, rules) === null && !drafts.some(({ key }) => key === getDraftKey(file))
      && files.findIndex((otherFile) => getDraftKey(otherFile) === getDraftKey(file)) === index);
    setDrafts([...drafts, ...newFiles.map(createDraft)]);
    // La liste a changé : il faut la vérifier de nouveau.
    if (newFiles.length > 0) setIsChecked(false);
    setError(errors.length > 0 ? errors.join(" ") : null);
  }

  function remove({ key, url }: DocumentDraft) {
    URL.revokeObjectURL(url);
    setDrafts((currentDrafts) => currentDrafts.filter((draft) => draft.key !== key));
    setChoices((currentChoices) => Object.fromEntries(Object.entries(currentChoices).filter(([draftKey]) => draftKey !== key)));
    setError(null);
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (drafts.length === 0 && sentNames.length === 0) return setError("Ajoutez au moins un document avant d’envoyer.");
    if (requestedDocuments.length > 0 && drafts.some(({ key }) => !choices[key])) return setError("Indiquez à quelle pièce correspond chaque document.");
    if (drafts.length > 0 && !isChecked) return setError("Vérifiez vos documents, puis cochez la case de confirmation.");
    setError(null);
    setIsSending(true);
    const names = [...sentNames];
    let sendError: string | null = null;
    // Un par un : si l'un échoue, les suivants restent dans la liste pour un nouvel essai.
    for (const draft of drafts) {
      const choice = choices[draft.key];
      sendError = await onSend(draft.file, choice === OTHER_DOCUMENT ? undefined : choice);
      if (sendError !== null) {
        sendError = `« ${draft.name} » n'est pas parti. ${sendError}`;
        break;
      }
      names.push(draft.name);
      setSentNames([...names]);
      remove(draft);
    }
    sendError ??= await onFinish(names);
    if (sendError === null) {
      setSentNames([]);
      setIsChecked(false);
    }
    setError(sendError);
    setIsSending(false);
  }

  const renderChoice = (draft: DocumentDraft) => (
    <span className="file-field">
      <label htmlFor={`${choiceId}-${draft.key}`} className="texte-masque">Pièce correspondant à {draft.name}</label>
      <select id={`${choiceId}-${draft.key}`} value={choices[draft.key] ?? ""}
        onChange={(event) => { setChoices({ ...choices, [draft.key]: event.target.value }); setError(null); }}>
        <option value="" disabled>De quelle pièce s&apos;agit-il ?</option>
        {requestedDocuments.map(({ id, name }) => (
          <option key={id} value={id} disabled={Object.entries(choices).some(([key, choice]) => key !== draft.key && choice === id)}>{name}</option>
        ))}
        <option value={OTHER_DOCUMENT}>Autre document</option>
      </select>
    </span>
  );

  return (
    <form onSubmit={send} noValidate>
      <DocumentDropzone rules={rules} onChoose={add} />

      {drafts.length > 0 && (
        <>
          <DocumentDraftList drafts={drafts} onPreview={setPreviewedDraft} onRemove={remove} renderField={requestedDocuments.length > 0 ? renderChoice : undefined} />
          <div className="field-check">
            <input id={confirmationId} type="checkbox" checked={isChecked} onChange={(event) => { setIsChecked(event.target.checked); setError(null); }} />
            <label htmlFor={confirmationId}>
              J&apos;ai vérifié mes documents. Je sais qu&apos;une fois envoyés, je ne
              pourrai plus les consulter.
            </label>
          </div>
        </>
      )}

      {sentNames.length > 0 && <Message type="info">Déjà envoyé : {sentNames.join(", ")}.</Message>}
      {error && <Message type="erreur">{error}</Message>}

      <button type="submit" className="btn" disabled={isSending}>
        {isSending ? "Envoi en cours…" : `Envoyer${drafts.length > 0 ? ` ${nombre(drafts.length, "document")}` : ""}`}
      </button>

      <DocumentPreview document={previewedDraft} onClose={() => setPreviewedDraft(null)} />
    </form>
  );
}
