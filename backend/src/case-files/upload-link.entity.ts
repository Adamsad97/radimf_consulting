import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { CaseFile } from './case-file.entity.js';

/** Lien d'envoi sécurisé pour une personne sans compte. Un code reçu par e-mail est exigé avant tout envoi. */
@Entity('upload_links')
@Index('upload_links_case_file_id_index', ['caseFileId'])
export class UploadLink {
  /** Empreinte SHA-256 du jeton contenu dans le lien. */
  @PrimaryColumn({ name: 'token_hash', type: 'text' })
  tokenHash: string;

  @Column({ name: 'case_file_id', type: 'uuid' })
  caseFileId: string;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_file_id' })
  caseFile: CaseFile;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  /** Envoi terminé : le lien ne sert qu'une fois. */
  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @Column({ name: 'sent_code_count', type: 'integer', default: 0 })
  sentCodeCount: number;

  @Column({ name: 'code_hash', type: 'text', nullable: true })
  codeHash: string | null;

  @Column({ name: 'code_expires_at', type: 'timestamptz', nullable: true })
  codeExpiresAt: Date | null;

  @Column({ name: 'code_attempt_count', type: 'integer', default: 0 })
  codeAttemptCount: number;

  /** Empreinte du jeton remis une fois le code vérifié : lui seul permet d'envoyer des documents. */
  @Column({ name: 'access_token_hash', type: 'text', nullable: true })
  accessTokenHash: string | null;

  @Column({ name: 'access_expires_at', type: 'timestamptz', nullable: true })
  accessExpiresAt: Date | null;

  @Column({ name: 'document_count', type: 'integer', default: 0 })
  documentCount: number;
}
