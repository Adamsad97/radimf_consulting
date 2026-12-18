"use client";

import { useState } from "react";
import IconeOeil from "@/components/icones/IconeOeil";

type Props = {
  valeur: string;
  /** Version masquée affichée par défaut (ex. « ••••••••D »). */
  masque: string;
  /** Ce que c'est et à qui (« l'identifiant de Aïcha D. ») : pour les lecteurs d'écran et l'infobulle. */
  description: string;
  /** Appelé à chaque affichage (inscription au journal). */
  onAfficher: () => void;
};

/** Donnée sensible masquée par défaut, révélée avec l'icône œil (œil barré pour la masquer à nouveau). */
export default function DonneeMasquee({ valeur, masque, description, onAfficher }: Props) {
  const [visible, setVisible] = useState(false);

  function basculer() {
    if (!visible) onAfficher();
    setVisible(!visible);
  }

  return (
    <>
      <strong>{visible ? valeur : <span aria-label="masqué">{masque}</span>}</strong>
      <button type="button" className="bouton-oeil" onClick={basculer} aria-pressed={visible}
        aria-label={`${visible ? "Masquer" : "Afficher"} ${description}`} title={`${visible ? "Masquer" : "Afficher"} ${description}`}>
        <IconeOeil barre={visible} />
      </button>
    </>
  );
}
