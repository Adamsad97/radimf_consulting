import MyCaseFileCard from "@/components/my-case-files/MyCaseFileCard";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import Vide from "@/components/ui/Vide";
import { callApi } from "@/lib/api-client";
import type { MyCaseFile } from "@/lib/my-case-files";

/** Démarches de la personne connectée, de la plus récente à la plus ancienne : à placer dans <Suspense>. */
export default async function MyCaseFileListContent() {
  const caseFiles = await callApi<MyCaseFile[]>("GET", "/my-case-files");
  if (!caseFiles.isSuccess) return <ApiFailureMessage failure={caseFiles} signInPath="/connexion" />;
  if (caseFiles.data.length === 0) return <Vide>Aucune démarche en cours.</Vide>;
  return (
    <ul className="case-file-list">
      {caseFiles.data.map((caseFile) => <MyCaseFileCard key={caseFile.id} caseFile={caseFile} />)}
    </ul>
  );
}
