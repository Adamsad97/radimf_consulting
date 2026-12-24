import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { IsNull, type DataSource } from 'typeorm';
import { addDays, getParisToday } from '../date-time/paris-time.js';
import {
  describeSession,
  WorkshopRegistrationsService,
} from './workshop-registrations.service.js';
import { WorkshopRegistration, WorkshopSession } from './workshop.entity.js';

/** Rappel la veille de l'atelier, aux personnes qui ont une place. */
@Injectable()
export class WorkshopRemindersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly registrationsService: WorkshopRegistrationsService,
  ) {}

  async sendDueReminders(): Promise<void> {
    const { manager } = this.dataSource;
    const sessions = await manager.findBy(WorkshopSession, {
      day: addDays(getParisToday(), 1),
      cancelledAt: IsNull(),
    });
    for (const session of sessions) {
      const registrations = await this.registrationsService.findRegistrations(
        session.id,
        manager,
      );
      for (const registration of registrations.slice(0, session.capacity)) {
        // Noté avant l'envoi : personne ne reçoit deux fois le même rappel.
        const { affected } = await manager.update(
          WorkshopRegistration,
          { id: registration.id, isReminderPending: true },
          { isReminderPending: false },
        );
        if (affected)
          await this.registrationsService.inform(
            registration,
            `Rappel de votre atelier ${describeSession(session)} Si vous ne pouvez pas venir, prévenez-nous pour libérer votre place.`,
          );
      }
    }
  }
}
