import type { Metadata } from "next";
import { Suspense } from "react";
import AssignmentGroup from "@/components/assignments/AssignmentGroup";
import StaffAgents from "@/components/beneficiaries/StaffAgents";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Bénéficiaires d'un agent",
};

/** Bénéficiaires d'un agent (ou non affectés), à réaffecter. L'adresse est lue dans <Suspense> (Next.js 16) ; `selection` : personne à cocher. */
export default function AssignmentGroupPage({ params, searchParams }: PageProps<"/espace-admin/affectations/[agentId]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement des bénéficiaires…</Message>}>
      {Promise.all([params, searchParams]).then(([{ agentId }, { selection }]) => (
        <StaffAgents>
          {(agents) => <AssignmentGroup agents={agents} groupId={agentId} selectedId={typeof selection === "string" ? selection : undefined} />}
        </StaffAgents>
      ))}
    </Suspense>
  );
}
