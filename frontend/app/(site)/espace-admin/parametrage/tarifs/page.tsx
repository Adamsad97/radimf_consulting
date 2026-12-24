import type { Metadata } from "next";
import PrestationsTarifs from "@/components/admin/PrestationsTarifs";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Prestations et tarifs",
};

export default function PrestationsTarifsPage() {
  return (
    <>
      <LienRetour href="/espace-admin/parametrage">Paramétrage</LienRetour>
      <h2>Prestations et tarifs</h2>
      <PrestationsTarifs />
    </>
  );
}
