import { AuthenticationContext } from '@nestjs/authentication';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  In,
  MoreThan,
  type DataSource,
  type EntityManager,
  type SelectQueryBuilder,
} from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import {
  AccountLink,
  AccountLinkPurpose,
} from '../authentication/account-link.entity.js';
import { AccountLinksService } from '../authentication/account-links.service.js';
import { createSearchPattern } from '../database/create-search-pattern.js';
import { findViolatedConstraint } from '../database/find-violated-constraint.js';
import {
  cleanPhoneNumber,
  maskEmail,
  maskPhoneNumber,
} from '../user-accounts/account-identifiers.js';
import {
  getFullName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { UserAccountsService } from '../user-accounts/user-accounts.service.js';
import {
  UNASSIGNED,
  type BeneficiarySearch,
  type NewBeneficiary,
  type PrivateField,
} from './beneficiaries.schemas.js';

const REVEAL_ACTIONS: Record<PrivateField, string> = {
  email: "E-mail d'un bénéficiaire affiché",
  phoneNumber: "Téléphone d'un bénéficiaire affiché",
};

function refuseUsedEmail(error: unknown): never {
  if (
    findViolatedConstraint(error) === 'user_accounts_beneficiary_email_unique'
  )
    throw new ConflictException('Email already used');
  throw error;
}

/**
 * Bénéficiaires suivis par l'agence, avec ou sans compte en ligne.
 * Un agent n'atteint que les siens et ceux d'un collègue suspendu qu'il remplace ; pour les autres, la réponse est 404.
 */
@Injectable()
export class BeneficiariesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly authenticationContext: AuthenticationContext,
    private readonly accountLinksService: AccountLinksService,
    private readonly activityLogService: ActivityLogService,
    private readonly userAccountsService: UserAccountsService,
  ) {}

  /** Agent ou administrateur connecté. */
  private get viewer(): UserAccount {
    return this.authenticationContext.requireUser() as UserAccount;
  }

  /** Par ordre alphabétique. */
  async findPage({
    search,
    referentAgentId,
    situation,
    page,
    pageSize,
  }: BeneficiarySearch) {
    const query = this.createAccessibleQuery()
      .orderBy('beneficiary.firstName COLLATE "fr-x-icu"')
      .addOrderBy('beneficiary.lastName COLLATE "fr-x-icu"')
      .addOrderBy('beneficiary.id')
      .offset((page - 1) * pageSize)
      .limit(pageSize);
    if (referentAgentId === UNASSIGNED)
      query.andWhere('beneficiary.referentAgentId IS NULL');
    else if (referentAgentId)
      query.andWhere('beneficiary.referentAgentId = :referentAgentId', {
        referentAgentId,
      });
    if (situation === 'without-email')
      query.andWhere('beneficiary.email IS NULL');
    else if (situation)
      query.andWhere(
        `beneficiary.status ${situation === 'with-account' ? '<>' : '='} :invitedStatus`,
        { invitedStatus: UserAccountStatus.Invited },
      );
    if (search) {
      const phoneNumber = cleanPhoneNumber(search);
      const searchPattern = createSearchPattern(search);
      // Le prénom est répété après le nom : « Aminata Keita » et « Keita Aminata » trouvent la même personne.
      query.andWhere(
        `(unaccent(concat_ws(' ', beneficiary.firstName, beneficiary.lastName, beneficiary.firstName)) ILIKE unaccent(:searchPattern)
          OR EXISTS (SELECT 1 FROM case_files WHERE beneficiary_id = beneficiary.id AND reference ILIKE :searchPattern)
          OR beneficiary.phoneNumber LIKE :phoneNumberPattern)`,
        {
          searchPattern,
          phoneNumberPattern: /^\d{2,}$/.test(phoneNumber)
            ? `%${phoneNumber}%`
            : null,
        },
      );
    }
    const [beneficiaries, totalCount] = await query.getManyAndCount();
    return { beneficiaries: await this.toResponses(beneficiaries), totalCount };
  }

  /** Une fiche anonymisée reste consultable, mais n'est plus ni listée ni modifiable. */
  async findOne(id: string) {
    const beneficiary = await this.createAccessibleQuery(
      this.dataSource.manager,
      { isAnonymizedIncluded: true },
    )
      .andWhere('beneficiary.id = :id', { id })
      .getOne();
    if (!beneficiary) throw new NotFoundException();
    return (await this.toResponses([beneficiary]))[0];
  }

  /** Nombre de bénéficiaires par agent ; `agentId` est nul pour les non affectés. */
  countByAgent(): Promise<
    { agentId: string | null; beneficiaryCount: number }[]
  > {
    return this.dataSource
      .getRepository(UserAccount)
      .createQueryBuilder('beneficiary')
      .select('beneficiary.referentAgentId', 'agentId')
      .addSelect('COUNT(*)::int', 'beneficiaryCount')
      .where('beneficiary.role = :role', { role: UserRole.Beneficiary })
      .andWhere('beneficiary.anonymizedAt IS NULL')
      .groupBy('beneficiary.referentAgentId')
      .getRawMany();
  }

  /** `isInvitationSent` : nul si aucune invitation n'était demandée. */
  async create({
    details,
    referentAgentId,
    mustSendInvitation,
  }: NewBeneficiary): Promise<{
    beneficiaryId: string;
    isInvitationSent: boolean | null;
  }> {
    const author = this.viewer;
    const agentId =
      author.role === UserRole.Agent ? author.id : referentAgentId;
    const beneficiary = await this.dataSource
      .transaction(async (manager) => {
        const agent =
          agentId &&
          (await this.userAccountsService.lockActiveAgent(agentId, manager));
        const createdBeneficiary = await manager.save(
          manager.create(UserAccount, {
            ...details,
            role: UserRole.Beneficiary,
            referentAgentId: agentId,
          }),
        );
        await this.activityLogService.record(
          {
            type: ActivityType.Assignment,
            action: `Nouveau bénéficiaire créé, ${agent ? `confié à ${getFullName(agent)}` : 'non affecté'}`,
            subject: getFullName(createdBeneficiary),
          },
          manager,
        );
        return createdBeneficiary;
      })
      .catch(refuseUsedEmail);
    return {
      beneficiaryId: beneficiary.id,
      isInvitationSent: mustSendInvitation
        ? await this.trySendInvitation(beneficiary)
        : null,
    };
  }

  /** Si l'adresse change pendant une invitation, une nouvelle part à la bonne adresse ; `isInvitationSent` est alors renseigné. */
  async update(
    id: string,
    details: Pick<
      UserAccount,
      'firstName' | 'lastName' | 'email' | 'phoneNumber'
    >,
  ): Promise<{ isInvitationSent: boolean | null }> {
    const { beneficiary, mustInviteAgain } = await this.dataSource
      .transaction(async (manager) => {
        const existingBeneficiary = await this.findAccessible(id, manager);
        if (
          !details.email &&
          existingBeneficiary.status !== UserAccountStatus.Invited
        )
          throw new ConflictException(
            'An online account must keep an email address',
          );
        const isEmailChanged = details.email !== existingBeneficiary.email;
        const isInvitationPending = (
          await this.findPendingInvitations([id], manager)
        ).has(id);
        await manager.update(UserAccount, { id }, details);
        // Les liens et codes partis à l'ancienne adresse ne doivent plus rien ouvrir.
        if (isEmailChanged)
          await this.accountLinksService.cancelPendingAccess(id, manager);
        const updatedBeneficiary = Object.assign(existingBeneficiary, details);
        await this.activityLogService.record(
          {
            type: ActivityType.Account,
            action: "Coordonnées d'un bénéficiaire modifiées",
            subject: getFullName(updatedBeneficiary),
          },
          manager,
        );
        return {
          beneficiary: updatedBeneficiary,
          mustInviteAgain:
            isEmailChanged && isInvitationPending && details.email !== null,
        };
      })
      .catch(refuseUsedEmail);
    return {
      isInvitationSent: mustInviteAgain
        ? await this.trySendInvitation(beneficiary)
        : null,
    };
  }

  /** Première invitation ou renvoi : le lien précédent n'est plus valable. */
  async invite(id: string): Promise<void> {
    const beneficiary = await this.findAccessible(id);
    if (beneficiary.status !== UserAccountStatus.Invited)
      throw new ConflictException('This person already has an account');
    if (!beneficiary.email)
      throw new ConflictException('This person has no email address');
    await this.accountLinksService.sendLink(
      beneficiary,
      AccountLinkPurpose.Invitation,
    );
    await this.recordInvitation(beneficiary, true);
  }

  /** Donnée masquée pour l'administrateur, montrée à la demande : la consultation est inscrite au journal. */
  async revealPrivateField(
    id: string,
    field: PrivateField,
  ): Promise<{ value: string | null }> {
    const beneficiary = await this.findAccessible(id);
    await this.activityLogService.record({
      type: ActivityType.Account,
      action: REVEAL_ACTIONS[field],
      subject: getFullName(beneficiary),
    });
    return { value: beneficiary[field] };
  }

  /** Confie des bénéficiaires à un agent actif, déjà verrouillé : tous, ou aucun si l'un d'eux n'existe pas. Renvoie ceux qui changent d'agent. */
  async reassign(
    beneficiaryIds: string[],
    agent: UserAccount,
    manager: EntityManager,
  ): Promise<UserAccount[]> {
    const beneficiaries = await this.createAccessibleQuery(manager)
      .andWhere('beneficiary.id IN (:...beneficiaryIds)', { beneficiaryIds })
      .orderBy('beneficiary.id')
      .setLock('pessimistic_write', undefined, ['beneficiary'])
      .getMany();
    if (beneficiaries.length !== beneficiaryIds.length)
      throw new NotFoundException('Unknown beneficiary');
    await manager.update(
      UserAccount,
      { id: In(beneficiaryIds) },
      { referentAgentId: agent.id },
    );
    const reassignedBeneficiaries = beneficiaries.filter(
      ({ referentAgentId }) => referentAgentId !== agent.id,
    );
    for (const beneficiary of reassignedBeneficiaries) {
      const { referentAgent } = beneficiary;
      await this.activityLogService.record(
        {
          type: ActivityType.Assignment,
          action: `Bénéficiaire confié à ${getFullName(agent)} (${referentAgent ? `auparavant : ${getFullName(referentAgent)}` : 'non affecté auparavant'})`,
          subject: getFullName(beneficiary),
        },
        manager,
      );
    }
    return reassignedBeneficiaries;
  }

  private async trySendInvitation(beneficiary: UserAccount): Promise<boolean> {
    const isInvitationSent =
      await this.accountLinksService.trySendInvitation(beneficiary);
    await this.recordInvitation(beneficiary, isInvitationSent);
    return isInvitationSent;
  }

  private recordInvitation(
    beneficiary: UserAccount,
    isInvitationSent: boolean,
  ): Promise<void> {
    return this.activityLogService.record({
      type: ActivityType.Account,
      action: isInvitationSent
        ? 'Invitation envoyée'
        : "L'invitation n'est pas partie",
      subject: getFullName(beneficiary),
    });
  }

  private createAccessibleQuery(
    manager: EntityManager = this.dataSource.manager,
    { isAnonymizedIncluded = false } = {},
  ): SelectQueryBuilder<UserAccount> {
    const { id, role } = this.viewer;
    const query = manager
      .createQueryBuilder(UserAccount, 'beneficiary')
      .leftJoinAndSelect('beneficiary.referentAgent', 'referentAgent')
      .where('beneficiary.role = :beneficiaryRole', {
        beneficiaryRole: UserRole.Beneficiary,
      });
    if (!isAnonymizedIncluded)
      query.andWhere('beneficiary.anonymizedAt IS NULL');
    if (role !== UserRole.Administrator)
      query.andWhere(
        '(beneficiary.referentAgentId = :viewerId OR referentAgent.substituteAccountId = :viewerId)',
        { viewerId: id },
      );
    return query;
  }

  /** Dans une transaction, la fiche est verrouillée : deux personnes ne la modifient pas en même temps. */
  async findAccessible(
    id: string,
    transactionManager?: EntityManager,
  ): Promise<UserAccount> {
    const query = this.createAccessibleQuery(transactionManager).andWhere(
      'beneficiary.id = :id',
      { id },
    );
    if (transactionManager)
      query.setLock('pessimistic_write', undefined, ['beneficiary']);
    const beneficiary = await query.getOne();
    if (!beneficiary) throw new NotFoundException();
    return beneficiary;
  }

  private async findPendingInvitations(
    userAccountIds: string[],
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Set<string>> {
    const links = await manager.findBy(AccountLink, {
      userAccountId: In(userAccountIds),
      purpose: AccountLinkPurpose.Invitation,
      expiresAt: MoreThan(new Date()),
    });
    return new Set(links.map(({ userAccountId }) => userAccountId));
  }

  /** Référence du dossier ouvert le plus récemment, pour chaque personne qui en a un. */
  private async findLatestReferences(
    beneficiaryIds: string[],
  ): Promise<Map<string, string>> {
    const caseFiles = await this.dataSource.query<
      { beneficiary_id: string; reference: string }[]
    >(
      `SELECT DISTINCT ON (beneficiary_id) beneficiary_id, reference FROM case_files
       WHERE beneficiary_id = ANY($1) ORDER BY beneficiary_id, opened_at DESC, id DESC`,
      [beneficiaryIds],
    );
    return new Map(
      caseFiles.map(({ beneficiary_id: beneficiaryId, reference }) => [
        beneficiaryId,
        reference,
      ]),
    );
  }

  /** Coordonnées complètes pour l'agent qui suit la personne, masquées pour l'administrateur. */
  private async toResponses(beneficiaries: UserAccount[]) {
    const beneficiaryIds = beneficiaries.map(({ id }) => id);
    const pendingInvitations =
      await this.findPendingInvitations(beneficiaryIds);
    const latestReferences = await this.findLatestReferences(beneficiaryIds);
    const areContactDetailsMasked = this.viewer.role === UserRole.Administrator;
    return beneficiaries.map(
      ({
        id,
        firstName,
        lastName,
        email,
        phoneNumber,
        status,
        referentAgent,
        anonymizedAt,
        createdAt,
      }) => ({
        id,
        firstName,
        lastName,
        email: areContactDetailsMasked && email ? maskEmail(email) : email,
        phoneNumber:
          areContactDetailsMasked && phoneNumber
            ? maskPhoneNumber(phoneNumber)
            : phoneNumber,
        areContactDetailsMasked,
        hasAccount: status !== UserAccountStatus.Invited,
        isInvitationPending: pendingInvitations.has(id),
        latestCaseFileReference: latestReferences.get(id) ?? null,
        referentAgent: referentAgent && {
          id: referentAgent.id,
          firstName: referentAgent.firstName,
          lastName: referentAgent.lastName,
          status: referentAgent.status,
        },
        anonymizedAt,
        createdAt,
      }),
    );
  }
}
