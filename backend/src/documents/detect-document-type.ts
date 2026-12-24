import type { DocumentFormat } from '../settings/setting-definitions.js';

type FileType = { mediaType: string; extension: string };
export type DocumentType = FileType & { format: DocumentFormat };

const HEIC_BRANDS = [
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'mif1',
  'msf1',
];
const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');
const JPG_SIGNATURE = Buffer.from('ffd8ff', 'hex');
const ZIP_SIGNATURE = Buffer.from('504b0304', 'hex');
const DOC_SIGNATURE = Buffer.from('d0cf11e0a1b11ae1', 'hex');

const RECOGNIZERS: (DocumentType & {
  matches: (content: Buffer, fileName: string) => boolean;
})[] = [
  {
    format: 'pdf',
    mediaType: 'application/pdf',
    extension: '.pdf',
    matches: (content) => content.subarray(0, 1024).includes('%PDF-'),
  },
  {
    format: 'jpg',
    mediaType: 'image/jpeg',
    extension: '.jpg',
    matches: (content) => startsWith(content, JPG_SIGNATURE),
  },
  {
    format: 'png',
    mediaType: 'image/png',
    extension: '.png',
    matches: (content) => startsWith(content, PNG_SIGNATURE),
  },
  {
    format: 'heic',
    mediaType: 'image/heic',
    extension: '.heic',
    matches: (content) =>
      content.toString('latin1', 4, 8) === 'ftyp' &&
      HEIC_BRANDS.includes(content.toString('latin1', 8, 12)),
  },
  {
    format: 'word',
    mediaType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extension: '.docx',
    // Un .docm (avec macros) contient aussi word/ : seul .docx est accepté.
    matches: (content, fileName) =>
      startsWith(content, ZIP_SIGNATURE) &&
      fileName.toLowerCase().endsWith('.docx') &&
      content.includes('word/document.xml') &&
      !content.includes('vbaProject.bin'),
  },
  {
    format: 'word',
    mediaType: 'application/msword',
    extension: '.doc',
    matches: (content, fileName) =>
      startsWith(content, DOC_SIGNATURE) &&
      fileName.toLowerCase().endsWith('.doc'),
  },
];

const startsWith = (content: Buffer, signature: Buffer): boolean =>
  content.subarray(0, signature.length).equals(signature);

/** Reconnaît un document à son contenu : ni son nom ni le type annoncé par le navigateur ne suffisent. */
export function detectDocumentType(
  content: Buffer,
  fileName: string,
): DocumentType | null {
  const recognizer = RECOGNIZERS.find(({ matches }) =>
    matches(content, fileName),
  );
  if (!recognizer) return null;
  const { format, mediaType, extension } = recognizer;
  return { format, mediaType, extension };
}

/** Photo affichable par tous les navigateurs : JPG, PNG ou WebP. */
export function detectPhotoType(content: Buffer): FileType | null {
  if (
    content.toString('latin1', 0, 4) === 'RIFF' &&
    content.toString('latin1', 8, 12) === 'WEBP'
  )
    return { mediaType: 'image/webp', extension: '.webp' };
  const photoType = detectDocumentType(content, '');
  return photoType && ['jpg', 'png'].includes(photoType.format)
    ? photoType
    : null;
}
