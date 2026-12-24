import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Exclusion,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { timeTransformer } from '../database/time-transformer.js';
import { ServiceOffering } from '../service-offerings/service-offering.entity.js';
import { UserAccount } from '../user-accounts/user-account.entity.js';

export enum AppointmentStatus {
  /** Dès la réservation : un créneau libre ne demande aucune validation. */
  Confirmed = 'confirmed',
  Completed = 'completed',
  Absent = 'absent',
  Cancelled = 'cancelled',
}

export const APPOINTMENT_OVERLAP_CONSTRAINT =
  'appointments_no_overlap_for_an_agent';

/** Jour et heures de l'agence (Paris). La base elle-même refuse deux rendez-vous en même temps chez un agent. */
@Entity('appointments')
@Exclusion(
  APPOINTMENT_OVERLAP_CONSTRAINT,
  `USING gist (agent_id WITH =, tsrange(day + start_time, day + end_time) WITH &&) WHERE (status <> 'cancelled')`,
)
@Index('appointments_day_index', ['day'])
@Index('appointments_beneficiary_id_index', ['beneficiaryId'])
@Check('appointments_times_in_order', 'start_time < end_time')
@Check(
  'appointments_cancellation_reason_matches_status',
  `status = 'cancelled' OR cancellation_reason IS NULL`,
)
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'beneficiary_id', type: 'uuid' })
  beneficiaryId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary: UserAccount;

  @Column({ name: 'agent_id', type: 'uuid' })
  agentId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'agent_id' })
  agent: UserAccount;

  /** Agent suspendu dont le suppléant assure ce rendez-vous : il lui revient à sa réactivation. */
  @Column({ name: 'replaced_agent_id', type: 'uuid', nullable: true })
  replacedAgentId: string | null;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'replaced_agent_id' })
  replacedAgent: UserAccount | null;

  @Column({ name: 'service_offering_id', type: 'uuid' })
  serviceOfferingId: string;

  @ManyToOne(() => ServiceOffering)
  @JoinColumn({ name: 'service_offering_id' })
  serviceOffering: ServiceOffering;

  @Column({ type: 'date' })
  day: string;

  @Column({ name: 'start_time', type: 'time', transformer: timeTransformer })
  startTime: string;

  @Column({ name: 'end_time', type: 'time', transformer: timeTransformer })
  endTime: string;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    enumName: 'appointment_status',
    default: AppointmentStatus.Confirmed,
  })
  status: AppointmentStatus;

  /** Précisions données à la réservation. */
  @Column({ type: 'text', default: '' })
  notes: string;

  @Column({
    name: 'cancellation_reason',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  cancellationReason: string | null;

  /** Faux une fois le rappel parti, ou si le rendez-vous a été pris après l'heure du rappel. */
  @Column({ name: 'is_reminder_pending', type: 'boolean', default: true })
  isReminderPending: boolean;

  /** Faux une fois le questionnaire de satisfaction envoyé. */
  @Column({ name: 'is_survey_pending', type: 'boolean', default: true })
  isSurveyPending: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
