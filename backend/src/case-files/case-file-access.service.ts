import { AuthenticationContext } from '@nestjs/authentication';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { UserAccount, UserRole } from '../user-accounts/user-account.entity.js';
import { CaseFile, describeCaseFile } from './case-file.entity.js';

export type CaseFileAccess =
  | 'responsible'
  /** Remplace l'agent responsable pendant sa suspension : il fait tout, sauf transférer et clôturer. */
  | 'substitute'
  /** Collègue consulté pour avis : lecture seule. */
  | 'invited'
  /** Administrateur : liste et réaffectation, sans le contenu. */
  | 'supervision';

export const FOLLOWED_BY_VIEWER =
  '(caseFile.agentId = :viewerId OR agent.substituteAccountId = :viewerId)';
export const SHARED_WITH_VIEWER = `(caseFile.agentId <> :viewerId AND agent.substituteAccountId IS DISTINCT FROM :viewerId
  AND (caseFile.sharingMode = 'all_agents' OR EXISTS (
    SELECT 1 FROM case_file_invited_agents invitation
    WHERE invitation.case_file_id = caseFile.id AND invitation.agent_id = :viewerId)))`;

/** Qui atteint quel dossier. Un dossier hors de portée répond 404 : son existence n'est pas révélée. */
@Injectable()
export class CaseFileAccessService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly authenticationContext: AuthenticationContext,
    private readonly activityLogService: ActivityLogService,
  ) {}

  get viewer(): UserAccount {
    return this.authenticationContext.requireUser() as UserAccount;
  }

  getAccess({ agentId, agent }: CaseFile): CaseFileAccess {
    const { id, role } = this.viewer;
    if (role === UserRole.Administrator) return 'supervision';
    if (agentId === id) return 'responsible';
    return agent.substituteAccountId === id ? 'substitute' : 'invited';
  }

  createVisibleQuery(
    manager: EntityManager = this.dataSource.manager,
  ): SelectQueryBuilder<CaseFile> {
    const { id, role } = this.viewer;
    const query = manager
      .createQueryBuilder(CaseFile, 'caseFile')
      .innerJoinAndSelect('caseFile.beneficiary', 'beneficiary')
      .innerJoinAndSelect('caseFile.agent', 'agent')
      .where('TRUE');
    return role === UserRole.Administrator
      ? query
      : query.andWhere(`(${FOLLOWED_BY_VIEWER} OR ${SHARED_WITH_VIEWER})`, {
          viewerId: id,
        });
  }

  async findReadable(id: string): Promise<CaseFile> {
    const caseFile = await this.createVisibleQuery()
      .andWhere('caseFile.id = :id', { id })
      .getOne();
    if (!caseFile) throw new NotFoundException();
    return caseFile;
  }

  /** Verrouille un dossier en cours jusqu'à la fin de la transaction : deux personnes ne le modifient pas en même temps. */
  async lockOpen(
    id: string,
    manager: EntityManager,
    allowedAccess: CaseFileAccess[] = ['responsible', 'substitute'],
  ): Promise<CaseFile> {
    const caseFile = await this.createVisibleQuery(manager)
      .andWhere('caseFile.id = :id', { id })
      // Entre guillemets : PostgreSQL mettrait sinon ce nom en minuscules.
      .setLock('pessimistic_write', undefined, ['"caseFile"'])
      .getOne();
    if (!caseFile) throw new NotFoundException();
    if (!allowedAccess.includes(this.getAccess(caseFile)))
      throw new ForbiddenException();
    if (caseFile.closedAt)
      throw new ConflictException('This case file is closed');
    return caseFile;
  }

  record(
    caseFile: CaseFile,
    action: string,
    manager: EntityManager,
    {
      type = ActivityType.CaseFile,
      author,
    }: { type?: ActivityType; author?: UserAccount } = {},
  ): Promise<void> {
    return this.activityLogService.record(
      { type, action, subject: describeCaseFile(caseFile), author },
      manager,
    );
  }
}
