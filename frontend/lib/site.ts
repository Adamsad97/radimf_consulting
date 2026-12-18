/**
 * Coordonnées de l'agence : source unique (en-tête, pied de page, page Contact,
 * messages automatiques…), définie par l'administrateur (Paramétrage › Coordonnées de l'agence).
 * TODO : récupérées via l'API une fois le back-end branché.
 */
export const site = {
  name: "RADIMF",
  tagline: "SERVICES & CONSULTING",
  slogan: "Le bon chemin ensemble.",
  /** Adresse publique du site (liens du sitemap, aperçus de partage). TODO : nom de domaine à définir (variable SITE_URL). */
  url: process.env.SITE_URL ?? "http://localhost:3000",
  /** Adresse postale (affichée seulement si elle est renseignée). TODO : adresse à fournir. */
  adresse: "",
  location: "Poitiers · partout en France",
  phone: "06 58 00 79 28",
  email: "radimf.conseils@outlook.com",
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
