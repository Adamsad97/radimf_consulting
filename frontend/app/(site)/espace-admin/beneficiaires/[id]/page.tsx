import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import FicheBeneficiaireAdmin from "@/components/admin/FicheBeneficiaireAdmin";
import Message from "@/components/ui/Message";
import { trouverBeneficiaire } from "@/lib/beneficiaires";
import { historiqueDe } from "@/lib/fiche-beneficiaire";

export const metadata: Metadata = {
  title: "Fiche bénéficiaire",
};

/** Fiche d'un bénéficiaire (administration). L'identifiant est lu dans <Suspense> (Next.js 16). */
export default function FicheAdminPage({ params }: PageProps<"/espace-admin/beneficiaires/[id]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement de la fiche…</Message>}>
      {params.then(({ id }) => (
        <ContenuFiche id={decodeURIComponent(id)} />
      ))}
    </Suspense>
  );
}

function ContenuFiche({ id }: { id: string }) {
  const beneficiaire = trouverBeneficiaire(id);
  if (!beneficiaire) {
    return (
      <>
        <h2>Fiche introuvable</h2>
        <p>Ce bénéficiaire n&apos;existe pas.</p>
        <Link href="/espace-admin/beneficiaires" className="btn">Retour aux bénéficiaires</Link>
      </>
    );
  }
  return <FicheBeneficiaireAdmin beneficiaire={beneficiaire} historique={historiqueDe(id)} />;
}
