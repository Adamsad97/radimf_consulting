import type { Metadata } from "next";
import { Suspense } from "react";
import SignedInContent from "@/components/authentication/SignedInContent";
import Message from "@/components/ui/Message";
import WorkshopManagement from "@/components/workshops/WorkshopManagement";

export const metadata: Metadata = {
  title: "Mes ateliers",
};

/** Ateliers animés par l'agent connecté : participants, inscriptions par téléphone et présences. */
export default function FacilitatedWorkshopsPage() {
  return (
    <>
      <h2>Mes ateliers</h2>
      <Suspense fallback={<Message type="info">Chargement des ateliers…</Message>}>
        <SignedInContent signInPath="/connexion-pro">
          <WorkshopManagement />
        </SignedInContent>
      </Suspense>
    </>
  );
}
