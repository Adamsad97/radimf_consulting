import type { Metadata } from "next";
import { Suspense } from "react";
import AssignmentOverview from "@/components/assignments/AssignmentOverview";
import StaffAgents from "@/components/beneficiaries/StaffAgents";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Affectations",
};

export default function AssignmentsPage() {
  return (
    <>
      <h2>Affectations</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <StaffAgents>{(agents) => <AssignmentOverview agents={agents} />}</StaffAgents>
      </Suspense>
    </>
  );
}
