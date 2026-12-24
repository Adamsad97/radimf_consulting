import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Prestation proposée par l'agence : page « Tarifs » et prise de rendez-vous. */
@Entity('service_offerings')
@Check('service_offerings_duration_positive', 'duration_in_minutes > 0')
@Check('service_offerings_price_positive', 'price_in_cents > 0')
export class ServiceOffering {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'duration_in_minutes', type: 'integer' })
  durationInMinutes: number;

  /** En centimes, pour des montants exacts ; null : gratuit. */
  @Column({ name: 'price_in_cents', type: 'integer', nullable: true })
  priceInCents: number | null;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ name: 'is_bookable_online', type: 'boolean' })
  isBookableOnline: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', select: false })
  createdAt: Date;

  /** Retirée : plus proposée, mais conservée pour les rendez-vous déjà pris. */
  @Column({
    name: 'archived_at',
    type: 'timestamptz',
    nullable: true,
    select: false,
  })
  archivedAt: Date | null;
}
