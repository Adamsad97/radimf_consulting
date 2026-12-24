"use client";

import { useId, useState, type ChangeEvent, type DragEvent } from "react";
import { ACCEPT_FICHIERS, RAPPEL_FICHIERS } from "@/lib/fichiers";
import Pictogramme from "@/components/icones/Pictogramme";

/** Zone de dépôt : glisser-déposer ou sélection de fichiers. */
export default function ZoneDepot({ onFichiers }: { onFichiers: (liste: FileList) => void }) {
  const inputId = useId();
  const [survol, setSurvol] = useState(false);

  function surGlisser(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setSurvol(true);
  }

  function surQuitter(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setSurvol(false);
  }

  function surDeposer(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setSurvol(false);
    onFichiers(event.dataTransfer.files);
  }

  function surSelection(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) onFichiers(event.target.files);
    // Permet de sélectionner à nouveau le même fichier après l'avoir retiré.
    event.target.value = "";
  }

  return (
    <label
      htmlFor={inputId}
      className={survol ? "dropzone dropzone-active" : "dropzone"}
      onDragOver={surGlisser}
      onDragEnter={surGlisser}
      onDragLeave={surQuitter}
      onDrop={surDeposer}
    >
      <Pictogramme nom="envoi" className="dropzone-icon" />
      <span className="dropzone-title">Glissez-déposez vos documents ici</span>
      <span className="dropzone-text">
        ou <span className="dropzone-link">parcourez vos fichiers</span>
      </span>
      <span className="hint">{RAPPEL_FICHIERS}</span>
      <input
        id={inputId}
        className="dropzone-input"
        type="file"
        multiple
        accept={ACCEPT_FICHIERS}
        onChange={surSelection}
      />
    </label>
  );
}
