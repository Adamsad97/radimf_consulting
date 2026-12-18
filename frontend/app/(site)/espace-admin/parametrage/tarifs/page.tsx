import type { Metadata } from "next";
import Link from "next/link";
import PrestationsTarifs from "@/components/admin/PrestationsTarifs";

export const metadata: Metadata = {
  title: "Prestations et tarifs",
};

export default function PrestationsTarifsPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">
        ← Paramétrage
      </Link>
      <h2>Prestations et tarifs</h2>
      <PrestationsTarifs />
    </>
  );
}
