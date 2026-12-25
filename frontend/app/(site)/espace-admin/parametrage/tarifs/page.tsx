import type { Metadata } from "next";
import { Suspense } from "react";
import ServiceOfferingManagementContent from "@/components/service-offerings/ServiceOfferingManagementContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Prestations et tarifs",
};

export default function ServiceOfferingsPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Prestations et tarifs</h2>
      <Suspense fallback={<Message type="info">Chargement des prestations…</Message>}>
        <ServiceOfferingManagementContent />
      </Suspense>
    </>
  );
}
