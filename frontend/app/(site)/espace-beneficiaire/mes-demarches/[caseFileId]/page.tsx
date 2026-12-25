import type { Metadata } from "next";
import { Suspense } from "react";
import MyCaseFileContent from "@/components/my-case-files/MyCaseFileContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Détail du dossier",
};

/** Démarche du bénéficiaire : privée et lue à la visite, donc placée dans <Suspense> avec la lecture de l'identifiant (Next.js 16). */
export default function MyCaseFilePage({ params }: PageProps<"/espace-beneficiaire/mes-demarches/[caseFileId]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement du dossier…</Message>}>
      {params.then(({ caseFileId }) => <MyCaseFileContent caseFileId={decodeURIComponent(caseFileId)} />)}
    </Suspense>
  );
}
