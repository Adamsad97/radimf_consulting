import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';
import type { WeekDay } from './time-periods.js';

/** Semaine type d'un agent. Sans ligne ici, il suit les horaires d'ouverture de l'agence. */
@Entity('work_weeks')
export class WorkWeek {
  @PrimaryColumn({ name: 'agent_id', type: 'uuid' })
  agentId: string;

  @OneToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agent_id' })
  agent: UserAccount;

  @Column({ type: 'jsonb' })
  days: WeekDay[];
}
