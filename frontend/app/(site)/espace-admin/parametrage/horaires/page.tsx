import type { Metadata } from "next";
import { Suspense } from "react";
import OpeningHoursContent from "@/components/settings/OpeningHoursContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Horaires d'ouverture",
};

export default function OpeningHoursPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Horaires d&apos;ouverture</h2>
      <Suspense fallback={<Message type="info">Chargement des horaires…</Message>}>
        <OpeningHoursContent />
      </Suspense>
    </>
  );
}
