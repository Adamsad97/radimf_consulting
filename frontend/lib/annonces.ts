/**
 * Annonces : bandeau d'information programmé par l'administrateur (fermeture exceptionnelle,
 * nouvel atelier, changement d'horaires…), affiché à un public donné entre deux dates.
 * Données fictives, modifiables en mémoire, tant que le back-end n'est pas branché ; hook : lib/annonces-memoire.ts.
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type NiveauAnnonce = "info" | "important";
/** À qui l'annonce s'adresse : tout le monde (site et espaces), les bénéficiaires ou le personnel. */
export type PublicAnnonce = "tous" | "beneficiaires" | "personnel";

export type Annonce = {
  id: string;
  texte: string;
  niveau: NiveauAnnonce;
  public: PublicAnnonce;
  /** Dates de début et de fin incluses (AAAA-MM-JJ). */
  du: string;
  au: string;
  /** Lien facultatif vers une page du site (« /ateliers »). */
  lien?: { href: string; libelle: string };
};

export const libellesNiveau: Record<NiveauAnnonce, string> = { info: "Information", important: "Important" };
export const libellesPublic: Record<PublicAnnonce, string> = { tous: "Tout le monde", beneficiaires: "Bénéficiaires", personnel: "Personnel" };

const annoncesInitiales: Annonce[] = enDatesDemo([
  { id: "an-1", texte: "L'agence sera fermée l'après-midi du jeudi 17 décembre.", niveau: "important", public: "tous", du: "2026-12-01", au: "2026-12-31" },
  { id: "an-2", texte: "Nouvel atelier « Mes démarches en ligne » le 10 décembre : les inscriptions sont ouvertes.", niveau: "info",
    public: "beneficiaires", du: "2026-11-25", au: "2026-12-10", lien: { href: "/ateliers", libelle: "Voir les ateliers" } },
  { id: "an-3", texte: "Réunion d'équipe mardi 8 décembre à 14 h : agendas bloqués de 14 h à 15 h.", niveau: "info", public: "personnel", du: "2026-12-01", au: "2026-12-08" },
  { id: "an-4", texte: "Nouveaux horaires à partir du lundi 4 janvier : ouverture à 9 h 30.", niveau: "info", public: "tous", du: "2026-12-20", au: "2027-01-10" },
  { id: "an-5", texte: "Permanence exceptionnelle le samedi 14 novembre.", niveau: "info", public: "tous", du: "2026-11-02", au: "2026-11-14" },
]);

let annonces = annoncesInitiales;
const abonnes = new Set<() => void>();

export function abonnerAnnonces(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const listeAnnonces = () => annonces;
export const annoncesDeDepart = () => annoncesInitiales;

/** Crée ou modifie une annonce. TODO : via l'API (journal d'activité). */
export function enregistrerAnnonce(annonce: Annonce): void {
  annonces = annonces.some((existante) => existante.id === annonce.id)
    ? annonces.map((existante) => (existante.id === annonce.id ? annonce : existante))
    : [annonce, ...annonces];
  abonnes.forEach((abonne) => abonne());
}

export function supprimerAnnonce(id: string): void {
  annonces = annonces.filter((annonce) => annonce.id !== id);
  abonnes.forEach((abonne) => abonne());
}

let compteur = 0;
export const nouvelIdAnnonce = () => `an-n${++compteur}`;

export type EtatAnnonce = "programmee" | "en-cours" | "terminee";
export const libellesEtatAnnonce: Record<EtatAnnonce, string> = { programmee: "Programmée", "en-cours": "En cours", terminee: "Terminée" };
export const etatAnnonce = (annonce: Annonce, aujourdhui: string): EtatAnnonce =>
  aujourdhui < annonce.du ? "programmee" : aujourdhui > annonce.au ? "terminee" : "en-cours";

/** Annonces à afficher aujourd'hui à ce public (« tous » s'affiche partout). Les importantes d'abord. */
export function annoncesVisibles(liste: Annonce[], publicVise: PublicAnnonce | null, aujourdhui: string): Annonce[] {
  return liste
    .filter((annonce) => etatAnnonce(annonce, aujourdhui) === "en-cours" && (annonce.public === "tous" || annonce.public === publicVise))
    .sort((premiere, seconde) => Number(seconde.niveau === "important") - Number(premiere.niveau === "important"));
}

/** Erreurs du formulaire d'annonce (texte, dates, lien interne). */
export function erreursAnnonce(annonce: Omit<Annonce, "id">): string | null {
  if (!annonce.texte.trim()) return "Écrivez le texte de l'annonce.";
  if (!annonce.du || !annonce.au) return "Indiquez les dates de début et de fin.";
  if (annonce.au < annonce.du) return "La date de fin doit être après la date de début.";
  if (annonce.lien && (!annonce.lien.href.startsWith("/") || !annonce.lien.libelle.trim())) {
    return "Le lien doit avoir un texte et une adresse du site commençant par « / » (ex. : /ateliers).";
  }
  return null;
}
