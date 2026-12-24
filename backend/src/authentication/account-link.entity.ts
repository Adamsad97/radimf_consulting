import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';

export enum AccountLinkPurpose {
  Invitation = 'invitation',
  PasswordReset = 'password_reset',
}

/** Lien personnel reçu par e-mail pour choisir un mot de passe. Il ne sert qu'une fois. */
@Entity('account_links')
@Index('account_links_user_account_id_index', ['userAccountId'])
export class AccountLink {
  /** Empreinte SHA-256 du jeton contenu dans le lien. */
  @PrimaryColumn({ name: 'token_hash', type: 'text' })
  tokenHash: string;

  @Column({ name: 'user_account_id', type: 'uuid' })
  userAccountId: string;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_account_id' })
  userAccount: UserAccount;

  @Column({
    type: 'enum',
    enum: AccountLinkPurpose,
    enumName: 'account_link_purpose',
  })
  purpose: AccountLinkPurpose;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;
}
