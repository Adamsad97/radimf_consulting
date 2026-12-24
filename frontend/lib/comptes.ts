/**
 * Comptes de la plateforme (gérés depuis l'espace administrateur).
 *
 * Chaque compte a UN SEUL rôle :
 * - « agent » : accès uniquement à l'espace agent (/espace-pro) ;
 * - « admin » : accès uniquement à l'espace administrateur (/espace-admin).
 * Chaque rôle a ses propres permissions : un compte ne peut jamais cumuler
 * des permissions d'agent et d'administrateur. Un administrateur dispose
 * automatiquement de TOUTES les permissions de son rôle ; seules celles
 * d'un agent se choisissent.
 *
 * Données fictives tant que le back-end n'est pas branché.
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type Role = "agent" | "admin";

export const libellesRole: Record<Role, string> = {
  agent: "Agent",
  admin: "Administrateur",
};

export const descriptionsRole: Record<Role, string> = {
  agent: "Accède uniquement à l'espace agent : agenda, bénéficiaires, dossiers, messagerie.",
  admin: "Accède uniquement à l'espace administrateur. Ne suit pas de bénéficiaires.",
};

export type Permission =
  // Agent
  | "gerer-agendas"
  | "reaffecter-rdv"
  | "cloturer-dossier"
  // Administrateur
  | "gerer-comptes"
  | "intervenir-agendas"
  | "parametrage"
  | "statistiques"
  | "journal";

type DefinitionPermission = { id: Permission; libelle: string; detail: string };

/** Permissions propres à chaque rôle (jamais partagées entre les deux). */
export const permissionsDuRole: Record<Role, DefinitionPermission[]> = {
  agent: [
    { id: "gerer-agendas", libelle: "Gérer l'agenda des autres agents", detail: "Programmer ou déplacer des rendez-vous pour un collègue." },
    { id: "reaffecter-rdv", libelle: "Réaffecter des rendez-vous", detail: "Confier un rendez-vous à un autre agent." },
    { id: "cloturer-dossier", libelle: "Clôturer un dossier", detail: "Terminer un accompagnement." },
  ],
  admin: [
    { id: "gerer-comptes", libelle: "Gérer les comptes", detail: "Créer, modifier, désactiver des comptes et attribuer les permissions." },
    { id: "intervenir-agendas", libelle: "Intervenir sur les agendas des agents", detail: "À la demande, corriger un agenda mal planifié : déplacer, réaffecter, annuler un rendez-vous." },
    { id: "parametrage", libelle: "Paramétrer la plateforme", detail: "Tarifs, horaires, étapes des dossiers…" },
    { id: "statistiques", libelle: "Consulter les statistiques", detail: "Tableaux de bord de l'activité." },
    { id: "journal", libelle: "Consulter le journal d'activité", detail: "Historique des actions sur la plateforme." },
  ],
};

/** Toutes les permissions d'un rôle. */
const toutes = (role: Role): Permission[] => permissionsDuRole[role].map((permission) => permission.id);

/** Permissions à la création d'un compte (un administrateur les a toutes). */
export const permissionsParDefaut: Record<Role, Permission[]> = {
  agent: ["reaffecter-rdv", "cloturer-dossier"],
  admin: toutes("admin"),
};

/** Les permissions choisies ne sont possibles que pour un agent. */
export const permissionsModifiables = (role: Role): boolean => role === "agent";

/**
 * Permissions réellement enregistrées : toutes pour un administrateur ;
 * pour un agent, uniquement des permissions d'agent (aucun cumul possible).
 */
export function permissionsValides(role: Role, valeurs: Permission[]): Permission[] {
  if (!permissionsModifiables(role)) return toutes(role);
  return valeurs.filter((valeur) => toutes(role).includes(valeur));
}

/**
 * Suspension temporaire (absence, congé, vérification) : l'accès est coupé, les bénéficiaires restent
 * rattachés à l'agent, et un suppléant reprend ses dossiers jusqu'à la réactivation.
 */
export type Suspension = { suppleantId: string; motif: string; depuis: string };

export type Compte = {
  id: string;
  /** Code de connexion personnel (ex. 48271936D), généré à la création, unique et jamais réutilisé. */
  identifiant: string;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  role: Role;
  permissions: Permission[];
  /** Faux pour un compte suspendu ou désactivé : il ne peut plus se connecter. */
  actif: boolean;
  /** Présente seulement pour une suspension temporaire ; absente pour un départ définitif. */
  suspension?: Suspension;
  /** Bénéficiaires suivis (agents uniquement ; TODO : calculé par l'API à partir des affectations). */
  beneficiaires: number;
  derniereConnexion: string;
  /** Date de création du compte (« 3 mars 2026 »). */
  creeLe: string;
  /** Compte de l'administrateur connecté : il ne peut pas se désactiver lui-même. */
  estMoi?: boolean;
};

const comptesInitiaux: Compte[] = enDatesDemo([
  { id: "admin-1", identifiant: "60418257V", creeLe: "2 janvier 2026", prenom: "Vous", nom: "", email: "admin@radimf.exemple", telephone: "06 •• •• •• 01",
    role: "admin", permissions: permissionsParDefaut.admin, actif: true, beneficiaires: 0,
    derniereConnexion: "aujourd'hui", estMoi: true },
  { id: "admin-2", identifiant: "31597402K", creeLe: "15 février 2026", prenom: "Mariam", nom: "K.", email: "mariam.k@radimf.exemple", telephone: "06 •• •• •• 02",
    role: "admin", permissions: permissionsParDefaut.admin, actif: true, beneficiaires: 0,
    derniereConnexion: "20 novembre 2026" },
  { id: "agent-1", identifiant: "48271936D", creeLe: "3 mars 2026", prenom: "Aïcha", nom: "D.", email: "aicha.d@radimf.exemple", telephone: "06 •• •• •• 11",
    role: "agent", permissions: ["gerer-agendas", "reaffecter-rdv", "cloturer-dossier"], actif: true,
    beneficiaires: 49, derniereConnexion: "26 novembre 2026" },
  { id: "agent-2", identifiant: "72950318S", creeLe: "10 mars 2026", prenom: "Fatou", nom: "S.", email: "fatou.s@radimf.exemple", telephone: "06 •• •• •• 22",
    role: "agent", permissions: ["reaffecter-rdv", "cloturer-dossier", "gerer-agendas"], actif: true, beneficiaires: 34,
    derniereConnexion: "25 novembre 2026" },
  { id: "agent-3", identifiant: "15836024M", creeLe: "21 avril 2026", prenom: "Karim", nom: "M.", email: "karim.m@radimf.exemple", telephone: "06 •• •• •• 33",
    role: "agent", permissions: permissionsParDefaut.agent, actif: true, beneficiaires: 24, derniereConnexion: "24 novembre 2026" },
  { id: "agent-4", identifiant: "94067153R", creeLe: "5 mai 2026", prenom: "Paul", nom: "R.", email: "paul.r@radimf.exemple", telephone: "06 •• •• •• 44",
    role: "agent", permissions: permissionsParDefaut.agent, actif: false, beneficiaires: 4, derniereConnexion: "12 juin 2026" },
  { id: "agent-5", identifiant: "27319485B", creeLe: "25 novembre 2026", prenom: "Nadia", nom: "B.", email: "nadia.b@radimf.exemple", telephone: "06 •• •• •• 55",
    role: "agent", permissions: permissionsParDefaut.agent, actif: false, beneficiaires: 3, derniereConnexion: "26 novembre 2026",
    suspension: { suppleantId: "agent-1", motif: "Arrêt maladie", depuis: "27 novembre 2026" } },
  { id: "agent-6", identifiant: "83205716T", creeLe: "9 septembre 2026", prenom: "Moussa", nom: "T.", email: "moussa.t@radimf.exemple", telephone: "06 •• •• •• 66",
    role: "agent", permissions: permissionsParDefaut.agent, actif: true, beneficiaires: 0, derniereConnexion: "23 novembre 2026" },
  { id: "agent-7", identifiant: "56148392L", creeLe: "28 novembre 2026", prenom: "Inès", nom: "L.", email: "ines.l@radimf.exemple", telephone: "06 •• •• •• 77",
    role: "agent", permissions: permissionsParDefaut.agent, actif: true, beneficiaires: 0, derniereConnexion: "jamais" },
  { id: "admin-3", identifiant: "29470631V", creeLe: "14 octobre 2026", prenom: "Lucie", nom: "V.", email: "lucie.v@radimf.exemple", telephone: "06 •• •• •• 03",
    role: "admin", permissions: permissionsParDefaut.admin, actif: true, beneficiaires: 0, derniereConnexion: "18 novembre 2026" },
]);

// État modifiable en mémoire (perdu au rechargement) tant que le back-end n'est pas branché ; hook : lib/comptes-memoire.ts.
let comptes = comptesInitiaux;
const abonnes = new Set<() => void>();

/** Abonnement aux changements de comptes (pour le hook useComptes). */
export function abonnerComptes(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const comptesDeDepart = () => comptesInitiaux;

/** Crée ou modifie un compte. TODO : via l'API (sessions fermées à la suspension, journal d'activité). */
export function enregistrerCompte(compte: Compte): void {
  comptes = comptes.some((existant) => existant.id === compte.id)
    ? comptes.map((existant) => (existant.id === compte.id ? compte : existant))
    : [...comptes, compte];
  abonnes.forEach((abonne) => abonne());
}

export type EtatCompte = "actif" | "suspendu" | "desactive";
export const etatCompte = (compte: Compte): EtatCompte => (compte.actif ? "actif" : compte.suspension ? "suspendu" : "desactive");
export const libellesEtat: Record<EtatCompte, string> = { actif: "Actif", suspendu: "Suspendu", desactive: "Désactivé" };

export function listeComptes(): Compte[] {
  // TODO : récupérer les comptes via l'API (réservé aux administrateurs ayant « Gérer les comptes »).
  return comptes;
}

export function nomCompte(compte: Pick<Compte, "prenom" | "nom">): string {
  return [compte.prenom, compte.nom].filter(Boolean).join(" ");
}

/**
 * Code de connexion d'un nouveau compte : 8 chiffres tirés au hasard (API crypto du navigateur) suivis de
 * la première lettre du nom de famille (sans accent ; prénom si le nom est vide). Différent de tous les codes
 * existants, y compris ceux des comptes désactivés. Il ne change plus ensuite, même si le nom change.
 * TODO : l'API le génère et garantit l'unicité en base.
 */
export function genererIdentifiant(compte: Pick<Compte, "nom" | "prenom">): string {
  const lettre = (compte.nom || compte.prenom).normalize("NFD").replace(/[^A-Za-z]/g, "").charAt(0).toUpperCase() || "X";
  const existants = new Set(listeComptes().map((existant) => existant.identifiant));
  let code: string;
  do {
    const chiffres = [...crypto.getRandomValues(new Uint32Array(8))].map((valeur) => valeur % 10).join("");
    code = `${chiffres}${lettre}`;
  } while (existants.has(code));
  return code;
}

/** « aicha.d@radimf.exemple » → « a••••@radimf.exemple » : seule la première lettre et le domaine restent visibles. */
export const emailMasque = (email: string) => {
  const [nom, domaine] = email.split("@");
  return domaine ? `${nom.charAt(0)}••••@${domaine}` : "••••";
};

/** « 48271936D » → « ••••••••D » : les chiffres restent cachés tant que l'administrateur ne demande pas à les voir. */
export const identifiantMasque = (identifiant: string) => "•".repeat(identifiant.length - 1) + identifiant.slice(-1);

let compteur = 0;
export function nouvelIdCompte(): string {
  compteur += 1;
  return `compte-n${compteur}`;
}
