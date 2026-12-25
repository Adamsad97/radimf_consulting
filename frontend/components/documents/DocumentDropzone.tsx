"use client";

import { useId, useState, type ChangeEvent, type DragEvent } from "react";
import Pictogramme from "@/components/icones/Pictogramme";
import { describeAcceptedDocuments, getAcceptedExtensions, type AcceptedDocuments } from "@/lib/accepted-documents";

/** Zone de dépôt : glisser-déposer ou sélection de fichiers. */
export default function DocumentDropzone({ rules, onChoose }: { rules: AcceptedDocuments; onChoose: (files: File[]) => void }) {
  const inputId = useId();
  const [isHovered, setIsHovered] = useState(false);

  function hover(event: DragEvent<HTMLLabelElement>, isOver: boolean) {
    event.preventDefault();
    setIsHovered(isOver);
  }
  function select(event: ChangeEvent<HTMLInputElement>) {
    onChoose(Array.from(event.target.files ?? []));
    // Permet de sélectionner à nouveau le même fichier après l'avoir retiré.
    event.target.value = "";
  }

  return (
    <label htmlFor={inputId} className={isHovered ? "dropzone dropzone-active" : "dropzone"}
      onDragOver={(event) => hover(event, true)} onDragEnter={(event) => hover(event, true)} onDragLeave={(event) => hover(event, false)}
      onDrop={(event) => { hover(event, false); onChoose(Array.from(event.dataTransfer.files)); }}>
      <Pictogramme nom="envoi" className="dropzone-icon" />
      <span className="dropzone-title">Glissez-déposez vos documents ici</span>
      <span className="dropzone-text">
        ou <span className="dropzone-link">parcourez vos fichiers</span>
      </span>
      <span className="hint">{describeAcceptedDocuments(rules)}</span>
      <input id={inputId} className="dropzone-input" type="file" multiple accept={getAcceptedExtensions(rules)} onChange={select} />
    </label>
  );
}
