import type { Metadata } from "next";
import { Suspense } from "react";
import StaffAgents from "@/components/beneficiaries/StaffAgents";
import Message from "@/components/ui/Message";
import WorkshopManagement from "@/components/workshops/WorkshopManagement";

export const metadata: Metadata = {
  title: "Ateliers",
};

export default function WorkshopManagementPage() {
  return (
    <>
      <h2>Ateliers</h2>
      <Suspense fallback={<Message type="info">Chargement des ateliers…</Message>}>
        <StaffAgents>
          {(agents) => (
            <WorkshopManagement facilitators={agents.filter(({ status }) => status === "active").map(({ id, firstName, lastName }) => ({ id, firstName, lastName }))} />
          )}
        </StaffAgents>
      </Suspense>
    </>
  );
}
