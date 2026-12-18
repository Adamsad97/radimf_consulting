import type { Metadata } from "next";
import Link from "next/link";
import CoordonneesAgence from "@/components/admin/CoordonneesAgence";

export const metadata: Metadata = {
  title: "Coordonnées de l'agence",
};

export default function CoordonneesAgencePage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Coordonnées de l&apos;agence</h2>
      <CoordonneesAgence />
    </>
  );
}
