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
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { normalizeEmail } from '../user-accounts/account-identifiers.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readChoice,
  readOptionalText,
  readSortedPagination,
} from '../validation/readers.js';
import { EmailStatus } from './sent-email.entity.js';
import {
  SentEmailsService,
  type SentEmailSearch,
} from './sent-emails.service.js';

const sentEmailSearchSchema = createInputSchema<SentEmailSearch>((fields) => ({
  ...readSortedPagination(fields),
  status: fields.status
    ? readChoice(fields, 'status', Object.values(EmailStatus))
    : undefined,
  type: readOptionalText(fields, 'type') || undefined,
  search: readOptionalText(fields, 'search'),
}));
const resendSchema = createInputSchema<{ correctedAddress: string | null }>(
  (fields) => {
    const text = readOptionalText(fields, 'correctedAddress', 254);
    const correctedAddress = text ? normalizeEmail(text) : null;
    if (text && !correctedAddress)
      throw new InvalidInputError('correctedAddress must be an email address');
    return { correctedAddress };
  },
);

@Controller('sent-emails')
@AllowRoles(UserRole.Administrator)
export class SentEmailsController {
  constructor(private readonly sentEmailsService: SentEmailsService) {}

  @Get()
  findPage(@Query({ schema: sentEmailSearchSchema }) search: SentEmailSearch) {
    return this.sentEmailsService.findPage(search);
  }

  @Post(':sentEmailId/resend')
  @HttpCode(200)
  resend(
    @Param('sentEmailId', ParseUUIDPipe) sentEmailId: string,
    @Body({ schema: resendSchema })
    { correctedAddress }: { correctedAddress: string | null },
  ) {
    return this.sentEmailsService.resend(sentEmailId, correctedAddress);
  }
}
