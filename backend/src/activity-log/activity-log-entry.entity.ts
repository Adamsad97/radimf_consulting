import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserAccount, UserRole } from '../user-accounts/user-account.entity.js';

export enum ActivityType {
  SignIn = 'sign_in',
  Account = 'account',
  Assignment = 'assignment',
  Appointment = 'appointment',
  CaseFile = 'case_file',
  Document = 'document',
  Workshop = 'workshop',
  Email = 'email',
  Settings = 'settings',
}

/** Une action du journal d'activité. Aucune route ne permet de la modifier ni de la supprimer. */
@Entity('activity_log_entries')
@Index('activity_log_entries_occurred_at_index', ['occurredAt'])
@Index('activity_log_entries_author_account_id_index', ['authorAccountId'])
export class ActivityLogEntry {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id: string;

  @CreateDateColumn({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  /** Absent pour une action automatique. */
  @Column({ name: 'author_account_id', type: 'uuid', nullable: true })
  authorAccountId: string | null;

  @ManyToOne(() => UserAccount, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_account_id' })
  authorAccount: UserAccount | null;

  /** Nom et rôle au moment de l'action : ils ne changent plus ensuite. */
  @Column({ name: 'author_name', type: 'varchar', length: 201 })
  authorName: string;

  @Column({
    name: 'author_role',
    type: 'enum',
    enum: UserRole,
    enumName: 'user_role',
    nullable: true,
  })
  authorRole: UserRole | null;

  @Column({ type: 'enum', enum: ActivityType, enumName: 'activity_type' })
  type: ActivityType;

  /** Phrase affichée telle quelle, en français. */
  @Column({ type: 'text' })
  action: string;

  /** Personne, dossier ou élément concerné. */
  @Column({ type: 'text', nullable: true })
  subject: string | null;
}
