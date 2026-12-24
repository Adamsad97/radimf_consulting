import type { Account } from "@/lib/session";

/**
 * Comptes du personnel (gérés depuis l'espace administrateur). Chaque compte a UN SEUL rôle, jamais les deux.
 * Un administrateur dispose automatiquement de tous les droits de son rôle ; seuls ceux d'un agent se choisissent.
 */
export type StaffRole = "agent" | "administrator";
export type AgentPermission = "manage_other_agendas" | "reassign_appointments" | "close_case_files";

/** « invited » : la personne n'a pas encore choisi son mot de passe. */
type StaffAccountStatus = "invited" | "active" | "suspended" | "deactivated";

export type StaffAccount = Account & {
  role: StaffRole;
  status: StaffAccountStatus;
  maskedEmail: string;
  /** Code de connexion personnel : « ••••••••D ». */
  maskedStaffCode: string;
  agentPermissions: AgentPermission[];
  /** Agent qui reprend les dossiers pendant une suspension ; absent s'il reste à choisir. */
  substituteAccountId: string | null;
  suspensionReason: string | null;
  suspendedAt: string | null;
  lastSignedInAt: string | null;
  createdAt: string;
};
export type StaffPrivateField = "email" | "staffCode";
type StaffContactDetails = { firstName: string; lastName: string; email: string; phoneNumber: string };
/** Compte à modifier, avec son e-mail et son téléphone complets. */
export type EditedStaffAccount = StaffAccount & StaffContactDetails;
export type StaffAccountValues = StaffContactDetails & { role: StaffRole; agentPermissions: AgentPermission[] };

export const getFullName = ({ firstName, lastName }: Pick<Account, "firstName" | "lastName">) => `${firstName} ${lastName}`;

/** Onglets de la liste : une personne invitée est rangée avec les comptes actifs. */
export const accountTabs = { active: "Actifs", suspended: "Suspendus", deactivated: "Désactivés" };
export type AccountTab = keyof typeof accountTabs;
export const getAccountTab = ({ status }: StaffAccount): AccountTab => (status === "invited" ? "active" : status);

export const staffRoles: Record<StaffRole, { label: string; description: string }> = {
  agent: { label: "Agent", description: "Accède uniquement à l'espace agent : agenda, bénéficiaires, dossiers, messagerie." },
  administrator: { label: "Administrateur", description: "Accède uniquement à l'espace administrateur. Ne suit pas de bénéficiaires." },
};

type PermissionDefinition<Id = string> = { id: Id; label: string; description: string };

export const agentPermissions: PermissionDefinition<AgentPermission>[] = [
  { id: "manage_other_agendas", label: "Gérer l'agenda des autres agents", description: "Programmer ou déplacer des rendez-vous pour un collègue." },
  { id: "reassign_appointments", label: "Réaffecter des rendez-vous", description: "Confier un rendez-vous à un autre agent." },
  { id: "close_case_files", label: "Clôturer un dossier", description: "Terminer un accompagnement." },
];
export const defaultAgentPermissions: AgentPermission[] = ["reassign_appointments", "close_case_files"];

/** Affichées pour information : un administrateur les a toutes. */
export const administratorPermissions: PermissionDefinition[] = [
  { id: "accounts", label: "Gérer les comptes", description: "Créer, modifier, désactiver des comptes et attribuer les permissions." },
  { id: "agendas", label: "Intervenir sur les agendas des agents", description: "À la demande, corriger un agenda mal planifié : déplacer, réaffecter, annuler un rendez-vous." },
  { id: "settings", label: "Paramétrer la plateforme", description: "Tarifs, horaires, étapes des dossiers…" },
  { id: "statistics", label: "Consulter les statistiques", description: "Tableaux de bord de l'activité." },
  { id: "activity-log", label: "Consulter le journal d'activité", description: "Historique des actions sur la plateforme." },
];
