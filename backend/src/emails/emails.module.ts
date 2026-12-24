import { Global, Module } from '@nestjs/common';
import { EmailsService } from './emails.service.js';

/** Global, comme le module d'envoi qu'il remplace dans toute l'application. */
@Global()
@Module({ providers: [EmailsService], exports: [EmailsService] })
export class EmailsModule {}
