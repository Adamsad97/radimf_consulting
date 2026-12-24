"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import ScheduledAppointments from "@/components/assignments/ScheduledAppointments";
import BeneficiarySearch from "@/components/beneficiaries/BeneficiarySearch";
import Message from "@/components/ui/Message";
import Section from "@/components/ui/Section";
import { findOutcome, getAssignmentPath, type ReassignmentOutcome } from "@/lib/assignments";
import { nombre } from "@/lib/texte";

/**
 * Page d'ensemble des affectations : charge de chaque agent et recherche d'un bénéficiaire.
 * La réaffectation se fait sur la page de chaque agent. Aucun nom n'est affiché ici avant une recherche.
 */
export default function AssignmentDashboard({ workloads }: { workloads: ReactNode }) {
  const outcome = findOutcome(useSearchParams().get("reaffectation"));

  return (
    <>
      {outcome && <Message type="succes">{describeOutcome(outcome)}</Message>}
      {outcome && <ScheduledAppointments title="Rendez-vous à communiquer" appointments={outcome.appointments} agentName={outcome.agentName} />}
      <Section titre="Répartition">{workloads}</Section>
      <Section titre="Retrouver ou ajouter un bénéficiaire">
        <BeneficiarySearch isRequired={false} newBeneficiaryPath="/espace-admin/affectations/nouveau"
          getResultPath={({ id, referentAgent }) => getAssignmentPath(referentAgent?.id, id)} />
      </Section>
    </>
  );
}

/** « 3 bénéficiaires confiés à Karim Mendy. 2 rendez-vous à venir transférés, dont 1 sur un nouveau créneau. 1 nouveau rendez-vous programmé. » */
function describeOutcome({ agentName, beneficiaryCount, transferredCount, movedCount, newCount }: ReassignmentOutcome): string {
  return [
    `${nombre(beneficiaryCount, "bénéficiaire confié", "bénéficiaires confiés")} à ${agentName}.`,
    transferredCount > 0 && `${nombre(transferredCount, "rendez-vous à venir transféré", "rendez-vous à venir transférés")}, ${movedCount > 0 ? `dont ${movedCount} sur un nouveau créneau` : "aux mêmes créneaux"}.`,
    newCount > 0 && `${nombre(newCount, "nouveau rendez-vous programmé", "nouveaux rendez-vous programmés")}.`,
  ].filter(Boolean).join(" ");
}
