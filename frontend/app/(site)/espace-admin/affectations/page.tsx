import type { Metadata } from "next";
import { Suspense } from "react";
import Affectations from "@/components/admin/Affectations";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Affectations",
};

export default function AffectationsPage() {
  return (
    <>
      <h2>Affectations</h2>
      {/* Le message de confirmation est lu dans l'adresse :
          Suspense est requis par Next.js 16 pour useSearchParams. */}
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <Affectations />
      </Suspense>
    </>
  );
}
