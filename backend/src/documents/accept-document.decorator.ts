import { applyDecorators, Header, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAXIMUM_DOCUMENT_SIZE_IN_MEGABYTES } from '../settings/setting-definitions.js';

/** Fichier reçu dans le champ « file » d'un formulaire. */
export type UploadedDocument = {
  originalname: string;
  size: number;
  buffer: Buffer;
};

/** Un seul fichier par envoi. La limite réglée par l'administrateur, plus basse, est vérifiée ensuite. */
export const AcceptDocument = () =>
  UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAXIMUM_DOCUMENT_SIZE_IN_MEGABYTES * 1024 * 1024,
        files: 1,
        fields: 5,
        fieldSize: 20_000,
      },
      defParamCharset: 'utf8',
    }),
  );

/** Document personnel : ni gardé en cache, ni interprété comme une page. */
export const PrivateDocument = () =>
  applyDecorators(
    Header('Cache-Control', 'private, no-store'),
    Header('X-Content-Type-Options', 'nosniff'),
  );
