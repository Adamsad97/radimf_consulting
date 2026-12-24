import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readBoolean,
  readInteger,
  readOptionalText,
  readTrimmedText,
} from '../validation/readers.js';
import {
  ServiceOfferingsService,
  type ServiceOfferingDetails,
} from './service-offerings.service.js';

const POSSIBLE_DURATIONS_IN_MINUTES = [15, 30, 45, 60, 90, 120, 180];
const MAXIMUM_PRICE_IN_CENTS = 1_000_000;

const serviceOfferingSchema = createInputSchema<ServiceOfferingDetails>(
  (fields) => {
    const durationInMinutes = readInteger(fields, 'durationInMinutes', 1, 180);
    if (!POSSIBLE_DURATIONS_IN_MINUTES.includes(durationInMinutes)) {
      throw new InvalidInputError(
        `durationInMinutes must be one of: ${POSSIBLE_DURATIONS_IN_MINUTES.join(', ')}`,
      );
    }
    return {
      title: readTrimmedText(fields, 'title'),
      durationInMinutes,
      priceInCents:
        fields.priceInCents === null
          ? null
          : readInteger(fields, 'priceInCents', 1, MAXIMUM_PRICE_IN_CENTS),
      description: readOptionalText(fields, 'description', 1000),
      isBookableOnline: readBoolean(fields, 'isBookableOnline'),
    };
  },
);

@Controller('service-offerings')
@AllowRoles(UserRole.Administrator)
export class ServiceOfferingsController {
  constructor(
    private readonly serviceOfferingsService: ServiceOfferingsService,
  ) {}

  @Post()
  add(
    @Body({ schema: serviceOfferingSchema }) details: ServiceOfferingDetails,
  ) {
    return this.serviceOfferingsService.add(details);
  }

  @Put(':serviceOfferingId')
  @HttpCode(204)
  async update(
    @Param('serviceOfferingId', ParseUUIDPipe) id: string,
    @Body({ schema: serviceOfferingSchema }) details: ServiceOfferingDetails,
  ): Promise<void> {
    await this.serviceOfferingsService.update(id, details);
  }

  @Delete(':serviceOfferingId')
  @HttpCode(204)
  async archive(
    @Param('serviceOfferingId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.serviceOfferingsService.archive(id);
  }
}

/** Page « Tarifs » du site : ouverte à tous. */
@Public()
@Controller('service-offerings')
export class PublicServiceOfferingsController {
  constructor(
    private readonly serviceOfferingsService: ServiceOfferingsService,
  ) {}

  @Get()
  findAll() {
    return this.serviceOfferingsService.findAll();
  }
}
