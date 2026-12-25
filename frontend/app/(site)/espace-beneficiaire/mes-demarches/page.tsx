import type { Metadata } from "next";
import { Suspense } from "react";
import MyCaseFileListContent from "@/components/my-case-files/MyCaseFileListContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Mes démarches",
};

export default function MyCaseFilesPage() {
  return (
    <>
      <h2>Mes démarches</h2>
      <Suspense fallback={<Message type="info">Chargement de vos démarches…</Message>}>
        <MyCaseFileListContent />
      </Suspense>
    </>
  );
}
