import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Texte modifié par l'administrateur. Sans ligne ici, le texte d'origine s'applique. */
@Entity('message_templates')
export class MessageTemplate {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  key: string;

  @Column({ type: 'varchar', length: 200 })
  subject: string;

  @Column({ type: 'text' })
  body: string;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
