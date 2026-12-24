import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { IsNull, LessThan, Like, Not, type DataSource } from 'typeorm';
import {
  ActivityLogEntry,
  ActivityType,
} from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { addMonths, getParisToday } from '../date-time/paris-time.js';
import { SentEmail } from '../emails/sent-email.entity.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  ANONYMOUS_EMAIL_DOMAIN,
  PersonalDataService,
} from './personal-data.service.js';

const EXPIRED_CASE_FILES = `
  SELECT id FROM case_files case_file
  WHERE archived_at IS NULL AND closed_at < $1
    AND NOT EXISTS (SELECT 1 FROM conversations WHERE case_file_id = case_file.id AND last_message_at >= $1)`;

/** Un dossier encore gardé retient la fiche : elle n'est effacée qu'une fois tous ses dossiers archivés. */
const INACTIVE_BENEFICIARIES = `
  SELECT id FROM user_accounts account
  WHERE role = 'beneficiary' AND anonymized_at IS NULL AND created_at < $1
    AND (last_signed_in_at IS NULL OR last_signed_in_at < $1)
    AND NOT EXISTS (SELECT 1 FROM case_files
      WHERE beneficiary_id = account.id AND (archived_at IS NULL OR closed_at >= $1))
    AND NOT EXISTS (SELECT 1 FROM case_file_associated_beneficiaries association
      JOIN case_files ON case_files.id = association.case_file_id
      WHERE association.beneficiary_id = account.id AND archived_at IS NULL)
    AND NOT EXISTS (SELECT 1 FROM appointments WHERE beneficiary_id = account.id AND day >= $1::date)
    AND NOT EXISTS (SELECT 1 FROM conversations WHERE beneficiary_id = account.id AND last_message_at >= $1)
    AND NOT EXISTS (SELECT 1 FROM workshop_registrations registration
      JOIN workshop_sessions session ON session.id = registration.session_id
      WHERE (registration.beneficiary_id = account.id OR registration.email = account.email) AND session.day >= $1::date)`;

const getLimitDay = (retentionInMonths: number): string =>
  addMonths(getParisToday(), -retentionInMonths);

/** Applique les durées fixées dans le paramétrage. Une durée non définie ne supprime rien. */
@Injectable()
export class DataRetentionService {
  private readonly logger = new Logger(DataRetentionService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly personalDataService: PersonalDataService,
    private readonly settingsService: SettingsService,
  ) {}

  async applyRetentionPeriods(): Promise<void> {
    const {
      closedCaseFilesInMonths,
      inactiveAccountsInMonths,
      activityLogInMonths,
    } = await this.settingsService.getValue('data-retention');
    if (closedCaseFilesInMonths) {
      const archivedCount = await this.processEach(
        EXPIRED_CASE_FILES,
        closedCaseFilesInMonths,
        (id) => this.personalDataService.archiveCaseFile(id),
      );
      await this.record('Dossiers clôturés archivés', archivedCount);
    }
    if (inactiveAccountsInMonths) {
      // Chaque anonymisation s'inscrit elle-même au journal.
      await this.processEach(
        INACTIVE_BENEFICIARIES,
        inactiveAccountsInMonths,
        (id) => this.personalDataService.anonymize(id),
      );
      await this.personalDataService.anonymizeRegistrations(
        [
          {
            beneficiaryId: IsNull(),
            email: Not(Like(`%${ANONYMOUS_EMAIL_DOMAIN}`)),
            session: { day: LessThan(getLimitDay(inactiveAccountsInMonths)) },
          },
        ],
        this.dataSource.manager,
      );
    }
    if (activityLogInMonths) {
      const limit = LessThan(new Date(getLimitDay(activityLogInMonths)));
      const { affected } = await this.dataSource
        .getRepository(ActivityLogEntry)
        .delete({ occurredAt: limit });
      // Le suivi des e-mails est aussi une trace de l'activité : il suit la même durée.
      await this.dataSource
        .getRepository(SentEmail)
        .delete({ lastAttemptAt: limit });
      await this.record(
        "Lignes anciennes du journal d'activité supprimées",
        affected ?? 0,
      );
    }
  }

  /** Chacun séparément : un échec n'arrête pas les suivants, repris au prochain passage. Renvoie le nombre de réussites. */
  private async processEach(
    query: string,
    retentionInMonths: number,
    process: (id: string) => Promise<void>,
  ): Promise<number> {
    const rows = await this.dataSource.query<{ id: string }[]>(query, [
      getLimitDay(retentionInMonths),
    ]);
    let processedCount = 0;
    for (const { id } of rows)
      try {
        await process(id);
        processedCount++;
      } catch (error) {
        this.logger.error(`Retention period not applied to ${id}`, error);
      }
    return processedCount;
  }

  private async record(action: string, count: number): Promise<void> {
    if (count > 0)
      await this.activityLogService.record({
        type: ActivityType.Settings,
        action: `${action} : ${count} (durée de conservation)`,
      });
  }
}
