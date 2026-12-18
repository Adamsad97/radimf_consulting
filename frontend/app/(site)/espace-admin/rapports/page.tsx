import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import RapportActivite from "@/components/admin/RapportActivite";

export const metadata: Metadata = {
  title: "Rapport d'activité",
};

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function RapportDuJour() {
  await io();
  return <RapportActivite maintenant={new Date().toISOString()} />;
}

export default function RapportsPage() {
  return (
    <>
      <h2>Rapport d&apos;activité</h2>
      <Suspense>
        <RapportDuJour />
      </Suspense>
    </>
  );
}
