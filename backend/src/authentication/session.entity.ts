import type { SessionRecord } from '@nestjs/authentication';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Session ouverte. L'identifiant est l'empreinte SHA-256 du jeton du cookie, jamais le jeton lui-même. */
@Entity('sessions')
@Index('sessions_user_id_index', ['userId'])
@Index('sessions_expires_at_index', ['expiresAt'])
export class SessionEntity {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ name: 'user_id', type: 'text' })
  userId: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'last_active_at', type: 'timestamptz' })
  lastActiveAt: Date;

  /** Champs prévus par @nestjs/authentication. */
  @Column({ name: 'mfa', type: 'text', nullable: true })
  mfa: SessionRecord['mfa'] | null;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata: Record<string, string | number | boolean | null> | null;
}
