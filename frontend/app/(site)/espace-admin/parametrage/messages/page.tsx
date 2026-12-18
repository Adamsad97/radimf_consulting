import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ListeModeles from "@/components/admin/ListeModeles";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Messages automatiques",
};

export default function MessagesAutomatiquesPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Messages automatiques</h2>
      {/* Le message de confirmation est lu dans l'adresse : Suspense requis par Next.js 16. */}
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <ListeModeles />
      </Suspense>
    </>
  );
}
