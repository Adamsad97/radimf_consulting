import type { CaseFileEntry, CaseFileStep, RequestedDocument } from "@/lib/case-files";

/** Démarches du bénéficiaire connecté : l'API n'y met ni observations internes, ni avis, ni notes de transmission. */
export type MyRequestedDocument = Pick<RequestedDocument, "id" | "name" | "status" | "refusalReason">;
export type MyCaseFile = {
  id: string;
  reference: string;
  title: string;
  /** « Aïcha D. ». */
  agentName: string;
  /** Dernier changement d'agent dont la personne a été informée. */
  agentChange: { previousAgentName: string; changedAt: string } | null;
  openedAt: string;
  closedAt: string | null;
  archivedAt: string | null;
  steps: CaseFileStep[];
  requestedDocuments: MyRequestedDocument[];
  additionalDocuments: { id: string; name: string; sentAt: string }[];
  reports: Omit<CaseFileEntry, "author">[];
};

export type MyDocuments = {
  providedDocuments: { id: string; name: string; mediaType: string; sizeInBytes: number; providedAt: string; caseFileReference: string }[];
  /** Trace des envois : le fichier ne peut plus être ouvert. */
  sentDocuments: {
    id: string;
    name: string;
    requestedDocumentName: string | null;
    status: "received" | "verified" | "refused";
    sentAt: string;
    caseFileReference: string;
  }[];
};
