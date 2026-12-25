import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, FindOptionsWhere } from 'typeorm';
import { hashSecret } from '../authentication/secret-token.js';
import { getParisToday } from '../date-time/paris-time.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  Testimonial,
  TestimonialSource,
} from '../testimonials/testimonial.entity.js';
import { parseInput } from '../validation/readers.js';
import {
  readSurveyAnswers,
  type SurveyAnswer,
  type SurveyQuestion,
} from './survey-questions.js';
import { SurveyInvitation, SurveyResponse } from './survey.entity.js';
import type {
  CommentSearch,
  SubjectFilter,
  SubmittedSurvey,
} from './surveys.schemas.js';

const HIGHEST_LOW_RATING = 2;
const LOWEST_GOOD_RATING = 4;

const describeInvitation = ({
  id,
  subject,
  label,
  day,
  agentName,
}: SurveyInvitation) => ({
  id,
  subject,
  label,
  day,
  agentName,
});
const isRating = (answer: SurveyAnswer | undefined): answer is number =>
  typeof answer === 'number';
const getAverage = (ratings: number[]): number | null =>
  ratings.length > 0
    ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
    : null;

/** Réponses au questionnaire de satisfaction, et leur synthèse anonyme. */
@Injectable()
export class SurveysService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly settingsService: SettingsService,
  ) {}

  async findForBeneficiary(beneficiaryId: string) {
    const invitations = await this.dataSource
      .getRepository(SurveyInvitation)
      .find({ where: { beneficiaryId }, order: { day: 'DESC' } });
    return {
      surveys: invitations.map(describeInvitation),
      questions: await this.getQuestions(),
    };
  }

  async findByToken(token: string) {
    const invitation = await this.dataSource
      .getRepository(SurveyInvitation)
      .findOneBy({ tokenHash: hashSecret(token) });
    if (!invitation)
      throw new NotFoundException('Unknown link, or survey already answered');
    return {
      survey: describeInvitation(invitation),
      questions: await this.getQuestions(),
    };
  }

  answerByToken(
    token: string,
    submittedSurvey: SubmittedSurvey,
  ): Promise<void> {
    return this.answer({ tokenHash: hashSecret(token) }, submittedSurvey);
  }

  answerForBeneficiary(
    beneficiaryId: string,
    id: string,
    submittedSurvey: SubmittedSurvey,
  ): Promise<void> {
    return this.answer({ id, beneficiaryId }, submittedSurvey);
  }

  /** Synthèse question par question ; la première question notée sert d'indicateur général. */
  async getResults({ subject }: SubjectFilter) {
    const questions = await this.getQuestions();
    const responses = await this.dataSource
      .getRepository(SurveyResponse)
      .findBy({ ...(subject && { subject }) });
    const mainRatings = this.getMainRatings(questions, responses).filter(
      isRating,
    );
    return {
      responseCount: responses.length,
      averageRating: getAverage(mainRatings),
      lowRatingCount: mainRatings.filter(
        (rating) => rating <= HIGHEST_LOW_RATING,
      ).length,
      questions: questions
        .filter(({ type }) => type !== 'text')
        .map(({ id, text, type }) => {
          const answers = responses
            .map((response) => response.answers[id])
            // Une question dont le type a changé garde d'anciennes réponses d'une autre nature.
            .filter(
              (answer) =>
                answer !== undefined &&
                isRating(answer) === (type === 'rating'),
            );
          return {
            id,
            text,
            type,
            answerCount: answers.length,
            average: getAverage(answers.filter(isRating)),
            counts: [...new Set(answers)].map((answer) => ({
              answer,
              count: answers.filter((otherAnswer) => otherAnswer === answer)
                .length,
            })),
          };
        }),
    };
  }

  async findComments({
    subject,
    ratingLevel,
    page,
    pageSize,
    order,
  }: CommentSearch) {
    const questions = await this.getQuestions();
    const responses = await this.dataSource
      .getRepository(SurveyResponse)
      .find({
        where: { ...(subject && { subject }) },
        order: { answeredOn: order, id: order },
      });
    const mainRatings = this.getMainRatings(questions, responses);
    const comments = responses.flatMap(({ answers, ...response }, index) => {
      const rating = mainRatings[index];
      const isExcluded =
        (ratingLevel === 'low' &&
          !(isRating(rating) && rating <= HIGHEST_LOW_RATING)) ||
        (ratingLevel === 'good' &&
          !(isRating(rating) && rating >= LOWEST_GOOD_RATING));
      if (isExcluded) return [];
      return questions
        .filter(
          ({ id, type }) => type === 'text' && typeof answers[id] === 'string',
        )
        .map(({ id, text }) => ({
          ...response,
          questionId: id,
          questionText: text,
          rating: isRating(rating) ? rating : null,
          comment: answers[id],
        }));
    });
    return {
      comments: comments.slice((page - 1) * pageSize, page * pageSize),
      totalCount: comments.length,
    };
  }

  private async answer(
    where: FindOptionsWhere<SurveyInvitation>,
    {
      answers: submittedAnswers,
      isPublicationAccepted,
      signature,
    }: SubmittedSurvey,
  ): Promise<void> {
    const questions = await this.getQuestions();
    const answers = parseInput(
      (fields) => readSurveyAnswers(questions, fields),
      submittedAnswers,
    );
    const commentQuestion = questions.find(({ type }) => type === 'text');
    const comment = commentQuestion && answers[commentQuestion.id];
    if (isPublicationAccepted && typeof comment !== 'string')
      throw new BadRequestException('A comment is required to be published');
    const answeredOn = getParisToday();
    await this.dataSource.transaction(async (manager) => {
      // Verrouillé : un double clic n'enregistre pas deux réponses.
      const invitation = await manager.findOne(SurveyInvitation, {
        where,
        lock: { mode: 'pessimistic_write' },
      });
      if (!invitation)
        throw new NotFoundException('Unknown survey, or already answered');
      const { subject, label, agentName } = invitation;
      await manager.delete(SurveyInvitation, { id: invitation.id });
      await manager.insert(SurveyResponse, {
        subject,
        label,
        agentName,
        answeredOn,
        answers,
      });
      if (isPublicationAccepted && typeof comment === 'string')
        await manager.insert(Testimonial, {
          text: comment,
          originalText: comment,
          signature,
          context: label,
          receivedOn: answeredOn,
          source: TestimonialSource.Survey,
        });
    });
  }

  private async getQuestions(): Promise<SurveyQuestion[]> {
    return (await this.settingsService.getValue('survey-questions')).questions;
  }

  /** Note générale de chaque réponse, dans le même ordre. */
  private getMainRatings(
    questions: SurveyQuestion[],
    responses: SurveyResponse[],
  ): (SurveyAnswer | undefined)[] {
    const mainQuestion = questions.find(({ type }) => type === 'rating');
    return responses.map(({ answers }) =>
      mainQuestion ? answers[mainQuestion.id] : undefined,
    );
  }
}
