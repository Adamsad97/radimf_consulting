import { InvalidInputError } from '../validation/create-input-schema.js';
import {
  DEFAULT_SURVEY_QUESTIONS,
  readSurveyAnswers,
  readSurveyQuestions,
} from './survey-questions.js';

describe('readSurveyQuestions', () => {
  it('keeps the options of a single choice only', () => {
    const question = {
      id: 'delay',
      text: 'Délai ?',
      options: ['Court', 'Long'],
      isRequired: true,
    };
    const read = (type: string) =>
      readSurveyQuestions({ questions: [{ ...question, type }] })[0].options;
    expect(read('choice')).toEqual(['Court', 'Long']);
    expect(read('rating')).toEqual([]);
  });

  it.each([
    {
      id: 'a',
      text: 'Choix',
      type: 'choice',
      options: ['Oui'],
      isRequired: true,
    },
    {
      id: 'a',
      text: 'Choix',
      type: 'choice',
      options: ['Oui', 'oui'],
      isRequired: true,
    },
    { id: 'a', text: 'Autre', type: 'date', isRequired: true },
    { id: 'a', text: '', type: 'text', isRequired: true },
  ])('refuses an invalid question', (question) => {
    expect(() => readSurveyQuestions({ questions: [question] })).toThrow(
      InvalidInputError,
    );
  });

  it('refuses two questions with the same id', () => {
    const question = {
      id: 'a',
      text: 'Note',
      type: 'rating',
      isRequired: true,
    };
    expect(() =>
      readSurveyQuestions({ questions: [question, question] }),
    ).toThrow(InvalidInputError);
  });
});

describe('readSurveyAnswers', () => {
  const read = (answers: Record<string, unknown>) =>
    readSurveyAnswers(DEFAULT_SURVEY_QUESTIONS, answers);

  it('keeps valid answers and leaves out empty ones and unknown questions', () => {
    expect(
      read({
        rating: 4,
        help: 'Oui',
        recommendation: false,
        comment: '  ',
        removed: 'x',
      }),
    ).toEqual({
      rating: 4,
      help: 'Oui',
      recommendation: false,
    });
  });

  it.each([
    { help: 'Oui' },
    { rating: 6, help: 'Oui' },
    { rating: 4.5, help: 'Oui' },
    { rating: '4', help: 'Oui' },
    { rating: 4, help: 'Peut-être' },
    { rating: 4, help: 'Oui', recommendation: 'Oui' },
    { rating: 4, help: 'Oui', comment: 'a'.repeat(501) },
  ])('refuses missing or invalid answers', (answers) => {
    expect(() => read(answers)).toThrow(InvalidInputError);
  });
});
