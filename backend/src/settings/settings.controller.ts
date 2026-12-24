import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Put,
  type PipeTransform,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import { UserRole } from '../user-accounts/user-account.entity.js';
import {
  isSettingKey,
  SETTING_DEFINITIONS,
  type SettingKey,
} from './setting-definitions.js';
import { SettingsService } from './settings.service.js';

@Injectable()
class SettingKeyPipe implements PipeTransform<string, SettingKey> {
  transform(key: string): SettingKey {
    if (!isSettingKey(key)) throw new NotFoundException();
    return key;
  }
}

@Controller()
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  /** Réglages utiles au site public et à l'espace bénéficiaire. */
  @Public()
  @Get('public-settings')
  async getPublicSettings() {
    const [agency, openingHours, timeLimits, acceptedDocuments] =
      await Promise.all([
        this.settingsService.getValue('agency'),
        this.settingsService.getValue('opening-hours'),
        this.settingsService.getValue('time-limits'),
        this.settingsService.getValue('accepted-documents'),
      ]);
    return { agency, openingHours, timeLimits, acceptedDocuments };
  }

  /** `defaultValue` sert au bouton « Rétablir la liste d'origine ». */
  @AllowRoles(UserRole.Agent, UserRole.Administrator)
  @Get('settings/:key')
  async getSetting(@Param('key', SettingKeyPipe) key: SettingKey) {
    return {
      value: await this.settingsService.getValue(key),
      defaultValue: SETTING_DEFINITIONS[key].defaultValue,
    };
  }

  @AllowRoles(UserRole.Administrator)
  @Put('settings/:key')
  async updateSetting(
    @Param('key', SettingKeyPipe) key: SettingKey,
    @Body() body: unknown,
  ) {
    return { value: await this.settingsService.update(key, body) };
  }
}
