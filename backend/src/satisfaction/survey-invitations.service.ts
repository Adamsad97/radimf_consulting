import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailsService } from '../emails/emails.service.js';
import { InjectDataSource } from '@nestjs/typeorm';
import { Between, IsNull, LessThan, type DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import {
  Appointment,
  AppointmentStatus,
} from '../appointments/appointment.entity.js';
import {
  createSecretToken,
  hashSecret,
} from '../authentication/secret-token.js';
import type { Environment } from '../config/environment.js';
import { addDays, getParisToday } from '../date-time/paris-time.js';
import { MessageTemplatesService } from '../message-templates/message-templates.service.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  getFullName,
  UserAccount,
  UserAccountStatus,
  UserRole,
} from '../user-accounts/user-account.entity.js';
import {
  WorkshopAttendance,
  WorkshopRegistration,
} from '../workshops/workshop.entity.js';
import { SurveyInvitation, SurveySubject } from './survey.entity.js';

type SurveyRecipient = {
  firstName: string;
  lastName: string;
  email: string | null;
  beneficiary: UserAccount | null;
};
type SurveyContext = Pick<
  SurveyInvitation,
  'subject' | 'label' | 'day' | 'agentName'
>;
export type SurveyTarget =
  { workshopSessionId: string } | { beneficiaryId: string };

/** Présence notée avec quelques jours de retard : le questionnaire part quand même. */
const MAXIMUM_DELAY_IN_DAYS = 7;
const INVITATION_LIFETIME_IN_DAYS = 90;

/** Envoi du questionnaire de satisfaction, automatique ou à la demande de l'administrateur. */
@Injectable()
export class SurveyInvitationsService {
  private readonly logger = new Logger(SurveyInvitationsService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly configService: ConfigService<Environment, true>,
    private readonly emailsService: EmailsService,
    private readonly messageTemplatesService: MessageTemplatesService,
    private readonly notificationsService: NotificationsService,
    private readonly settingsService: SettingsService,
  ) {}

  /** À partir du lendemain d'un rendez-vous effectué ou d'un atelier suivi. */
  async sendDueSurveys(): Promise<void> {
    const today = getParisToday();
    await this.dataSource.getRepository(SurveyInvitation).delete({
      sentOn: LessThan(addDays(today, -INVITATION_LIFETIME_IN_DAYS)),
    });
    if (!(await this.hasQuestions())) return;
    const { isSentAfterAppointment, isSentAfterWorkshop } =
      await this.settingsService.getValue('survey-sending');
    const day = Between(
      addDays(today, -MAXIMUM_DELAY_IN_DAYS),
      addDays(today, -1),
    );
    if (isSentAfterAppointment) {
      const appointments = await this.dataSource
        .getRepository(Appointment)
        .find({
          where: {
            day,
            status: AppointmentStatus.Completed,
            isSurveyPending: true,
          },
          relations: { agent: true, beneficiary: true, serviceOffering: true },
        });
      for (const appointment of appointments)
        await this.sendAfterAppointment(appointment);
    }
    if (isSentAfterWorkshop) {
      const registrations = await this.dataSource
        .getRepository(WorkshopRegistration)
        .find({
          where: {
            session: { day, cancelledAt: IsNull() },
            attendance: WorkshopAttendance.Present,
            isSurveyPending: true,
          },
          relations: { beneficiary: true, session: { facilitator: true } },
        });
      for (const registration of registrations)
        await this.sendAfterWorkshop(registration);
    }
  }

  /** Ateliers dont des personnes présentes n'ont pas encore reçu le questionnaire, du plus récent au plus ancien. */
  async findWorkshops() {
    const registrations = await this.dataSource
      .getRepository(WorkshopRegistration)
      .find({
        where: {
          attendance: WorkshopAttendance.Present,
          isSurveyPending: true,
        },
        relations: { session: true },
        order: { session: { day: 'DESC', startTime: 'DESC' } },
      });
    const workshops = new Map<
      string,
      { id: string; title: string; day: string; recipientCount: number }
    >();
    for (const { session } of registrations) {
      const { id, title, day } = session;
      const recipientCount = (workshops.get(id)?.recipientCount ?? 0) + 1;
      workshops.set(id, { id, title, day, recipientCount });
    }
    return [...workshops.values()];
  }

  /** Aux personnes présentes à un atelier qui ne l'ont pas encore reçu, ou à un bénéficiaire. */
  async sendNow(target: SurveyTarget): Promise<{ recipientCount: number }> {
    if (!(await this.hasQuestions()))
      throw new ConflictException('The survey has no question');
    const recipientCount =
      'workshopSessionId' in target
        ? await this.sendToWorkshop(target.workshopSessionId)
        : await this.sendToBeneficiary(target.beneficiaryId);
    if (recipientCount === 0)
      throw new ConflictException('There is nobody to send the survey to');
    await this.activityLogService.record({
      type: ActivityType.Email,
      action: `Questionnaire de satisfaction envoyé (${recipientCount})`,
    });
    return { recipientCount };
  }

  private async sendToWorkshop(sessionId: string): Promise<number> {
    const registrations = await this.dataSource
      .getRepository(WorkshopRegistration)
      .find({
        where: {
          sessionId,
          attendance: WorkshopAttendance.Present,
          isSurveyPending: true,
        },
        relations: { beneficiary: true, session: { facilitator: true } },
      });
    let recipientCount = 0;
    for (const registration of registrations)
      if (await this.sendAfterWorkshop(registration)) recipientCount++;
    return recipientCount;
  }

  private async sendToBeneficiary(id: string): Promise<number> {
    const beneficiary = await this.dataSource
      .getRepository(UserAccount)
      .findOneBy({ id, role: UserRole.Beneficiary });
    if (!beneficiary) throw new NotFoundException();
    if (!beneficiary.email) return 0;
    await this.invite(
      {
        firstName: beneficiary.firstName,
        lastName: beneficiary.lastName,
        email: beneficiary.email,
        beneficiary,
      },
      {
        subject: SurveySubject.Appointment,
        label: 'Accompagnement RADIMF',
        day: getParisToday(),
        agentName: null,
      },
    );
    return 1;
  }

  private async sendAfterAppointment({
    id,
    agent,
    beneficiary,
    day,
    serviceOffering,
  }: Appointment): Promise<void> {
    // Noté avant l'envoi : personne ne reçoit deux fois le même questionnaire.
    const { affected } = await this.dataSource
      .getRepository(Appointment)
      .update({ id, isSurveyPending: true }, { isSurveyPending: false });
    if (affected)
      await this.invite(
        {
          firstName: beneficiary.firstName,
          lastName: beneficiary.lastName,
          email: beneficiary.email,
          beneficiary,
        },
        {
          subject: SurveySubject.Appointment,
          label: serviceOffering.title,
          day,
          agentName: getFullName(agent),
        },
      );
  }

  private async sendAfterWorkshop({
    id,
    firstName,
    lastName,
    email,
    beneficiary,
    session,
  }: WorkshopRegistration): Promise<boolean> {
    const { affected } = await this.dataSource
      .getRepository(WorkshopRegistration)
      .update({ id, isSurveyPending: true }, { isSurveyPending: false });
    if (!affected) return false;
    await this.invite(
      { firstName, lastName, email, beneficiary },
      {
        subject: SurveySubject.Workshop,
        label: session.title,
        day: session.day,
        agentName: getFullName(session.facilitator),
      },
    );
    return true;
  }

  private async hasQuestions(): Promise<boolean> {
    return (
      (await this.settingsService.getValue('survey-questions')).questions
        .length > 0
    );
  }

  /** Lien personnel par e-mail, et questionnaire proposé dans l'espace. Sans e-mail ni compte, il ne peut pas être envoyé. */
  private async invite(
    { firstName, lastName, email, beneficiary }: SurveyRecipient,
    context: SurveyContext,
  ): Promise<void> {
    const hasAccount = beneficiary?.status === UserAccountStatus.Active;
    if (!email && !hasAccount) return;
    const token = createSecretToken();
    await this.dataSource.getRepository(SurveyInvitation).insert({
      ...context,
      tokenHash: hashSecret(token),
      beneficiaryId: beneficiary?.id ?? null,
      sentOn: getParisToday(),
    });
    if (hasAccount)
      await this.notificationsService.informBeneficiary(beneficiary, {
        kind: NotificationKind.Survey,
        text: `Votre avis nous intéresse : « ${context.label} ». Une minute suffit.`,
        path: '/espace-beneficiaire/avis',
      });
    if (!email) return;
    const link = new URL(
      `/avis/${token}`,
      this.configService.get('FRONTEND_URL', { infer: true }),
    ).href;
    try {
      const message = await this.messageTemplatesService.render(
        'satisfaction-survey',
        {
          prénom: firstName,
          lien: link,
        },
      );
      await this.emailsService.send({
        type: 'satisfaction-survey',
        recipient: { accountId: beneficiary?.id, firstName, lastName, email },
        ...message,
        secrets: [link],
      });
    } catch (error) {
      this.logger.error('Satisfaction survey not sent', error);
    }
  }
}
