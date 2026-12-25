import type { PersonName } from "@/lib/person";

/** Messagerie, vue par un bénéficiaire ou par un agent. `isMine` : écrit de son côté (par l'agence, pour un agent). */
type ConversationIdentity = {
  id: string;
  subject: string;
  caseFile: { id: string; reference: string } | null;
  /** Donné aux agents seulement. */
  beneficiary?: PersonName & { id: string };
};
export type ConversationSummary = ConversationIdentity & {
  unreadCount: number;
  lastMessage?: { isMine: boolean; excerpt: string; attachmentName: string | null };
};
export type ConversationPage = { conversations: ConversationSummary[]; totalCount: number };

export type ConversationMessage = {
  id: string;
  isMine: boolean;
  /** Nul pour un bénéficiaire : il écrit à l'agence, et non à un agent. */
  authorName: string | null;
  text: string;
  sentAt: string;
  attachment: {
    name: string;
    mediaType: string;
    sizeInBytes: number;
    /** Faux pour un document envoyé par un bénéficiaire : il est dans son dossier. */
    isDownloadable: boolean;
    /** Dossier qui a reçu le document, donné aux agents. */
    caseFileId?: string;
  } | null;
};
export type Conversation = ConversationIdentity & { messages: ConversationMessage[] };

export type NewConversation = { beneficiaryId?: string; caseFileId?: string; subject: string; text: string };
export type WrittenNotification = { beneficiaryId: string; text: string; isEmailed: boolean };
/** Démarche en cours proposée au choix. */
export type CaseFileChoice = { id: string; reference: string; title: string };

export const MAXIMUM_MESSAGE_LENGTH = 5000;
export const CONVERSATIONS_PER_PAGE = 10;
