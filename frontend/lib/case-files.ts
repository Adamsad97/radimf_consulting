import type { PersonName } from "@/lib/person";

/** Dossiers lus dans l'API : chaque agent ne reçoit que les siens, ceux qu'il reprend en suppléance et ceux partagés avec lui. */
type Person = PersonName & { id: string };
/** `substitute` : remplace l'agent suspendu, sans transférer ni clôturer. `invited` : lecture seule, pour avis. `supervision` : administrateur. */
type CaseFileAccess = "responsible" | "substitute" | "invited" | "supervision";
type SharingMode = "private" | "all_agents" | "selected_agents";

export type CaseFileSummary = {
  id: string;
  reference: string;
  title: string;
  beneficiary: Person;
  agent: Person & { status: "invited" | "active" | "suspended" | "deactivated" };
  openedAt: string;
  closedAt: string | null;
  /** Contenu supprimé à la fin de la durée de conservation. */
  archivedAt: string | null;
  sharingMode: SharingMode;
  access: CaseFileAccess;
  /** Nul quand toutes les étapes sont terminées. */
  currentStepTitle: string | null;
  documentToVerifyCount: number;
};
export type CaseFilePage = { caseFiles: CaseFileSummary[]; totalCount: number };

export type CaseFileStep = { id: string; title: string; completedAt: string | null; isCurrent: boolean };
export type CaseFileDocument = {
  id: string;
  name: string;
  mediaType: string;
  sizeInBytes: number;
  channel: "online" | "upload_link" | "agency" | "provided_by_agency";
  receivedAt: string;
  isFileAvailable: boolean;
};
export type RequestedDocument = {
  id: string;
  stepId: string;
  name: string;
  /** Jour de la relance automatique ; nul une fois envoyée. */
  reminderDay: string | null;
  /** Une pièce refusée est de nouveau attendue, avec le motif du refus. */
  status: "awaited" | "received" | "verified";
  refusalReason: string | null;
  document: CaseFileDocument | null;
};
export type CaseFileEntry = { id: string; title: string | null; text: string; author: Person; createdAt: string };
export type FollowUpAction = { id: string; day: string; action: string; isDone: boolean };
export type Transfer = { id: string; author: Person; previousAgent: Person; newAgent: Person; note: string; transferredAt: string };
export type Sharing = { mode: SharingMode; question: string; sharedAt: string | null; invitedAgents: Person[] };

export type CaseFile = Omit<CaseFileSummary, "beneficiary"> & {
  /** Sans coordonnées pour un collègue consulté pour avis. */
  beneficiary: Person & { hasAccount: boolean; email?: string | null };
  associatedBeneficiaries: Person[];
  steps: CaseFileStep[];
  /** Pièces habituelles de l'étape en cours, pas encore demandées. */
  suggestedDocuments: string[];
  requestedDocuments: RequestedDocument[];
  additionalDocuments: CaseFileDocument[];
  providedDocuments: CaseFileDocument[];
  uploadLinkExpiresAt: string | null;
  followUpActions: FollowUpAction[];
  internalNotes: CaseFileEntry[];
  reports: CaseFileEntry[];
  sharing: Sharing;
  opinions: CaseFileEntry[];
  transfers: Transfer[];
};

export type NewTransfer = { agentId: string; note: string; isBeneficiaryInformed: boolean };
export type NewSharing = { mode: SharingMode; invitedAgentIds: string[]; question: string };

export const caseFileTabs = { open: "En cours", closed: "Clôturés", shared: "Partagés avec moi" };
export type CaseFileTab = keyof typeof caseFileTabs;
/** Texte vide : pas de filtre. */
export type CaseFileFilters = { tab: CaseFileTab | ""; search: string; agentId: string; order: "newest" | "oldest"; page: number; pageSize: number };

export const getCaseFilesPath = ({ page, pageSize, ...filters }: CaseFileFilters) =>
  `/case-files?${new URLSearchParams({ ...filters, page: String(page), pageSize: String(pageSize) })}`;
/** Adresse d'un document du dossier dans l'espace agent. */
export const getDocumentUrl = (caseFileId: string, documentId: string) => `/espace-pro/dossiers/${caseFileId}/documents/${documentId}`;
