import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, Repository } from 'typeorm';
import {
  getFullName,
  requireEmail,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import { findFailureReason } from './find-failure-reason.js';
import {
  EmailFailureReason,
  EmailStatus,
  SentEmail,
  type EmailType,
} from './sent-email.entity.js';

export type EmailRecipient = {
  /** Absent pour une personne sans fiche. */
  accountId?: string;
  firstName: string;
  lastName: string;
  email: string;
};
type NewEmail = {
  type: EmailType;
  recipient: EmailRecipient;
  subject: string;
  text: string;
  /** Codes et liens personnels contenus dans le texte : masqués dans le suivi. */
  secrets?: string[];
};

const HIDDEN_SECRET = '••••••';

export const toEmailRecipient = (account: UserAccount): EmailRecipient => ({
  accountId: account.id,
  firstName: account.firstName,
  lastName: account.lastName,
  email: requireEmail(account),
});

/** Seul point de départ des e-mails : chaque envoi est suivi. */
@Injectable()
export class EmailsService implements OnApplicationBootstrap {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly mailer: Mailer,
  ) {}

  private get sentEmailRepository(): Repository<SentEmail> {
    return this.dataSource.getRepository(SentEmail);
  }

  /** Un arrêt du serveur pendant un envoi le laisserait « en attente » pour toujours. */
  async onApplicationBootstrap(): Promise<void> {
    await this.sentEmailRepository.update(
      { status: EmailStatus.Pending },
      {
        status: EmailStatus.Failed,
        failureReason: EmailFailureReason.ServerUnavailable,
      },
    );
  }

  /** Lève une erreur si l'e-mail n'est pas parti. */
  async send({
    type,
    recipient,
    subject,
    text,
    secrets = [],
  }: NewEmail): Promise<void> {
    const hideSecrets = (content: string) =>
      secrets.reduce(
        (hiddenContent, secret) =>
          hiddenContent.replaceAll(secret, HIDDEN_SECRET),
        content,
      );
    const { identifiers } = await this.sentEmailRepository.insert({
      type,
      recipientId: recipient.accountId ?? null,
      recipientName: getFullName(recipient),
      recipientAddress: recipient.email,
      subject: hideSecrets(subject),
      text: hideSecrets(text),
      hasHiddenSecret: secrets.length > 0,
    });
    await this.deliver(identifiers[0].id, {
      to: recipient.email,
      subject,
      text,
    });
  }

  async deliver(
    sentEmailId: string,
    message: { to: string; subject: string; text: string },
  ): Promise<void> {
    try {
      await this.mailer.send(message);
    } catch (error) {
      await this.sentEmailRepository.update(
        { id: sentEmailId },
        { status: EmailStatus.Failed, failureReason: findFailureReason(error) },
      );
      throw error;
    }
    await this.sentEmailRepository.update(
      { id: sentEmailId },
      { status: EmailStatus.Sent, failureReason: null },
    );
  }
}
