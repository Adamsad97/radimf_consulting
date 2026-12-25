import OtherDocumentForm from "@/components/my-case-files/OtherDocumentForm";
import RequestedDocumentList from "@/components/my-case-files/RequestedDocumentList";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import Vide from "@/components/ui/Vide";
import { callApi } from "@/lib/api-client";
import type { MyCaseFile } from "@/lib/my-case-files";
import type { PublicSettings } from "@/lib/public-settings";

/** Documents encore attendus, toutes démarches confondues, et envoi d'un autre document : à placer dans <Suspense>. */
export default async function DepositContent() {
  const [caseFiles, settings] = await Promise.all([
    callApi<MyCaseFile[]>("GET", "/my-case-files"),
    callApi<PublicSettings>("GET", "/public-settings"),
  ]);
  if (!caseFiles.isSuccess) return <ApiFailureMessage failure={caseFiles} signInPath="/connexion" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion" />;
  const rules = settings.data.acceptedDocuments;
  const openCaseFiles = caseFiles.data.filter(({ closedAt }) => !closedAt);

  return (
    <>
      <h3>Documents demandés par RADIMF</h3>
      <RequestedDocumentList canSend rules={rules} emptyText="Aucun document demandé pour le moment."
        requests={openCaseFiles.flatMap(({ id, title, requestedDocuments }) => requestedDocuments
          .filter(({ status }) => status === "awaited").map((request) => ({ ...request, caseFileId: id, caseFileTitle: title })))} />

      <h3>Autre document</h3>
      {openCaseFiles.length > 0
        ? <OtherDocumentForm caseFiles={openCaseFiles.map(({ id, reference, title }) => ({ id, reference, title }))} rules={rules} />
        : <Vide>Vous n&apos;avez pas de démarche en cours : contactez l&apos;agence pour transmettre un document.</Vide>}
    </>
  );
}
