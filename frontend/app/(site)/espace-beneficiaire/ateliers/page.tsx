import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import MesAteliers from "@/components/ateliers/MesAteliers";
import { versDateIso } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Ateliers",
};

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function AteliersDuJour() {
  await io();
  return <MesAteliers aujourdhui={versDateIso(new Date())} />;
}

export default function MesAteliersPage() {
  return (
    <>
      <h2>Ateliers</h2>
      <Suspense>
        <AteliersDuJour />
      </Suspense>
    </>
  );
}
