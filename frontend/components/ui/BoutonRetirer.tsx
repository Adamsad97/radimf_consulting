"use client";

import IconeCroix from "@/components/icones/IconeCroix";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { precedeDe } from "@/lib/texte";

/**
 * Bouton « Retirer » (croix rouge ; sur mobile, seule la croix s'affiche), avec sa confirmation :
 * rien n'est retiré sans cocher « Je confirme le retrait de… ».
 * `description` précise l'élément retiré (« la fermeture « Noël » ») ; `consequence` dit ce qui en découle.
 */
export default function BoutonRetirer({ description, consequence, onClick }: { description: string; consequence?: string; onClick: () => void }) {
  const confirmation = useConfirmation();
  return (
    <>
      <button type="button" className="file-action file-action-danger" aria-label={`Retirer ${description}`}
        onClick={() => confirmation.demander({ titre: `Retirer ${description} ?`, texte: consequence, libelleConfirmer: "Retirer",
          caseAConfirmer: `Je confirme le retrait ${precedeDe(description)}`, action: onClick })}>
        <IconeCroix />
        <span className="file-action-label">Retirer</span>
      </button>
      {confirmation.fenetre}
    </>
  );
}
