"use client";

import { useId, useState } from "react";
import { createUploadLink, revokeUploadLinks } from "@/app/actions/case-files";
import Message from "@/components/ui/Message";
import type { ActionFeedback } from "@/components/ui/useActionFeedback";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { formatDate } from "@/lib/format-date-time";

type Props = {
  caseFileId: string;
  /** Fin de validité du dernier lien en cours ; nul : aucun lien. */
  expiresAt: string | null;
  feedback: ActionFeedback;
};

/** Lien d'envoi sécurisé pour un bénéficiaire sans compte : créer, copier, révoquer. Son adresse n'est montrée qu'à sa création. */
export default function UploadLinkPanel({ caseFileId, expiresAt, feedback }: Props) {
  const fieldId = useId();
  const [url, setUrl] = useState<string | null>(null);
  const [copyText, setCopyText] = useState<string | null>(null);
  const confirmation = useConfirmation();

  const create = () => feedback.run(async () => {
    const result = await createUploadLink(caseFileId);
    if (result.error === null) setUrl(result.data.url);
    setCopyText(null);
    return result.error;
  }, "Lien d'envoi sécurisé créé : copiez-le maintenant, son adresse ne sera plus affichée ensuite.");

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopyText("Lien copié : vous pouvez le transmettre par e-mail.");
    } catch {
      setCopyText("La copie a échoué : sélectionnez le lien, puis copiez-le.");
    }
  }

  const createButton = (
    <button type="button" className="btn btn-outline" disabled={feedback.isRunning} onClick={create}>
      {expiresAt ? "Créer un autre lien" : "Générer un lien d'envoi sécurisé"}
    </button>
  );
  if (!expiresAt) return createButton;

  return (
    <div className="upload-link">
      {url ? (
        <>
          <label htmlFor={fieldId} className="recherche-label">
            Lien d&apos;envoi sécurisé · valable jusqu&apos;au {formatDate(expiresAt)} · un seul envoi
          </label>
          <input id={fieldId} className="recherche-champ" readOnly value={url} onFocus={(event) => event.target.select()} />
        </>
      ) : <p className="hint">Un lien d&apos;envoi sécurisé est valable jusqu&apos;au {formatDate(expiresAt)}.</p>}
      {copyText && <Message type="info">{copyText}</Message>}
      <div className="booking-actions">
        {url ? <button type="button" className="btn" onClick={() => copy(url)}>Copier le lien</button> : createButton}
        <button type="button" className="btn btn-outline-danger" disabled={feedback.isRunning}
          onClick={() => confirmation.demander({ titre: "Révoquer le lien ?", libelleConfirmer: "Révoquer le lien",
            texte: "Tous les liens d'envoi de ce dossier cesseront de fonctionner.", caseAConfirmer: "Je confirme la révocation du lien d'envoi",
            action: async () => { if (await feedback.run(() => revokeUploadLinks(caseFileId), "Lien d'envoi révoqué.")) setUrl(null); } })}>
          Révoquer le lien
        </button>
      </div>
      {confirmation.fenetre}
    </div>
  );
}
