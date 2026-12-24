import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { CaseFilesModule } from '../case-files/case-files.module.js';
import { SatisfactionModule } from '../satisfaction/satisfaction.module.js';
import { WorkshopsModule } from '../workshops/workshops.module.js';
import { ScheduledTasksService } from './scheduled-tasks.service.js';

@Module({
  imports: [
    AppointmentsModule,
    CaseFilesModule,
    SatisfactionModule,
    WorkshopsModule,
  ],
  providers: [ScheduledTasksService],
})
export class ScheduledTasksModule {}
