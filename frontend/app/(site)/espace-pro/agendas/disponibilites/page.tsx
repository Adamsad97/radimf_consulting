import type { Metadata } from "next";
import { Suspense } from "react";
import AvailabilityContent from "@/components/availability/AvailabilityContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Mes disponibilités",
};

export default function AvailabilityPage() {
  return (
    <>
      <LienRetour href="/espace-pro/agendas">Agenda</LienRetour>
      <h2>Mes disponibilités</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <AvailabilityContent />
      </Suspense>
    </>
  );
}
