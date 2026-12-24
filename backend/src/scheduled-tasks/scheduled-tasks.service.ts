import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { AppointmentRemindersService } from '../appointments/appointment-reminders.service.js';
import { DocumentRemindersService } from '../case-files/document-reminders.service.js';
import { toParisDateTime } from '../date-time/paris-time.js';

const CHECK_INTERVAL_IN_MILLISECONDS = 5 * 60 * 1000;
/** Pas de message automatique la nuit : si le serveur redémarre tard, on attend le lendemain. */
const FIRST_HOUR = 10;
const LAST_HOUR = 20;

/** Envois automatiques de la journée. Ce qui est déjà parti est noté en base : un redémarrage n'envoie rien deux fois. */
@Injectable()
export class ScheduledTasksService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(ScheduledTasksService.name);
  private timer?: NodeJS.Timeout;
  private isRunning = false;

  constructor(
    private readonly appointmentRemindersService: AppointmentRemindersService,
    private readonly documentRemindersService: DocumentRemindersService,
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
    const hour = Number(toParisDateTime(now).slice(11, 13));
    if (this.isRunning || hour < FIRST_HOUR || hour >= LAST_HOUR) return;
    this.isRunning = true;
    try {
      for (const remindersService of [
        this.appointmentRemindersService,
        this.documentRemindersService,
      ])
        await remindersService
          .sendDueReminders()
          .catch((error: unknown) =>
            this.logger.error('Automatic reminders interrupted', error),
          );
    } finally {
      this.isRunning = false;
    }
  }
}
