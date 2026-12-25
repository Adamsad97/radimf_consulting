import type { Metadata } from "next";
import { Suspense } from "react";
import SurveyEditorContent from "@/components/satisfaction/SurveyEditorContent";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Questionnaire de satisfaction",
};

export default function SurveyEditorPage() {
  return (
    <>
      <LienRetour href="/espace-admin/satisfaction">Satisfaction</LienRetour>
      <h2>Questionnaire de satisfaction</h2>
      <Suspense fallback={<Message type="info">Chargement du questionnaire…</Message>}>
        <SurveyEditorContent />
      </Suspense>
    </>
  );
}
