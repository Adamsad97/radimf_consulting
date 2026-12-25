"use client";

import { useId } from "react";
import { fetchSurveyComments } from "@/app/actions/surveys";
import StarIcon from "@/components/satisfaction/StarIcon";
import DateSortButton from "@/components/ui/DateSortButton";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import { formatDay } from "@/lib/format-date-time";
import {
  COMMENTS_PER_PAGE, HIGHEST_LOW_RATING, ratingLevels, surveySubjects, type SubjectFilter, type SurveyCommentFilters, type SurveyQuestion,
} from "@/lib/surveys";

/** Réponses écrites, anonymes ; un avis négatif est signalé. */
export default function SurveyCommentList({ subject, questions }: { subject: SubjectFilter; questions: SurveyQuestion[] }) {
  const ratingLevelId = useId();
  const initialFilters: SurveyCommentFilters = { search: "", page: 1, subject, ratingLevel: "", order: "newest" };
  const { filters, change, page, error } = useApiSearch(fetchSurveyComments, initialFilters);
  const hasSeveralTextQuestions = questions.filter(({ type }) => type === "text").length > 1;

  return (
    <>
      <h3 id="reponses-ecrites" className="section-titre">Réponses écrites</h3>
      <div className="filtres-journal">
        {questions.some(({ type }) => type === "rating") && (
          <div className="filtre">
            <label htmlFor={ratingLevelId} className="recherche-label">Notes</label>
            <select id={ratingLevelId} value={filters.ratingLevel} onChange={(event) => change({ ratingLevel: event.target.value as SurveyCommentFilters["ratingLevel"] })}>
              {Object.entries(ratingLevels).map(([level, label]) => <option key={level} value={level}>{label}</option>)}
            </select>
          </div>
        )}
        <DateSortButton order={filters.order} onChange={(order) => change({ order })} />
      </div>
      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement des réponses…</Message>}
      {page && (page.comments.length > 0 ? (
        <ul key={`${filters.order}-${filters.page}`} className="demandes liste-paginee">
          {page.comments.map(({ id, questionId, questionText, rating, comment, subject: commentSubject, label, agentName, answeredOn }) => (
            <li key={`${id}-${questionId}`} className={rating !== null && rating <= HIGHEST_LOW_RATING ? "demande comment-low-rating" : "demande"}>
              <span className="file-infos">
                {rating !== null && (
                  <span className="comment-stars" role="img" aria-label={`${rating} sur 5`}>
                    {[1, 2, 3, 4, 5].map((rank) => <StarIcon key={rank} isFilled={rank <= rating} />)}
                  </span>
                )}
                {hasSeveralTextQuestions && <span className="file-meta">{questionText}</span>}
                <span className="comment-text">« {comment} »</span>
                <span className="file-meta">
                  {surveySubjects[commentSubject]} · {label}{agentName && ` · avec ${agentName}`} · le {formatDay(answeredOn)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : <Vide>Aucune réponse écrite.</Vide>)}
      {page && <Pagination page={filters.page} parPage={COMMENTS_PER_PAGE} total={page.totalCount} libelle="réponses écrites" onPage={(newPage) => change({ page: newPage })} />}
    </>
  );
}
