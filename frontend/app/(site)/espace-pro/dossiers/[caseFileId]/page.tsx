import type { Metadata } from "next";
import { Suspense } from "react";
import CaseFileContent from "@/components/case-files/CaseFileContent";
import Message from "@/components/ui/Message";

export const metadata: Metadata = {
  title: "Dossier",
};

/** Dossier vu par l'agent : privé et lu à la visite, donc placé dans <Suspense> avec la lecture de l'identifiant (Next.js 16). */
export default function CaseFilePage({ params }: PageProps<"/espace-pro/dossiers/[caseFileId]">) {
  return (
    <Suspense fallback={<Message type="info">Chargement du dossier…</Message>}>
      {params.then(({ caseFileId }) => <CaseFileContent caseFileId={decodeURIComponent(caseFileId)} />)}
    </Suspense>
  );
}
