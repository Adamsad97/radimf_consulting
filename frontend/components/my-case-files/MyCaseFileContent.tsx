import Link from "next/link";
import MyCaseFileDetails from "@/components/my-case-files/MyCaseFileDetails";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { MyCaseFile } from "@/lib/my-case-files";
import type { PublicSettings } from "@/lib/public-settings";

/** Démarche de la personne connectée : à placer dans <Suspense>. */
export default async function MyCaseFileContent({ caseFileId }: { caseFileId: string }) {
  const [caseFile, settings] = await Promise.all([
    callApi<MyCaseFile>("GET", `/my-case-files/${encodeURIComponent(caseFileId)}`),
    callApi<PublicSettings>("GET", "/public-settings"),
  ]);
  // 400 : l'adresse ne contient pas un identifiant valable.
  if (!caseFile.isSuccess && [400, 404].includes(caseFile.status)) {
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
  if (!caseFile.isSuccess) return <ApiFailureMessage failure={caseFile} signInPath="/connexion" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion" />;
  return <MyCaseFileDetails caseFile={caseFile.data} rules={settings.data.acceptedDocuments} />;
}
