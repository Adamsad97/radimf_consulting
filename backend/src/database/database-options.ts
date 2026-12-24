import type { DataSourceOptions } from 'typeorm';
import { ActivityLogEntry } from '../activity-log/activity-log-entry.entity.js';
import { Appointment } from '../appointments/appointment.entity.js';
import { Absence } from '../availability/absence.entity.js';
import { BlockedSlot } from '../availability/blocked-slot.entity.js';
import { WorkWeek } from '../availability/work-week.entity.js';
import { AccountLink } from '../authentication/account-link.entity.js';
import { SessionEntity } from '../authentication/session.entity.js';
import { SignInChallenge } from '../authentication/sign-in-challenge.entity.js';
import { CaseFileType } from '../case-file-types/case-file-type.entity.js';
import {
  CaseFileEntry,
  CaseFileStep,
  CaseFileTransfer,
  FollowUpAction,
} from '../case-files/case-file-contents.entity.js';
import {
  CaseFileDocument,
  RequestedDocument,
} from '../case-files/case-file-document.entity.js';
import { CaseFile, CaseFileCounter } from '../case-files/case-file.entity.js';
import { UploadLink } from '../case-files/upload-link.entity.js';
import { Closure } from '../closures/closure.entity.js';
import {
  Conversation,
  ConversationMessage,
} from '../conversations/conversation.entity.js';
import { Notification } from '../notifications/notification.entity.js';
import { Announcement } from '../announcements/announcement.entity.js';
import {
  SurveyInvitation,
  SurveyResponse,
} from '../satisfaction/survey.entity.js';
import { Testimonial } from '../testimonials/testimonial.entity.js';
import {
  WorkshopRegistration,
  WorkshopSession,
} from '../workshops/workshop.entity.js';
import { SentEmail } from '../emails/sent-email.entity.js';
import type { Environment } from '../config/environment.js';
import { MessageTemplate } from '../message-templates/message-template.entity.js';
import { ServiceOffering } from '../service-offerings/service-offering.entity.js';
import { Setting } from '../settings/setting.entity.js';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Options communes à l'application et aux commandes de migration. */
export const createDatabaseOptions = (
  environment: Environment,
): DataSourceOptions => ({
  type: 'postgres',
  host: environment.DATABASE_HOST,
  port: environment.DATABASE_PORT,
  database: environment.DATABASE_NAME,
  username: environment.DATABASE_USER,
  password: environment.DATABASE_PASSWORD,
  entities: [
    Absence,
    ActivityLogEntry,
    Appointment,
    BlockedSlot,
    WorkWeek,
    CaseFile,
    CaseFileCounter,
    CaseFileDocument,
    CaseFileEntry,
    CaseFileStep,
    CaseFileTransfer,
    CaseFileType,
    FollowUpAction,
    RequestedDocument,
    UploadLink,
    Closure,
    Conversation,
    ConversationMessage,
    Notification,
    WorkshopSession,
    WorkshopRegistration,
    SurveyInvitation,
    SurveyResponse,
    Testimonial,
    Announcement,
    SentEmail,
    MessageTemplate,
    ServiceOffering,
    Setting,
    AccountLink,
    UserAccount,
    SessionEntity,
    SignInChallenge,
  ],
  migrations: [`${import.meta.dirname}/migrations/*.js`],
  // Le schéma ne change que par migration : `synchronize` pourrait supprimer des données.
  synchronize: false,
  // UUID générés par PostgreSQL (gen_random_uuid), sans extension à installer.
  uuidExtension: 'pgcrypto',
  installExtensions: false,
});
