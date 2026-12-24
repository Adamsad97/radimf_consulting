import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { createSearchPattern } from '../database/create-search-pattern.js';
import {
  getFullName,
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import {
  ActivityLogEntry,
  type ActivityType,
} from './activity-log-entry.entity.js';
import type {
  ActivityLogFilters,
  ActivityLogPage,
  Audience,
} from './activity-log.schemas.js';

type NewActivity = {
  type: ActivityType;
  action: string;
  subject?: string;
  /** Par défaut : la personne connectée. */
  author?: UserAccount;
};

const SYSTEM_NAME = 'Système';
const EXPORT_ROW_LIMIT = 50_000;

@Injectable()
export class ActivityLogService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly authenticationContext: AuthenticationContext,
  ) {}

  /** Passer le `manager` d'une transaction : l'action et sa trace sont enregistrées ensemble, ou pas du tout. */
  async record(
    { author, ...activity }: NewActivity,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<void> {
    const account = author ?? this.authenticationContext.user;
    await manager.insert(ActivityLogEntry, {
      ...activity,
      authorAccountId: account?.id ?? null,
      authorName: account ? getFullName(account) : SYSTEM_NAME,
      authorRole: account?.role ?? null,
    });
  }

  async findPage({ page, pageSize, ...filters }: ActivityLogPage) {
    const [entries, totalCount] = await this.createSearchQuery(filters)
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { entries, totalCount };
  }

  findAllForExport(filters: ActivityLogFilters): Promise<ActivityLogEntry[]> {
    return this.createSearchQuery(filters).take(EXPORT_ROW_LIMIT).getMany();
  }

  /** Personnes présentes dans un journal, pour le filtre. */
  findAuthors(
    audience: Audience,
  ): Promise<{ id: string | null; name: string }[]> {
    return this.createAudienceQuery(audience)
      .select('entry.authorAccountId', 'id')
      .addSelect('MAX(entry.authorName)', 'name')
      .groupBy('entry.authorAccountId')
      .orderBy('name')
      .getRawMany();
  }

  /** Deux journaux jamais mélangés : le personnel (et les actions automatiques), et les bénéficiaires. */
  private createAudienceQuery(
    audience: Audience,
  ): SelectQueryBuilder<ActivityLogEntry> {
    return this.dataSource
      .getRepository(ActivityLogEntry)
      .createQueryBuilder('entry')
      .where(
        `entry.authorRole IS ${audience === 'beneficiaries' ? 'NOT ' : ''}DISTINCT FROM :beneficiaryRole`,
        {
          beneficiaryRole: UserRole.Beneficiary,
        },
      );
  }

  private createSearchQuery({
    audience,
    type,
    author,
    since,
    search,
    order,
  }: ActivityLogFilters): SelectQueryBuilder<ActivityLogEntry> {
    const query = this.createAudienceQuery(audience)
      .orderBy('entry.occurredAt', order)
      .addOrderBy('entry.id', order);
    if (type) query.andWhere('entry.type = :type', { type });
    if (author === 'system') query.andWhere('entry.authorRole IS NULL');
    else if (author)
      query.andWhere('entry.authorAccountId = :author', { author });
    if (since) query.andWhere('entry.occurredAt >= :since', { since });
    if (search) {
      // Sans tenir compte des accents ni des majuscules.
      query.andWhere(
        `unaccent(concat_ws(' ', entry.action, entry.subject, entry.authorName)) ILIKE unaccent(:searchPattern)`,
        {
          searchPattern: createSearchPattern(search),
        },
      );
    }
    return query;
  }
}
