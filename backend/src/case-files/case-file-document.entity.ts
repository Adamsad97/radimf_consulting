import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseFileStep } from './case-file-contents.entity.js';
import { CaseFile } from './case-file.entity.js';

/** Pièce demandée au bénéficiaire : son étape ne se termine pas tant qu'elle n'est pas vérifiée. */
@Entity('requested_documents')
@Index('requested_documents_case_file_id_index', ['caseFileId'])
export class RequestedDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  @Column({ name: 'step_id', type: 'uuid' })
  stepId: string;

  @ManyToOne(() => CaseFileStep, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'step_id' })
  step: CaseFileStep;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  /** Jour de la relance automatique, si la pièce n'est toujours pas reçue ; absent : relance déjà faite. */
  @Column({ name: 'reminder_day', type: 'date', nullable: true })
  reminderDay: string | null;

  @CreateDateColumn({ name: 'requested_at', type: 'timestamptz' })
  requestedAt: Date;
}

export enum DocumentChannel {
  /** Depuis l'espace du bénéficiaire. */
  Online = 'online',
  /** Avec un lien d'envoi sécurisé, sans compte. */
  UploadLink = 'upload_link',
  /** Apporté en main propre, puis numérisé par l'agent. */
  Agency = 'agency',
  /** Remis par l'agence au bénéficiaire, qui peut le télécharger. */
  ProvidedByAgency = 'provided_by_agency',
}

export enum DocumentStatus {
  Received = 'received',
  Verified = 'verified',
  Refused = 'refused',
}

/** Fichier du dossier. Sans pièce demandée correspondante, c'est un document complémentaire ou remis par l'agence. */
@Entity('case_file_documents')
@Index('case_file_documents_case_file_id_index', ['caseFileId'])
@Index('case_file_documents_one_current_per_request', ['requestedDocumentId'], {
  unique: true,
  where: `status <> 'refused'`,
})
@Check(
  'case_file_documents_refusal_reason_matches_status',
  `(status = 'refused') = (refusal_reason IS NOT NULL)`,
)
@Check(
  'case_file_documents_only_requested_are_checked',
  `status = 'received' OR requested_document_id IS NOT NULL`,
)
export class CaseFileDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  @Column({ name: 'requested_document_id', type: 'uuid', nullable: true })
  requestedDocumentId: string | null;

  @ManyToOne(() => RequestedDocument, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requested_document_id' })
  requestedDocument: RequestedDocument | null;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ name: 'media_type', type: 'varchar', length: 100 })
  mediaType: string;

  @Column({ name: 'size_in_bytes', type: 'integer' })
  sizeInBytes: number;

  /** Nom du fichier sur le disque ; absent : fichier supprimé, seule la trace de l'envoi est gardée. */
  @Column({ name: 'storage_key', type: 'uuid', nullable: true })
  storageKey: string | null;

  @Column({ type: 'enum', enum: DocumentChannel, enumName: 'document_channel' })
  channel: DocumentChannel;

  @Column({
    type: 'enum',
    enum: DocumentStatus,
    enumName: 'document_status',
    default: DocumentStatus.Received,
  })
  status: DocumentStatus;

  @Column({
    name: 'refusal_reason',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  refusalReason: string | null;

  @CreateDateColumn({ name: 'received_at', type: 'timestamptz' })
  receivedAt: Date;
}
