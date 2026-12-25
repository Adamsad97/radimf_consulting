import type { Metadata } from "next";
import { Suspense } from "react";
import Message from "@/components/ui/Message";
import MyWorkshopsContent from "@/components/workshops/MyWorkshopsContent";

export const metadata: Metadata = {
  title: "Ateliers",
};

export default function MyWorkshopsPage() {
  return (
    <>
      <h2>Ateliers</h2>
      <Suspense fallback={<Message type="info">Chargement des ateliers…</Message>}>
        <MyWorkshopsContent />
      </Suspense>
    </>
  );
}
