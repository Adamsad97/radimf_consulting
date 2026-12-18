import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import GestionAteliers from "@/components/ateliers/GestionAteliers";
import { nomAgentAffecte } from "@/lib/affectations";
import { versDateIso } from "@/lib/dates";
import { AGENT_CONNECTE } from "@/lib/dossiers-agent";

export const metadata: Metadata = {
  title: "Mes ateliers",
};

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function AteliersDuJour() {
  await io();
  return <GestionAteliers aujourdhui={versDateIso(new Date())} animateur={nomAgentAffecte(AGENT_CONNECTE)} />;
}

/** Ateliers animés par l'agent connecté : participants, inscriptions par téléphone et présences. */
export default function MesAteliersAgentPage() {
  return (
    <>
      <h2>Mes ateliers</h2>
      <Suspense>
        <AteliersDuJour />
      </Suspense>
    </>
  );
}
