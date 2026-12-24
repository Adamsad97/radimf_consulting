import {
  Check,
  Column,
  Entity,
  Generated,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { timeTransformer } from '../database/time-transformer.js';
import { UserAccount } from '../user-accounts/user-account.entity.js';

export enum WorkshopAttendance {
  Present = 'present',
  Absent = 'absent',
}
export type ManualReminder = {
  sentAt: string;
  authorName: string;
  recipientCount: number;
};

/** Un atelier à une date donnée. */
@Entity('workshop_sessions')
@Index('workshop_sessions_day_index', ['day'])
@Check('workshop_sessions_times_in_order', 'start_time < end_time')
@Check('workshop_sessions_capacity_positive', 'capacity > 0')
export class WorkshopSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  title: string;

  @Column({ type: 'varchar', length: 250 })
  description: string;

  @Column({ type: 'date' })
  day: string;

  @Column({ name: 'start_time', type: 'time', transformer: timeTransformer })
  startTime: string;

  @Column({ name: 'end_time', type: 'time', transformer: timeTransformer })
  endTime: string;

  @Column({ type: 'varchar', length: 200 })
  location: string;

  @Column({ type: 'integer' })
  capacity: number;

  /** Agent qui anime : il gère les participants et les présences. */
  @Column({ name: 'facilitator_id', type: 'uuid' })
  facilitatorId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'facilitator_id' })
  facilitator: UserAccount;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;

  /** Dernière relance écrite à la main, affichée pour éviter les envois en double. */
  @Column({ name: 'last_manual_reminder', type: 'jsonb', nullable: true })
  lastManualReminder: ManualReminder | null;
}

/**
 * Personne inscrite ou en attente : les premières, dans la limite des places, sont inscrites ;
 * les suivantes attendent. Une désinscription fait donc avancer toute la liste.
 */
@Entity('workshop_registrations')
@Index(
  'workshop_registrations_session_id_email_unique',
  ['sessionId', 'email'],
  { unique: true },
)
export class WorkshopRegistration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Ordre d'arrivée. */
  @Column({ name: 'arrival_number', type: 'integer' })
  @Generated('increment')
  arrivalNumber: number;

  @Column({ name: 'session_id', type: 'uuid' })
  sessionId: string;

  @ManyToOne(() => WorkshopSession, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'session_id' })
  session: WorkshopSession;

  /** Fiche du bénéficiaire, si l'agence en a une à cette adresse. */
  @Column({ name: 'beneficiary_id', type: 'uuid', nullable: true })
  beneficiaryId: string | null;

  @ManyToOne(() => UserAccount, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary: UserAccount | null;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName: string;

  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ name: 'phone_number', type: 'varchar', length: 20, nullable: true })
  phoneNumber: string | null;

  /** Accès en fauteuil roulant, interprète… */
  @Column({ name: 'special_needs', type: 'varchar', length: 200 })
  specialNeeds: string;

  @Column({ name: 'is_added_by_agency', type: 'boolean' })
  isAddedByAgency: boolean;

  @Column({
    type: 'enum',
    enum: WorkshopAttendance,
    enumName: 'workshop_attendance',
    nullable: true,
  })
  attendance: WorkshopAttendance | null;

  /** Faux une fois le rappel de la veille parti, ou si l'inscription est arrivée après. */
  @Column({ name: 'is_reminder_pending', type: 'boolean' })
  isReminderPending: boolean;

  /** Faux une fois le questionnaire de satisfaction envoyé. */
  @Column({ name: 'is_survey_pending', type: 'boolean', default: true })
  isSurveyPending: boolean;
}
