"use client";

import { useId, useState, type FormEvent } from "react";
import { giveOpinion, shareCaseFile } from "@/app/actions/case-files";
import EntryList from "@/components/case-files/EntryList";
import SharingDialog from "@/components/case-files/SharingDialog";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Section from "@/components/ui/Section";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { formatDate } from "@/lib/format-date-time";
import { getFullName, type PersonName } from "@/lib/person";

type Props = CaseFileSectionProps & { viewerId: string; colleagues: (PersonName & { id: string })[] };

/** « Avis des collègues » : partage du dossier pour avis, question posée, avis reçus et réponse. */
export default function OpinionSection({ caseFile: { id, sharing, opinions, access }, isEditable, feedback, viewerId, colleagues }: Props) {
  const fieldId = useId();
  const [text, setText] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const confirmation = useConfirmation();
  const isShared = sharing.mode !== "private";
  const isInvited = access === "invited";

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const successText = isInvited ? "Votre avis a été transmis au responsable du dossier." : "Réponse ajoutée.";
    if (text.trim() && await feedback.run(() => giveOpinion(id, text.trim()), successText)) setText("");
  }

  return (
    <Section titre="Avis des collègues">
      {isShared && (
        <div className="note sharing-question">
          <p className="transfer-note-header">
            Partagé avec <strong>{sharing.mode === "all_agents" ? "tous les agents" : sharing.invitedAgents.map(getFullName).join(", ")}</strong>
            {sharing.sharedAt && ` depuis le ${formatDate(sharing.sharedAt)}`}
          </p>
          <p className="transfer-note-text">{sharing.question}</p>
        </div>
      )}

      {isEditable && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={() => setIsDialogOpen(true)}>
            {isShared ? "Modifier le partage" : "Demander un avis"}
          </button>
          {isShared && (
            <button type="button" className="btn btn-outline-danger" disabled={feedback.isRunning}
              onClick={() => confirmation.demander({ titre: "Arrêter le partage ?", libelleConfirmer: "Arrêter le partage",
                texte: "Les agents invités n'auront plus accès au dossier. Les avis reçus restent visibles.",
                caseAConfirmer: "Je confirme l'arrêt du partage de ce dossier",
                action: () => feedback.run(() => shareCaseFile(id, { mode: "private", invitedAgentIds: [], question: "" }),
                  "Le dossier n'est plus partagé. Les avis reçus restent visibles.") })}>
              Arrêter le partage
            </button>
          )}
        </div>
      )}

      {opinions.length > 0 && <EntryList entries={opinions} viewerId={viewerId} />}

      {/* Un dossier clôturé n'est plus jamais partagé. */}
      {isShared && (
        <form onSubmit={send}>
          <label htmlFor={fieldId} className="texte-masque">{isInvited ? "Votre avis" : "Répondre"}</label>
          <textarea id={fieldId} className="writing-field" value={text} onChange={(event) => setText(event.target.value)}
            placeholder={isInvited ? "Votre avis sur la question posée…" : "Répondre ou remercier vos collègues…"} />
          <button type="submit" className="btn btn-outline" disabled={feedback.isRunning}>
            {isInvited ? "Donner mon avis" : "Répondre"}
          </button>
        </form>
      )}

      {confirmation.fenetre}
      <SharingDialog isOpen={isDialogOpen} sharing={sharing} colleagues={colleagues} onClose={() => setIsDialogOpen(false)}
        onShare={async (newSharing) => {
          const error = await shareCaseFile(id, newSharing);
          if (error === null) {
            setIsDialogOpen(false);
            feedback.showSuccess(newSharing.mode === "all_agents" ? "Dossier partagé avec tous les agents pour avis." : "Dossier partagé avec les agents choisis pour avis.");
          }
          return error;
        }} />
    </Section>
  );
}
