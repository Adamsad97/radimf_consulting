import type { Metadata } from "next";
import { Suspense } from "react";
import StaffAgents from "@/components/beneficiaries/StaffAgents";
import CaseFileDirectory from "@/components/case-files/CaseFileDirectory";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Dossiers",
};

export default function CaseFileDirectoryPage({ searchParams }: PageProps<"/espace-admin/dossiers">) {
  return (
    <>
      <h2>Dossiers</h2>
      {/* Le filtre par agent peut venir de l'adresse (?agent=…) : lu dans <Suspense> (Next.js 16). */}
      <Suspense fallback={<Message type="info">Chargement des dossiers…</Message>}>
        {searchParams.then(({ agent: agentId }) => (
          <StaffAgents key={String(agentId)}>
            {(agents) => (
              <CaseFileDirectory agents={agents.map(({ id, firstName, lastName, status }) => ({ id, firstName, lastName, status }))}
                initialAgentId={agents.find(({ id }) => id === agentId)?.id ?? ""} />
            )}
          </StaffAgents>
        ))}
      </Suspense>
    </>
  );
}
