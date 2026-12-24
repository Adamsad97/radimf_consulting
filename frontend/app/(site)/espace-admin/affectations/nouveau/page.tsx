import type { Metadata } from "next";
import { Suspense } from "react";
import NewBeneficiaryForm from "@/components/beneficiaries/NewBeneficiaryForm";
import StaffAgents from "@/components/beneficiaries/StaffAgents";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Nouveau bénéficiaire",
};

export default function NewAssignedBeneficiaryPage() {
  return (
    <>
      <LienRetour href="/espace-admin/affectations">Affectations</LienRetour>
      <h2>Nouveau bénéficiaire</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <StaffAgents>
          {(agents) => (
            <NewBeneficiaryForm agents={agents.filter(({ status }) => status === "active").map(({ id, firstName, lastName }) => ({ id, firstName, lastName }))} />
          )}
        </StaffAgents>
      </Suspense>
    </>
  );
}
