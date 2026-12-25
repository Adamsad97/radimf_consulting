"use client";

import Link from "next/link";
import BeneficiaryContactDetails from "@/components/beneficiaries/BeneficiaryContactDetails";
import CaseFileAssociation, { type CaseFileAssociationProps } from "@/components/beneficiaries/CaseFileAssociation";
import SupportHistory from "@/components/beneficiaries/SupportHistory";
import LienRetour from "@/components/ui/LienRetour";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import type { Beneficiary, SupportEvent } from "@/lib/beneficiaries";
import { getFullName } from "@/lib/person";

type Props = Omit<CaseFileAssociationProps, "beneficiaryId" | "onAssociated"> & { beneficiary: Beneficiary; events: SupportEvent[] };

/** Fiche d'un bénéficiaire (espace agent) : coordonnées, dossiers que l'agent peut ouvrir, historique. */
export default function AgentBeneficiaryRecord({ beneficiary, events, ...caseFileProps }: Props) {
  const feedback = useActionFeedback();
  return (
    <>
      <LienRetour href="/espace-pro/beneficiaires">Bénéficiaires</LienRetour>
      <h2>{getFullName(beneficiary)}</h2>
      {feedback.message}

      <h3>Coordonnées</h3>
      <BeneficiaryContactDetails beneficiary={beneficiary} feedback={feedback}>
        <Link href={`/espace-pro/agendas/programmer?beneficiaire=${beneficiary.id}`} className="btn">
          Programmer un rendez-vous
        </Link>
      </BeneficiaryContactDetails>

      <h3 className="section-titre">Dossiers</h3>
      <CaseFileAssociation {...caseFileProps} beneficiaryId={beneficiary.id} onAssociated={feedback.showSuccess} />

      <h3 className="section-titre">Historique des accompagnements</h3>
      <SupportHistory events={events} />
    </>
  );
}
