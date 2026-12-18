import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import Fermetures from "@/components/admin/Fermetures";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Fermetures exceptionnelles",
};

export default function FermeturesPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Fermetures exceptionnelles</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <FermeturesDeLAnnee />
      </Suspense>
    </>
  );
}

/** L'année en cours dépend de la date de visite : `await io()` avant `new Date()` (Next.js 16). */
async function FermeturesDeLAnnee() {
  await io();
  return <Fermetures annee={new Date().getFullYear()} />;
}
