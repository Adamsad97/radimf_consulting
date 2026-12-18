import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import Annonces from "@/components/admin/Annonces";
import { versDateIso } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Annonces",
};

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function AnnoncesDuJour() {
  await io();
  return <Annonces aujourdhui={versDateIso(new Date())} />;
}

export default function AnnoncesPage() {
  return (
    <>
      <h2>Annonces</h2>
      <Suspense>
        <AnnoncesDuJour />
      </Suspense>
    </>
  );
}
