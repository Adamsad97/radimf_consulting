import { InvalidInputError } from '../validation/create-input-schema.js';
import {
  readBoolean,
  readChoice,
  readDistinctLabels,
  readList,
  readTrimmedText,
  toInputFields,
  type InputFields,
} from '../validation/readers.js';

const QUESTION_TYPES = ['rating', 'choice', 'yes_no', 'text'] as const;
export type SurveyQuestion = {
  /** Choisi à la création et gardé ensuite : il relie les réponses à la question. */
  id: string;
  text: string;
  type: (typeof QUESTION_TYPES)[number];
  /** Pour un choix unique seulement. */
  options: string[];
  isRequired: boolean;
};
/** Une note de 1 à 5, une option choisie, oui ou non, ou un texte. */
export type SurveyAnswer = number | string | boolean;
export type SurveyAnswers = Record<string, SurveyAnswer>;

const MAXIMUM_ANSWER_LENGTH = 500;

export const DEFAULT_SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'rating',
    text: 'Comment évaluez-vous votre accompagnement ?',
    type: 'rating',
    options: [],
    isRequired: true,
  },
  {
    id: 'help',
    text: "Avez-vous obtenu l'aide attendue ?",
    type: 'choice',
    options: ['Oui', 'En partie', 'Non'],
    isRequired: true,
  },
  {
    id: 'recommendation',
    text: 'Recommanderiez-vous RADIMF à un proche ?',
    type: 'yes_no',
    options: [],
    isRequired: false,
  },
  {
    id: 'comment',
    text: 'Un commentaire ?',
    type: 'text',
    options: [],
    isRequired: false,
  },
];

/** Liste complète, dans l'ordre d'affichage. Vide : aucun questionnaire ne part. */
export function readSurveyQuestions(fields: InputFields): SurveyQuestion[] {
  const questions = readList(fields, 'questions', 0, 30).map((value) => {
    const question = toInputFields(value);
    const type = readChoice(question, 'type', QUESTION_TYPES);
    return {
      id: readTrimmedText(question, 'id', 50),
      text: readTrimmedText(question, 'text', 150),
      type,
      options:
        type === 'choice' ? readDistinctLabels(question, 'options', 2) : [],
      isRequired: readBoolean(question, 'isRequired'),
    };
  });
  if (new Set(questions.map(({ id }) => id)).size !== questions.length)
    throw new InvalidInputError('Each question must have its own id');
  return questions;
}

function isValidAnswer(
  { type, options }: SurveyQuestion,
  answer: unknown,
): answer is SurveyAnswer {
  switch (type) {
    case 'rating':
      return (
        Number.isInteger(answer) && Number(answer) >= 1 && Number(answer) <= 5
      );
    case 'choice':
      return typeof answer === 'string' && options.includes(answer);
    case 'yes_no':
      return typeof answer === 'boolean';
    case 'text':
      return (
        typeof answer === 'string' && answer.length <= MAXIMUM_ANSWER_LENGTH
      );
  }
}

/** Ne garde que les réponses aux questions posées aujourd'hui, si le questionnaire a changé entre-temps. */
export function readSurveyAnswers(
  questions: SurveyQuestion[],
  fields: InputFields,
): SurveyAnswers {
  const answers: SurveyAnswers = {};
  for (const question of questions) {
    const value = Object.hasOwn(fields, question.id)
      ? fields[question.id]
      : undefined;
    const answer = typeof value === 'string' ? value.trim() : value;
    if (answer === undefined || answer === null || answer === '') {
      if (question.isRequired)
        throw new InvalidInputError(`An answer is required: ${question.text}`);
    } else if (isValidAnswer(question, answer)) answers[question.id] = answer;
    else throw new InvalidInputError(`Invalid answer: ${question.text}`);
  }
  return answers;
}
