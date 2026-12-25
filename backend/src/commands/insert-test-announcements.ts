import type { DataSource } from 'typeorm';
import {
  Announcement,
  AnnouncementAudience,
  AnnouncementLevel,
} from '../announcements/announcement.entity.js';
import { addDays, getParisToday } from '../date-time/paris-time.js';

/** Une annonce en cours par public, une programmée et une terminée. */
export async function insertTestAnnouncements(
  dataSource: DataSource,
): Promise<void> {
  const announcementRepository = dataSource.getRepository(Announcement);
  await announcementRepository.deleteAll();
  const today = getParisToday();
  await announcementRepository.insert(
    [
      {
        text: "L'agence sera fermée jeudi après-midi.",
        level: AnnouncementLevel.Important,
        startsIn: -10,
        endsIn: 20,
      },
      {
        text: 'Nouvel atelier « Mes démarches en ligne » : les inscriptions sont ouvertes.',
        audience: AnnouncementAudience.Beneficiaries,
        startsIn: -5,
        endsIn: 10,
        linkPath: '/ateliers',
        linkLabel: 'Voir les ateliers',
      },
      {
        text: "Réunion d'équipe mardi à 14 h : agendas bloqués de 14 h à 15 h.",
        audience: AnnouncementAudience.Staff,
        startsIn: -3,
        endsIn: 4,
      },
      {
        text: 'Nouveaux horaires : ouverture à 9 h 30.',
        startsIn: 15,
        endsIn: 40,
      },
      {
        text: 'Permanence exceptionnelle samedi.',
        startsIn: -40,
        endsIn: -25,
      },
    ].map(({ startsIn, endsIn, ...announcement }) => ({
      level: AnnouncementLevel.Information,
      audience: AnnouncementAudience.Everyone,
      ...announcement,
      firstDay: addDays(today, startsIn),
      lastDay: addDays(today, endsIn),
    })),
  );
}
