import { SessionService } from '@nestjs/authentication';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, MoreThan, type DataSource, type FindOptionsWhere } from 'typeorm';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { STAFF_IDLE_LIMIT_IN_MILLISECONDS } from '../authentication/session-authentication.provider.js';
import { SessionEntity } from '../authentication/session.entity.js';
import {
  getFullName,
  isStaff,
  UserAccount,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import { describeUserAgent } from './describe-user-agent.js';

const STAFF_ROLES = [UserRole.Agent, UserRole.Administrator];

const toSessionResponse = (
  { id, createdAt, lastActiveAt, metadata }: SessionEntity,
  currentSessionId: string,
) => ({
  id,
  createdAt,
  lastActiveAt,
  isCurrent: id === currentSessionId,
  ...describeUserAgent(String(metadata?.userAgent ?? '')),
});

/** Appareils connectés. L'identifiant d'une session est une empreinte : il ne permet pas de se connecter. */
@Injectable()
export class SessionsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly sessionService: SessionService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findOwnSessions(account: UserAccount, currentSessionId: string) {
    const sessions = await this.findOpenSessions(
      { userId: account.id },
      isStaff(account),
    );
    return sessions.map((session) =>
      toSessionResponse(session, currentSessionId),
    );
  }

  async findStaffSessions(currentSessionId: string) {
    const staffMembers = await this.dataSource
      .getRepository(UserAccount)
      .findBy({ role: In(STAFF_ROLES) });
    const namesById = new Map(
      staffMembers.map((account) => [account.id, getFullName(account)]),
    );
    const sessions = await this.findOpenSessions(
      { userId: In([...namesById.keys()]) },
      true,
    );
    return sessions.map((session) => ({
      ...toSessionResponse(session, currentSessionId),
      accountId: session.userId,
      accountName: namesById.get(session.userId),
    }));
  }

  async closeOwnSession(
    account: UserAccount,
    sessionId: string,
  ): Promise<void> {
    if (!(await this.sessionService.revoke(sessionId, { userId: account.id })))
      throw new NotFoundException();
    await this.activityLogService.record({
      type: ActivityType.SignIn,
      action: 'Appareil déconnecté à distance',
    });
  }

  async closeOtherSessions(
    account: UserAccount,
    currentSessionId: string,
  ): Promise<void> {
    await this.sessionService.revokeAll(account.id, {
      except: currentSessionId,
    });
    await this.activityLogService.record({
      type: ActivityType.SignIn,
      action: 'Tous les autres appareils déconnectés',
    });
  }

  async closeStaffSession(sessionId: string): Promise<void> {
    const session = await this.dataSource
      .getRepository(SessionEntity)
      .findOneBy({ id: sessionId });
    const account =
      session &&
      (await this.dataSource
        .getRepository(UserAccount)
        .findOneBy({ id: session.userId, role: In(STAFF_ROLES) }));
    if (
      !account ||
      !(await this.sessionService.revoke(sessionId, { userId: account.id }))
    )
      throw new NotFoundException();
    await this.activityLogService.record({
      type: ActivityType.SignIn,
      action: 'Session du personnel déconnectée à distance',
      subject: getFullName(account),
    });
  }

  /** De la plus récente à la plus ancienne, sans celles qui seront refusées à leur prochaine requête. */
  private findOpenSessions(
    criteria: FindOptionsWhere<SessionEntity>,
    areStaffSessions: boolean,
  ): Promise<SessionEntity[]> {
    return this.dataSource.getRepository(SessionEntity).find({
      where: {
        ...criteria,
        expiresAt: MoreThan(new Date()),
        ...(areStaffSessions && {
          lastActiveAt: MoreThan(
            new Date(Date.now() - STAFF_IDLE_LIMIT_IN_MILLISECONDS),
          ),
        }),
      },
      order: { lastActiveAt: 'DESC' },
    });
  }
}
