import type { Metadata } from "next";
import { Suspense } from "react";
import SatisfactionContent from "@/components/satisfaction/SatisfactionContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Satisfaction",
};

export default function SatisfactionPage() {
  return (
    <>
      <h2>Satisfaction</h2>
      <Suspense fallback={<Message type="info">Chargement de la satisfaction…</Message>}>
        <SatisfactionContent />
      </Suspense>
    </>
  );
}
