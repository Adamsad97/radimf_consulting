import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { MessageTemplateKey } from '../message-templates/message-template-definitions.js';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Messages automatiques réglables, et messages de sécurité au texte fixe. */
export type EmailType =
  | MessageTemplateKey
  | 'sign-in-code'
  | 'upload-code'
  | 'staff-invitation'
  | 'staff-code-reminder';

export enum EmailStatus {
  Pending = 'pending',
  /** Accepté par le serveur d'envoi : un rejet plus tardif arrive dans la boîte de l'expéditeur, pas ici. */
  Sent = 'sent',
  Failed = 'failed',
}

export enum EmailFailureReason {
  UnknownAddress = 'unknown_address',
  FullMailbox = 'full_mailbox',
  Refused = 'refused',
  /** Panne, délai dépassé ou mauvais réglage du serveur d'envoi. */
  ServerUnavailable = 'server_unavailable',
}

/** Suivi d'un e-mail. Les codes et les liens personnels n'y figurent jamais en clair : ils ouvriraient un accès. */
@Entity('sent_emails')
@Index('sent_emails_last_attempt_at_index', ['lastAttemptAt'])
@Index('sent_emails_recipient_id_index', ['recipientId'])
export class SentEmail {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Absent pour une personne sans fiche, comme un visiteur inscrit à un atelier. */
  @Column({ name: 'recipient_id', type: 'uuid', nullable: true })
  recipientId: string | null;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_id' })
  recipient: UserAccount | null;

  @Column({ name: 'recipient_name', type: 'varchar', length: 201 })
  recipientName: string;

  @Column({ name: 'recipient_address', type: 'varchar', length: 254 })
  recipientAddress: string;

  @Column({ type: 'varchar', length: 50 })
  type: EmailType;

  @Column({ type: 'text' })
  subject: string;

  @Column({ type: 'text' })
  text: string;

  /** Un code ou un lien a été masqué : le message ne peut plus être renvoyé tel quel. */
  @Column({ name: 'has_hidden_secret', type: 'boolean' })
  hasHiddenSecret: boolean;

  @Column({
    type: 'enum',
    enum: EmailStatus,
    enumName: 'email_status',
    default: EmailStatus.Pending,
  })
  status: EmailStatus;

  @Column({
    name: 'failure_reason',
    type: 'enum',
    enum: EmailFailureReason,
    enumName: 'email_failure_reason',
    nullable: true,
  })
  failureReason: EmailFailureReason | null;

  @Column({ name: 'attempt_count', type: 'integer', default: 1 })
  attemptCount: number;

  @Column({
    name: 'last_attempt_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  lastAttemptAt: Date;
}
