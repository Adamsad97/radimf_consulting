import type { ReactNode } from "react";

type Props = {
  className?: string;
  strokeWidth?: number;
  children: ReactNode;
};

/**
 * Base commune des icônes : dessin au trait dans la couleur du texte.
 * Plusieurs tracés viennent du jeu d'icônes Lucide (licence ISC : voir LICENCE-LUCIDE.txt dans ce dossier).
 * Décoratives : le bouton qui les contient porte un texte ou une description.
 */
export default function Icone({ className = "icon", strokeWidth = 2, children }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}
