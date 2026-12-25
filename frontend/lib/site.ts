/** Identité du site ; les coordonnées de l'agence, réglables, sont dans lib/agency.ts. */
export const site = {
  tagline: "SERVICES & CONSULTING",
  /** Adresse publique du site (liens du sitemap, aperçus de partage). TODO : nom de domaine à définir (variable SITE_URL). */
  url: process.env.SITE_URL ?? "http://localhost:3000",
};

/**
 * Liens du menu principal.
 * « Espace pro » n'apparaît pas : il est réservé aux agents connectés.
 */
export type LienMenu = { href: string; label: string; misEnAvant?: boolean };
/** Groupe de liens : sous-menu déroulant sur ordinateur ; sur mobile, ses liens s'affichent à plat dans le menu « burger ». */
export type GroupeMenu = { label: string; liens: LienMenu[] };

export const menuPrincipal: (LienMenu | GroupeMenu)[] = [
  { href: "/", label: "Accueil" },
  { label: "À propos", liens: [{ href: "/qui-sommes-nous", label: "Qui sommes-nous" }, { href: "/nos-publics", label: "Nos publics" }] },
  { label: "Nos services", liens: [{ href: "/services", label: "Services" }, { href: "/ateliers", label: "Ateliers" }, { href: "/tarifs", label: "Tarifs" }] },
  { href: "/contact", label: "Contact" },
  { href: "/espace-beneficiaire", label: "Espace bénéficiaire" },
  { href: "/rendez-vous", label: "Prendre rendez-vous", misEnAvant: true },
];

/** Un lien est actif sur sa page et ses sous-pages (sauf l'accueil « / »). */
export const estLienActif = (href: string, pathname: string | null) =>
  pathname !== null && (pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)));
