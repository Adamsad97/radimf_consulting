import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import type { BeneficiaryDetails } from '../user-accounts/read-contact-details.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  beneficiarySearchSchema,
  createBeneficiarySchema,
  reassignBeneficiariesSchema,
  revealBeneficiaryFieldSchema,
  updateBeneficiarySchema,
  type BeneficiarySearch,
  type NewBeneficiary,
  type PrivateField,
  type Reassignment,
} from './beneficiaries.schemas.js';
import { BeneficiariesService } from './beneficiaries.service.js';

@Controller('beneficiaries')
@AllowRoles(UserRole.Agent, UserRole.Administrator)
export class BeneficiariesController {
  constructor(private readonly beneficiariesService: BeneficiariesService) {}

  @Get()
  findPage(
    @Query({ schema: beneficiarySearchSchema }) search: BeneficiarySearch,
  ) {
    return this.beneficiariesService.findPage(search);
  }

  @AllowRoles(UserRole.Administrator)
  @Get('counts-by-agent')
  countByAgent() {
    return this.beneficiariesService.countByAgent();
  }

  @Get(':beneficiaryId')
  findOne(@Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string) {
    return this.beneficiariesService.findOne(beneficiaryId);
  }

  @Post()
  create(
    @Body({ schema: createBeneficiarySchema }) newBeneficiary: NewBeneficiary,
  ) {
    return this.beneficiariesService.create(newBeneficiary);
  }

  @AllowRoles(UserRole.Administrator)
  @Post('reassign')
  @HttpCode(204)
  async reassign(
    @Body({ schema: reassignBeneficiariesSchema }) reassignment: Reassignment,
  ): Promise<void> {
    await this.beneficiariesService.reassign(reassignment);
  }

  @Put(':beneficiaryId')
  update(
    @Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string,
    @Body({ schema: updateBeneficiarySchema }) details: BeneficiaryDetails,
  ) {
    return this.beneficiariesService.update(beneficiaryId, details);
  }

  @Post(':beneficiaryId/invite')
  @HttpCode(204)
  async invite(
    @Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string,
  ): Promise<void> {
    await this.beneficiariesService.invite(beneficiaryId);
  }

  @AllowRoles(UserRole.Administrator)
  @Post(':beneficiaryId/reveal')
  @HttpCode(200)
  revealPrivateField(
    @Param('beneficiaryId', ParseUUIDPipe) beneficiaryId: string,
    @Body({ schema: revealBeneficiaryFieldSchema })
    { field }: { field: PrivateField },
  ) {
    return this.beneficiariesService.revealPrivateField(beneficiaryId, field);
  }
}
