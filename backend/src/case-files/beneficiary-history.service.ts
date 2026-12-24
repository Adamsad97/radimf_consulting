import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, Not, type DataSource } from 'typeorm';
import {
  Appointment,
  AppointmentStatus,
} from '../appointments/appointment.entity.js';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import { toParisDateTime } from '../date-time/paris-time.js';
import { getFullName } from '../user-accounts/user-account.entity.js';
import { CaseFileAccessService } from './case-file-access.service.js';
import { CaseFileTransfer } from './case-file-contents.entity.js';
import {
  CaseFileDocument,
  DocumentChannel,
} from './case-file-document.entity.js';
import { CaseFile } from './case-file.entity.js';

/** `occurredAt` : heure de l'agence, « 2027-01-05 09:30 ». `agentName` est nul pour un document reçu. */
type HistoryEvent = {
  occurredAt: string;
  label: string;
  agentName: string | null;
};

/** Historique des accompagnements d'une personne, reconstitué à partir de ses rendez-vous et de ses dossiers. */
@Injectable()
export class BeneficiaryHistoryService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly accessService: CaseFileAccessService,
    private readonly beneficiariesService: BeneficiariesService,
  ) {}

  /** Du plus récent au plus ancien. Les pièces d'un dossier que l'agent ne peut pas ouvrir n'y figurent pas. */
  async find(beneficiaryId: string): Promise<HistoryEvent[]> {
    await this.beneficiariesService.findAccessible(beneficiaryId);
    const { manager } = this.dataSource;
    const appointments = await manager.find(Appointment, {
      where: {
        beneficiaryId,
        status: In([AppointmentStatus.Completed, AppointmentStatus.Absent]),
      },
      relations: { agent: true, serviceOffering: true },
    });
    const caseFiles = await manager.find(CaseFile, {
      where: { beneficiaryId },
      relations: { agent: true },
    });
    const transfers = await manager.find(CaseFileTransfer, {
      where: { caseFile: { beneficiaryId } },
      relations: { caseFile: true, previousAgent: true, newAgent: true },
      order: { transferredAt: 'ASC' },
    });
    const visibleCaseFiles = await this.accessService
      .createVisibleQuery()
      .andWhere('caseFile.beneficiaryId = :beneficiaryId', { beneficiaryId })
      .getMany();
    const documents = await manager.find(CaseFileDocument, {
      where: {
        caseFileId: In(visibleCaseFiles.map(({ id }) => id)),
        channel: Not(DocumentChannel.ProvidedByAgency),
      },
      relations: { requestedDocument: true },
    });
    const events: HistoryEvent[] = [
      ...appointments.map(
        ({ day, startTime, status, serviceOffering, agent }) => ({
          occurredAt: `${day} ${startTime}`,
          label: `${status === AppointmentStatus.Completed ? 'Rendez-vous effectué' : 'Absence au rendez-vous'} · ${serviceOffering.title}`,
          agentName: getFullName(agent),
        }),
      ),
      ...caseFiles.flatMap(
        ({ id, reference, title, openedAt, closedAt, agent }) => {
          const firstTransfer = transfers.find(
            ({ caseFileId }) => caseFileId === id,
          );
          return [
            {
              occurredAt: toParisDateTime(openedAt),
              label: `Ouverture du dossier ${reference} · ${title}`,
              agentName: getFullName(firstTransfer?.previousAgent ?? agent),
            },
            ...(closedAt
              ? [
                  {
                    occurredAt: toParisDateTime(closedAt),
                    label: `Clôture du dossier ${reference}`,
                    agentName: getFullName(agent),
                  },
                ]
              : []),
          ];
        },
      ),
      ...transfers.map(
        ({ transferredAt, caseFile, previousAgent, newAgent }) => ({
          occurredAt: toParisDateTime(transferredAt),
          label: `Dossier ${caseFile.reference} transféré à ${getFullName(newAgent)}`,
          agentName: getFullName(previousAgent),
        }),
      ),
      ...documents.map(({ receivedAt, requestedDocument, name }) => ({
        occurredAt: toParisDateTime(receivedAt),
        label: `Document reçu : ${requestedDocument?.name ?? name}`,
        agentName: null,
      })),
    ];
    return events.sort((first, second) =>
      second.occurredAt.localeCompare(first.occurredAt),
    );
  }
}
