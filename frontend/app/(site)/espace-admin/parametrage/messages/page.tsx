import type { Metadata } from "next";
import { Suspense } from "react";
import ListeModeles from "@/components/admin/ListeModeles";
import Message from "@/components/ui/Message";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Messages automatiques",
};

export default function MessagesAutomatiquesPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Messages automatiques</h2>
      {/* Le message de confirmation est lu dans l'adresse : Suspense requis par Next.js 16. */}
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <ListeModeles />
      </Suspense>
    </>
  );
}
