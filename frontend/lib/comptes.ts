/**
 * Comptes fictifs du personnel, pour les écrans pas encore branchés sur l'API
 * (les vrais comptes : lib/staff-accounts.ts). À supprimer avec le dernier de ces écrans.
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type Role = "agent" | "admin";

export const libellesRole: Record<Role, string> = {
  agent: "Agent",
  admin: "Administrateur",
};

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
    role: "admin", actif: true, beneficiaires: 0,
    derniereConnexion: "aujourd'hui", estMoi: true },
  { id: "admin-2", identifiant: "31597402K", creeLe: "15 février 2026", prenom: "Mariam", nom: "K.", email: "mariam.k@radimf.exemple", telephone: "06 •• •• •• 02",
    role: "admin", actif: true, beneficiaires: 0,
    derniereConnexion: "20 novembre 2026" },
  { id: "agent-1", identifiant: "48271936D", creeLe: "3 mars 2026", prenom: "Aïcha", nom: "D.", email: "aicha.d@radimf.exemple", telephone: "06 •• •• •• 11",
    role: "agent", actif: true,
    beneficiaires: 49, derniereConnexion: "26 novembre 2026" },
  { id: "agent-2", identifiant: "72950318S", creeLe: "10 mars 2026", prenom: "Fatou", nom: "S.", email: "fatou.s@radimf.exemple", telephone: "06 •• •• •• 22",
    role: "agent", actif: true, beneficiaires: 34,
    derniereConnexion: "25 novembre 2026" },
  { id: "agent-3", identifiant: "15836024M", creeLe: "21 avril 2026", prenom: "Karim", nom: "M.", email: "karim.m@radimf.exemple", telephone: "06 •• •• •• 33",
    role: "agent", actif: true, beneficiaires: 24, derniereConnexion: "24 novembre 2026" },
  { id: "agent-4", identifiant: "94067153R", creeLe: "5 mai 2026", prenom: "Paul", nom: "R.", email: "paul.r@radimf.exemple", telephone: "06 •• •• •• 44",
    role: "agent", actif: false, beneficiaires: 4, derniereConnexion: "12 juin 2026" },
  { id: "agent-5", identifiant: "27319485B", creeLe: "25 novembre 2026", prenom: "Nadia", nom: "B.", email: "nadia.b@radimf.exemple", telephone: "06 •• •• •• 55",
    role: "agent", actif: false, beneficiaires: 3, derniereConnexion: "26 novembre 2026",
    suspension: { suppleantId: "agent-1", motif: "Arrêt maladie", depuis: "27 novembre 2026" } },
  { id: "agent-6", identifiant: "83205716T", creeLe: "9 septembre 2026", prenom: "Moussa", nom: "T.", email: "moussa.t@radimf.exemple", telephone: "06 •• •• •• 66",
    role: "agent", actif: true, beneficiaires: 0, derniereConnexion: "23 novembre 2026" },
  { id: "agent-7", identifiant: "56148392L", creeLe: "28 novembre 2026", prenom: "Inès", nom: "L.", email: "ines.l@radimf.exemple", telephone: "06 •• •• •• 77",
    role: "agent", actif: true, beneficiaires: 0, derniereConnexion: "jamais" },
  { id: "admin-3", identifiant: "29470631V", creeLe: "14 octobre 2026", prenom: "Lucie", nom: "V.", email: "lucie.v@radimf.exemple", telephone: "06 •• •• •• 03",
    role: "admin", actif: true, beneficiaires: 0, derniereConnexion: "18 novembre 2026" },
]);

export type EtatCompte = "actif" | "suspendu" | "desactive";
export const etatCompte = (compte: Compte): EtatCompte => (compte.actif ? "actif" : compte.suspension ? "suspendu" : "desactive");
export const libellesEtat: Record<EtatCompte, string> = { actif: "Actif", suspendu: "Suspendu", desactive: "Désactivé" };

export function listeComptes(): Compte[] {
  // TODO : récupérer les comptes via l'API (réservé aux administrateurs ayant « Gérer les comptes »).
  return comptesInitiaux;
}

export function nomCompte(compte: Pick<Compte, "prenom" | "nom">): string {
  return [compte.prenom, compte.nom].filter(Boolean).join(" ");
}

/** « aicha.d@radimf.exemple » → « a••••@radimf.exemple » : seule la première lettre et le domaine restent visibles. */
export const emailMasque = (email: string) => {
  const [nom, domaine] = email.split("@");
  return domaine ? `${nom.charAt(0)}••••@${domaine}` : "••••";
};
