import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { AppointmentRemindersService } from '../appointments/appointment-reminders.service.js';
import { DocumentRemindersService } from '../case-files/document-reminders.service.js';
import { DataRetentionService } from '../data-retention/data-retention.service.js';
import { SurveyInvitationsService } from '../satisfaction/survey-invitations.service.js';
import { WorkshopRemindersService } from '../workshops/workshop-reminders.service.js';
import { isSendingTime } from './reminder-time.js';

const CHECK_INTERVAL_IN_MILLISECONDS = 5 * 60 * 1000;

/** Envois automatiques et application des durées de conservation, en journée. Ce qui est déjà parti est noté en base : un redémarrage n'envoie rien deux fois. */
@Injectable()
export class ScheduledTasksService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(ScheduledTasksService.name);
  private timer?: NodeJS.Timeout;
  private isRunning = false;

  constructor(
    private readonly appointmentRemindersService: AppointmentRemindersService,
    private readonly dataRetentionService: DataRetentionService,
    private readonly documentRemindersService: DocumentRemindersService,
    private readonly surveyInvitationsService: SurveyInvitationsService,
    private readonly workshopRemindersService: WorkshopRemindersService,
  ) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(
      () => void this.runDueTasks(new Date()),
      CHECK_INTERVAL_IN_MILLISECONDS,
    );
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  async runDueTasks(now: Date): Promise<void> {
    if (this.isRunning || !isSendingTime(now)) return;
    this.isRunning = true;
    try {
      const tasks = [
        () => this.appointmentRemindersService.sendDueReminders(),
        () => this.documentRemindersService.sendDueReminders(),
        () => this.workshopRemindersService.sendDueReminders(),
        () => this.surveyInvitationsService.sendDueSurveys(),
        () => this.dataRetentionService.applyRetentionPeriods(),
      ];
      for (const run of tasks)
        await run().catch((error: unknown) =>
          this.logger.error('Automatic task interrupted', error),
        );
    } finally {
      this.isRunning = false;
    }
  }
}
