import type { Metadata } from "next";
import Link from "next/link";
import ConservationDonnees from "@/components/admin/ConservationDonnees";

export const metadata: Metadata = {
  title: "Conservation des données",
};

export default function ConservationPage() {
  return (
    <>
      <Link href="/espace-admin/parametrage" className="retour">← Paramétrage</Link>
      <h2>Conservation des données</h2>
      <ConservationDonnees />
    </>
  );
}
