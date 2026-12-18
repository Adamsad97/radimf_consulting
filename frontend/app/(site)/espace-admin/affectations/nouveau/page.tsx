import type { Metadata } from "next";
import Link from "next/link";
import NouveauBeneficiaireAffecte from "@/components/admin/NouveauBeneficiaireAffecte";

export const metadata: Metadata = {
  title: "Nouveau bénéficiaire",
};

export default function NouveauBeneficiaireAdminPage() {
  return (
    <>
      <Link href="/espace-admin/affectations" className="retour">
        ← Affectations
      </Link>
      <h2>Nouveau bénéficiaire</h2>
      <NouveauBeneficiaireAffecte />
    </>
  );
}
