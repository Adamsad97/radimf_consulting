import type { Metadata } from "next";
import { Suspense } from "react";
import ClosuresContent from "@/components/settings/ClosuresContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Fermetures exceptionnelles",
};

export default function ClosuresPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Fermetures exceptionnelles</h2>
      <Suspense fallback={<Message type="info">Chargement des fermetures…</Message>}>
        <ClosuresContent />
      </Suspense>
    </>
  );
}
