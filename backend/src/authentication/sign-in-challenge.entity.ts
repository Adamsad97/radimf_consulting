import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';

/** Mot de passe accepté, code reçu par e-mail pas encore saisi. N'ouvre aucun accès. */
@Entity('sign_in_challenges')
@Index('sign_in_challenges_user_account_id_index', ['userAccountId'])
export class SignInChallenge {
  /** Empreinte SHA-256 du jeton remis au navigateur. */
  @PrimaryColumn({ name: 'token_hash', type: 'text' })
  tokenHash: string;

  @Column({ name: 'user_account_id', type: 'uuid' })
  userAccountId: string;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_account_id' })
  userAccount: UserAccount;

  /** Empreinte du jeton et du code ensemble : la base seule ne permet pas de retrouver le code. */
  @Column({ name: 'code_hash', type: 'text' })
  codeHash: string;

  @Column({ name: 'attempt_count', type: 'integer', default: 0 })
  attemptCount: number;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;
}
