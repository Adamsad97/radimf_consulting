import type { Metadata } from "next";
import NouveauBeneficiaireAffecte from "@/components/admin/NouveauBeneficiaireAffecte";
import LienRetour from "@/components/ui/LienRetour";

export const metadata: Metadata = {
  title: "Nouveau bénéficiaire",
};

export default function NouveauBeneficiaireAdminPage() {
  return (
    <>
      <LienRetour href="/espace-admin/affectations">Affectations</LienRetour>
      <h2>Nouveau bénéficiaire</h2>
      <NouveauBeneficiaireAffecte />
    </>
  );
}
