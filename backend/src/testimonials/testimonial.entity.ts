import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum TestimonialSource {
  Survey = 'survey',
  Agency = 'agency',
}

/** Avis publié sur le site avec l'accord de la personne, seulement si l'administrateur le décide. */
@Entity('testimonials')
export class Testimonial {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 500 })
  text: string;

  /** Tel qu'écrit par la personne, avant correction de l'orthographe. */
  @Column({ name: 'original_text', type: 'varchar', length: 500 })
  originalText: string;

  /** Nom choisi par la personne ; vide : « Un bénéficiaire ». */
  @Column({ type: 'varchar', length: 40 })
  signature: string;

  /** Prestation ou atelier concerné. */
  @Column({ type: 'varchar', length: 200 })
  context: string;

  @Column({ name: 'received_on', type: 'date' })
  receivedOn: string;

  @Column({
    type: 'enum',
    enum: TestimonialSource,
    enumName: 'testimonial_source',
  })
  source: TestimonialSource;

  @Column({ name: 'is_visible', type: 'boolean', default: false })
  isVisible: boolean;

  @Column({ name: 'photo_name', type: 'varchar', length: 200, nullable: true })
  photoName: string | null;

  @Column({
    name: 'photo_media_type',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  photoMediaType: string | null;

  @Column({ name: 'photo_storage_key', type: 'uuid', nullable: true })
  photoStorageKey: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
