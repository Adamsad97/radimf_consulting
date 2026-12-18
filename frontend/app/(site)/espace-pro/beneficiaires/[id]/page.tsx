import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import FicheBeneficiaire from "@/components/beneficiaires/FicheBeneficiaire";
import Message from "@/components/ui/Message";
import { trouverBeneficiaire } from "@/lib/beneficiaires";
import { dossiersDe, historiqueDe } from "@/lib/fiche-beneficiaire";

export const metadata: Metadata = {
  title: "Fiche bénéficiaire",
};

/**
 * Fiche d'un bénéficiaire. Les fiches sont privées et connues seulement à la
 * visite : la lecture de l'identifiant est placée dans <Suspense> (Next.js 16).
 */
export default function FichePage({ params }: PageProps<"/espace-pro/beneficiaires/[id]">) {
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
        <p>Ce bénéficiaire n&apos;existe pas ou ne vous est pas accessible.</p>
        <Link href="/espace-pro/beneficiaires" className="btn">
          Retour aux bénéficiaires
        </Link>
      </>
    );
  }
  return <FicheBeneficiaire beneficiaire={beneficiaire} dossiers={dossiersDe(id)} historique={historiqueDe(id)} />;
}
