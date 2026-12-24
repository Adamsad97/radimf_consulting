import type { ReactNode } from "react";
import IconeCroix from "@/components/icones/IconeCroix";
import Pictogramme from "@/components/icones/Pictogramme";

/**
 * Petite fenêtre d'avertissement ancrée sous l'élément concerné (flèche vers lui) : icône d'alerte rouge, titre, explication,
 * bouton pour la fermer. Annoncée aux lecteurs d'écran, sans bloquer la page. À placer dans un conteneur `relative`.
 */
export default function Avertissement({ titre, children, onFermer }: { titre: string; children: ReactNode; onFermer: () => void }) {
  return (
    <div className="avertissement" role="alert">
      <Pictogramme nom="alerte" className="avertissement-icone" />
      <div className="avertissement-contenu">
        <strong className="avertissement-titre">{titre}</strong>
        <p className="avertissement-texte">{children}</p>
      </div>
      <button type="button" className="avertissement-fermer" onClick={onFermer} aria-label="Fermer l'avertissement" title="Fermer l'avertissement">
        <IconeCroix />
      </button>
    </div>
  );
}
