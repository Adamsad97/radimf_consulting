import type { Metadata } from "next";
import { Suspense } from "react";
import AgendaContent from "@/components/agenda/AgendaContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Agendas des agents",
};

export default function AgentAgendasPage() {
  return (
    <>
      <h2>Agendas des agents</h2>
      <Suspense fallback={<Message type="info">Chargement des agendas…</Message>}>
        <AgendaContent />
      </Suspense>
    </>
  );
}
