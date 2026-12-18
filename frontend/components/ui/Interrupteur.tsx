"use client";

import { useId, type ReactNode } from "react";

type Props = {
  libelle: ReactNode;
  /** Précision sous le libellé (à quoi sert ce réglage). */
  detail?: string;
  actif: boolean;
  /** Appelé avec l'état demandé ; le parent peut d'abord demander une confirmation. */
  onChange: (actif: boolean) => void;
  desactive?: boolean;
  /** État affiché à côté (accordé au libellé) : « Activée » / « Désactivée »… */
  etats?: { actif: string; inactif: string };
};

/**
 * Interrupteur (toggle switch) commun à tous les réglages « activé / désactivé » : rôle « switch », état lu par
 * les lecteurs d'écran, utilisable au clavier. Pour choisir des éléments d'une liste ou confirmer, garder une case à cocher.
 */
export default function Interrupteur({ libelle, detail, actif, onChange, desactive = false, etats = { actif: "Activé", inactif: "Désactivé" } }: Props) {
  const libelleId = useId();
  const detailId = useId();
  return (
    <div className="interrupteur-ligne">
      <span className="interrupteur-libelle">
        <span id={libelleId}>{libelle}</span>
        {detail && <span id={detailId} className="file-meta interrupteur-detail">{detail}</span>}
      </span>
      <button type="button" role="switch" aria-checked={actif} aria-labelledby={libelleId} aria-describedby={detail ? detailId : undefined}
        disabled={desactive} className="interrupteur" onClick={() => onChange(!actif)}>
        <span className="interrupteur-curseur" aria-hidden="true" />
      </button>
      <span className={actif ? "interrupteur-etat interrupteur-etat-actif" : "interrupteur-etat"} aria-hidden="true">{actif ? etats.actif : etats.inactif}</span>
    </div>
  );
}
