import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { UserAuthenticationModule } from '../authentication/user-authentication.module.js';
import { UserAccountsModule } from '../user-accounts/user-accounts.module.js';
import { BeneficiariesController } from './beneficiaries.controller.js';
import { BeneficiariesService } from './beneficiaries.service.js';

@Module({
  imports: [ActivityLogModule, UserAuthenticationModule, UserAccountsModule],
  controllers: [BeneficiariesController],
  providers: [BeneficiariesService],
  exports: [BeneficiariesService],
})
export class BeneficiariesModule {}
