import type { Metadata } from "next";
import { Suspense } from "react";
import TypesDossier from "@/components/admin/TypesDossier";
import Message from "@/components/ui/Message";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Étapes des dossiers",
};

export default function EtapesDossiersPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Étapes des dossiers</h2>
      {/* Le message de confirmation est lu dans l'adresse : Suspense requis par Next.js 16. */}
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <TypesDossier />
      </Suspense>
    </>
  );
}
