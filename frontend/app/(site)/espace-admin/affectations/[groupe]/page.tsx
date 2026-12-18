import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import GroupeAffectation from "@/components/admin/GroupeAffectation";
import Message from "@/components/ui/Message";
import { groupeExiste } from "@/lib/affectations";

export const metadata: Metadata = {
  title: "Bénéficiaires d'un agent",
};

/**
 * Bénéficiaires d'un agent (ou non affectés), à réaffecter.
 * L'agent est lu dans l'adresse : lecture placée dans <Suspense> (Next.js 16).
 */
export default function GroupeAffectationPage({ params }: PageProps<"/espace-admin/affectations/[groupe]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement des bénéficiaires…</Message>}>
      {params.then(({ groupe }) => (
        <ContenuGroupe groupe={decodeURIComponent(groupe)} />
      ))}
    </Suspense>
  );
}

function ContenuGroupe({ groupe }: { groupe: string }) {
  if (!groupeExiste(groupe)) {
    return (
      <>
        <h2>Agent introuvable</h2>
        <p>Cet agent n&apos;existe pas.</p>
        <Link href="/espace-admin/affectations" className="btn">
          Retour aux affectations
        </Link>
      </>
    );
  }
  // Une page neuve pour chaque agent (aucune case cochée ne passe d'un agent à l'autre).
  return <GroupeAffectation key={groupe} groupe={groupe} />;
}
