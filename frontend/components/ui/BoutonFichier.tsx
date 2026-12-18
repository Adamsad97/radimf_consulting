"use client";

import { useRef, type ReactNode } from "react";
import { ACCEPT_FICHIERS, erreurFichier, messageRefus } from "@/lib/fichiers";

type Props = {
  children: ReactNode;
  /** Fichier choisi et accepté (format et taille autorisés). */
  onChoisir: (fichier: File) => void;
  /** Fichier refusé : message à afficher. */
  onErreur: (message: string) => void;
  className?: string;
};

/** Bouton qui ouvre le choix d'un fichier, vérifié selon les documents acceptés. */
export default function BoutonFichier({ children, onChoisir, onErreur, className = "file-action" }: Props) {
  const champ = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={champ} type="file" className="texte-masque" tabIndex={-1} aria-hidden="true" accept={ACCEPT_FICHIERS}
        onChange={(evenement) => {
          const fichier = evenement.target.files?.[0];
          evenement.target.value = "";
          if (!fichier) return;
          const refus = erreurFichier(fichier);
          if (refus) onErreur(messageRefus([refus]));
          else onChoisir(fichier);
        }} />
      <button type="button" className={className} onClick={() => champ.current?.click()}>
        {children}
      </button>
    </>
  );
}
