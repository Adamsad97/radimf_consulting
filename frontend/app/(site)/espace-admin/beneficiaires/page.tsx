import type { Metadata } from "next";
import { Suspense } from "react";
import BeneficiaryDirectory from "@/components/beneficiaries/BeneficiaryDirectory";
import StaffAgents from "@/components/beneficiaries/StaffAgents";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Bénéficiaires",
};

export default function BeneficiaryDirectoryPage() {
  return (
    <>
      <h2>Bénéficiaires</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <StaffAgents>
          {(agents) => <BeneficiaryDirectory agents={agents.map(({ id, firstName, lastName }) => ({ id, firstName, lastName }))} />}
        </StaffAgents>
      </Suspense>
    </>
  );
}
