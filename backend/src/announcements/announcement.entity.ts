import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum AnnouncementLevel {
  Information = 'information',
  Important = 'important',
}
export enum AnnouncementAudience {
  /** Site public et tous les espaces. */
  Everyone = 'everyone',
  Beneficiaries = 'beneficiaries',
  Staff = 'staff',
}

/** Bandeau d'information affiché entre deux dates incluses. */
@Entity('announcements')
@Check('announcements_days_in_order', 'first_day <= last_day')
@Check(
  'announcements_link_complete',
  '(link_path IS NULL) = (link_label IS NULL)',
)
export class Announcement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  text: string;

  @Column({
    type: 'enum',
    enum: AnnouncementLevel,
    enumName: 'announcement_level',
  })
  level: AnnouncementLevel;

  @Column({
    type: 'enum',
    enum: AnnouncementAudience,
    enumName: 'announcement_audience',
  })
  audience: AnnouncementAudience;

  @Column({ name: 'first_day', type: 'date' })
  firstDay: string;

  @Column({ name: 'last_day', type: 'date' })
  lastDay: string;

  /** Page du site : « /ateliers ». */
  @Column({ name: 'link_path', type: 'varchar', length: 200, nullable: true })
  linkPath: string | null;

  @Column({ name: 'link_label', type: 'varchar', length: 40, nullable: true })
  linkLabel: string | null;
}
