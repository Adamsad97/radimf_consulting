import ProvidedDocumentList from "@/components/documents/ProvidedDocumentList";
import SentDocumentHistory from "@/components/documents/SentDocumentHistory";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { MyDocuments } from "@/lib/my-case-files";

/** Documents remis par RADIMF et trace des envois : à placer dans <Suspense>. */
export default async function MyDocumentsContent() {
  const documents = await callApi<MyDocuments>("GET", "/my-documents");
  if (!documents.isSuccess) return <ApiFailureMessage failure={documents} signInPath="/connexion" />;
  return (
    <>
      <h3>Documents de RADIMF</h3>
      <ProvidedDocumentList documents={documents.data.providedDocuments} />

      <h3 id="mes-envois" className="section-titre">
        Mes envois
      </h3>
      <p className="hint">
        Pour protéger vos informations, les documents envoyés ne peuvent plus être
        ouverts : seule la trace de l&apos;envoi est conservée.
      </p>
      <SentDocumentHistory documents={documents.data.sentDocuments} />
    </>
  );
}
