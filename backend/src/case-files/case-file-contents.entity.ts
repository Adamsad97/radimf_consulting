import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';
import { CaseFile } from './case-file.entity.js';

/** Étape copiée du type de dossier à l'ouverture. La première étape non terminée est l'étape en cours. */
@Entity('case_file_steps')
@Unique('case_file_steps_position_unique', ['caseFileId', 'position'])
export class CaseFileStep {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  @Column({ type: 'integer' })
  position: number;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  /** Pièces habituelles, proposées à l'agent quand il en demande. */
  @Column({ name: 'expected_documents', type: 'jsonb' })
  expectedDocuments: string[];

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;
}

export enum CaseFileEntryKind {
  /** Observation interne : jamais montrée au bénéficiaire. */
  InternalNote = 'internal_note',
  /** Compte rendu : seul écrit visible par le bénéficiaire. */
  Report = 'report',
  /** Avis d'un collègue sur un dossier partagé, ou réponse du responsable. */
  Opinion = 'opinion',
}

@Entity('case_file_entries')
@Index('case_file_entries_case_file_id_index', ['caseFileId'])
export class CaseFileEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  @Column({
    type: 'enum',
    enum: CaseFileEntryKind,
    enumName: 'case_file_entry_kind',
  })
  kind: CaseFileEntryKind;

  /** Seulement pour un compte rendu. */
  @Column({ type: 'varchar', length: 200, default: '' })
  title: string;

  @Column({ type: 'text' })
  text: string;

  @Column({ name: 'author_id', type: 'uuid' })
  authorId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'author_id' })
  author: UserAccount;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

/** Rappel daté que l'agent se fixe, à cocher une fois fait. */
@Entity('case_file_follow_up_actions')
@Index('case_file_follow_up_actions_case_file_id_index', ['caseFileId'])
export class FollowUpAction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  @Column({ type: 'date' })
  day: string;

  @Column({ type: 'varchar', length: 200 })
  action: string;

  @Column({ name: 'is_done', type: 'boolean', default: false })
  isDone: boolean;
}

/** Changement d'agent, avec la note laissée à celui qui reprend le dossier. */
@Entity('case_file_transfers')
@Index('case_file_transfers_case_file_id_index', ['caseFileId'])
export class CaseFileTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  /** L'agent lui-même, ou un administrateur. */
  @Column({ name: 'author_id', type: 'uuid' })
  authorId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'author_id' })
  author: UserAccount;

  @Column({ name: 'previous_agent_id', type: 'uuid' })
  previousAgentId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'previous_agent_id' })
  previousAgent: UserAccount;

  @Column({ name: 'new_agent_id', type: 'uuid' })
  newAgentId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'new_agent_id' })
  newAgent: UserAccount;

  @Column({ type: 'text' })
  note: string;

  @Column({ name: 'is_beneficiary_informed', type: 'boolean' })
  isBeneficiaryInformed: boolean;

  @CreateDateColumn({ name: 'transferred_at', type: 'timestamptz' })
  transferredAt: Date;
}
