import type { Metadata } from "next";
import CoordonneesAgence from "@/components/admin/CoordonneesAgence";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Coordonnées de l'agence",
};

export default function CoordonneesAgencePage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Coordonnées de l&apos;agence</h2>
      <CoordonneesAgence />
    </>
  );
}
