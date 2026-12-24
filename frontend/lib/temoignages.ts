/**
 * Témoignages publiés sur le site : proposés par les bénéficiaires (case « publier » de l'enquête de satisfaction)
 * ou reçus à l'agence avec l'accord de la personne. Rien n'est visible tant que l'administrateur ne l'a pas décidé ;
 * il peut corriger l'orthographe, le texte d'origine reste consultable, et ajouter une photo (facultative, avec l'accord de la personne).
 * Données fictives, modifiables en mémoire, tant que le back-end n'est pas branché ; hooks : lib/temoignages-memoire.ts.
 */

import { enDatesDemo } from "@/lib/dates-demo";

type SourceTemoignage = "enquete" | "agence";
export const libellesSource: Record<SourceTemoignage, string> = { enquete: "Proposé dans l'enquête de satisfaction", agence: "Reçu à l'agence" };

export type Temoignage = {
  id: string;
  texte: string;
  /** Texte tel qu'écrit par la personne (avant correction). */
  texteOrigine: string;
  /** Nom affiché choisi par la personne ; vide : « Un bénéficiaire ». */
  signature: string;
  /** Ce sur quoi porte le témoignage (« Accompagnement administratif »…). */
  contexte: string;
  quand: string;
  visible: boolean;
  source: SourceTemoignage;
  /** Photo du témoin (facultative). */
  photo?: string;
};

export const signatureAffichee = (temoignage: Pick<Temoignage, "signature">) => temoignage.signature || "Un bénéficiaire";
export const estCorrige = (temoignage: Temoignage) => temoignage.texte !== temoignage.texteOrigine;

/** Photo : JPG, PNG ou WebP, 5 Mo maximum. */
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
export const erreurPhoto = (fichier: File) =>
  !PHOTO_ACCEPT.split(",").includes(fichier.type) ? "La photo doit être au format JPG, PNG ou WebP."
    : fichier.size > 5 * 1024 * 1024 ? "La photo dépasse 5 Mo." : null;

const temoignagesInitiaux: Temoignage[] = enDatesDemo([
  {
    id: "t-1", quand: "2026-12-01", visible: false, source: "enquete", signature: "Mariam", contexte: "Accompagnement administratif",
    texte: "Merci beaucoup pour vottre aide, j'ai enfin compris le courier de la CAF et mon dossier est a jour.",
    texteOrigine: "Merci beaucoup pour vottre aide, j'ai enfin compris le courier de la CAF et mon dossier est a jour.",
  },
  {
    id: "t-2", quand: "2026-11-29", visible: true, source: "enquete", signature: "Ousmane D.", contexte: "Atelier « Préparer son rendez-vous à la préfecture »",
    texte: "Atelier très utile : je suis arrivé à la préfecture avec toutes les pièces demandées.",
    texteOrigine: "Atelier tres utile : je suis arrivé a la préfecture avec toute les pièces demandées.",
  },
  {
    id: "t-3", quand: "2026-11-24", visible: true, source: "agence", signature: "", contexte: "Orientation",
    texte: "Une équipe à l'écoute, qui prend le temps d'expliquer. On repart avec des solutions.",
    texteOrigine: "Une équipe à l'écoute, qui prend le temps d'expliquer. On repart avec des solutions.",
  },
  {
    id: "t-4", quand: "2026-11-10", visible: true, source: "enquete", signature: "Claire", contexte: "Médiation",
    texte: "Grâce à la médiation, le dialogue avec l'école de mon fils a repris dans le calme.",
    texteOrigine: "Grâce à la médiation, le dialogue avec l'école de mon fils a repris dans le calme.",
  },
]);

let temoignages = temoignagesInitiaux;
const abonnes = new Set<() => void>();

export function abonnerTemoignages(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const listeTemoignages = () => temoignages;
export const temoignagesDeDepart = () => temoignagesInitiaux;

function changer(nouveaux: Temoignage[]) {
  temoignages = nouveaux;
  abonnes.forEach((abonne) => abonne());
}

let compteur = 0;
/** Nouveau témoignage, jamais visible d'emblée : l'administrateur décide. TODO : via l'API. */
export const ajouterTemoignage = (temoignage: Omit<Temoignage, "id" | "visible" | "texteOrigine">) =>
  changer([{ ...temoignage, id: `t-nouveau-${++compteur}`, visible: false, texteOrigine: temoignage.texte }, ...temoignages]);
/** Correction, visibilité. TODO : via l'API (journal d'activité). */
export const modifierTemoignage = (id: string, changement: Partial<Pick<Temoignage, "texte" | "signature" | "contexte" | "visible" | "photo">>) =>
  changer(temoignages.map((temoignage) => (temoignage.id === id ? { ...temoignage, ...changement } : temoignage)));
export const supprimerTemoignage = (id: string) => changer(temoignages.filter((temoignage) => temoignage.id !== id));
