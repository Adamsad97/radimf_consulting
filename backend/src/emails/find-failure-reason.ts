import { MailMessageError, MailSmtpError } from '@nestjs/mail';
import { EmailFailureReason } from './sent-email.entity.js';

/** Traduit la réponse du serveur d'envoi (codes SMTP, RFC 3463) en un motif compréhensible. */
export function findFailureReason(error: unknown): EmailFailureReason {
  if (error instanceof MailMessageError)
    return EmailFailureReason.UnknownAddress;
  if (!(error instanceof MailSmtpError) || error.command === 'AUTH')
    return EmailFailureReason.ServerUnavailable;
  const { code, enhancedCode = '' } = error;
  if (/^[45]\.2\.2$/.test(enhancedCode) || code === 552)
    return EmailFailureReason.FullMailbox;
  if (
    /^5\.1\.[1-3]$/.test(enhancedCode) ||
    (!enhancedCode && [550, 551, 553].includes(code))
  )
    return EmailFailureReason.UnknownAddress;
  return code >= 500
    ? EmailFailureReason.Refused
    : EmailFailureReason.ServerUnavailable;
}
