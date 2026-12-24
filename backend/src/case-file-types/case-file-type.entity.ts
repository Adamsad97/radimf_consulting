import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Étape prévue, avec les pièces habituellement demandées. */
export type CaseFileStepTemplate = {
  title: string;
  expectedDocuments: string[];
};

/** Type de dossier et ses étapes. Elles sont copiées à l'ouverture d'un dossier : un changement ne touche pas les dossiers ouverts. */
@Entity('case_file_types')
// Créé par la migration (nom sans majuscules, types non retirés) : TypeORM ne sait pas décrire cet index.
@Index('case_file_types_active_name_unique', { synchronize: false })
export class CaseFileType {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'jsonb' })
  steps: CaseFileStepTemplate[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', select: false })
  createdAt: Date;

  /** Retiré : plus proposé, mais conservé pour les dossiers existants. */
  @Column({
    name: 'archived_at',
    type: 'timestamptz',
    nullable: true,
    select: false,
  })
  archivedAt: Date | null;
}
