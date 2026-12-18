import type { Metadata } from "next";
import Link from "next/link";
import EditeurEnquete from "@/components/admin/EditeurEnquete";

export const metadata: Metadata = {
  title: "Questionnaire de satisfaction",
};

export default function QuestionnaireSatisfactionPage() {
  return (
    <>
      <Link href="/espace-admin/satisfaction" className="retour">← Satisfaction</Link>
      <h2>Questionnaire de satisfaction</h2>
      <EditeurEnquete />
    </>
  );
}
