"use client";

import RequestedDocumentRow, { type CaseFileRequest } from "@/components/my-case-files/RequestedDocumentRow";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import Vide from "@/components/ui/Vide";
import type { AcceptedDocuments } from "@/lib/accepted-documents";

type Props = {
  requests: CaseFileRequest[];
  /** Démarche en cours. */
  canSend: boolean;
  rules: AcceptedDocuments;
  emptyText: string;
};

/** Documents demandés par RADIMF ; ceux à envoyer se joignent directement sur leur ligne. */
export default function RequestedDocumentList({ requests, emptyText, ...rowProps }: Props) {
  // Au-dessus de la liste : une ligne envoyée peut disparaître (« Déposer une pièce »).
  const feedback = useActionFeedback();
  return (
    <>
      {feedback.message}
      {requests.length > 0 ? (
        <ul className="demandes grouped-rows">
          {requests.map((request) => <RequestedDocumentRow key={request.id} {...rowProps} request={request} feedback={feedback} />)}
        </ul>
      ) : <Vide>{emptyText}</Vide>}
    </>
  );
}
