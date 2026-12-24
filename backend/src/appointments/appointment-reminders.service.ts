import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { addDays, getParisToday } from '../date-time/paris-time.js';
import { AppointmentSchedulingService } from './appointment-scheduling.service.js';
import { Appointment, AppointmentStatus } from './appointment.entity.js';

/** Rappel la veille du rendez-vous. */
@Injectable()
export class AppointmentRemindersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly schedulingService: AppointmentSchedulingService,
  ) {}

  async sendDueReminders(): Promise<void> {
    const appointmentRepository = this.dataSource.getRepository(Appointment);
    const appointments = await appointmentRepository.findBy({
      day: addDays(getParisToday(), 1),
      status: AppointmentStatus.Confirmed,
      isReminderPending: true,
    });
    for (const { id } of appointments) {
      // Retiré de la liste avant l'envoi : personne ne reçoit deux fois le même rappel.
      const { affected } = await appointmentRepository.update(
        { id, isReminderPending: true },
        { isReminderPending: false },
      );
      if (affected)
        await this.schedulingService.notify(id, 'appointment-reminder');
    }
  }
}
