import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, LessThanOrEqual, type Repository } from 'typeorm';
import { SessionEntity } from './session.entity.js';

const toSessionRecord = ({
  mfa,
  metadata,
  ...session
}: SessionEntity): SessionRecord => ({
  ...session,
  ...(mfa && { mfa }),
  ...(metadata && { metadata }),
});

/** Garde les sessions de @nestjs/authentication dans PostgreSQL. Chaque écriture est une seule requête conditionnelle. */
@Injectable()
export class DatabaseSessionStore implements SessionStore {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
    authenticationStorage: AuthenticationStorage,
  ) {
    authenticationStorage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const session = await this.sessionRepository.findOneBy({ id });
    return session
      ? {
          ...toSessionRecord(session),
          extra: { previousActivityAt: session.lastActiveAt },
        }
      : undefined;
  }

  async createSession(session: SessionRecord): Promise<void> {
    await this.sessionRepository.insert({
      ...session,
      mfa: session.mfa ?? null,
      metadata: (session.metadata ?? null) as SessionEntity['metadata'],
    });
    await this.sessionRepository.delete({
      expiresAt: LessThanOrEqual(session.createdAt),
    });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.sessionRepository.update(
      { id, lastActiveAt: LessThan(lastActiveAt) },
      { lastActiveAt },
    );
  }

  async deleteSession(id: string): Promise<boolean> {
    return Boolean((await this.sessionRepository.delete({ id })).affected);
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    return (await this.sessionRepository.findBy({ userId })).map(
      toSessionRecord,
    );
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.sessionRepository.delete({ userId });
  }
}
