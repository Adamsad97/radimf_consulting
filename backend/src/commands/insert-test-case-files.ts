import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DataSource } from 'typeorm';
import { CaseFileType } from '../case-file-types/case-file-type.entity.js';
import {
  CaseFileEntry,
  CaseFileEntryKind,
  CaseFileStep,
  CaseFileTransfer,
} from '../case-files/case-file-contents.entity.js';
import {
  CaseFileDocument,
  DocumentChannel,
  DocumentStatus,
  RequestedDocument,
} from '../case-files/case-file-document.entity.js';
import { CaseFile, SharingMode } from '../case-files/case-file.entity.js';
import { UploadLink } from '../case-files/upload-link.entity.js';
import { hashSecret } from '../authentication/secret-token.js';
import {
  AgentPermission,
  UserRole,
  UserAccountStatus,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';

/** Tests de la partie « Dossiers » : une agente, une collègue suspendue qu'elle remplace, et deux personnes sans compte. */
const AGENT_ID = '00000000-0000-4000-8000-000000000060';
const SUSPENDED_AGENT_ID = '00000000-0000-4000-8000-000000000061';
const BENEFICIARY_ID = '00000000-0000-4000-8000-000000000062';
const ASSOCIATED_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000063';
/** Sans compte, avec une adresse e-mail : ses liens d'envoi sécurisé. */
const LINK_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000064';
/** Nina Faye (prepare-test-database.ts) : ses démarches, vues depuis son espace. */
const ONLINE_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000044';
/** Mariam Touré (insert-test-messages.ts). */
const MESSAGING_BENEFICIARY_ID = '00000000-0000-4000-8000-000000000065';
/** Inès Martin (prepare-test-database.ts) : consultée pour avis. */
const COLLEAGUE_ID = '00000000-0000-4000-8000-000000000040';

export const TEST_CASE_FILE_ACCOUNTS: Partial<UserAccount>[] = [
  {
    id: AGENT_ID,
    role: UserRole.Agent,
    firstName: 'Sonia',
    lastName: 'Perrin',
    email: 'sonia.p@radimf.exemple',
    staffCode: '70382645P',
    agentPermissions: [AgentPermission.CloseCaseFiles],
  },
  {
    id: SUSPENDED_AGENT_ID,
    role: UserRole.Agent,
    status: UserAccountStatus.Suspended,
    firstName: 'Julie',
    lastName: 'Petit',
    email: 'julie.p@radimf.exemple',
    staffCode: '19463750P',
    substituteAccountId: AGENT_ID,
    suspensionReason: 'Arrêt maladie',
    suspendedAt: new Date(),
  },
  {
    id: BENEFICIARY_ID,
    role: UserRole.Beneficiary,
    status: UserAccountStatus.Invited,
    firstName: 'Modou',
    lastName: 'Sarr',
    email: 'modou.sarr@exemple.fr',
    phoneNumber: '0600000070',
    referentAgentId: AGENT_ID,
  },
  {
    id: ASSOCIATED_BENEFICIARY_ID,
    role: UserRole.Beneficiary,
    status: UserAccountStatus.Invited,
    firstName: 'Khady',
    lastName: 'Sarr',
    phoneNumber: '0600000071',
    referentAgentId: AGENT_ID,
  },
  {
    id: LINK_BENEFICIARY_ID,
    role: UserRole.Beneficiary,
    status: UserAccountStatus.Invited,
    firstName: 'Awa',
    lastName: 'Sow',
    email: 'awa.sow@exemple.fr',
    phoneNumber: '0600000072',
    referentAgentId: AGENT_ID,
  },
];

type TestCaseFile = {
  beneficiaryId?: string;
  isClosed?: boolean;
  agentId?: string;
  sharingMode?: SharingMode;
  hasTransfer?: boolean;
};
/** Un dossier par test qui le modifie : RAD-2026-9101, 9102… et identifiants finissant par 101, 102… */
const TEST_CASE_FILES: TestCaseFile[] = [
  // 101 : consulter, valider, refuser.
  {},
  // 102 : copies numérisées à l'agence.
  {},
  // 103 : partagé pour avis avec Inès Martin.
  { sharingMode: SharingMode.SelectedAgents },
  // 104 : transfert, après un premier transfert.
  { hasTransfer: true },
  // 105 : suppléance.
  { agentId: SUSPENDED_AGENT_ID },
  // 106 : clôture.
  {},
  // 107 : demandes, documents remis, suivi, observations, comptes rendus, lien d'envoi.
  {},
  // 108 : réaffectation par l'administrateur.
  { agentId: SUSPENDED_AGENT_ID },
  // 109 à 111, vus par le bénéficiaire : consultation et envois, « Déposer une pièce », démarche terminée.
  { beneficiaryId: ONLINE_BENEFICIARY_ID, hasTransfer: true },
  { beneficiaryId: ONLINE_BENEFICIARY_ID },
  { beneficiaryId: ONLINE_BENEFICIARY_ID, isClosed: true },
  // 112 : liens d'envoi sécurisé.
  { beneficiaryId: LINK_BENEFICIARY_ID },
  // 113 et 114 : documents joints à un message.
  { beneficiaryId: MESSAGING_BENEFICIARY_ID },
  { beneficiaryId: MESSAGING_BENEFICIARY_ID },
];
/** `lifetimeInDays` négatif : lien expiré. */
const TEST_UPLOAD_LINKS = [
  { token: 'lien-de-test-consultation', lifetimeInDays: 7, usedAt: null },
  { token: 'lien-de-test-envoi', lifetimeInDays: 7, usedAt: null },
  { token: 'lien-de-test-expire', lifetimeInDays: -1, usedAt: null },
  { token: 'lien-de-test-utilise', lifetimeInDays: 7, usedAt: new Date() },
];
const RECEIVED_DOCUMENT_NAMES = ['Justificatif de domicile', 'Titre de séjour'];
const AWAITED_DOCUMENT_NAME = "Photos d'identité";
const STORAGE_KEY = '00000000-0000-4000-8000-000000000900';
export const TEST_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj
trailer<</Root 1 0 R>>
%%EOF`;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

const createId = (number: number) =>
  `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;

/** Dossiers en cours, avec deux pièces reçues et une attendue. Les anciens sont déjà effacés avec les comptes de test. */
export async function insertTestCaseFiles(
  dataSource: DataSource,
  documentsDirectory: string,
): Promise<void> {
  const [{ id: caseFileTypeId, name: title }] = await dataSource
    .getRepository(CaseFileType)
    .find({ order: { createdAt: 'ASC' }, take: 1 });
  await mkdir(documentsDirectory, { recursive: true });

  for (const [
    index,
    {
      beneficiaryId = BENEFICIARY_ID,
      isClosed = false,
      agentId = AGENT_ID,
      sharingMode = SharingMode.Private,
      hasTransfer = false,
    },
  ] of TEST_CASE_FILES.entries()) {
    const number = 101 + index;
    const caseFileId = createId(number);
    const isShared = sharingMode !== SharingMode.Private;
    // Un fichier par dossier : remplacer celui d'un dossier ne touche pas les autres.
    const storageKeys = RECEIVED_DOCUMENT_NAMES.map((_name, position) =>
      STORAGE_KEY.replace(/\d{3}$/, String(number * 2 + position + 600)),
    );
    for (const storageKey of storageKeys)
      await writeFile(join(documentsDirectory, storageKey), TEST_PDF);

    await dataSource.getRepository(CaseFile).save({
      id: caseFileId,
      reference: `RAD-2026-9${number}`,
      beneficiaryId,
      caseFileTypeId,
      title,
      agentId,
      sharingMode,
      sharingQuestion: isShared
        ? 'Les bulletins de salaire suffisent-ils ?'
        : '',
      sharedAt: isShared ? new Date() : null,
      invitedAgents: isShared ? [{ id: COLLEAGUE_ID }] : [],
      associatedBeneficiaries:
        number === 107 ? [{ id: ASSOCIATED_BENEFICIARY_ID }] : [],
      openedAt: new Date(Date.now() - (index + 1) * DAY_IN_MILLISECONDS),
      closedAt: isClosed ? new Date() : null,
    });
    const [firstStepId, secondStepId] = [
      createId(number * 10),
      createId(number * 10 + 1),
    ];
    await dataSource.getRepository(CaseFileStep).insert([
      {
        id: firstStepId,
        caseFileId,
        position: 0,
        title: 'Constitution du dossier',
        expectedDocuments: ['Acte de naissance', 'Avis d’imposition'],
      },
      {
        id: secondStepId,
        caseFileId,
        position: 1,
        title: 'Dépôt de la demande',
        expectedDocuments: [],
      },
    ]);
    const requests = [...RECEIVED_DOCUMENT_NAMES, AWAITED_DOCUMENT_NAME].map(
      (name, position) => ({
        id: createId(number * 100 + position),
        caseFileId,
        stepId: firstStepId,
        name,
        reminderDay: null,
        requestedAt: new Date(Date.now() - DAY_IN_MILLISECONDS + position),
      }),
    );
    await dataSource.getRepository(RequestedDocument).insert(requests);
    await dataSource.getRepository(CaseFileDocument).insert(
      storageKeys.map((storageKey, position) => ({
        caseFileId,
        requestedDocumentId: requests[position].id,
        name: `${requests[position].name}.pdf`,
        mediaType: 'application/pdf',
        sizeInBytes: TEST_PDF.length,
        storageKey,
        channel: DocumentChannel.UploadLink,
      })),
    );
    // Envoyé par la personne sans avoir été demandé, avec le même contenu.
    if (number === 101)
      await dataSource.getRepository(CaseFileDocument).insert({
        caseFileId,
        requestedDocumentId: null,
        name: "Attestation d'hébergement.pdf",
        mediaType: 'application/pdf',
        sizeInBytes: TEST_PDF.length,
        storageKey: storageKeys[0],
        channel: DocumentChannel.UploadLink,
      });
    if (beneficiaryId === ONLINE_BENEFICIARY_ID)
      await insertContentsSeenOnline(
        dataSource,
        caseFileId,
        requests[2].id,
        storageKeys[0],
      );
    if (hasTransfer)
      await dataSource.getRepository(CaseFileTransfer).insert({
        caseFileId,
        authorId: SUSPENDED_AGENT_ID,
        previousAgentId: SUSPENDED_AGENT_ID,
        newAgentId: AGENT_ID,
        note: "Premier rendez-vous fait, reste l'acte de naissance à recevoir.",
        isBeneficiaryInformed: true,
      });
  }
  await dataSource.getRepository(UploadLink).insert(
    TEST_UPLOAD_LINKS.map(({ token, lifetimeInDays, usedAt }) => ({
      tokenHash: hashSecret(token),
      caseFileId: createId(112),
      expiresAt: new Date(Date.now() + lifetimeInDays * DAY_IN_MILLISECONDS),
      usedAt,
    })),
  );
}

/** Une pièce refusée, un document remis par l'agence, un compte rendu et une observation interne, que la personne ne doit pas voir. */
async function insertContentsSeenOnline(
  dataSource: DataSource,
  caseFileId: string,
  refusedRequestId: string,
  storageKey: string,
): Promise<void> {
  const document = {
    caseFileId,
    mediaType: 'application/pdf',
    sizeInBytes: TEST_PDF.length,
  };
  await dataSource.getRepository(CaseFileDocument).insert([
    {
      ...document,
      requestedDocumentId: refusedRequestId,
      name: 'photo-floue.pdf',
      storageKey: null,
      channel: DocumentChannel.Online,
      status: DocumentStatus.Refused,
      refusalReason: 'Document illisible',
    },
    {
      ...document,
      name: 'Récépissé de dépôt.pdf',
      storageKey,
      channel: DocumentChannel.ProvidedByAgency,
    },
  ]);
  const entry = { caseFileId, authorId: AGENT_ID };
  await dataSource.getRepository(CaseFileEntry).insert([
    {
      ...entry,
      kind: CaseFileEntryKind.Report,
      title: 'Premier rendez-vous',
      text: 'Liste des pièces à réunir remise.',
    },
    {
      ...entry,
      kind: CaseFileEntryKind.InternalNote,
      title: '',
      text: 'Observation réservée aux agents.',
    },
  ]);
}
