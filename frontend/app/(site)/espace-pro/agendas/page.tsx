import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import Agenda from "@/components/agenda/Agenda";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Agenda",
};

export default function AgendasPage({ searchParams }: PageProps<"/espace-pro/agendas">) {
  return (
    <>
      <h2>Agenda</h2>
      <Suspense fallback={<Message type="info">Chargement de l&apos;agenda…</Message>}>
        <AgendaDuJour rdv={searchParams.then((parametres) => (typeof parametres.rdv === "string" ? parametres.rdv : undefined))} />
      </Suspense>
    </>
  );
}

/**
 * L'agenda dépend de la date et de l'heure de la visite.
 * Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>,
 * pour que l'heure soit lue à chaque visite et non figée à la compilation.
 * `?rdv=…` (lien du tableau de bord) ouvre directement la fiche de ce rendez-vous.
 */
async function AgendaDuJour({ rdv }: { rdv: Promise<string | undefined> }) {
  const rdvOuvert = await rdv;
  await io();
  return <Agenda maintenant={new Date().toISOString()} rdvOuvert={rdvOuvert} />;
}
