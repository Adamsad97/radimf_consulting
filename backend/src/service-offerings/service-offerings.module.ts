import { Module } from '@nestjs/common';
import { ActivityLogModule } from '../activity-log/activity-log.module.js';
import {
  PublicServiceOfferingsController,
  ServiceOfferingsController,
} from './service-offerings.controller.js';
import { ServiceOfferingsService } from './service-offerings.service.js';

@Module({
  imports: [ActivityLogModule],
  controllers: [PublicServiceOfferingsController, ServiceOfferingsController],
  providers: [ServiceOfferingsService],
})
export class ServiceOfferingsModule {}
