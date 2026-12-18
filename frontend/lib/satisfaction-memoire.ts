/** Hooks client de l'enquête de satisfaction (questions, réponses, questionnaires à remplir, réglages d'envoi). */

import { useSyncExternalStore } from "react";
import {
  abonnerSatisfaction, listeQuestionnaires, listeQuestions, listeReponses, questionnairesDeDepart, questionsDeDepart, reglagesEnvoi,
  reglagesEnvoiDeDepart, reponsesDeDepart,
} from "@/lib/satisfaction";

export const useQuestions = () => useSyncExternalStore(abonnerSatisfaction, listeQuestions, questionsDeDepart);
export const useReponses = () => useSyncExternalStore(abonnerSatisfaction, listeReponses, reponsesDeDepart);
export const useQuestionnaires = () => useSyncExternalStore(abonnerSatisfaction, listeQuestionnaires, questionnairesDeDepart);
export const useReglagesEnvoi = () => useSyncExternalStore(abonnerSatisfaction, reglagesEnvoi, reglagesEnvoiDeDepart);
