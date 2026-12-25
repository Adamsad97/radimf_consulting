import type { Metadata } from "next";
import { Suspense } from "react";
import MySurveysContent from "@/components/satisfaction/MySurveysContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Donner mon avis",
};

export default function MySurveysPage() {
  return (
    <>
      <h2>Donner mon avis</h2>
      <Suspense fallback={<Message type="info">Chargement de vos avis…</Message>}>
        <MySurveysContent />
      </Suspense>
    </>
  );
}
