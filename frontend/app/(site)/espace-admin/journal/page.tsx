import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import Journal from "@/components/admin/Journal";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Journal d'activité",
};

export default function JournalPage() {
  return (
    <>
      <h2>Journal d&apos;activité</h2>
      <Suspense fallback={<Message type="info">Chargement du journal…</Message>}>
        <JournalDuJour />
      </Suspense>
    </>
  );
}

/** Next.js 16 (Cache Components) : `await io()` avant `new Date()`, dans <Suspense>. */
async function JournalDuJour() {
  await io();
  return <Journal maintenant={new Date().toISOString()} />;
}
