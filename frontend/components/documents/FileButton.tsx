"use client";

import { useRef, type ReactNode } from "react";
import { getAcceptedExtensions, getFileError, type AcceptedDocuments } from "@/lib/accepted-documents";

type Props = {
  children: ReactNode;
  rules: AcceptedDocuments;
  isDisabled?: boolean;
  className?: string;
  /** Fichier choisi, d'un format et d'une taille acceptés. */
  onChoose: (file: File) => void;
  /** Fichier refusé : message à afficher. */
  onError: (error: string) => void;
};

/** Bouton qui ouvre le choix d'un fichier, vérifié selon les règles réglées par l'administrateur. */
export default function FileButton({ children, rules, isDisabled, className = "file-action", onChoose, onError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={inputRef} type="file" className="texte-masque" tabIndex={-1} aria-hidden="true" accept={getAcceptedExtensions(rules)}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const error = getFileError(file, rules);
          if (error) onError(error);
          else onChoose(file);
        }} />
      <button type="button" className={className} disabled={isDisabled} onClick={() => inputRef.current?.click()}>
        {children}
      </button>
    </>
  );
}
