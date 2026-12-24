import {
  MailRecipientsRejectedError,
  MailSmtpError,
  MailTimeoutError,
} from '@nestjs/mail';
import { findFailureReason } from './find-failure-reason.js';

const createError = (
  code: number,
  enhancedCode?: string,
  command = 'RCPT TO',
) => new MailSmtpError(command, { code, enhancedCode, text: 'refused' });

describe('findFailureReason', () => {
  it.each([
    [createError(550, '5.1.1'), 'unknown_address'],
    [createError(550), 'unknown_address'],
    [createError(452, '4.2.2'), 'full_mailbox'],
    [createError(552, '5.2.2'), 'full_mailbox'],
    [createError(550, '5.7.1'), 'refused'],
    [createError(421, '4.3.0'), 'server_unavailable'],
    [createError(535, '5.7.8', 'AUTH'), 'server_unavailable'],
    [new MailTimeoutError('connect', 1000), 'server_unavailable'],
    [
      new MailRecipientsRejectedError([
        {
          address: 'a@example.org',
          code: 550,
          enhancedCode: '5.1.1',
          response: 'unknown',
        },
      ]),
      'unknown_address',
    ],
  ])('explains %s as %s', (error, reason) => {
    expect(findFailureReason(error)).toBe(reason);
  });
});
