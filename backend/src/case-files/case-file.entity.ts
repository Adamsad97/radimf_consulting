import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CaseFileType } from '../case-file-types/case-file-type.entity.js';
import {
  getFullName,
  UserAccount,
} from '../user-accounts/user-account.entity.js';

/** Partage pour avis : les agents invités consultent le dossier sans pouvoir le modifier. */
export enum SharingMode {
  Private = 'private',
  AllAgents = 'all_agents',
  SelectedAgents = 'selected_agents',
}

@Entity('case_files')
@Unique('case_files_reference_unique', ['reference'])
@Index('case_files_beneficiary_id_index', ['beneficiaryId'])
@Index('case_files_agent_id_index', ['agentId'])
@Check(
  'case_files_sharing_has_question',
  `(sharing_mode = 'private') = (sharing_question = '')`,
)
@Check(
  'case_files_closed_is_private',
  `closed_at IS NULL OR sharing_mode = 'private'`,
)
export class CaseFile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** « RAD-2026-0142 ». */
  @Column({ type: 'varchar', length: 20 })
  reference: string;

  @Column({ name: 'case_file_type_id', type: 'uuid' })
  caseFileTypeId: string;

  @ManyToOne(() => CaseFileType)
  @JoinColumn({ name: 'case_file_type_id' })
  caseFileType: CaseFileType;

  /** Nom du type au moment de l'ouverture. */
  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'beneficiary_id', type: 'uuid' })
  beneficiaryId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary: UserAccount;

  /** Autres personnes concernées (dossier familial). En ligne, seul le bénéficiaire principal voit le dossier. */
  @ManyToMany(() => UserAccount)
  @JoinTable({
    name: 'case_file_associated_beneficiaries',
    joinColumn: { name: 'case_file_id' },
    inverseJoinColumn: { name: 'beneficiary_id' },
  })
  associatedBeneficiaries: UserAccount[];

  /** Agent responsable du dossier : ce n'est pas toujours l'agent qui suit la personne. */
  @Column({ name: 'agent_id', type: 'uuid' })
  agentId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'agent_id' })
  agent: UserAccount;

  @Column({
    name: 'sharing_mode',
    type: 'enum',
    enum: SharingMode,
    enumName: 'case_file_sharing_mode',
    default: SharingMode.Private,
  })
  sharingMode: SharingMode;

  @Column({ name: 'sharing_question', type: 'text', default: '' })
  sharingQuestion: string;

  @Column({ name: 'shared_at', type: 'timestamptz', nullable: true })
  sharedAt: Date | null;

  @ManyToMany(() => UserAccount)
  @JoinTable({
    name: 'case_file_invited_agents',
    joinColumn: { name: 'case_file_id' },
    inverseJoinColumn: { name: 'agent_id' },
  })
  invitedAgents: UserAccount[];

  @CreateDateColumn({ name: 'opened_at', type: 'timestamptz' })
  openedAt: Date;

  /** Dossier clôturé : il se consulte, mais ne se modifie plus. */
  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  /** Durée de conservation écoulée : pièces, écrits et échanges supprimés, seul le suivi des étapes reste. */
  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}

/** Dernier numéro attribué dans l'année : une référence ne sert jamais deux fois. */
@Entity('case_file_counters')
export class CaseFileCounter {
  @PrimaryColumn({ type: 'integer' })
  year: number;

  @Column({ name: 'last_number', type: 'integer' })
  lastNumber: number;
}

/** Dossier concerné, tel qu'il est écrit au journal. */
export const describeCaseFile = ({
  reference,
  beneficiary,
}: CaseFile): string => `${reference} · ${getFullName(beneficiary)}`;
