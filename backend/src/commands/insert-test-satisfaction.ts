import { In, type DataSource } from 'typeorm';
import { hashSecret } from '../authentication/secret-token.js';
import { addDays, getParisToday } from '../date-time/paris-time.js';
import {
  SurveyInvitation,
  SurveyResponse,
  SurveySubject,
} from '../satisfaction/survey.entity.js';
import { Setting } from '../settings/setting.entity.js';
import {
  Testimonial,
  TestimonialSource,
} from '../testimonials/testimonial.entity.js';

/** Nina Faye (prepare-test-database.ts) : deux avis à donner. */
const BENEFICIARY_ID = '00000000-0000-4000-8000-000000000044';

const TEST_INVITATIONS = [
  { token: 'avis-de-nina-rendez-vous', beneficiaryId: BENEFICIARY_ID },
  {
    token: 'avis-de-nina-atelier',
    beneficiaryId: BENEFICIARY_ID,
    subject: SurveySubject.Workshop,
    label: 'Lire ses factures',
  },
  // Liens reçus par e-mail, sans compte : à consulter, puis à remplir par deux tests.
  { token: 'avis-de-test-consultation' },
  { token: 'avis-de-test-reponse' },
  { token: 'avis-de-test-temoignage' },
];

/** `daysAgo`, note, aide obtenue, commentaire. */
const TEST_RESPONSES: [number, number, string, string?][] = [
  [2, 5, 'Oui', "Très claire, j'ai enfin compris le courrier de la CAF."],
  [3, 4, 'Oui'],
  [5, 2, 'En partie', 'Le rendez-vous a commencé avec 20 minutes de retard.'],
  [8, 5, 'Oui', 'Accueil chaleureux.'],
  [12, 1, 'Non', "Je n'ai pas eu de réponse à ma question."],
  [20, 4, 'Oui', 'Rapide et efficace.'],
];

const TEST_TESTIMONIALS = [
  {
    originalText: "Merci beaucoup pour vottre aide, j'ai enfin compris.",
    signature: 'Mariam',
    context: 'Accompagnement administratif',
    daysAgo: 1,
    isVisible: false,
  },
  {
    originalText: 'Atelier tres utile : je suis arrivé avec toutes les pièces.',
    text: 'Atelier très utile : je suis arrivé avec toutes les pièces.',
    signature: 'Ousmane D.',
    context: 'Préparer son rendez-vous à la préfecture',
    daysAgo: 4,
  },
  {
    originalText: "Une équipe à l'écoute, qui prend le temps d'expliquer.",
    signature: '',
    context: 'Orientation',
    daysAgo: 9,
  },
  {
    originalText: "Le dialogue avec l'école de mon fils a repris.",
    signature: 'Claire',
    context: 'Médiation',
    daysAgo: 23,
  },
  {
    originalText: "On m'a aidé à remplir mon dossier de logement.",
    signature: 'Samba',
    context: 'Accompagnement administratif',
    daysAgo: 30,
  },
];

/** Avis à donner, réponses déjà reçues et témoignages ; questionnaire d'origine. */
export async function insertTestSatisfaction(
  dataSource: DataSource,
): Promise<void> {
  for (const entity of [SurveyInvitation, SurveyResponse, Testimonial])
    await dataSource.getRepository(entity).deleteAll();
  await dataSource
    .getRepository(Setting)
    .delete({ key: In(['survey-questions', 'survey-sending']) });
  const today = getParisToday();
  await dataSource.getRepository(SurveyInvitation).insert(
    TEST_INVITATIONS.map(({ token, ...invitation }) => ({
      subject: SurveySubject.Appointment,
      label: 'Orientation initiale',
      day: addDays(today, -2),
      agentName: 'Nadia Brun',
      sentOn: today,
      ...invitation,
      tokenHash: hashSecret(token),
    })),
  );
  await dataSource.getRepository(SurveyResponse).insert(
    TEST_RESPONSES.map(([daysAgo, rating, help, comment]) => ({
      subject:
        daysAgo === 8 ? SurveySubject.Workshop : SurveySubject.Appointment,
      label:
        daysAgo === 8 ? 'Lire ses factures' : 'Accompagnement administratif',
      agentName: 'Inès Martin',
      answeredOn: addDays(today, -daysAgo),
      answers: {
        rating,
        help,
        recommendation: rating > 2,
        ...(comment && { comment }),
      },
    })),
  );
  await dataSource.getRepository(Testimonial).insert(
    TEST_TESTIMONIALS.map(({ daysAgo, ...testimonial }) => ({
      text: testimonial.originalText,
      isVisible: true,
      source: TestimonialSource.Survey,
      ...testimonial,
      receivedOn: addDays(today, -daysAgo),
    })),
  );
}
