import type { DataSource } from 'typeorm';
import { addDays, getParisToday } from '../date-time/paris-time.js';
import {
  WorkshopAttendance,
  WorkshopRegistration,
  WorkshopSession,
} from '../workshops/workshop.entity.js';

/** Tests des ateliers : animés par Inès Martin ou par Nadia Brun (prepare-test-database.ts). */
const FACILITATOR_ID = '00000000-0000-4000-8000-000000000040';
const OTHER_FACILITATOR_ID = '00000000-0000-4000-8000-000000000009';

/** `daysFromToday` : négatif pour un atelier passé. Au-delà de `capacity`, les participants attendent. */
const TEST_SESSIONS = [
  {
    title: 'Mes démarches en ligne',
    description: 'Créer ses comptes, retrouver ses identifiants.',
    daysFromToday: 7,
    capacity: 2,
    facilitatorId: FACILITATOR_ID,
    participantNames: [
      'Ibrahim Sarr',
      'Fatoumata Bah',
      'Bakary Sy',
      'Inaya Ly',
    ],
  },
  {
    title: 'Comprendre ses courriers administratifs',
    description: 'Lire un courrier, repérer les délais, préparer sa réponse.',
    daysFromToday: 14,
    capacity: 10,
    facilitatorId: OTHER_FACILITATOR_ID,
    participantNames: ['Mariam Diarra', 'Youssouf Fall', 'Sofia Niang'],
  },
  {
    title: 'Créer sa messagerie',
    description: 'Ouvrir une adresse e-mail et envoyer un message.',
    daysFromToday: 21,
    capacity: 1,
    facilitatorId: OTHER_FACILITATOR_ID,
    participantNames: ['Karim Ndao'],
  },
  {
    title: 'Protéger ses informations personnelles',
    description: 'Reconnaître une arnaque, choisir un mot de passe.',
    daysFromToday: 42,
    capacity: 12,
    facilitatorId: FACILITATOR_ID,
    participantNames: [],
  },
  {
    title: 'Préparer son rendez-vous à la préfecture',
    description: 'Les pièces à réunir, les questions à poser.',
    daysFromToday: -14,
    capacity: 6,
    facilitatorId: FACILITATOR_ID,
    participantNames: ['Ousmane Tall', 'Nadia Seck', 'Ali Bâ'],
  },
  {
    title: 'Budget et aides au logement',
    description: 'Faire le point sur ses aides.',
    daysFromToday: 3,
    capacity: 8,
    facilitatorId: OTHER_FACILITATOR_ID,
    participantNames: [],
    cancelledAt: new Date(),
  },
  // Questionnaire à envoyer à la main : trop ancien pour l'envoi automatique.
  {
    title: 'Lire ses factures',
    description: 'Comprendre chaque ligne.',
    daysFromToday: -30,
    capacity: 8,
    facilitatorId: OTHER_FACILITATOR_ID,
    participantNames: ['Aïda Camara', 'Lamine Sow'],
    attendance: WorkshopAttendance.Present,
  },
];

export async function insertTestWorkshops(
  dataSource: DataSource,
): Promise<void> {
  const sessionRepository = dataSource.getRepository(WorkshopSession);
  for (const {
    daysFromToday,
    participantNames,
    attendance,
    ...details
  } of TEST_SESSIONS) {
    const { id: sessionId } = await sessionRepository.save({
      ...details,
      day: addDays(getParisToday(), daysFromToday),
      startTime: '14:00',
      endTime: '16:00',
      location: 'Agence RADIMF, Poitiers',
    });
    await dataSource.getRepository(WorkshopRegistration).insert(
      participantNames.map((name, index) => {
        const [firstName, lastName] = name.split(' ');
        return {
          sessionId,
          firstName,
          lastName,
          email: `atelier-${index}@exemple.fr`,
          phoneNumber: `060000009${index}`,
          specialNeeds: index === 1 ? 'Accès en fauteuil roulant' : '',
          isAddedByAgency: index === 2,
          isReminderPending: daysFromToday > 0,
          attendance,
          isSurveyPending: attendance === WorkshopAttendance.Present,
        };
      }),
    );
  }
}
