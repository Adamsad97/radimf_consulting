import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { timeTransformer } from '../database/time-transformer.js';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Moment ponctuellement retiré des créneaux d'un agent (réunion, permanence extérieure…). */
@Entity('blocked_slots')
@Index('blocked_slots_agent_id_day_index', ['agentId', 'day'])
@Check('blocked_slots_times_in_order', 'start_time < end_time')
export class BlockedSlot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'agent_id', type: 'uuid', select: false })
  agentId: string;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agent_id' })
  agent: UserAccount;

  @Column({ type: 'date' })
  day: string;

  @Column({ name: 'start_time', type: 'time', transformer: timeTransformer })
  startTime: string;

  @Column({ name: 'end_time', type: 'time', transformer: timeTransformer })
  endTime: string;

  @Column({ type: 'varchar', length: 200 })
  reason: string;
}
