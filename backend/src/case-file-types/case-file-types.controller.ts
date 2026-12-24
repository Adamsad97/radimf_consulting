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
import { createInputSchema } from '../validation/create-input-schema.js';
import {
  readDistinctLabels,
  readList,
  readTrimmedText,
  requireDistinct,
  toInputFields,
} from '../validation/readers.js';
import {
  CaseFileTypesService,
  type CaseFileTypeDetails,
} from './case-file-types.service.js';

const caseFileTypeSchema = createInputSchema<CaseFileTypeDetails>((fields) => {
  const steps = readList(fields, 'steps', 1, 30).map((value) => {
    const step = toInputFields(value);
    return {
      title: readTrimmedText(step, 'title'),
      expectedDocuments: readDistinctLabels(step, 'expectedDocuments', 0),
    };
  });
  requireDistinct(
    steps.map(({ title }) => title),
    'steps',
  );
  return { name: readTrimmedText(fields, 'name'), steps };
});

@Controller('case-file-types')
@AllowRoles(UserRole.Administrator)
export class CaseFileTypesController {
  constructor(private readonly caseFileTypesService: CaseFileTypesService) {}

  /** L'agent choisit le type à l'ouverture d'un dossier. */
  @AllowRoles(UserRole.Agent, UserRole.Administrator)
  @Get()
  findAll() {
    return this.caseFileTypesService.findAll();
  }

  @Post()
  add(@Body({ schema: caseFileTypeSchema }) details: CaseFileTypeDetails) {
    return this.caseFileTypesService.add(details);
  }

  @Put(':caseFileTypeId')
  @HttpCode(204)
  async update(
    @Param('caseFileTypeId', ParseUUIDPipe) id: string,
    @Body({ schema: caseFileTypeSchema }) details: CaseFileTypeDetails,
  ): Promise<void> {
    await this.caseFileTypesService.update(id, details);
  }

  @Delete(':caseFileTypeId')
  @HttpCode(204)
  async archive(
    @Param('caseFileTypeId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.caseFileTypesService.archive(id);
  }
}
