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
  Query,
  UploadedFile,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  AcceptDocument,
  PrivateDocument,
  type UploadedDocument,
} from '../documents/accept-document.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readBoolean,
  readOptionalText,
  readSortedPagination,
  readTrimmedText,
  type InputFields,
} from '../validation/readers.js';
import {
  TestimonialsService,
  type TestimonialDetails,
  type TestimonialSearch,
} from './testimonials.service.js';

/** L'accord de la personne est exigé par l'API elle-même, pas seulement par le formulaire (qui envoie du texte avec une photo). */
function requireConsent({ isConsentGiven }: InputFields): void {
  if (isConsentGiven !== true && isConsentGiven !== 'true')
    throw new InvalidInputError(
      'The person must have agreed to the publication',
    );
}
const readDetails = (fields: InputFields): TestimonialDetails => ({
  text: readTrimmedText(fields, 'text', 500),
  signature: readOptionalText(fields, 'signature', 40),
  context: readOptionalText(fields, 'context'),
});

const testimonialSearchSchema = createInputSchema<TestimonialSearch>(
  (fields) => ({
    ...readSortedPagination(fields),
    isVisible:
      fields.isVisible === undefined ? undefined : fields.isVisible === 'true',
  }),
);
const newTestimonialSchema = createInputSchema<TestimonialDetails>((fields) => {
  requireConsent(fields);
  return readDetails(fields);
});
const testimonialSchema = createInputSchema<TestimonialDetails>(readDetails);
const consentSchema = createInputSchema<void>(requireConsent);
const visibilitySchema = createInputSchema<{ isVisible: boolean }>(
  (fields) => ({
    isVisible: readBoolean(fields, 'isVisible'),
  }),
);

@Controller('testimonials')
@AllowRoles(UserRole.Administrator)
export class TestimonialsController {
  constructor(private readonly testimonialsService: TestimonialsService) {}

  @Get()
  findPage(
    @Query({ schema: testimonialSearchSchema }) search: TestimonialSearch,
  ) {
    return this.testimonialsService.findPage(search);
  }

  @Post()
  add(@Body({ schema: newTestimonialSchema }) details: TestimonialDetails) {
    return this.testimonialsService.add(details);
  }

  @Put(':testimonialId')
  @HttpCode(204)
  async correct(
    @Param('testimonialId', ParseUUIDPipe) id: string,
    @Body({ schema: testimonialSchema }) details: TestimonialDetails,
  ): Promise<void> {
    await this.testimonialsService.correct(id, details);
  }

  @Put(':testimonialId/visibility')
  @HttpCode(204)
  async changeVisibility(
    @Param('testimonialId', ParseUUIDPipe) id: string,
    @Body({ schema: visibilitySchema }) { isVisible }: { isVisible: boolean },
  ): Promise<void> {
    await this.testimonialsService.changeVisibility(id, isVisible);
  }

  @PrivateDocument()
  @Get(':testimonialId/photo')
  openPhoto(@Param('testimonialId', ParseUUIDPipe) id: string) {
    return this.testimonialsService.openPhoto(id, { mustBeVisible: false });
  }

  @AcceptDocument()
  @Put(':testimonialId/photo')
  @HttpCode(204)
  async setPhoto(
    @Param('testimonialId', ParseUUIDPipe) id: string,
    @Body({ schema: consentSchema }) _consent: void,
    @UploadedFile() file?: UploadedDocument,
  ): Promise<void> {
    await this.testimonialsService.setPhoto(id, file);
  }

  @Delete(':testimonialId/photo')
  @HttpCode(204)
  async removePhoto(
    @Param('testimonialId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.testimonialsService.removePhoto(id);
  }

  @Delete(':testimonialId')
  @HttpCode(204)
  async remove(
    @Param('testimonialId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.testimonialsService.remove(id);
  }
}

/** Témoignages affichés sur le site. */
@Public()
@Controller('public-testimonials')
export class PublicTestimonialsController {
  constructor(private readonly testimonialsService: TestimonialsService) {}

  @Get()
  findVisible() {
    return this.testimonialsService.findVisible();
  }

  /** Non gardée en cache : une photo retirée disparaît aussitôt du site. */
  @PrivateDocument()
  @Get(':testimonialId/photo')
  openPhoto(@Param('testimonialId', ParseUUIDPipe) id: string) {
    return this.testimonialsService.openPhoto(id, { mustBeVisible: true });
  }
}
