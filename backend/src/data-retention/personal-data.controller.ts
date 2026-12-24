import {
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { PrivateDocument } from '../documents/accept-document.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { PersonalDataService } from './personal-data.service.js';

/** À la demande de la personne : lui remettre ses données, ou les effacer. */
@Controller('beneficiaries/:beneficiaryId')
@AllowRoles(UserRole.Administrator)
export class PersonalDataController {
  constructor(private readonly personalDataService: PersonalDataService) {}

  @PrivateDocument()
  @Get('personal-data')
  @Header(
    'Content-Disposition',
    'attachment; filename="donnees-personnelles-radimf.json"',
  )
  export(@Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string) {
    return this.personalDataService.export(beneficiaryId);
  }

  @Post('anonymize')
  @HttpCode(204)
  async anonymize(
    @Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string,
  ): Promise<void> {
    await this.personalDataService.anonymize(beneficiaryId);
  }
}
