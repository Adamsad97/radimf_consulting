import {
  FileMailTransport,
  SmtpTransport,
  type MailModuleOptions,
} from '@nestjs/mail';
import type { Environment } from '../config/environment.js';

export const createMailOptions = ({
  MAIL_FROM,
  SMTP,
}: Environment): MailModuleOptions => ({
  from: MAIL_FROM,
  transport: SMTP
    ? new SmtpTransport({
        host: SMTP.host,
        port: SMTP.port,
        secure: SMTP.port === 465,
        auth: { user: SMTP.user, pass: SMTP.password },
      })
    : new FileMailTransport({ directory: 'var/mail' }),
});
