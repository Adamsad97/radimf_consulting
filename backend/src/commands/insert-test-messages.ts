import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { In, type DataSource } from 'typeorm';
import {
  Conversation,
  ConversationMessage,
} from '../conversations/conversation.entity.js';
import {
  Notification,
  NotificationKind,
} from '../notifications/notification.entity.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { TEST_PDF } from './insert-test-case-files.js';

/** Tests de la messagerie et des notifications : deux personnes avec un compte, suivies par Inès Martin (prepare-test-database.ts). */
const AGENT_ID = '00000000-0000-4000-8000-000000000040';
const MESSAGING_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000065';
const NOTIFIED_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000066';
/** Un dossier en cours de la première personne (insert-test-case-files.ts). */
const CASE_FILE_ID = '00000000-0000-4000-8000-000000000113';
const STORAGE_KEY = '00000000-0000-4000-8000-000000000950';
const HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

export const TEST_MESSAGING_ACCOUNTS: Partial<UserAccount>[] = [
  {
    id: MESSAGING_BENEFICIARY_ID,
    role: UserRole.Beneficiary,
    firstName: 'Mariam',
    lastName: 'Touré',
    email: 'mariam@exemple.fr',
    phoneNumber: '0600000080',
    referentAgentId: AGENT_ID,
  },
  {
    id: NOTIFIED_BENEFICIARY_ID,
    role: UserRole.Beneficiary,
    firstName: 'Penda',
    lastName: 'Ba',
    email: 'penda@exemple.fr',
    phoneNumber: '0600000081',
    referentAgentId: AGENT_ID,
  },
];

const inPast = (hours: number) =>
  new Date(Date.now() - hours * HOUR_IN_MILLISECONDS);

/** Remplace les échanges et les notifications des essais précédents. */
export async function resetTestMessages(
  dataSource: DataSource,
  accountIds: string[],
  documentsDirectory: string,
): Promise<void> {
  const conversationRepository = dataSource.getRepository(Conversation);
  await conversationRepository.delete({ beneficiaryId: In(accountIds) });
  await dataSource
    .getRepository(Notification)
    .delete({ recipientId: In(accountIds) });
  await writeFile(join(documentsDirectory, STORAGE_KEY), TEST_PDF);

  const [linkedConversation, otherConversation] =
    await conversationRepository.save([
      {
        beneficiaryId: MESSAGING_BENEFICIARY_ID,
        caseFileId: CASE_FILE_ID,
        subject: 'Pièces à fournir',
        lastMessageAt: inPast(1),
      },
      {
        beneficiaryId: MESSAGING_BENEFICIARY_ID,
        caseFileId: null,
        subject: 'Question sur les ateliers',
        lastMessageAt: inPast(20),
      },
    ]);
  const fromBeneficiary = {
    authorId: MESSAGING_BENEFICIARY_ID,
    isFromStaff: false,
  };
  await dataSource.getRepository(ConversationMessage).insert([
    {
      ...fromBeneficiary,
      conversationId: linkedConversation.id,
      text: 'Bonjour, que dois-je apporter ?',
      sentAt: inPast(2),
      readAt: inPast(1),
    },
    {
      conversationId: linkedConversation.id,
      authorId: AGENT_ID,
      isFromStaff: true,
      text: 'Bonjour, voici la liste des pièces.',
      sentAt: inPast(1),
      attachmentName: 'Liste des pièces.pdf',
      attachmentMediaType: 'application/pdf',
      attachmentSizeInBytes: TEST_PDF.length,
      attachmentStorageKey: STORAGE_KEY,
    },
    {
      ...fromBeneficiary,
      conversationId: otherConversation.id,
      text: 'Les ateliers sont-ils ouverts à tous ?',
      sentAt: inPast(20),
    },
  ]);
  // Sept notifications, dont les deux plus anciennes déjà lues.
  await dataSource.getRepository(Notification).insert(
    [
      NotificationKind.Appointment,
      NotificationKind.CaseFile,
      NotificationKind.Document,
      NotificationKind.Message,
      NotificationKind.Assignment,
      NotificationKind.Workshop,
      NotificationKind.Information,
    ].map((kind, index) => ({
      recipientId: NOTIFIED_BENEFICIARY_ID,
      kind,
      text: `Information n° ${7 - index}`,
      path: '/espace-beneficiaire/rendez-vous',
      createdAt: inPast(index + 1),
      readAt: index >= 5 ? inPast(index) : null,
    })),
  );
}
