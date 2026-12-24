import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  In,
  IsNull,
  MoreThan,
  type DataSource,
  type EntityManager,
} from 'typeorm';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import { CaseFileType } from '../case-file-types/case-file-type.entity.js';
import { createSearchPattern } from '../database/create-search-pattern.js';
import { getParisToday } from '../date-time/paris-time.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  AgentPermission,
  getFullName,
  getShortName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import {
  CaseFileAccessService,
  FOLLOWED_BY_VIEWER,
  SHARED_WITH_VIEWER,
} from './case-file-access.service.js';
import {
  CaseFileEntry,
  CaseFileEntryKind,
  CaseFileStep,
  CaseFileTransfer,
  FollowUpAction,
} from './case-file-contents.entity.js';
import {
  CaseFileDocument,
  DocumentChannel,
  DocumentStatus,
  RequestedDocument,
} from './case-file-document.entity.js';
import { CaseFile, SharingMode } from './case-file.entity.js';
import type {
  CaseFileSearch,
  CaseFileTab,
  NewCaseFile,
  NewFollowUpAction,
  NewReport,
  Sharing,
  Transfer,
} from './case-files.schemas.js';
import {
  describeDocument,
  describeRequest,
  describeSteps,
  findCurrentStep,
} from './describe-case-file-contents.js';
import { UploadLink } from './upload-link.entity.js';

const TAB_CONDITIONS: Record<CaseFileTab, string> = {
  open: `caseFile.closedAt IS NULL AND ${FOLLOWED_BY_VIEWER}`,
  closed: `caseFile.closedAt IS NOT NULL AND ${FOLLOWED_BY_VIEWER}`,
  shared: SHARED_WITH_VIEWER,
};
const NO_SHARING = {
  sharingMode: SharingMode.Private,
  sharingQuestion: '',
  sharedAt: null,
};

const describePerson = ({ id, firstName, lastName }: UserAccount) => ({
  id,
  firstName,
  lastName,
});

/** Dossiers vus par le personnel : ouverture, étapes, écrits, partage pour avis, transfert et clôture. */
@Injectable()
export class CaseFilesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly accessService: CaseFileAccessService,
    private readonly beneficiariesService: BeneficiariesService,
    private readonly notificationsService: NotificationsService,
    private readonly userAccountsService: UserAccountsService,
  ) {}

  async findPage({
    tab,
    search,
    beneficiaryId,
    agentId,
    order,
    page,
    pageSize,
  }: CaseFileSearch) {
    const query = this.accessService
      .createVisibleQuery()
      .orderBy('caseFile.openedAt', order)
      .addOrderBy('caseFile.id', order)
      .offset((page - 1) * pageSize)
      .limit(pageSize);
    if (tab)
      query.andWhere(this.getTabCondition(tab), {
        viewerId: this.accessService.viewer.id,
      });
    if (agentId) query.andWhere('caseFile.agentId = :agentId', { agentId });
    if (beneficiaryId)
      query.andWhere(
        `(caseFile.beneficiaryId = :beneficiaryId OR EXISTS (
          SELECT 1 FROM case_file_associated_beneficiaries association
          WHERE association.case_file_id = caseFile.id AND association.beneficiary_id = :beneficiaryId))`,
        { beneficiaryId },
      );
    if (search)
      query.andWhere(
        `unaccent(concat_ws(' ', caseFile.reference, caseFile.title, beneficiary.firstName, beneficiary.lastName, beneficiary.firstName)) ILIKE unaccent(:searchPattern)`,
        { searchPattern: createSearchPattern(search) },
      );
    const [caseFiles, totalCount] = await query.getManyAndCount();
    return { caseFiles: await this.toSummaries(caseFiles), totalCount };
  }

  /** Nombre de dossiers de chaque onglet. */
  async countByTab(): Promise<Record<CaseFileTab, number>> {
    const count = (tab: CaseFileTab) =>
      this.accessService
        .createVisibleQuery()
        .andWhere(this.getTabCondition(tab), {
          viewerId: this.accessService.viewer.id,
        })
        .getCount();
    return {
      open: await count('open'),
      closed: await count('closed'),
      shared: await count('shared'),
    };
  }

  async findOne(id: string) {
    const caseFile = await this.accessService.findReadable(id);
    const { manager } = this.dataSource;
    const [summary] = await this.toSummaries([caseFile]);
    const isInvited = summary.access === 'invited';
    const { associatedBeneficiaries, invitedAgents } =
      await manager.findOneOrFail(CaseFile, {
        where: { id },
        relations: { associatedBeneficiaries: true, invitedAgents: true },
      });
    const steps = await this.findSteps(id, manager);
    const requests = await manager.find(RequestedDocument, {
      where: { caseFileId: id },
      order: { requestedAt: 'ASC', id: 'ASC' },
    });
    const documents = await manager.find(CaseFileDocument, {
      where: { caseFileId: id },
      order: { receivedAt: 'DESC' },
    });
    const entries = await manager.find(CaseFileEntry, {
      where: { caseFileId: id },
      relations: { author: true },
      order: { createdAt: 'DESC' },
    });
    const followUpActions = await manager.find(FollowUpAction, {
      where: { caseFileId: id },
      order: { day: 'DESC', id: 'ASC' },
    });
    const transfers = await manager.find(CaseFileTransfer, {
      where: { caseFileId: id },
      relations: { author: true, previousAgent: true, newAgent: true },
      order: { transferredAt: 'DESC' },
    });
    const uploadLink = await manager.findOne(UploadLink, {
      where: {
        caseFileId: id,
        usedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      order: { expiresAt: 'DESC' },
    });
    const describeEntries = (kind: CaseFileEntryKind) =>
      entries
        .filter((entry) => entry.kind === kind)
        .map(({ id: entryId, title, text, author, createdAt }) => ({
          id: entryId,
          title,
          text,
          author: describePerson(author),
          createdAt,
        }));
    const describeAdditionalDocuments = (isProvidedByAgency: boolean) =>
      documents
        .filter(
          ({ requestedDocumentId, channel }) =>
            !requestedDocumentId &&
            (channel === DocumentChannel.ProvidedByAgency) ===
              isProvidedByAgency,
        )
        .map(describeDocument);
    const { beneficiary } = caseFile;
    return {
      ...summary,
      beneficiary: {
        ...summary.beneficiary,
        hasAccount: beneficiary.status !== UserAccountStatus.Invited,
        // Un collègue consulté pour avis n'a pas besoin des coordonnées.
        ...(!isInvited && {
          email: beneficiary.email,
          phoneNumber: beneficiary.phoneNumber,
        }),
      },
      associatedBeneficiaries: associatedBeneficiaries.map(describePerson),
      steps: describeSteps(steps),
      suggestedDocuments: (
        findCurrentStep(steps)?.expectedDocuments ?? []
      ).filter(
        (expectedDocument) =>
          !requests.some(
            ({ name }) => name.toLowerCase() === expectedDocument.toLowerCase(),
          ),
      ),
      requestedDocuments: requests.map((request) =>
        describeRequest(request, documents),
      ),
      additionalDocuments: describeAdditionalDocuments(false),
      providedDocuments: describeAdditionalDocuments(true),
      uploadLinkExpiresAt: uploadLink?.expiresAt ?? null,
      followUpActions: followUpActions.map(
        ({ id: actionId, day, action, isDone }) => ({
          id: actionId,
          day,
          action,
          isDone,
        }),
      ),
      internalNotes: describeEntries(CaseFileEntryKind.InternalNote),
      reports: describeEntries(CaseFileEntryKind.Report),
      sharing: {
        mode: caseFile.sharingMode,
        question: caseFile.sharingQuestion,
        sharedAt: caseFile.sharedAt,
        invitedAgents: invitedAgents.map(describePerson),
      },
      opinions: describeEntries(CaseFileEntryKind.Opinion),
      transfers: transfers.map(
        ({
          id: transferId,
          author,
          previousAgent,
          newAgent,
          note,
          transferredAt,
        }) => ({
          id: transferId,
          author: describePerson(author),
          previousAgent: describePerson(previousAgent),
          newAgent: describePerson(newAgent),
          note,
          transferredAt,
        }),
      ),
    };
  }

  /** Les étapes du type sont copiées : le modèle peut ensuite changer sans toucher au dossier. */
  open({
    beneficiaryId,
    caseFileTypeId,
  }: NewCaseFile): Promise<{ id: string; reference: string }> {
    return this.dataSource.transaction(async (manager) => {
      const beneficiary = await this.beneficiariesService.findAccessible(
        beneficiaryId,
        manager,
      );
      const caseFileType = await manager.findOneBy(CaseFileType, {
        id: caseFileTypeId,
        archivedAt: IsNull(),
      });
      if (!caseFileType) throw new NotFoundException('Unknown case file type');
      const caseFile = await manager.save(
        manager.create(CaseFile, {
          reference: await this.createReference(manager),
          caseFileTypeId,
          title: caseFileType.name,
          beneficiaryId,
          // Un suppléant ouvre le dossier au nom de l'agent qu'il remplace.
          agentId: beneficiary.referentAgentId ?? this.accessService.viewer.id,
        }),
      );
      await manager.insert(
        CaseFileStep,
        caseFileType.steps.map((step, position) => ({
          ...step,
          caseFileId: caseFile.id,
          position,
        })),
      );
      caseFile.beneficiary = beneficiary;
      await this.accessService.record(
        caseFile,
        `Dossier ouvert : ${caseFile.title}`,
        manager,
      );
      return { id: caseFile.id, reference: caseFile.reference };
    });
  }

  /** L'étape en cours se termine quand toutes ses pièces sont vérifiées ; la suivante commence alors. */
  completeStep(id: string, stepId: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(id, manager);
      const currentStep = findCurrentStep(await this.findSteps(id, manager));
      if (currentStep?.id !== stepId)
        throw new ConflictException('Only the current step can be completed');
      const requestCount = await manager.countBy(RequestedDocument, { stepId });
      const verifiedCount = await manager.countBy(CaseFileDocument, {
        requestedDocument: { stepId },
        status: DocumentStatus.Verified,
      });
      if (verifiedCount < requestCount)
        throw new ConflictException(
          'Every document of this step must be verified first',
        );
      await manager.update(
        CaseFileStep,
        { id: stepId },
        { completedAt: new Date() },
      );
      await this.accessService.record(
        caseFile,
        `Étape « ${currentStep.title} » validée`,
        manager,
      );
    });
  }

  addInternalNote(id: string, text: string): Promise<{ id: string }> {
    return this.addEntry(
      id,
      { kind: CaseFileEntryKind.InternalNote, text },
      'Observation interne ajoutée',
    );
  }

  async publishReport(id: string, report: NewReport): Promise<{ id: string }> {
    const entry = await this.addEntry(
      id,
      { kind: CaseFileEntryKind.Report, ...report },
      `Compte rendu publié : ${report.title}`,
    );
    await this.informBeneficiary(id, `Nouveau compte rendu : ${report.title}.`);
    return entry;
  }

  addFollowUpAction(
    id: string,
    followUpAction: NewFollowUpAction,
  ): Promise<{ id: string }> {
    return this.dataSource.transaction(async (manager) => {
      await this.accessService.lockOpen(id, manager);
      const { id: actionId } = await manager.save(
        manager.create(FollowUpAction, { ...followUpAction, caseFileId: id }),
      );
      return { id: actionId };
    });
  }

  markFollowUpAction(
    id: string,
    actionId: string,
    isDone: boolean,
  ): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      await this.accessService.lockOpen(id, manager);
      const { affected } = await manager.update(
        FollowUpAction,
        { id: actionId, caseFileId: id },
        { isDone },
      );
      if (!affected) throw new NotFoundException();
    });
  }

  associateBeneficiary(id: string, beneficiaryId: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(id, manager);
      const beneficiary = await this.beneficiariesService.findAccessible(
        beneficiaryId,
        manager,
      );
      const associations = manager
        .createQueryBuilder()
        .relation(CaseFile, 'associatedBeneficiaries')
        .of(id);
      const isAlreadyConcerned =
        caseFile.beneficiaryId === beneficiaryId ||
        (await associations.loadMany<UserAccount>()).some(
          (account) => account.id === beneficiaryId,
        );
      if (isAlreadyConcerned)
        throw new ConflictException('This person is already in the case file');
      await associations.add(beneficiaryId);
      await this.accessService.record(
        caseFile,
        `${getFullName(beneficiary)} associé(e) au dossier`,
        manager,
      );
    });
  }

  dissociateBeneficiary(id: string, beneficiaryId: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(id, manager);
      const associations = manager
        .createQueryBuilder()
        .relation(CaseFile, 'associatedBeneficiaries')
        .of(id);
      const beneficiary = (await associations.loadMany<UserAccount>()).find(
        (account) => account.id === beneficiaryId,
      );
      if (!beneficiary) throw new NotFoundException();
      await associations.remove(beneficiaryId);
      await this.accessService.record(
        caseFile,
        `${getFullName(beneficiary)} retiré(e) du dossier`,
        manager,
      );
    });
  }

  /** Partage pour avis, ou arrêt du partage (« private ») : les avis reçus restent. */
  async share(
    id: string,
    { mode, invitedAgentIds, question }: Sharing,
  ): Promise<void> {
    const { caseFile, agentsToInform } = await this.dataSource.transaction(
      async (manager) => {
        const caseFile = await this.accessService.lockOpen(id, manager);
        const agents = await manager.findBy(UserAccount, {
          id: In(invitedAgentIds),
          role: UserRole.Agent,
          status: UserAccountStatus.Active,
        });
        if (
          agents.length !== invitedAgentIds.length ||
          invitedAgentIds.includes(caseFile.agentId)
        )
          throw new ConflictException('Only active colleagues can be invited');
        const alreadyInvitedAgentIds = (
          await manager.findOneOrFail(CaseFile, {
            where: { id },
            relations: { invitedAgents: true },
          })
        ).invitedAgents.map((agent) => agent.id);
        await this.replaceInvitedAgents(id, invitedAgentIds, manager);
        await manager.update(
          CaseFile,
          { id },
          mode === SharingMode.Private
            ? NO_SHARING
            : {
                sharingMode: mode,
                sharingQuestion: question,
                sharedAt: caseFile.sharedAt ?? new Date(),
              },
        );
        const actions: Record<SharingMode, string> = {
          [SharingMode.Private]: 'Partage pour avis arrêté',
          [SharingMode.AllAgents]:
            'Dossier partagé pour avis avec tous les agents',
          [SharingMode.SelectedAgents]: `Dossier partagé pour avis avec ${agents.map(getFullName).join(', ')}`,
        };
        await this.accessService.record(caseFile, actions[mode], manager);
        const invitedAgents =
          mode === SharingMode.AllAgents &&
          caseFile.sharingMode !== SharingMode.AllAgents
            ? await this.userAccountsService.findActiveAgents(manager)
            : agents;
        return {
          caseFile,
          agentsToInform: invitedAgents.filter(
            (agent) =>
              agent.id !== caseFile.agentId &&
              !alreadyInvitedAgentIds.includes(agent.id),
          ),
        };
      },
    );
    for (const agent of agentsToInform)
      await this.informAgent(
        agent.id,
        caseFile,
        'Votre avis est demandé sur le dossier',
      );
  }

  /** Avis d'un collègue invité, ou réponse du responsable. */
  async giveOpinion(id: string, text: string): Promise<{ id: string }> {
    const { entry, caseFile } = await this.dataSource.transaction(
      async (manager) => {
        const caseFile = await this.accessService.lockOpen(id, manager, [
          'responsible',
          'substitute',
          'invited',
        ]);
        if (caseFile.sharingMode === SharingMode.Private)
          throw new ConflictException('This case file is not shared');
        const isInvited = this.accessService.getAccess(caseFile) === 'invited';
        const entry = await this.saveEntry(
          caseFile,
          { kind: CaseFileEntryKind.Opinion, text },
          isInvited
            ? 'Avis donné sur un dossier partagé'
            : 'Réponse aux avis des collègues',
          manager,
        );
        return { entry, caseFile };
      },
    );
    await this.informAgent(
      caseFile.agentId,
      caseFile,
      'Nouvel avis sur le dossier',
    );
    return entry;
  }

  /** L'agent précédent perd aussitôt l'accès. Le partage s'arrête : le nouvel agent choisit s'il le reprend. */
  async transfer(
    id: string,
    { agentId, note, isBeneficiaryInformed }: Transfer,
  ): Promise<void> {
    const { caseFile, newAgent } = await this.dataSource.transaction(
      async (manager) => {
        const newAgent = await this.userAccountsService.lockActiveAgent(
          agentId,
          manager,
        );
        const caseFile = await this.accessService.lockOpen(id, manager, [
          'responsible',
          'supervision',
        ]);
        if (caseFile.agentId === agentId)
          throw new ConflictException('This agent already has the case file');
        await this.replaceInvitedAgents(id, [], manager);
        await manager.update(CaseFile, { id }, { agentId, ...NO_SHARING });
        await manager.insert(CaseFileTransfer, {
          caseFileId: id,
          authorId: this.accessService.viewer.id,
          previousAgentId: caseFile.agentId,
          newAgentId: agentId,
          note,
          isBeneficiaryInformed,
        });
        await this.accessService.record(
          caseFile,
          `Dossier transféré de ${getFullName(caseFile.agent)} à ${getFullName(newAgent)}`,
          manager,
        );
        return { caseFile, newAgent };
      },
    );
    await this.informAgent(agentId, caseFile, 'Un dossier vous est confié :');
    await this.informAgent(
      caseFile.agentId,
      caseFile,
      `${getFullName(newAgent)} suit désormais le dossier`,
      '/espace-pro/dossiers',
    );
    if (isBeneficiaryInformed)
      await this.informBeneficiary(
        id,
        `Votre démarche est désormais suivie par ${getShortName(newAgent)}`,
      );
  }

  /** Le résumé devient le dernier compte rendu, visible par le bénéficiaire. */
  async close(id: string, summary: string): Promise<void> {
    if (
      !this.accessService.viewer.agentPermissions.includes(
        AgentPermission.CloseCaseFiles,
      )
    )
      throw new ForbiddenException();
    await this.dataSource.transaction(async (manager) => {
      const caseFile = await this.accessService.lockOpen(id, manager, [
        'responsible',
      ]);
      const closedAt = new Date();
      await this.replaceInvitedAgents(id, [], manager);
      await manager.delete(UploadLink, { caseFileId: id });
      await manager.update(
        CaseFileStep,
        { caseFileId: id, completedAt: IsNull() },
        { completedAt: closedAt },
      );
      await this.saveEntry(
        caseFile,
        {
          kind: CaseFileEntryKind.Report,
          title: "Clôture de l'accompagnement",
          text: summary,
        },
        'Dossier clôturé',
        manager,
      );
      await manager.update(CaseFile, { id }, { closedAt, ...NO_SHARING });
    });
    await this.informBeneficiary(
      id,
      'Votre démarche est terminée. Le bilan est disponible.',
    );
  }

  private async informBeneficiary(
    caseFileId: string,
    text: string,
  ): Promise<void> {
    const { beneficiary } = await this.dataSource
      .getRepository(CaseFile)
      .findOneOrFail({
        where: { id: caseFileId },
        relations: { beneficiary: true },
      });
    await this.notificationsService.informBeneficiary(beneficiary, {
      kind: NotificationKind.CaseFile,
      text,
      path: `/espace-beneficiaire/mes-demarches/${caseFileId}`,
      isEmailed: true,
    });
  }

  private informAgent(
    agentId: string,
    { id, reference, title }: CaseFile,
    text: string,
    path = `/espace-pro/dossiers/${id}`,
  ): Promise<void> {
    return this.notificationsService.informAgent(agentId, {
      kind: NotificationKind.CaseFile,
      text: `${text} ${reference} (${title}).`,
      path,
    });
  }

  /** Pour un administrateur, « en cours » et « clôturés » portent sur tous les dossiers. */
  private getTabCondition(tab: CaseFileTab): string {
    return this.accessService.viewer.role === UserRole.Administrator &&
      tab !== 'shared'
      ? `caseFile.closedAt IS ${tab === 'open' ? 'NULL' : 'NOT NULL'}`
      : TAB_CONDITIONS[tab];
  }

  private async toSummaries(caseFiles: CaseFile[]) {
    const caseFileId = In(caseFiles.map(({ id }) => id));
    const steps = await this.dataSource.manager.find(CaseFileStep, {
      where: { caseFileId },
      order: { position: 'ASC' },
    });
    const documentsToVerify = await this.dataSource.manager
      .createQueryBuilder(CaseFileDocument, 'document')
      .select(['document.id', 'document.caseFileId'])
      .where({ caseFileId, status: DocumentStatus.Received })
      .andWhere('document.requestedDocumentId IS NOT NULL')
      .getMany();
    return caseFiles.map((caseFile) => {
      const {
        id,
        reference,
        title,
        beneficiary,
        agent,
        openedAt,
        closedAt,
        archivedAt,
        sharingMode,
      } = caseFile;
      const currentStep = findCurrentStep(
        steps.filter((step) => step.caseFileId === id),
      );
      return {
        id,
        reference,
        title,
        beneficiary: describePerson(beneficiary),
        agent: { ...describePerson(agent), status: agent.status },
        openedAt,
        closedAt,
        archivedAt,
        sharingMode,
        access: this.accessService.getAccess(caseFile),
        currentStepTitle: currentStep?.title ?? null,
        documentToVerifyCount: documentsToVerify.filter(
          (document) => document.caseFileId === id,
        ).length,
      };
    });
  }

  private findSteps(
    caseFileId: string,
    manager: EntityManager,
  ): Promise<CaseFileStep[]> {
    return manager.find(CaseFileStep, {
      where: { caseFileId },
      order: { position: 'ASC' },
    });
  }

  private addEntry(
    id: string,
    entry: Pick<CaseFileEntry, 'kind' | 'text'> & { title?: string },
    action: string,
  ): Promise<{ id: string }> {
    return this.dataSource.transaction(async (manager) =>
      this.saveEntry(
        await this.accessService.lockOpen(id, manager),
        entry,
        action,
        manager,
      ),
    );
  }

  private async saveEntry(
    caseFile: CaseFile,
    entry: Pick<CaseFileEntry, 'kind' | 'text'> & { title?: string },
    action: string,
    manager: EntityManager,
  ): Promise<{ id: string }> {
    const { id } = await manager.save(
      manager.create(CaseFileEntry, {
        ...entry,
        caseFileId: caseFile.id,
        authorId: this.accessService.viewer.id,
      }),
    );
    await this.accessService.record(caseFile, action, manager);
    return { id };
  }

  private async replaceInvitedAgents(
    id: string,
    agentIds: string[],
    manager: EntityManager,
  ): Promise<void> {
    const invitations = manager
      .createQueryBuilder()
      .relation(CaseFile, 'invitedAgents')
      .of(id);
    await invitations.addAndRemove(
      agentIds,
      await invitations.loadMany<UserAccount>(),
    );
  }

  /** « RAD-2026-0142 » : numéros à la suite, même si deux dossiers s'ouvrent au même instant. */
  private async createReference(manager: EntityManager): Promise<string> {
    const year = getParisToday().slice(0, 4);
    const [{ last_number: number }] = await manager.query<
      { last_number: number }[]
    >(
      `INSERT INTO case_file_counters (year, last_number) VALUES ($1, 1)
       ON CONFLICT (year) DO UPDATE SET last_number = case_file_counters.last_number + 1 RETURNING last_number`,
      [year],
    );
    return `RAD-${year}-${String(number).padStart(4, '0')}`;
  }
}
