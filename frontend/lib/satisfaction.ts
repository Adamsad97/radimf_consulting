/**
 * Enquête de satisfaction : questions définies par l'administrateur, envoyées par e-mail après un rendez-vous effectué
 * ou un atelier suivi (si l'envoi est activé), remplies depuis l'espace bénéficiaire ou par un lien sans compte.
 * Les réponses sont ANONYMES pour l'équipe.
 * Données fictives, modifiables en mémoire, tant que le back-end n'est pas branché ; hooks : lib/satisfaction-memoire.ts.
 */

import { enDatesDemo } from "@/lib/dates-demo";

export type TypeQuestion = "note" | "choix" | "oui-non" | "texte";
export const libellesType: Record<TypeQuestion, string> = {
  note: "Note de 1 à 5 (étoiles)",
  choix: "Choix unique (options à définir)",
  "oui-non": "Oui / Non",
  texte: "Réponse écrite",
};
export type Question = { id: string; intitule: string; type: TypeQuestion; options: string[]; obligatoire: boolean };

export type Objet = "rendez-vous" | "atelier";
export const libellesObjet: Record<Objet, string> = { "rendez-vous": "Rendez-vous", atelier: "Atelier" };

/** Questionnaire à remplir : ce qui est évalué (le bénéficiaire le voit ; l'équipe ne voit pas qui répond). */
export type Questionnaire = { id: string; objet: Objet; libelle: string; date: string; agent?: string; jeton?: string; beneficiaireId?: string };
/** Réponse : valeur par question (note : nombre ; choix, oui/non, texte : texte). */
export type Valeurs = Record<string, number | string>;
export type Reponse = { id: string; objet: Objet; libelle: string; agent?: string; quand: string; valeurs: Valeurs };

const questionsInitiales: Question[] = [
  { id: "note", intitule: "Comment évaluez-vous votre accompagnement ?", type: "note", options: [], obligatoire: true },
  { id: "aide", intitule: "Avez-vous obtenu l'aide attendue ?", type: "choix", options: ["Oui", "En partie", "Non"], obligatoire: true },
  { id: "recommande", intitule: "Recommanderiez-vous RADIMF à un proche ?", type: "oui-non", options: [], obligatoire: false },
  { id: "commentaire", intitule: "Un commentaire ?", type: "texte", options: [], obligatoire: false },
];

const questionnairesInitiaux: Questionnaire[] = enDatesDemo([
  { id: "q-1", objet: "rendez-vous", libelle: "Accompagnement administratif", date: "2026-11-23", agent: "Aïcha D.", beneficiaireId: "b-1" },
  { id: "q-2", objet: "atelier", libelle: "Préparer son rendez-vous à la préfecture", date: "2026-11-19", agent: "Karim M.", beneficiaireId: "b-1" },
  { id: "q-3", objet: "rendez-vous", libelle: "Orientation initiale", date: "2026-11-30", agent: "Fatou S.", jeton: "AVIS-DEMO" },
]);

const reponse = (id: string, quand: string, objet: Objet, libelle: string, agent: string, note: number, aide: string, recommande?: string, commentaire?: string): Reponse =>
  ({ id, quand, objet, libelle, agent, valeurs: { note, aide, ...(recommande && { recommande }), ...(commentaire && { commentaire }) } });

const reponsesInitiales: Reponse[] = enDatesDemo([
  reponse("r-1", "2026-12-01", "rendez-vous", "Accompagnement administratif", "Aïcha D.", 5, "Oui", "Oui", "Très claire, j'ai enfin compris le courrier de la CAF."),
  reponse("r-2", "2026-11-30", "rendez-vous", "Orientation initiale", "Fatou S.", 4, "Oui", "Oui"),
  reponse("r-3", "2026-11-29", "atelier", "Préparer son rendez-vous à la préfecture", "Karim M.", 5, "Oui", "Oui", "Atelier très utile, merci pour la liste des pièces."),
  reponse("r-4", "2026-11-28", "rendez-vous", "Accompagnement administratif", "Karim M.", 2, "En partie", "Non", "Le rendez-vous a commencé avec 20 minutes de retard."),
  reponse("r-5", "2026-11-27", "rendez-vous", "Orientation initiale", "Aïcha D.", 4, "Oui"),
  reponse("r-6", "2026-11-25", "atelier", "Mes démarches en ligne", "Aïcha D.", 3, "En partie", "Oui", "Un peu rapide pour moi, j'aurais aimé plus de pratique."),
  reponse("r-7", "2026-11-24", "rendez-vous", "Accompagnement administratif", "Fatou S.", 5, "Oui", "Oui", "Accueil chaleureux."),
  reponse("r-8", "2026-11-20", "rendez-vous", "Accompagnement administratif", "Aïcha D.", 1, "Non", "Non", "Je n'ai pas eu de réponse à ma question sur le titre de séjour."),
  reponse("r-9", "2026-11-18", "atelier", "Mes démarches en ligne", "Aïcha D.", 4, "Oui", "Oui"),
  reponse("r-10", "2026-11-12", "rendez-vous", "Orientation initiale", "Karim M.", 5, "Oui", undefined, "Rapide et efficace."),
]);

let questions = questionsInitiales;
let questionnaires = questionnairesInitiaux;
let reponses = reponsesInitiales;
const envoiDepart = { apresRendezVous: true, apresAtelier: true };
let envoi = envoiDepart;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((abonne) => abonne());

export function abonnerSatisfaction(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}
export const listeQuestions = () => questions;
export const questionsDeDepart = () => questionsInitiales;
export const listeReponses = () => reponses;
export const reponsesDeDepart = () => reponsesInitiales;
export const listeQuestionnaires = () => questionnaires;
export const questionnairesDeDepart = () => questionnairesInitiaux;
export const reglagesEnvoi = () => envoi;
export const reglagesEnvoiDeDepart = () => envoiDepart;

/** Questionnaire ouvert par le lien reçu par e-mail (personne sans compte). */
export const questionnaireDuJeton = (jeton: string) => questionnaires.find((questionnaire) => questionnaire.jeton === jeton);

/** Enregistre la liste des questions (ordre compris). Les réponses déjà reçues sont gardées. TODO : via l'API (journal d'activité). */
export function enregistrerQuestions(nouvelles: Question[]): void {
  questions = nouvelles;
  prevenir();
}

let compteur = 0;
export const nouvelIdQuestion = () => `question-${++compteur}`;

/** Erreurs d'une question : intitulé, et au moins deux options distinctes pour un choix unique. */
export function erreursQuestion(question: Omit<Question, "id">): string | null {
  if (!question.intitule.trim()) return "Écrivez la question.";
  if (question.type !== "choix") return null;
  if (question.options.length < 2) return "Indiquez au moins deux options (une par ligne).";
  if (new Set(question.options.map((option) => option.toLowerCase())).size !== question.options.length) return "Deux options sont identiques.";
  return null;
}

/** Réponses manquantes aux questions obligatoires. */
export const questionsSansReponse = (liste: Question[], valeurs: Valeurs) =>
  liste.filter((question) => question.obligatoire && (valeurs[question.id] === undefined || String(valeurs[question.id]).trim() === ""));

/** Questionnaires envoyés à la main : proposés dans l'espace (compte) ou par le lien de l'e-mail (jeton). */
export function ajouterQuestionnaires(nouveaux: Questionnaire[]): void {
  questionnaires = [...nouveaux, ...questionnaires];
  prevenir();
}

/** Enregistre une réponse (sans le nom de la personne) ; le questionnaire n'est plus proposé. TODO : via l'API. */
export function repondre(questionnaire: Questionnaire, valeurs: Valeurs, quand: string): void {
  reponses = [{ id: `r-${questionnaire.id}`, objet: questionnaire.objet, libelle: questionnaire.libelle, agent: questionnaire.agent, quand, valeurs }, ...reponses];
  questionnaires = questionnaires.filter((existant) => existant.id !== questionnaire.id);
  prevenir();
}

/** Active ou désactive l'envoi automatique du questionnaire. TODO : via l'API (journal d'activité). */
export function changerEnvoi(changement: Partial<typeof envoi>): void {
  envoi = { ...envoi, ...changement };
  prevenir();
}
