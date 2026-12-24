import { isDeepStrictEqual } from 'node:util';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { parseInput } from '../validation/readers.js';
import {
  SETTING_DEFINITIONS,
  type SettingKey,
  type SettingValues,
} from './setting-definitions.js';
import { Setting } from './setting.entity.js';

@Injectable()
export class SettingsService {
  private readonly updateListeners: {
    key: SettingKey;
    react: () => Promise<void>;
  }[] = [];

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
  ) {}

  /** Pour les modules qui dépendent d'un réglage, sans que les réglages dépendent d'eux. */
  onUpdate(key: SettingKey, react: () => Promise<void>): void {
    this.updateListeners.push({ key, react });
  }

  async getValue<Key extends SettingKey>(
    key: Key,
    manager = this.dataSource.manager,
  ): Promise<SettingValues[Key]> {
    const setting = await manager.findOneBy(Setting, { key });
    return (
      (setting?.value as SettingValues[Key] | undefined) ??
      SETTING_DEFINITIONS[key].defaultValue
    );
  }

  async update<Key extends SettingKey>(
    key: Key,
    body: unknown,
  ): Promise<SettingValues[Key]> {
    const { read, updateAction, describeChanges } = SETTING_DEFINITIONS[key];
    const newValue = parseInput(read, body);
    const isChanged = await this.dataSource.transaction(async (manager) => {
      const previousValue = await this.getValue(key, manager);
      if (isDeepStrictEqual(previousValue, newValue)) return false;
      await manager.upsert(Setting, { key, value: newValue }, ['key']);
      const details = describeChanges?.(previousValue, newValue);
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: details ? `${updateAction} : ${details}` : updateAction,
        },
        manager,
      );
      return true;
    });
    if (isChanged)
      for (const listener of this.updateListeners)
        if (listener.key === key) await listener.react();
    return newValue;
  }
}
