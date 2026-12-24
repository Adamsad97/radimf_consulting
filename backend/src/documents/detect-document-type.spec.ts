import { detectDocumentType } from './detect-document-type.js';

const detectFormat = (content: string | Buffer, fileName: string) =>
  detectDocumentType(Buffer.from(content as string, 'latin1'), fileName)
    ?.format;

describe('detectDocumentType', () => {
  it('recognizes each accepted format from its content', () => {
    expect(detectFormat('%PDF-1.7 …', 'passeport.pdf')).toBe('pdf');
    expect(detectFormat('\xff\xd8\xff\xe0', 'photo.jpeg')).toBe('jpg');
    expect(detectFormat('\x89PNG\r\n\x1a\n', 'image.png')).toBe('png');
    expect(detectFormat('\0\0\0\x18ftypheic', 'IMG_1.HEIC')).toBe('heic');
    expect(detectFormat('PK\x03\x04…word/document.xml', 'lettre.docx')).toBe(
      'word',
    );
    expect(detectFormat('\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1', 'lettre.doc')).toBe(
      'word',
    );
  });

  it('refuses a file whose content does not match', () => {
    expect(
      detectFormat('<script>alert(1)</script>', 'passeport.pdf'),
    ).toBeUndefined();
    expect(detectFormat('MZ\x90', 'photo.jpg')).toBeUndefined();
    expect(detectFormat('PK\x03\x04…', 'archive.docx')).toBeUndefined();
    expect(
      detectFormat(
        'PK\x03\x04word/document.xml word/vbaProject.bin',
        'macros.docx',
      ),
    ).toBeUndefined();
    expect(detectFormat('', 'vide.pdf')).toBeUndefined();
  });
});
