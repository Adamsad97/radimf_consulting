import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Sert à choisir l'icône. */
export enum NotificationKind {
  Appointment = 'appointment',
  CaseFile = 'case_file',
  Document = 'document',
  Message = 'message',
  /** Changement d'agent, ou personne confiée à un agent. */
  Assignment = 'assignment',
  Workshop = 'workshop',
  Survey = 'survey',
  /** Texte écrit par un agent. */
  Information = 'information',
}

/** Information affichée dans l'espace d'un bénéficiaire ou d'un agent. */
@Entity('notifications')
@Index('notifications_recipient_id_created_at_index', [
  'recipientId',
  'createdAt',
])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'recipient_id', type: 'uuid', select: false })
  recipientId: string;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_id' })
  recipient: UserAccount;

  @Column({
    type: 'enum',
    enum: NotificationKind,
    enumName: 'notification_kind',
  })
  kind: NotificationKind;

  @Column({ type: 'text' })
  text: string;

  /** Page du site à ouvrir : « /espace-beneficiaire/documents ». */
  @Column({ type: 'varchar', length: 200 })
  path: string;

  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
