import type { Metadata } from "next";
import { Suspense } from "react";
import DossiersAdmin from "@/components/admin/DossiersAdmin";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Dossiers",
};

export default function DossiersAdminPage() {
  return (
    <>
      <h2>Dossiers</h2>
      {/* Le filtre par agent peut venir de l'adresse (?agent=…) : lu dans <Suspense> (Next.js 16). */}
      <Suspense fallback={<Message type="info">Chargement des dossiers…</Message>}>
        <DossiersAdmin />
      </Suspense>
    </>
  );
}
