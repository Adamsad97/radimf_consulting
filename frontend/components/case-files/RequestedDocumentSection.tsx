"use client";

import { useId, useState, type FormEvent } from "react";
import { requestDocuments } from "@/app/actions/case-files";
import RequestedDocumentItem from "@/components/case-files/RequestedDocumentItem";
import UploadLinkPanel from "@/components/case-files/UploadLinkPanel";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { nombre } from "@/lib/texte";

type Props = CaseFileSectionProps & { refusalReasons: string[]; rules: AcceptedDocuments; reminderDelayInDays: number };

/** Pièces du dossier : demander (rattachées à l'étape en cours), vérifier, lien d'envoi sécurisé. */
export default function RequestedDocumentSection({ reminderDelayInDays, refusalReasons, rules, ...props }: Props) {
  const { caseFile: { id, steps, beneficiary, requestedDocuments, suggestedDocuments, uploadLinkExpiresAt }, isEditable, feedback } = props;
  const fieldId = useId();
  const [newName, setNewName] = useState("");
  const currentStep = steps.find(({ isCurrent }) => isCurrent);
  const informedText = beneficiary.email ? "Le bénéficiaire est prévenu par e-mail." : "Prévenez le bénéficiaire : il n'a pas d'adresse e-mail.";

  const request = (names: string[]) => feedback.run(() => requestDocuments(id, names),
    `${names.length > 1 ? `${names.length} documents demandés.` : `Document demandé : « ${names[0]} ».`} ${informedText}`);
  async function requestOther(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newName.trim() && await request([newName.trim()])) setNewName("");
  }

  return (
    <Section titre="Pièces du dossier">
      {requestedDocuments.length > 0 ? (
        <ul className="demandes">
          {requestedDocuments.map((requestedDocument) => (
            <RequestedDocumentItem key={requestedDocument.id} {...props} request={requestedDocument} refusalReasons={refusalReasons} rules={rules} />
          ))}
        </ul>
      ) : (
        <Vide>Aucun document demandé.</Vide>
      )}

      {isEditable && currentStep && (
        <>
          {suggestedDocuments.length > 0 && (
            <div className="suggested-documents">
              <p className="hint">Pièces habituelles pour l&apos;étape « {currentStep.title} » :</p>
              <div className="suggested-document-buttons">
                {suggestedDocuments.map((name) => (
                  <button key={name} type="button" className="file-action" disabled={feedback.isRunning} onClick={() => request([name])}>
                    + {name}
                  </button>
                ))}
                {suggestedDocuments.length > 1 && (
                  <button type="button" className="btn btn-outline" disabled={feedback.isRunning} onClick={() => request(suggestedDocuments)}>
                    Tout demander ({suggestedDocuments.length})
                  </button>
                )}
              </div>
            </div>
          )}
          <form className="ajout-ligne" onSubmit={requestOther}>
            <label htmlFor={fieldId} className="texte-masque">Document à demander</label>
            <input id={fieldId} placeholder="Autre document à demander (ex. : attestation de la CAF)" maxLength={200} value={newName}
              onChange={(event) => setNewName(event.target.value)} />
            <button type="submit" className="btn btn-outline" disabled={feedback.isRunning}>
              + Demander un document
            </button>
          </form>
          <p className="hint">
            Le document sera rattaché à l&apos;étape « {currentStep.title} ».{" "}
            {beneficiary.email
              ? `Une relance est programmée automatiquement par e-mail dans ${nombre(reminderDelayInDays, "jour")}.`
              : `Sans adresse e-mail, une notification vous rappellera de le relancer dans ${nombre(reminderDelayInDays, "jour")}.`}
          </p>
        </>
      )}
      {isEditable && !beneficiary.hasAccount && (
        <>
          <p className="hint">
            Ce bénéficiaire n&apos;a pas de compte : il peut apporter ses documents à l&apos;agence
            {beneficiary.email ? ", ou, s'il le souhaite, les envoyer avec un lien sécurisé." : "."}
          </p>
          {beneficiary.email && <UploadLinkPanel caseFileId={id} expiresAt={uploadLinkExpiresAt} feedback={feedback} />}
        </>
      )}
    </Section>
  );
}
