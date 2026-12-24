import type { ContactDetails, PersonName } from "@/lib/person";

/** Bénéficiaire lu dans l'API : ses coordonnées sont complètes pour l'agent qui le suit, masquées pour l'administrateur. */
export type Beneficiary = PersonName & {
  id: string;
  email: string | null;
  phoneNumber: string | null;
  areContactDetailsMasked: boolean;
  hasAccount: boolean;
  /** Invitation envoyée, dont le lien est encore valable. */
  isInvitationPending: boolean;
  latestCaseFileReference: string | null;
  /** Absent : personne non affectée. */
  referentAgent: (PersonName & { id: string }) | null;
  /** Droit à l'effacement : nom et coordonnées effacés. */
  anonymizedAt: string | null;
};
export type BeneficiaryPrivateField = "email" | "phoneNumber";
export type BeneficiaryPage = { beneficiaries: Beneficiary[]; totalCount: number };
/** `referentAgentId` : choisi par un administrateur seulement ; un agent devient lui-même le référent. */
export type NewBeneficiary = ContactDetails & { referentAgentId: string; sendInvitation: boolean };

export const beneficiarySituations = {
  "with-account": "Avec un compte en ligne",
  "without-account": "Sans compte en ligne",
  "without-email": "Sans adresse e-mail",
};
/** Bénéficiaires sans agent référent. */
export const UNASSIGNED = "unassigned";
/** En dessous, l'API refuse la recherche. */
export const MINIMUM_SEARCH_LENGTH = 2;

/** Texte vide : pas de filtre. */
export type BeneficiaryFilters = {
  search: string;
  /** Identifiant d'un agent, ou UNASSIGNED. */
  referentAgentId: string;
  situation: keyof typeof beneficiarySituations | "";
  page: number;
  pageSize: number;
};

/** Adresse de la recherche dans l'API ; un texte trop court est ignoré. */
export function getBeneficiariesPath({ search, page, pageSize, ...filters }: BeneficiaryFilters): string {
  const text = search.trim();
  return `/beneficiaries?${new URLSearchParams({
    ...filters, search: text.length < MINIMUM_SEARCH_LENGTH ? "" : text, page: String(page), pageSize: String(pageSize),
  })}`;
}

export type CaseFileSummary = {
  id: string;
  reference: string;
  title: string;
  agent: PersonName;
  closedAt: string | null;
  archivedAt: string | null;
};
export type CaseFilePage = { caseFiles: CaseFileSummary[]; totalCount: number };
export type CaseFileType = { id: string; name: string };

/** `occurredAt` : heure de l'agence, « 2027-01-05 09:30 ». `agentName` est nul pour un document reçu. */
export type SupportEvent = { occurredAt: string; label: string; agentName: string | null };

export type RegisteredWorkshop = {
  sessionId: string;
  title: string;
  day: string;
  startTime: string;
  endTime: string;
  isCancelled: boolean;
  isOnWaitingList: boolean;
  attendance: "present" | "absent" | null;
};
