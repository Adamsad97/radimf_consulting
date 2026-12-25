import type { Metadata } from "next";
import { Suspense } from "react";
import AgencyContent from "@/components/settings/AgencyContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Coordonnées de l'agence",
};

export default function AgencyPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Coordonnées de l&apos;agence</h2>
      <Suspense fallback={<Message type="info">Chargement des coordonnées…</Message>}>
        <AgencyContent />
      </Suspense>
    </>
  );
}
