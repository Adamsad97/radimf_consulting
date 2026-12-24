import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  StreamableFile,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../config/environment.js';
import { SettingsService } from '../settings/settings.service.js';
import { detectDocumentType, detectPhotoType } from './detect-document-type.js';
import type { UploadedDocument } from './accept-document.decorator.js';

export type StoredDocument = {
  name: string;
  mediaType: string;
  sizeInBytes: number;
  storageKey: string;
};

const MAXIMUM_NAME_LENGTH = 200;
/** Affichés dans le navigateur ; les autres formats sont téléchargés. */
const PREVIEWABLE_MEDIA_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];
const MAXIMUM_PHOTO_SIZE_IN_MEGABYTES = 5;

/** « ../dossier/passeport.pdf » → « passeport.pdf » ; l'extension vient du contenu, pas du nom reçu. */
function cleanName(fileName: string, extension: string): string {
  const baseName = fileName
    .replace(/^.*[\\/]/, '')
    .replace(/\p{C}/gu, '')
    .replace(/\.[a-z]{1,5}$/i, '')
    .trim();
  return `${baseName.slice(0, MAXIMUM_NAME_LENGTH - extension.length) || 'document'}${extension}`;
}

function requireMaximumSize(
  { size }: UploadedDocument,
  maximumSizeInMegabytes: number,
): void {
  if (size > maximumSizeInMegabytes * 1024 * 1024)
    throw new PayloadTooLargeException(
      `The file must not exceed ${maximumSizeInMegabytes} MB`,
    );
}

/** Fichiers gardés hors du site, sous un nom au hasard : on ne les atteint que par une route qui vérifie les droits. */
@Injectable()
export class DocumentStorageService {
  private readonly logger = new Logger(DocumentStorageService.name);
  private readonly directory: string;

  constructor(
    configService: ConfigService<Environment, true>,
    private readonly settingsService: SettingsService,
  ) {
    this.directory = resolve(
      configService.get('DOCUMENTS_DIRECTORY', { infer: true }),
    );
  }

  /** Vérifie la taille et le format réglés par l'administrateur, puis enregistre. */
  async store(file: UploadedDocument | undefined): Promise<StoredDocument> {
    if (!file) throw new BadRequestException('A file is required');
    const { maximumSizeInMegabytes, formats } =
      await this.settingsService.getValue('accepted-documents');
    requireMaximumSize(file, maximumSizeInMegabytes);
    const documentType = detectDocumentType(file.buffer, file.originalname);
    if (!documentType || !formats.includes(documentType.format))
      throw new UnsupportedMediaTypeException(
        `Accepted formats: ${formats.join(', ')}`,
      );
    return this.save(file, documentType);
  }

  /** Photo destinée au site public : ses règles ne dépendent pas des réglages des documents. */
  async storePhoto(
    file: UploadedDocument | undefined,
  ): Promise<StoredDocument> {
    if (!file) throw new BadRequestException('A file is required');
    requireMaximumSize(file, MAXIMUM_PHOTO_SIZE_IN_MEGABYTES);
    const photoType = detectPhotoType(file.buffer);
    if (!photoType)
      throw new UnsupportedMediaTypeException(
        'Accepted formats: jpg, png, webp',
      );
    return this.save(file, photoType);
  }

  private async save(
    file: UploadedDocument,
    { mediaType, extension }: { mediaType: string; extension: string },
  ): Promise<StoredDocument> {
    const storageKey = randomUUID();
    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, storageKey), file.buffer, {
      flag: 'wx',
      mode: 0o600,
    });
    return {
      name: cleanName(file.originalname, extension),
      mediaType,
      sizeInBytes: file.size,
      storageKey,
    };
  }

  /** À appeler une fois la base à jour. Un fichier qui résiste est signalé, sans annuler l'action. */
  async delete(storageKeys: string[]): Promise<void> {
    for (const storageKey of storageKeys)
      try {
        await rm(join(this.directory, storageKey), { force: true });
      } catch (error) {
        this.logger.error(`File ${storageKey} not deleted`, error);
      }
  }

  async open({
    name,
    mediaType,
    storageKey,
  }: Omit<StoredDocument, 'sizeInBytes' | 'storageKey'> & {
    storageKey: string | null;
  }): Promise<StreamableFile> {
    if (!storageKey) throw new NotFoundException('This file is no longer kept');
    const path = join(this.directory, storageKey);
    const { size } = await stat(path);
    const disposition = PREVIEWABLE_MEDIA_TYPES.includes(mediaType)
      ? 'inline'
      : 'attachment';
    return new StreamableFile(createReadStream(path), {
      type: mediaType,
      length: size,
      disposition: `${disposition}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16)}`)}`,
    });
  }
}
