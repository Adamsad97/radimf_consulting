import { Check, Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Fermeture exceptionnelle : un jour ou une période, bornes comprises. */
@Entity('closures')
@Index('closures_last_day_index', ['lastDay'])
@Check('closures_days_in_order', 'first_day <= last_day')
export class Closure {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** AAAA-MM-JJ. */
  @Column({ name: 'first_day', type: 'date' })
  firstDay: string;

  @Column({ name: 'last_day', type: 'date' })
  lastDay: string;

  /** Affiché au personnel seulement. */
  @Column({ type: 'varchar', length: 200 })
  reason: string;
}
