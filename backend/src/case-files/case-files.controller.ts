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
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import { BeneficiaryHistoryService } from './beneficiary-history.service.js';
import {
  associationSchema,
  caseFileSearchSchema,
  followUpActionSchema,
  followUpStatusSchema,
  newCaseFileSchema,
  reportSchema,
  sharingSchema,
  textSchema,
  transferSchema,
  type CaseFileSearch,
  type NewCaseFile,
  type NewFollowUpAction,
  type NewReport,
  type Sharing,
  type Transfer,
} from './case-files.schemas.js';
import { CaseFilesService } from './case-files.service.js';

/** Dossiers côté personnel. L'administrateur voit la liste et réaffecte ; le contenu est réservé aux agents. */
@Controller('case-files')
@AllowRoles(UserRole.Agent)
export class CaseFilesController {
  constructor(private readonly caseFilesService: CaseFilesService) {}

  @AllowRoles(UserRole.Agent, UserRole.Administrator)
  @Get()
  findPage(@Query({ schema: caseFileSearchSchema }) search: CaseFileSearch) {
    return this.caseFilesService.findPage(search);
  }

  @Get('counts')
  countByTab() {
    return this.caseFilesService.countByTab();
  }

  @Get(':caseFileId')
  findOne(@Param('caseFileId', ParseUUIDPipe) caseFileId: string) {
    return this.caseFilesService.findOne(caseFileId);
  }

  @Post()
  open(@Body({ schema: newCaseFileSchema }) newCaseFile: NewCaseFile) {
    return this.caseFilesService.open(newCaseFile);
  }

  @Post(':caseFileId/steps/:stepId/complete')
  @HttpCode(204)
  async completeStep(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('stepId', ParseUUIDPipe) stepId: string,
  ): Promise<void> {
    await this.caseFilesService.completeStep(caseFileId, stepId);
  }

  @Post(':caseFileId/internal-notes')
  addInternalNote(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: textSchema }) { text }: { text: string },
  ) {
    return this.caseFilesService.addInternalNote(caseFileId, text);
  }

  @Post(':caseFileId/reports')
  publishReport(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: reportSchema }) report: NewReport,
  ) {
    return this.caseFilesService.publishReport(caseFileId, report);
  }

  @Post(':caseFileId/follow-up-actions')
  addFollowUpAction(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: followUpActionSchema }) followUpAction: NewFollowUpAction,
  ) {
    return this.caseFilesService.addFollowUpAction(caseFileId, followUpAction);
  }

  @Put(':caseFileId/follow-up-actions/:actionId')
  @HttpCode(204)
  async markFollowUpAction(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('actionId', ParseUUIDPipe) actionId: string,
    @Body({ schema: followUpStatusSchema }) { isDone }: { isDone: boolean },
  ): Promise<void> {
    await this.caseFilesService.markFollowUpAction(
      caseFileId,
      actionId,
      isDone,
    );
  }

  @Post(':caseFileId/associated-beneficiaries')
  @HttpCode(204)
  async associateBeneficiary(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: associationSchema })
    { beneficiaryId }: { beneficiaryId: string },
  ): Promise<void> {
    await this.caseFilesService.associateBeneficiary(caseFileId, beneficiaryId);
  }

  @Delete(':caseFileId/associated-beneficiaries/:beneficiaryId')
  @HttpCode(204)
  async dissociateBeneficiary(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string,
  ): Promise<void> {
    await this.caseFilesService.dissociateBeneficiary(
      caseFileId,
      beneficiaryId,
    );
  }

  @Put(':caseFileId/sharing')
  @HttpCode(204)
  async share(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: sharingSchema }) sharing: Sharing,
  ): Promise<void> {
    await this.caseFilesService.share(caseFileId, sharing);
  }

  @Post(':caseFileId/opinions')
  giveOpinion(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: textSchema }) { text }: { text: string },
  ) {
    return this.caseFilesService.giveOpinion(caseFileId, text);
  }

  @AllowRoles(UserRole.Agent, UserRole.Administrator)
  @Post(':caseFileId/transfer')
  @HttpCode(204)
  async transfer(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: transferSchema }) transfer: Transfer,
  ): Promise<void> {
    await this.caseFilesService.transfer(caseFileId, transfer);
  }

  @Post(':caseFileId/close')
  @HttpCode(204)
  async close(
    @Param('caseFileId', ParseUUIDPipe) caseFileId: string,
    @Body({ schema: textSchema }) { text }: { text: string },
  ): Promise<void> {
    await this.caseFilesService.close(caseFileId, text);
  }
}

@Controller('beneficiaries')
@AllowRoles(UserRole.Agent, UserRole.Administrator)
export class BeneficiaryHistoryController {
  constructor(
    private readonly beneficiaryHistoryService: BeneficiaryHistoryService,
  ) {}

  @Get(':beneficiaryId/history')
  find(@Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string) {
    return this.beneficiaryHistoryService.find(beneficiaryId);
  }
}
