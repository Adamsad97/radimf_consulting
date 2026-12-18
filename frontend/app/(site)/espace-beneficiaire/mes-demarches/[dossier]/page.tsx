import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import DetailDossier from "@/components/demarches/DetailDossier";
import Message from "@/components/ui/Message";
import { trouverDossier } from "@/lib/mes-dossiers";

export const metadata: Metadata = {
  title: "Détail du dossier",
};

/**
 * Détail d'un dossier du bénéficiaire.
 * Les dossiers sont privés et connus seulement à la visite : la lecture de
 * l'identifiant est placée dans <Suspense> (règle Next.js 16 avec Cache Components).
 */
export default function DossierPage({
  params,
}: PageProps<"/espace-beneficiaire/mes-demarches/[dossier]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement du dossier…</Message>}>
      {params.then(({ dossier }) => (
        <ContenuDossier id={decodeURIComponent(dossier)} />
      ))}
    </Suspense>
  );
}

function ContenuDossier({ id }: { id: string }) {
  const dossier = trouverDossier(id);
  if (!dossier) {
    return (
      <>
        <h2>Dossier introuvable</h2>
        <p>Ce dossier n&apos;existe pas ou ne vous est pas accessible.</p>
        <Link href="/espace-beneficiaire/mes-demarches" className="btn">
          Retour à mes démarches
        </Link>
      </>
    );
  }
  return <DetailDossier dossier={dossier} />;
}
