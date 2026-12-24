import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { CaseFileTypesController } from './case-file-types.controller.js';
import { CaseFileTypesService } from './case-file-types.service.js';

@Module({
  imports: [ActivityLogModule],
  controllers: [CaseFileTypesController],
  providers: [CaseFileTypesService],
})
export class CaseFileTypesModule {}
