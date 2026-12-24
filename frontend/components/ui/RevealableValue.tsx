"use client";

import { useState, useTransition } from "react";
import IconeOeil from "@/components/icones/IconeOeil";

type Props = {
  /** Version affichée par défaut (ex. « ••••••••D »). */
  maskedValue: string;
  /** Ce que c'est et à qui (« l'identifiant de Aïcha D. ») : pour les lecteurs d'écran et l'infobulle. */
  description: string;
  /** Demande la valeur complète à l'API, qui inscrit la consultation au journal ; null si elle est refusée. */
  onReveal: () => Promise<string | null>;
};

/** Donnée sensible masquée, demandée à l'API avec l'icône œil (œil barré pour la masquer à nouveau). */
export default function RevealableValue({ maskedValue, description, onReveal }: Props) {
  const [revealedValue, setRevealedValue] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isRevealed = revealedValue !== null;
  const label = `${isRevealed ? "Masquer" : "Afficher"} ${description}`;

  return (
    <>
      <strong>{revealedValue ?? <span aria-label="masqué">{maskedValue}</span>}</strong>
      <button type="button" className="bouton-oeil" aria-pressed={isRevealed} aria-label={label} title={label} disabled={isPending}
        onClick={() => (isRevealed ? setRevealedValue(null) : startTransition(async () => setRevealedValue(await onReveal())))}>
        <IconeOeil barre={isRevealed} />
      </button>
    </>
  );
}
