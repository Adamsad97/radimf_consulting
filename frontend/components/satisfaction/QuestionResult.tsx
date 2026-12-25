import BarresHorizontales from "@/components/admin/BarresHorizontales";
import BlocTableau from "@/components/ui/BlocTableau";
import { describeAnswer, type SurveyAnswer, type SurveyQuestion, type SurveyQuestionResult } from "@/lib/surveys";
import { nombre } from "@/lib/texte";

export const formatAverage = (average: number | null) => (average === null ? "—" : `${average.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} / 5`);

/** Résultat d'une question : moyenne et répartition (note), ou nombre de réponses par option (choix, oui / non). */
export default function QuestionResult({ question, result }: { question: SurveyQuestion; result: SurveyQuestionResult }) {
  const { text, type, options } = question;
  const isRating = type === "rating";
  const possibleAnswers: SurveyAnswer[] = isRating ? [5, 4, 3, 2, 1] : type === "yes_no" ? [true, false] : options;
  // Les options retirées depuis restent affichées avec leurs réponses.
  const answers = [...new Set([...possibleAnswers, ...result.counts.map(({ answer }) => answer)])];
  const answerCount = nombre(result.answerCount, "réponse");
  return (
    <BlocTableau titre={text} ton={isRating ? "creme" : "sable"} avecMarge precision={isRating ? `${answerCount} · moyenne ${formatAverage(result.average)}` : answerCount}>
      <BarresHorizontales description={`Réponses : ${text}`}
        lignes={answers.map((answer) => ({
          libelle: isRating ? nombre(Number(answer), "étoile") : describeAnswer(answer),
          valeur: result.counts.find((count) => count.answer === answer)?.count ?? 0,
        }))} />
    </BlocTableau>
  );
}
