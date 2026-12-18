/** Menus latéraux des espaces bénéficiaire et professionnel. */

export type EspaceLien = { href: string; label: string; icon: string };

export type EspaceMenu = {
  title: string;
  href: string;
  links: EspaceLien[];
};

export const menuBeneficiaire: EspaceMenu = {
  title: "Mon espace",
  href: "/espace-beneficiaire",
  links: [
    { href: "/espace-beneficiaire/rendez-vous", label: "Rendez-vous", icon: "📅" },
    { href: "/espace-beneficiaire/ateliers", label: "Ateliers", icon: "🎓" },
    { href: "/espace-beneficiaire/mes-demarches", label: "Mes démarches", icon: "📁" },
    { href: "/espace-beneficiaire/documents", label: "Mes documents", icon: "📄" },
    { href: "/espace-beneficiaire/deposer-une-piece", label: "Déposer une pièce", icon: "⬆" },
    { href: "/espace-beneficiaire/messagerie", label: "Messagerie", icon: "✉" },
    { href: "/espace-beneficiaire/notifications", label: "Notifications", icon: "🔔" },
    { href: "/espace-beneficiaire/avis", label: "Donner mon avis", icon: "⭐" },
    { href: "/espace-beneficiaire/securite", label: "Sécurité", icon: "🔒" },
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
    { href: "/espace-pro", label: "Tableau de bord", icon: "📊" },
    { href: "/espace-pro/agendas", label: "Agendas", icon: "📅" },
    { href: "/espace-pro/beneficiaires", label: "Bénéficiaires", icon: "👥" },
    { href: "/espace-pro/dossiers", label: "Dossiers", icon: "📁" },
    { href: "/espace-pro/ateliers", label: "Mes ateliers", icon: "🎓" },
    { href: "/espace-pro/messagerie", label: "Messagerie", icon: "✉" },
    { href: "/espace-pro/securite", label: "Sécurité", icon: "🔒" },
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
    { href: "/espace-admin", label: "Tableau de bord", icon: "📊" },
    { href: "/espace-admin/comptes", label: "Comptes et droits", icon: "⚙" },
    { href: "/espace-admin/beneficiaires", label: "Bénéficiaires", icon: "📇" },
    { href: "/espace-admin/affectations", label: "Affectations", icon: "👥" },
    { href: "/espace-admin/dossiers", label: "Dossiers", icon: "📁" },
    { href: "/espace-admin/agendas", label: "Agendas des agents", icon: "📅" },
    { href: "/espace-admin/ateliers", label: "Ateliers", icon: "🎓" },
    { href: "/espace-admin/annonces", label: "Annonces", icon: "📢" },
    { href: "/espace-admin/envois", label: "E-mails envoyés", icon: "📨" },
    { href: "/espace-admin/parametrage", label: "Paramétrage", icon: "🛠" },
    { href: "/espace-admin/statistiques", label: "Statistiques", icon: "📈" },
    { href: "/espace-admin/satisfaction", label: "Satisfaction", icon: "⭐" },
    { href: "/espace-admin/temoignages", label: "Témoignages", icon: "💬" },
    { href: "/espace-admin/rapports", label: "Rapport d'activité", icon: "📄" },
    { href: "/espace-admin/journal", label: "Journal d'activité", icon: "🛡" },
    { href: "/espace-admin/securite", label: "Sécurité", icon: "🔒" },
  ],
};
