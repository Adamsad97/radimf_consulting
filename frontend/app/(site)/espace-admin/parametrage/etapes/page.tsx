import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import TypesDossier from "@/components/admin/TypesDossier";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Étapes des dossiers",
};

export default function EtapesDossiersPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Étapes des dossiers</h2>
      {/* Le message de confirmation est lu dans l'adresse : Suspense requis par Next.js 16. */}
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <TypesDossier />
      </Suspense>
    </>
  );
}
