"use client";

import { useState } from "react";
import { provideDocument, withdrawProvidedDocument } from "@/app/actions/case-files";
import DocumentForm from "@/components/case-files/DocumentForm";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import DocumentButton from "@/components/documents/DocumentButton";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { getDocumentUrl } from "@/lib/case-files";
import { createDocumentForm } from "@/lib/document-draft";
import { formatDate } from "@/lib/format-date-time";

/** Documents remis par l'agence (attestation, courrier…), que le bénéficiaire télécharge dans son espace. */
export default function ProvidedDocumentSection({ caseFile: { id, beneficiary, providedDocuments }, isEditable, feedback, rules }: CaseFileSectionProps & { rules: AcceptedDocuments }) {
  const [isFormOpen, setIsFormOpen] = useState(false);

  async function provide(file: File) {
    if (await feedback.run(() => provideDocument(id, createDocumentForm(file)), `« ${file.name} » remis au bénéficiaire.`)) setIsFormOpen(false);
  }

  return (
    <Section titre="Documents remis au bénéficiaire"
      aide={beneficiary.hasAccount ? "Il peut les télécharger dans son espace." : "Sans compte en ligne, il ne peut pas les télécharger : donnez-lui aussi une copie papier."}>
      {providedDocuments.length > 0 ? (
        <ul className="demandes">
          {providedDocuments.map(({ id: documentId, name, mediaType, receivedAt, isFileAvailable }) => (
            <li key={documentId} className="demande">
              <span className="file-infos">
                <span className="file-name">{name}</span>
                <span className="file-meta">Remis le {formatDate(receivedAt)}</span>
              </span>
              {isFileAvailable && <DocumentButton name={name} url={getDocumentUrl(id, documentId)} mediaType={mediaType} />}
              {isEditable && (
                <BoutonRetirer description={`le document « ${name} »`} consequence="Le fichier sera supprimé : le bénéficiaire n'y aura plus accès."
                  onClick={() => feedback.run(() => withdrawProvidedDocument(id, documentId), `« ${name} » retiré.`)} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun document remis.</Vide>
      )}
      {isEditable && (isFormOpen ? (
        <DocumentForm hint="Le bénéficiaire verra ce document avec le nom du fichier." chooseText="Choisir un fichier" saveText="Remettre au bénéficiaire"
          rules={rules} isSaving={feedback.isRunning} onCancel={() => setIsFormOpen(false)} onSave={provide} />
      ) : (
        <button type="button" className="btn btn-outline" onClick={() => setIsFormOpen(true)}>
          Remettre un document
        </button>
      ))}
    </Section>
  );
}
