import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import {
  PublicTestimonialsController,
  TestimonialsController,
} from './testimonials.controller.js';
import { TestimonialsService } from './testimonials.service.js';

@Module({
  imports: [ActivityLogModule, DocumentsModule],
  controllers: [PublicTestimonialsController, TestimonialsController],
  providers: [TestimonialsService],
})
export class TestimonialsModule {}
