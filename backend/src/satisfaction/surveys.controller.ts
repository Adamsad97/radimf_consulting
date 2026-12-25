import { CurrentUser, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { minutes, Throttle } from '@nestjs/throttler';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import {
  SurveyInvitationsService,
  type SurveyTarget,
} from './survey-invitations.service.js';
import {
  commentSearchSchema,
  subjectFilterSchema,
  submittedSurveySchema,
  surveyByLinkSchema,
  surveyTargetSchema,
  surveyTokenSchema,
  type CommentSearch,
  type SubjectFilter,
  type SubmittedSurvey,
} from './surveys.schemas.js';
import { SurveysService } from './surveys.service.js';

/** Questionnaire ouvert par le lien reçu par e-mail, sans compte. */
@Public()
@Controller('survey-links')
@Throttle({ default: { limit: 30, ttl: minutes(15) } })
export class SurveyLinksController {
  constructor(private readonly surveysService: SurveysService) {}

  @Post('check')
  @HttpCode(200)
  check(@Body({ schema: surveyTokenSchema }) { token }: { token: string }) {
    return this.surveysService.findByToken(token);
  }

  @Post('answer')
  @HttpCode(204)
  async answer(
    @Body({ schema: surveyByLinkSchema })
    { token, ...submittedSurvey }: SubmittedSurvey & { token: string },
  ): Promise<void> {
    await this.surveysService.answerByToken(token, submittedSurvey);
  }
}

@Controller('my-surveys')
@AllowRoles(UserRole.Beneficiary)
export class MySurveysController {
  constructor(private readonly surveysService: SurveysService) {}

  @Get()
  findAll(@CurrentUser() { id }: UserAccount) {
    return this.surveysService.findForBeneficiary(id);
  }

  @Post(':surveyId/answer')
  @HttpCode(204)
  async answer(
    @CurrentUser() { id }: UserAccount,
    @Param('surveyId', ParseUUIDPipe) surveyId: string,
    @Body({ schema: submittedSurveySchema }) submittedSurvey: SubmittedSurvey,
  ): Promise<void> {
    await this.surveysService.answerForBeneficiary(
      id,
      surveyId,
      submittedSurvey,
    );
  }
}

@Controller()
@AllowRoles(UserRole.Administrator)
export class SurveyResultsController {
  constructor(
    private readonly surveyInvitationsService: SurveyInvitationsService,
    private readonly surveysService: SurveysService,
  ) {}

  @Post('survey-invitations')
  @HttpCode(200)
  sendNow(@Body({ schema: surveyTargetSchema }) target: SurveyTarget) {
    return this.surveyInvitationsService.sendNow(target);
  }

  @Get('survey-invitations/workshops')
  findWorkshops() {
    return this.surveyInvitationsService.findWorkshops();
  }

  @Get('survey-results')
  getResults(@Query({ schema: subjectFilterSchema }) filter: SubjectFilter) {
    return this.surveysService.getResults(filter);
  }

  @Get('survey-comments')
  findComments(@Query({ schema: commentSearchSchema }) search: CommentSearch) {
    return this.surveysService.findComments(search);
  }
}
