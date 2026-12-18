import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import GestionAteliers from "@/components/ateliers/GestionAteliers";
import { versDateIso } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Ateliers",
};

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function AteliersDuJour() {
  await io();
  return <GestionAteliers aujourdhui={versDateIso(new Date())} />;
}

export default function AteliersAdminPage() {
  return (
    <>
      <h2>Ateliers</h2>
      <Suspense>
        <AteliersDuJour />
      </Suspense>
    </>
  );
}
