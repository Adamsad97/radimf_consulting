"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  ouvert: boolean;
  /** Appelé quand la fenêtre se ferme (bouton, touche Échap…). */
  onFermer: () => void;
  /** Identifiant du titre de la fenêtre (accessibilité). */
  titreId: string;
  className?: string;
  children: ReactNode;
};

/** Fenêtre modale accessible, basée sur l'élément <dialog> natif. */
export default function Fenetre({
  ouvert,
  onFermer,
  titreId,
  className = "modal",
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // Synchronise l'état « ouvert » avec la fenêtre native.
  useEffect(() => {
    const fenetre = ref.current;
    if (!fenetre) return;
    if (ouvert && !fenetre.open) fenetre.showModal();
    if (!ouvert && fenetre.open) fenetre.close();
  }, [ouvert]);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={titreId}
      // React fait remonter « close » d'une fenêtre imbriquée (confirmation) : on ne réagit qu'à la sienne.
      onClose={(evenement) => evenement.target === evenement.currentTarget && onFermer()}
    >
      {ouvert && children}
    </dialog>
  );
}
