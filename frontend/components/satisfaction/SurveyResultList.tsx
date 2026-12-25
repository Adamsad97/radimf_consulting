"use client";

import { fetchSurveyResults } from "@/app/actions/surveys";
import QuestionResult, { formatAverage } from "@/components/satisfaction/QuestionResult";
import BandeauChiffres from "@/components/ui/BandeauChiffres";
import Message from "@/components/ui/Message";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import type { SubjectFilter, SurveyQuestion, SurveyResultFilters } from "@/lib/surveys";

/** Indicateurs et résultats question par question. La première question notée sert d'indicateur général. */
export default function SurveyResultList({ subject, questions }: { subject: SubjectFilter; questions: SurveyQuestion[] }) {
  const { page: results, error } = useApiSearch(fetchSurveyResults, { search: "", page: 1, subject } satisfies SurveyResultFilters);

  if (error) return <Message type="alerte">{error}</Message>;
  if (!results) return <Message type="info">Chargement des résultats…</Message>;
  const { responseCount, averageRating, lowRatingCount } = results;
  if (responseCount === 0) return <Vide>Aucune réponse pour le moment.</Vide>;
  return (
    <>
      <BandeauChiffres chiffres={[
        { valeur: responseCount, libelle: responseCount > 1 ? "Réponses" : "Réponse", href: "#resultats", icone: "liste" },
        ...(questions.some(({ type }) => type === "rating") ? [
          { valeur: formatAverage(averageRating), libelle: "Note moyenne", href: "#resultats", icone: "etoile" as const },
          { valeur: lowRatingCount, libelle: "Avis négatifs (1 ou 2)", href: "#reponses-ecrites", icone: "alerte" as const },
        ] : []),
      ]} />
      <h3 id="resultats" className="section-titre">Résultats par question</h3>
      <div className="colonnes-tableau">
        {questions.map((question) => {
          const result = results.questions.find(({ id }) => id === question.id);
          return result && <QuestionResult key={question.id} question={question} result={result} />;
        })}
      </div>
    </>
  );
}
