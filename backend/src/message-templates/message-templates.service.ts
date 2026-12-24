import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { InvalidInputError } from '../validation/create-input-schema.js';
import {
  parseInput,
  readTrimmedText,
  type InputFields,
} from '../validation/readers.js';
import {
  MESSAGE_TEMPLATE_DEFINITIONS,
  type MessageTemplateKey,
  type MessageVariable,
} from './message-template-definitions.js';
import { MessageTemplate } from './message-template.entity.js';

type MessageText = Pick<MessageTemplate, 'subject' | 'body'>;
/** L'agence et son téléphone viennent du paramétrage. */
type MessageValues = Partial<
  Record<Exclude<MessageVariable, 'agence' | 'téléphone'>, string>
>;

const VARIABLE_PATTERN = /\{([^{}]+)\}/g;
const MAXIMUM_BODY_LENGTH = 5000;

const findVariables = (text: string): string[] =>
  [...text.matchAll(VARIABLE_PATTERN)].map(([, name]) => name);

function readMessageText(
  key: MessageTemplateKey,
  fields: InputFields,
): MessageText {
  const { variables, requiredVariables } = MESSAGE_TEMPLATE_DEFINITIONS[key];
  // Certains claviers écrivent « é » en deux caractères : {prénom} ne serait pas reconnu.
  const subject = readTrimmedText(fields, 'subject').normalize('NFC');
  const body = readTrimmedText(fields, 'body', MAXIMUM_BODY_LENGTH).normalize(
    'NFC',
  );
  if (/[\r\n]/.test(subject))
    throw new InvalidInputError('subject must be on a single line');
  const unknownVariables = findVariables(subject + body).filter(
    (name) => !variables.some((variable) => variable === name),
  );
  if (unknownVariables.length > 0)
    throw new InvalidInputError(
      `Unknown variables: ${unknownVariables.join(', ')}`,
    );
  const missingVariables = requiredVariables.filter(
    (variable) => !findVariables(body).includes(variable),
  );
  if (missingVariables.length > 0)
    throw new InvalidInputError(
      `body must contain: ${missingVariables.join(', ')}`,
    );
  return { subject, body };
}

@Injectable()
export class MessageTemplatesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly settingsService: SettingsService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  /** `defaultSubject` et `defaultBody` servent au bouton « Rétablir le texte d'origine ». */
  async findAll() {
    const templates = await this.dataSource
      .getRepository(MessageTemplate)
      .find();
    return Object.entries(MESSAGE_TEMPLATE_DEFINITIONS).map(
      ([key, { subject, body, ...definition }]) => {
        const template = templates.find(
          (modifiedTemplate) => modifiedTemplate.key === key,
        );
        return {
          key,
          ...definition,
          subject: template?.subject ?? subject,
          body: template?.body ?? body,
          defaultSubject: subject,
          defaultBody: body,
          updatedAt: template?.updatedAt ?? null,
        };
      },
    );
  }

  async update(key: MessageTemplateKey, input: unknown): Promise<void> {
    const messageText = parseInput(
      (fields) => readMessageText(key, fields),
      input,
    );
    await this.dataSource.transaction(async (manager) => {
      await manager.upsert(MessageTemplate, { key, ...messageText }, ['key']);
      await this.activityLogService.record(
        {
          type: ActivityType.Settings,
          action: 'Message automatique modifié',
          subject: MESSAGE_TEMPLATE_DEFINITIONS[key].name,
        },
        manager,
      );
    });
  }

  /** Objet et texte prêts à envoyer. */
  async render(
    key: MessageTemplateKey,
    values: MessageValues,
  ): Promise<{ subject: string; text: string }> {
    const template = await this.dataSource
      .getRepository(MessageTemplate)
      .findOneBy({ key });
    const { subject, body } = template ?? MESSAGE_TEMPLATE_DEFINITIONS[key];
    const agency = await this.settingsService.getValue('agency');
    const allValues: Record<string, string | undefined> = {
      ...values,
      agence: agency.name,
      téléphone: agency.phoneNumber,
    };
    const fillIn = (text: string) =>
      text.replace(
        VARIABLE_PATTERN,
        (variable, name: string) => allValues[name] ?? variable,
      );
    return { subject: fillIn(subject), text: fillIn(body) };
  }
}
