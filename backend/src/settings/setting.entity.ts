import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Réglage modifié par l'administrateur. Sans ligne ici, la valeur d'origine s'applique (setting-definitions.ts). */
@Entity('settings')
export class Setting {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  key: string;

  @Column({ type: 'jsonb' })
  value: object;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
