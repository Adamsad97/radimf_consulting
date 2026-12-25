import { CurrentUser, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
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
  requireEmail,
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import type { SortedPagination } from '../validation/readers.js';
import { WorkshopRegistrationsService } from './workshop-registrations.service.js';
import {
  participantSchema,
  specialNeedsSchema,
  upcomingPageSchema,
  type Participant,
  type SpecialNeeds,
} from './workshops.schemas.js';
import { WorkshopsService } from './workshops.service.js';

/** Page « Ateliers » du site : inscription sans compte. */
@Public()
@Controller('public-workshops')
export class PublicWorkshopsController {
  constructor(
    private readonly registrationsService: WorkshopRegistrationsService,
    private readonly workshopsService: WorkshopsService,
  ) {}

  @Get()
  findUpcoming(@Query({ schema: upcomingPageSchema }) page: SortedPagination) {
    return this.workshopsService.findUpcoming(page);
  }

  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  @Post(':sessionId/registrations')
  register(
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body({ schema: participantSchema }) participant: Participant,
  ) {
    return this.registrationsService.registerVisitor(sessionId, participant);
  }
}

@Controller('my-workshops')
@AllowRoles(UserRole.Beneficiary)
export class MyWorkshopsController {
  constructor(
    private readonly registrationsService: WorkshopRegistrationsService,
    private readonly workshopsService: WorkshopsService,
  ) {}

  @Get()
  findAll(@CurrentUser() { id }: UserAccount) {
    return this.workshopsService.findForBeneficiary(id);
  }

  /** Les coordonnées sont celles du compte. */
  @Post(':sessionId/registration')
  register(
    @CurrentUser() beneficiary: UserAccount,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body({ schema: specialNeedsSchema }) { specialNeeds }: SpecialNeeds,
  ) {
    const { firstName, lastName, phoneNumber } = beneficiary;
    return this.registrationsService.register(
      sessionId,
      {
        firstName,
        lastName,
        email: requireEmail(beneficiary),
        phoneNumber,
        specialNeeds,
      },
      false,
    );
  }

  @Delete(':sessionId/registration')
  @HttpCode(204)
  async unregister(
    @CurrentUser() { id }: UserAccount,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<void> {
    await this.registrationsService.unregister(
      sessionId,
      ({ beneficiaryId }) => beneficiaryId === id,
      { isByAgency: false },
    );
  }
}
