import { In, type DataSource } from 'typeorm';
import { Appointment } from '../appointments/appointment.entity.js';
import { Closure } from '../closures/closure.entity.js';
import { listFrenchPublicHolidays } from '../closures/french-public-holidays.js';
import { getParisToday } from '../date-time/paris-time.js';
import { ServiceOffering } from '../service-offerings/service-offering.entity.js';
import { Setting } from '../settings/setting.entity.js';

const CREATED_OFFERING_TITLE = 'Médiation de test';
/** Binta Cissé et l'agente qui la suit. */
const BENEFICIARY_ID = '00000000-0000-4000-8000-000000000013';
const AGENT_ID = '00000000-0000-4000-8000-000000000009';

/**
 * Coordonnées et horaires d'origine ; fermetures de l'an prochain, trop loin pour gêner la prise de rendez-vous :
 * un séminaire avec un rendez-vous à déplacer, et les jours fériés sauf l'Assomption.
 */
export async function insertTestSettings(
  dataSource: DataSource,
): Promise<void> {
  await dataSource
    .getRepository(Setting)
    .delete({ key: In(['agency', 'opening-hours']) });
  const offeringRepository = dataSource.getRepository(ServiceOffering);
  await offeringRepository.delete({ title: CREATED_OFFERING_TITLE });
  const { id: serviceOfferingId } = await offeringRepository.findOneByOrFail({
    durationInMinutes: 60,
  });

  const nextYear = Number(getParisToday().slice(0, 4)) + 1;
  await dataSource.getRepository(Appointment).insert({
    beneficiaryId: BENEFICIARY_ID,
    agentId: AGENT_ID,
    serviceOfferingId,
    day: `${nextYear}-09-15`,
    startTime: '10:00',
    endTime: '11:00',
  });
  const closureRepository = dataSource.getRepository(Closure);
  await closureRepository.deleteAll();
  await closureRepository.insert([
    {
      firstDay: `${nextYear}-09-14`,
      lastDay: `${nextYear}-09-16`,
      reason: "Séminaire d'équipe",
    },
    ...listFrenchPublicHolidays(nextYear)
      .filter(({ name }) => name !== 'Assomption')
      .map(({ date, name }) => ({
        firstDay: date,
        lastDay: date,
        reason: name,
      })),
  ]);
}
