import type { Metadata } from "next";
import ConservationDonnees from "@/components/admin/ConservationDonnees";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Conservation des données",
};

export default function ConservationPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Conservation des données</h2>
      <ConservationDonnees />
    </>
  );
}
