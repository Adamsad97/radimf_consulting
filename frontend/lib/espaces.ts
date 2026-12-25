import type { NomPictogramme } from "@/components/icones/Pictogramme";

/** Menus latéraux des espaces bénéficiaire et professionnel. */

export type EspaceLien = { href: string; label: string; icone: NomPictogramme };

export type EspaceMenu = {
  title: string;
  href: string;
  links: EspaceLien[];
};

export const menuBeneficiaire: EspaceMenu = {
  title: "Mon espace",
  href: "/espace-beneficiaire",
  links: [
    { href: "/espace-beneficiaire/rendez-vous", label: "Rendez-vous", icone: "calendrier" },
    { href: "/espace-beneficiaire/ateliers", label: "Ateliers", icone: "diplome" },
    { href: "/espace-beneficiaire/mes-demarches", label: "Mes démarches", icone: "dossier" },
    { href: "/espace-beneficiaire/documents", label: "Mes documents", icone: "document" },
    { href: "/espace-beneficiaire/deposer-une-piece", label: "Déposer une pièce", icone: "envoi" },
    { href: "/espace-beneficiaire/messagerie", label: "Messagerie", icone: "message" },
    { href: "/espace-beneficiaire/notifications", label: "Notifications", icone: "cloche" },
    { href: "/espace-beneficiaire/avis", label: "Donner mon avis", icone: "etoile" },
    { href: "/espace-beneficiaire/securite", label: "Sécurité", icone: "cadenas" },
  ],
};

/**
 * Espace agent : le travail quotidien d'accompagnement.
 * Accessible uniquement avec un compte agent (TODO : contrôle dans proxy.ts et l'API).
 */
export const menuPro: EspaceMenu = {
  title: "Mon travail",
  href: "/espace-pro",
  links: [
    { href: "/espace-pro", label: "Tableau de bord", icone: "tableau-de-bord" },
    { href: "/espace-pro/agendas", label: "Agendas", icone: "calendrier" },
    { href: "/espace-pro/beneficiaires", label: "Bénéficiaires", icone: "personnes" },
    { href: "/espace-pro/dossiers", label: "Dossiers", icone: "dossier" },
    { href: "/espace-pro/ateliers", label: "Mes ateliers", icone: "diplome" },
    { href: "/espace-pro/messagerie", label: "Messagerie", icone: "message" },
    { href: "/espace-pro/notifications", label: "Notifications", icone: "cloche" },
    { href: "/espace-pro/securite", label: "Sécurité", icone: "cadenas" },
  ],
};

/**
 * Espace administrateur : gestion globale de la plateforme.
 * Accessible uniquement avec un compte administrateur, distinct d'un compte agent
 * (TODO : contrôle dans proxy.ts et l'API).
 */
export const menuAdmin: EspaceMenu = {
  title: "Administration",
  href: "/espace-admin",
  links: [
    { href: "/espace-admin", label: "Tableau de bord", icone: "tableau-de-bord" },
    { href: "/espace-admin/comptes", label: "Comptes et droits", icone: "cle" },
    { href: "/espace-admin/beneficiaires", label: "Bénéficiaires", icone: "personnes" },
    { href: "/espace-admin/affectations", label: "Affectations", icone: "personne-ajout" },
    { href: "/espace-admin/dossiers", label: "Dossiers", icone: "dossier" },
    { href: "/espace-admin/agendas", label: "Agendas des agents", icone: "calendrier" },
    { href: "/espace-admin/ateliers", label: "Ateliers", icone: "diplome" },
    { href: "/espace-admin/annonces", label: "Annonces", icone: "megaphone" },
    { href: "/espace-admin/envois", label: "E-mails envoyés", icone: "courrier-envoye" },
    { href: "/espace-admin/parametrage", label: "Paramétrage", icone: "reglages" },
    { href: "/espace-admin/statistiques", label: "Statistiques", icone: "graphique" },
    { href: "/espace-admin/satisfaction", label: "Satisfaction", icone: "etoile" },
    { href: "/espace-admin/temoignages", label: "Témoignages", icone: "citation" },
    { href: "/espace-admin/rapports", label: "Rapport d'activité", icone: "document" },
    { href: "/espace-admin/journal", label: "Journal d'activité", icone: "historique" },
    { href: "/espace-admin/securite", label: "Sécurité", icone: "cadenas" },
  ],
};
