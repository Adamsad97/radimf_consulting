"use client";

import { useState } from "react";
import FileButton from "@/components/documents/FileButton";
import IconeTrombone from "@/components/icones/IconeTrombone";
import Pictogramme from "@/components/icones/Pictogramme";
import Message from "@/components/ui/Message";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { formatTaille } from "@/lib/fichiers";

type Props = {
  hint: string;
  chooseText: string;
  saveText: string;
  rules: AcceptedDocuments;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (file: File) => void;
};

/** Document joint par l'agent : fichier choisi, remplaçable en cas d'erreur, puis enregistré. */
export default function DocumentForm({ hint, chooseText, saveText, rules, isSaving, onCancel, onSave }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="document-form">
      <span className="hint document-form-hint">{hint}</span>
      {file && (
        <span className="file document-form-file">
          <span className="file-infos">
            <span className="file-name"><IconeTrombone className="icon icon-en-ligne" />{file.name}</span>
            <span className="file-meta">{formatTaille(file.size)}</span>
          </span>
        </span>
      )}
      <FileButton rules={rules} isDisabled={isSaving} onChoose={(chosenFile) => { setFile(chosenFile); setError(null); }} onError={setError}>
        {file ? "Remplacer le fichier" : <><IconeTrombone />{chooseText}</>}
      </FileButton>
      <button type="button" className="file-action" onClick={onCancel}>
        Annuler
      </button>
      <button type="button" className="file-action" disabled={!file || isSaving} onClick={() => file && onSave(file)}>
        <Pictogramme nom="coche" className="icon" />
        {isSaving ? "Envoi en cours…" : saveText}
      </button>
      {error && <Message type="erreur">{error}</Message>}
    </div>
  );
}
