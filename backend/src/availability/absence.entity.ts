import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Absence d'un agent (congés, formation…), bornes comprises : aucun créneau n'est proposé. */
@Entity('absences')
@Index('absences_agent_id_last_day_index', ['agentId', 'lastDay'])
@Check('absences_days_in_order', 'first_day <= last_day')
export class Absence {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'agent_id', type: 'uuid', select: false })
  agentId: string;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agent_id' })
  agent: UserAccount;

  @Column({ name: 'first_day', type: 'date' })
  firstDay: string;

  @Column({ name: 'last_day', type: 'date' })
  lastDay: string;

  @Column({ type: 'varchar', length: 200 })
  reason: string;
}
