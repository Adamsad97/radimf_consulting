import type { Metadata } from "next";
import { Suspense } from "react";
import BeneficiaryRecord from "@/components/beneficiaries/BeneficiaryRecord";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Fiche bénéficiaire",
};

/** Fiche d'un bénéficiaire : privée et lue à la visite, donc placée dans <Suspense> avec la lecture de l'identifiant (Next.js 16). */
export default function BeneficiaryRecordPage({ params }: PageProps<"/espace-pro/beneficiaires/[id]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement de la fiche…</Message>}>
      {params.then(({ id }) => <BeneficiaryRecord beneficiaryId={decodeURIComponent(id)} listPath="/espace-pro/beneficiaires" />)}
    </Suspense>
  );
}
