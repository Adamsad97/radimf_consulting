import { createActivityLogCsv } from './activity-log-csv.js';
import {
  ActivityType,
  type ActivityLogEntry,
} from './activity-log-entry.entity.js';

describe('createActivityLogCsv', () => {
  it('writes French dates, escapes quotes and disarms formulas', () => {
    const entry = {
      occurredAt: new Date('2026-12-24T07:05:00Z'),
      authorName: 'Aïcha D.',
      type: ActivityType.Account,
      action: 'Motif "congé"',
      subject: '=1+1',
    };
    expect(
      createActivityLogCsv([entry as ActivityLogEntry]).split('\r\n')[1],
    ).toBe(
      `"24/12/2026";"08:05";"Aïcha D.";"Comptes";"Motif ""congé""";"'=1+1"`,
    );
  });
});
