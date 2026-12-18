import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import MesRendezVous from "@/components/rendez-vous/MesRendezVous";

export const metadata: Metadata = {
  title: "Mes rendez-vous",
};

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function RendezVousDuMoment() {
  await io();
  return <MesRendezVous maintenant={new Date().toISOString()} />;
}

export default function MesRendezVousPage() {
  return (
    <>
      <h2>Mes rendez-vous</h2>
      <Suspense>
        <RendezVousDuMoment />
      </Suspense>
    </>
  );
}
