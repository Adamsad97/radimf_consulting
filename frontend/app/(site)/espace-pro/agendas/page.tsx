import type { Metadata } from "next";
import { Suspense } from "react";
import AgendaContent from "@/components/agenda/AgendaContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Agenda",
};

export default function AgendaPage({ searchParams }: PageProps<"/espace-pro/agendas">) {
  return (
    <>
      <h2>Agenda</h2>
      <Suspense fallback={<Message type="info">Chargement de l&apos;agenda…</Message>}>
        <AgendaContent openedAppointmentId={searchParams.then(({ rdv }) => (typeof rdv === "string" ? rdv : undefined))} />
      </Suspense>
    </>
  );
}
