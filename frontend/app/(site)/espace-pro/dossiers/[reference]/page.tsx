import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import DetailDossierAgent from "@/components/dossiers/DetailDossierAgent";
import Message from "@/components/ui/Message";
import { accesDossier } from "@/lib/dossiers-agent";

export const metadata: Metadata = {
  title: "Dossier",
};

/**
 * Dossier vu par l'agent. Les dossiers sont privés et connus seulement à la
 * visite : la lecture de la référence est placée dans <Suspense> (Next.js 16).
 */
export default function DossierAgentPage({ params }: PageProps<"/espace-pro/dossiers/[reference]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement du dossier…</Message>}>
      {params.then(({ reference }) => (
        <ContenuDossier reference={decodeURIComponent(reference)} />
      ))}
    </Suspense>
  );
}

function ContenuDossier({ reference }: { reference: string }) {
  // Son dossier (modifiable) ou celui d'un collègue partagé pour avis (consultation seule).
  const acces = accesDossier(reference);
  if (!acces) {
    return (
      <>
        <h2>Dossier introuvable</h2>
        <p>Ce dossier n&apos;existe pas ou ne vous est pas accessible.</p>
        <Link href="/espace-pro/dossiers" className="btn">
          Retour aux dossiers
        </Link>
      </>
    );
  }
  return <DetailDossierAgent dossier={acces.dossier} lecture={acces.lecture} />;
}
