import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import AgendasAgents from "@/components/admin/AgendasAgents";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Agendas des agents",
};

export default function AgendasAgentsPage() {
  return (
    <>
      <h2>Agendas des agents</h2>
      <Suspense fallback={<Message type="info">Chargement des agendas…</Message>}>
        <AgendasDuJour />
      </Suspense>
    </>
  );
}

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function AgendasDuJour() {
  await io();
  return <AgendasAgents maintenant={new Date().toISOString()} />;
}
