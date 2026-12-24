import { AuthenticationModule } from '@nestjs/authentication';
import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { MailModule } from '@nestjs/mail';
import {
  minutes,
  normalizeIp,
  ThrottlerGuard,
  ThrottlerModule,
} from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { readTargetedAccount } from './authentication/authentication.schemas.js';
import { UserAuthenticationModule } from './authentication/user-authentication.module.js';
import { AppointmentsModule } from './appointments/appointments.module.js';
import { AvailabilityModule } from './availability/availability.module.js';
import { BeneficiariesModule } from './beneficiaries/beneficiaries.module.js';
import { CaseFileTypesModule } from './case-file-types/case-file-types.module.js';
import { CaseFilesModule } from './case-files/case-files.module.js';
import { ClosuresModule } from './closures/closures.module.js';
import { validateEnvironment } from './config/environment.js';
import { createDatabaseOptions } from './database/database-options.js';
import { ConversationsModule } from './conversations/conversations.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ScheduledTasksModule } from './scheduled-tasks/scheduled-tasks.module.js';
import { AnnouncementsModule } from './announcements/announcements.module.js';
import { SatisfactionModule } from './satisfaction/satisfaction.module.js';
import { TestimonialsModule } from './testimonials/testimonials.module.js';
import { WorkshopsModule } from './workshops/workshops.module.js';
import { DataRetentionModule } from './data-retention/data-retention.module.js';
import { EmailsModule } from './emails/emails.module.js';
import { SentEmailsModule } from './emails/sent-emails.module.js';
import { StatisticsModule } from './statistics/statistics.module.js';
import { HealthModule } from './health/health.module.js';
import { ActivityLogModule } from './activity-log/activity-log.module.js';
import { InvitationsModule } from './invitations/invitations.module.js';
import { createMailOptions } from './mail/mail-options.js';
import { MessageTemplatesModule } from './message-templates/message-templates.module.js';
import { ServiceOfferingsModule } from './service-offerings/service-offerings.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { StaffAccountsModule } from './staff-accounts/staff-accounts.module.js';

@Module({
  imports: [
    // Charge .env dans process.env et arrête l'application si la configuration est invalide.
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    TypeOrmModule.forRootAsync({
      useFactory: () => createDatabaseOptions(validateEnvironment(process.env)),
    }),
    MailModule.forRootAsync({
      useFactory: () => createMailOptions(validateEnvironment(process.env)),
    }),
    ThrottlerModule.forRoot([
      { name: 'default', ttl: minutes(1), limit: 100 },
      // 5 essais de connexion par compte et par adresse IP en 15 minutes.
      {
        name: 'account',
        ttl: minutes(15),
        limit: 5,
        skipIf: (context) =>
          !readTargetedAccount(context.switchToHttp().getRequest()),
        getTracker: (request) =>
          `${readTargetedAccount(request)}|${normalizeIp(request.ip)}`,
      },
    ]),
    // Toute route exige une connexion, sauf celles marquées @Public(). Session de 8 heures : une journée de travail.
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: '8h',
        idleTtl: '8h',
        metadata: (request) => ({ userAgent: request.headers['user-agent'] }),
      },
    }),
    UserAuthenticationModule,
    InvitationsModule,
    BeneficiariesModule,
    AvailabilityModule,
    AppointmentsModule,
    StaffAccountsModule,
    SessionsModule,
    ActivityLogModule,
    SettingsModule,
    ClosuresModule,
    ServiceOfferingsModule,
    CaseFileTypesModule,
    CaseFilesModule,
    ConversationsModule,
    NotificationsModule,
    ScheduledTasksModule,
    WorkshopsModule,
    SatisfactionModule,
    TestimonialsModule,
    AnnouncementsModule,
    EmailsModule,
    SentEmailsModule,
    DataRetentionModule,
    StatisticsModule,
    MessageTemplatesModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule {}
