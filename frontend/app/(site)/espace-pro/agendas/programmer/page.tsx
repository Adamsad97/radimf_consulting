import type { Metadata } from "next";
import { Suspense } from "react";
import SchedulingContent from "@/components/scheduling/SchedulingContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Programmer un rendez-vous",
};

export default function SchedulingPage({ searchParams }: PageProps<"/espace-pro/agendas/programmer">) {
  return (
    <>
      <LienRetour href="/espace-pro/agendas">Agenda</LienRetour>
      <h2>Programmer un rendez-vous</h2>
      <Suspense fallback={<Message type="info">Chargement…</Message>}>
        <SchedulingContent beneficiaryId={searchParams.then(({ beneficiaire }) => (typeof beneficiaire === "string" ? beneficiaire : undefined))} />
      </Suspense>
    </>
  );
}
