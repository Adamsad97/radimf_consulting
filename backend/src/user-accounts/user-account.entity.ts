import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

export enum UserRole {
  Beneficiary = 'beneficiary',
  Agent = 'agent',
  Administrator = 'administrator',
}

export enum UserAccountStatus {
  /** Mot de passe pas encore choisi : invitation en cours, ou bénéficiaire suivi sans compte en ligne. */
  Invited = 'invited',
  Active = 'active',
  /** Absence temporaire : l'accès est coupé, puis rendu à la réactivation. */
  Suspended = 'suspended',
  /** Départ définitif. */
  Deactivated = 'deactivated',
}

/** Droits au choix d'un agent. Un administrateur a toujours tous ceux de son rôle. */
export enum AgentPermission {
  ManageOtherAgendas = 'manage_other_agendas',
  ReassignAppointments = 'reassign_appointments',
  CloseCaseFiles = 'close_case_files',
}

/**
 * Compte de connexion. Les bénéficiaires se connectent avec leur e-mail ou leur téléphone,
 * le personnel uniquement avec son code (8 chiffres et une lettre).
 */
@Entity('user_accounts')
@Index('user_accounts_beneficiary_email_unique', ['email'], {
  unique: true,
  where: `role = 'beneficiary'`,
})
@Index('user_accounts_phone_number_index', ['phoneNumber'])
@Index('user_accounts_referent_agent_id_index', ['referentAgentId'])
@Unique('user_accounts_staff_code_unique', ['staffCode'])
@Check(
  'user_accounts_staff_code_matches_role',
  `(role = 'beneficiary') = (staff_code IS NULL)`,
)
@Check('user_accounts_staff_code_format', `staff_code ~ '^[0-9]{8}[A-Z]$'`)
@Check(
  'user_accounts_email_required_to_sign_in',
  `email IS NOT NULL OR (role = 'beneficiary' AND password_hash IS NULL)`,
)
@Check(
  'user_accounts_referent_agent_only_for_beneficiaries',
  `role = 'beneficiary' OR referent_agent_id IS NULL`,
)
@Check('user_accounts_email_lowercase', `email = lower(email)`)
@Check('user_accounts_phone_number_format', `phone_number ~ '^0[1-9][0-9]{8}$'`)
@Check(
  'user_accounts_active_has_password',
  `status <> 'active' OR password_hash IS NOT NULL`,
)
@Check(
  'user_accounts_permissions_only_for_agents',
  `role = 'agent' OR agent_permissions = '{}'`,
)
@Check(
  'user_accounts_suspension_matches_status',
  `(status = 'suspended') = (suspended_at IS NOT NULL)`,
)
export class UserAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: UserRole, enumName: 'user_role' })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: UserAccountStatus,
    enumName: 'user_account_status',
    default: UserAccountStatus.Invited,
  })
  status: UserAccountStatus;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName: string;

  /** Absent seulement pour un bénéficiaire sans compte en ligne. */
  @Column({ type: 'varchar', length: 254, nullable: true })
  email: string | null;

  /** Format national sans séparateur : « 0612345678 ». Une même famille peut partager un numéro. */
  @Column({ name: 'phone_number', type: 'varchar', length: 10, nullable: true })
  phoneNumber: string | null;

  @Column({ name: 'staff_code', type: 'varchar', length: 9, nullable: true })
  staffCode: string | null;

  /** Jamais lu par défaut : il faut le demander explicitement. */
  @Column({
    name: 'password_hash',
    type: 'text',
    nullable: true,
    select: false,
  })
  passwordHash: string | null;

  /** Code envoyé par e-mail à chaque connexion : activé par défaut pour le personnel, au choix de chacun ensuite. */
  @Column({ name: 'two_factor_enabled', type: 'boolean', default: false })
  twoFactorEnabled: boolean;

  @Column({
    name: 'agent_permissions',
    type: 'enum',
    enum: AgentPermission,
    enumName: 'agent_permission',
    array: true,
    default: [],
  })
  agentPermissions: AgentPermission[];

  /** Agent qui suit ce bénéficiaire ; absent : non affecté. */
  @Column({ name: 'referent_agent_id', type: 'uuid', nullable: true })
  referentAgentId: string | null;

  @ManyToOne(() => UserAccount, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'referent_agent_id' })
  referentAgent: UserAccount | null;

  /** Agent qui reprend les bénéficiaires et les dossiers pendant la suspension. */
  @Column({ name: 'substitute_account_id', type: 'uuid', nullable: true })
  substituteAccountId: string | null;

  @ManyToOne(() => UserAccount, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'substitute_account_id' })
  substituteAccount: UserAccount | null;

  @Column({
    name: 'suspension_reason',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  suspensionReason: string | null;

  @Column({ name: 'suspended_at', type: 'timestamptz', nullable: true })
  suspendedAt: Date | null;

  @Column({ name: 'last_signed_in_at', type: 'timestamptz', nullable: true })
  lastSignedInAt: Date | null;

  /** Nom et coordonnées effacés : la fiche ne sert plus qu'aux statistiques. */
  @Column({ name: 'anonymized_at', type: 'timestamptz', nullable: true })
  anonymizedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

export const getFullName = ({
  firstName,
  lastName,
}: Pick<UserAccount, 'firstName' | 'lastName'>): string =>
  `${firstName} ${lastName}`;

/** « Aïcha D. », point compris : un bénéficiaire ne voit pas le nom complet du personnel. */
export const getShortName = ({
  firstName,
  lastName,
}: Pick<UserAccount, 'firstName' | 'lastName'>): string =>
  `${firstName} ${lastName.charAt(0)}.`;

export const isStaff = (account: Pick<UserAccount, 'role'>): boolean =>
  account.role !== UserRole.Beneficiary;

/** Tout compte qui peut se connecter a une adresse e-mail : la base le garantit. */
export function requireEmail({ id, email }: UserAccount): string {
  if (!email) throw new Error(`Account ${id} has no email address`);
  return email;
}
