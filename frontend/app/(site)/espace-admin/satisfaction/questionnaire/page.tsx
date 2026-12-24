import type { Metadata } from "next";
import EditeurEnquete from "@/components/admin/EditeurEnquete";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Questionnaire de satisfaction",
};

export default function QuestionnaireSatisfactionPage() {
  return (
    <>
      <LienRetour href="/espace-admin/satisfaction">Satisfaction</LienRetour>
      <h2>Questionnaire de satisfaction</h2>
      <EditeurEnquete />
    </>
  );
}
