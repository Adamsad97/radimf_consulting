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
import { CaseFileDocument } from '../case-files/case-file-document.entity.js';
import { CaseFile } from '../case-files/case-file.entity.js';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Échange entre un bénéficiaire et l'agence : il suit la personne quand elle change d'agent. */
@Entity('conversations')
@Index('conversations_beneficiary_id_index', ['beneficiaryId'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'beneficiary_id', type: 'uuid' })
  beneficiaryId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary: UserAccount;

  @Column({ name: 'case_file_id', type: 'uuid', nullable: true })
  caseFileId: string | null;

  @ManyToOne(() => CaseFile, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile | null;

  @Column({ type: 'varchar', length: 200 })
  subject: string;

  @Column({ name: 'last_message_at', type: 'timestamptz' })
  lastMessageAt: Date;
}

@Entity('conversation_messages')
@Index('conversation_messages_conversation_id_sent_at_index', [
  'conversationId',
  'sentAt',
])
@Check(
  'conversation_messages_not_empty',
  `text <> '' OR attachment_name IS NOT NULL`,
)
export class ConversationMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'conversation_id', type: 'uuid' })
  conversationId: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Conversation;

  @Column({ name: 'author_id', type: 'uuid' })
  authorId: string;

  @ManyToOne(() => UserAccount)
  @JoinColumn({ name: 'author_id' })
  author: UserAccount;

  @Column({ name: 'is_from_staff', type: 'boolean' })
  isFromStaff: boolean;

  @Column({ type: 'text' })
  text: string;

  @CreateDateColumn({ name: 'sent_at', type: 'timestamptz' })
  sentAt: Date;

  /** Lu par l'autre partie. */
  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt: Date | null;

  @Column({
    name: 'attachment_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  attachmentName: string | null;

  @Column({
    name: 'attachment_media_type',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  attachmentMediaType: string | null;

  @Column({ name: 'attachment_size_in_bytes', type: 'integer', nullable: true })
  attachmentSizeInBytes: number | null;

  /** Fichier joint par l'agence, que les deux parties peuvent ouvrir. */
  @Column({ name: 'attachment_storage_key', type: 'uuid', nullable: true })
  attachmentStorageKey: string | null;

  /** Document joint par le bénéficiaire : il est dans le dossier, où seuls les agents l'ouvrent. */
  @Column({ name: 'case_file_document_id', type: 'uuid', nullable: true })
  caseFileDocumentId: string | null;

  @ManyToOne(() => CaseFileDocument, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'case_file_document_id' })
  caseFileDocument: CaseFileDocument | null;
}
