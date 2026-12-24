import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { UserAccountStatus } from '../user-accounts/user-account.entity.js';
import { isWithinPeriods } from './time-periods.js';
import { WorkWeek } from './work-week.entity.js';

/** Après un changement des horaires d'ouverture, prévient les agents dont la semaine type en dépasse. */
@Injectable()
export class OpeningHoursAlertsService implements OnModuleInit {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
    private readonly settingsService: SettingsService,
  ) {}

  onModuleInit(): void {
    this.settingsService.onUpdate('opening-hours', () => this.informAgents());
  }

  private async informAgents(): Promise<void> {
    const { days: openingDays } =
      await this.settingsService.getValue('opening-hours');
    const workWeeks = await this.dataSource.getRepository(WorkWeek).findBy({
      agent: { status: UserAccountStatus.Active },
    });
    for (const { agentId, days } of workWeeks) {
      const isOutsideOpeningHours = days.some(({ periods }, dayIndex) =>
        periods.some(
          (period) => !isWithinPeriods(period, openingDays[dayIndex].periods),
        ),
      );
      if (isOutsideOpeningHours)
        await this.notificationsService.informAgent(agentId, {
          kind: NotificationKind.Information,
          text: "Les horaires d'ouverture ont changé : une partie de vos disponibilités n'est plus proposée. Vérifiez votre semaine type.",
          path: '/espace-pro/agendas',
        });
    }
  }
}
