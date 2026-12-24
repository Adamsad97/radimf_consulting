import { validateEnvironment } from './environment.js';

const validVariables = {
  DATABASE_HOST: 'localhost',
  DATABASE_NAME: 'radimf',
  DATABASE_USER: 'postgres',
  DATABASE_PASSWORD: 'secret',
  MAIL_FROM: 'RADIMF <contact@example.org>',
};

describe('validateEnvironment', () => {
  it('uses the default ports when they are not set', () => {
    expect(validateEnvironment(validVariables)).toMatchObject({
      PORT: 3001,
      DATABASE_PORT: 5432,
    });
  });

  it('refuses a missing password', () => {
    expect(() =>
      validateEnvironment({ ...validVariables, DATABASE_PASSWORD: '' }),
    ).toThrow('DATABASE_PASSWORD is required');
  });

  it('refuses an invalid port', () => {
    expect(() =>
      validateEnvironment({ ...validVariables, DATABASE_PORT: 'abc' }),
    ).toThrow('DATABASE_PORT must be a port number');
  });

  it('requires the SMTP settings only when emails are really sent', () => {
    expect(validateEnvironment(validVariables).SMTP).toBeUndefined();
    expect(() =>
      validateEnvironment({ ...validVariables, MAIL_TRANSPORT: 'smtp' }),
    ).toThrow('SMTP_HOST is required');
  });

  it('refuses to write emails to files in production', () => {
    expect(() =>
      validateEnvironment({
        ...validVariables,
        NODE_ENV: 'production',
        FRONTEND_URL: 'https://example.org',
        DOCUMENTS_DIRECTORY: '/srv/documents',
      }),
    ).toThrow('MAIL_TRANSPORT must be "smtp"');
  });

  it('requires a web address for the links sent by email', () => {
    expect(() =>
      validateEnvironment({ ...validVariables, FRONTEND_URL: 'radimf' }),
    ).toThrow('FRONTEND_URL must be a web address');
  });
});
