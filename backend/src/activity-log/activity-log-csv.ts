import {
  ActivityType,
  type ActivityLogEntry,
} from './activity-log-entry.entity.js';

const TYPE_LABELS: Record<ActivityType, string> = {
  [ActivityType.SignIn]: 'Connexions',
  [ActivityType.Account]: 'Comptes',
  [ActivityType.Assignment]: 'Affectations',
  [ActivityType.Appointment]: 'Rendez-vous',
  [ActivityType.CaseFile]: 'Dossiers',
  [ActivityType.Document]: 'Documents',
  [ActivityType.Workshop]: 'Ateliers',
  [ActivityType.Email]: 'E-mails',
  [ActivityType.Settings]: 'Paramétrage',
};

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeZone: 'Europe/Paris',
});
const timeFormat = new Intl.DateTimeFormat('fr-FR', {
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

/** L'apostrophe empêche Excel d'exécuter comme une formule un texte saisi par quelqu'un (« =… »). */
const escapeCell = (value: string): string =>
  `"${value.replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;

/** Séparateur « ; » et marque UTF-8 en tête : ouverture correcte dans Excel. */
export const createActivityLogCsv = (entries: ActivityLogEntry[]): string =>
  '\uFEFF' +
  [
    ['Date', 'Heure', 'Personne', 'Type', 'Action', 'Objet'],
    ...entries.map(({ occurredAt, authorName, type, action, subject }) => [
      dateFormat.format(occurredAt),
      timeFormat.format(occurredAt),
      authorName,
      TYPE_LABELS[type],
      action,
      subject ?? '',
    ]),
  ]
    .map((cells) => cells.map(escapeCell).join(';'))
    .join('\r\n');
