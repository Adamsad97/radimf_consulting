"use client";

import Link from "next/link";
import { useState } from "react";
import CaseFileAssociationForm from "@/components/beneficiaries/CaseFileAssociationForm";
import CaseFileStatus from "@/components/case-files/CaseFileStatus";
import Vide from "@/components/ui/Vide";
import type { CaseFileType } from "@/lib/beneficiaries";
import type { CaseFileSummary } from "@/lib/case-files";

export type CaseFileAssociationProps = {
  beneficiaryId: string;
  caseFiles: CaseFileSummary[];
  /** Dossiers en cours de l'agent connecté : un dossier familial peut concerner plusieurs personnes. */
  openCaseFiles: CaseFileSummary[];
  caseFileTypes: CaseFileType[];
  onAssociated: (message: string) => void;
};

/** Dossiers du bénéficiaire suivis par l'agent connecté, avec association à un dossier. */
export default function CaseFileAssociation({ caseFiles, openCaseFiles, onAssociated, ...props }: CaseFileAssociationProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);

  return (
    <>
      {caseFiles.length > 0 ? (
        <ul className="demandes">
          {caseFiles.map((caseFile) => (
            <li key={caseFile.id} className="demande">
              <span>
                <Link href={`/espace-pro/dossiers/${caseFile.id}`} className="strong-link">{caseFile.reference}</Link> · {caseFile.title}
              </span>
              <CaseFileStatus caseFile={caseFile} />
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun dossier pour le moment.</Vide>
      )}

      {isFormOpen ? (
        <CaseFileAssociationForm
          {...props}
          availableCaseFiles={openCaseFiles.filter(({ id }) => !caseFiles.some((caseFile) => caseFile.id === id))}
          onCancel={() => setIsFormOpen(false)}
          onAssociated={(message) => {
            onAssociated(message);
            setIsFormOpen(false);
          }}
        />
      ) : (
        <button type="button" className="btn btn-outline" onClick={() => setIsFormOpen(true)}>
          Associer à un dossier
        </button>
      )}
    </>
  );
}
