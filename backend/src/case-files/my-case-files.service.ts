import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, Not, type DataSource } from 'typeorm';
import type { UserAccount } from '../user-accounts/user-account.entity.js';
import {
  CaseFileEntry,
  CaseFileEntryKind,
  CaseFileStep,
  CaseFileTransfer,
} from './case-file-contents.entity.js';
import {
  CaseFileDocument,
  DocumentChannel,
  RequestedDocument,
} from './case-file-document.entity.js';
import { CaseFile } from './case-file.entity.js';
import {
  describeRequest,
  describeSteps,
} from './describe-case-file-contents.js';

/** « Aïcha D. » : le bénéficiaire ne voit pas le nom complet. */
const getShortName = ({ firstName, lastName }: UserAccount): string =>
  `${firstName} ${lastName.charAt(0)}.`;

/** Dossiers du bénéficiaire connecté. Observations internes, avis, partage et notes de transmission n'y figurent jamais. */
@Injectable()
export class MyCaseFilesService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findAll(beneficiaryId: string) {
    return this.toResponses(
      await this.dataSource.getRepository(CaseFile).find({
        where: { beneficiaryId },
        relations: { agent: true },
        order: { openedAt: 'DESC' },
      }),
    );
  }

  async findOne(beneficiaryId: string, id: string) {
    const [caseFile] = await this.toResponses(
      await this.dataSource
        .getRepository(CaseFile)
        .find({ where: { id, beneficiaryId }, relations: { agent: true } }),
    );
    if (!caseFile) throw new NotFoundException();
    return caseFile;
  }

  /** Documents remis par l'agence, et trace de ceux que la personne a transmis (sans pouvoir les rouvrir). */
  async findDocuments(beneficiaryId: string) {
    const documents = await this.dataSource
      .getRepository(CaseFileDocument)
      .find({
        where: { caseFile: { beneficiaryId } },
        relations: { caseFile: true, requestedDocument: true },
        order: { receivedAt: 'DESC' },
      });
    const isProvided = ({ channel }: CaseFileDocument) =>
      channel === DocumentChannel.ProvidedByAgency;
    return {
      providedDocuments: documents
        .filter(isProvided)
        .map(({ id, name, mediaType, sizeInBytes, receivedAt, caseFile }) => ({
          id,
          name,
          mediaType,
          sizeInBytes,
          providedAt: receivedAt,
          caseFileReference: caseFile.reference,
        })),
      sentDocuments: documents
        .filter((document) => !isProvided(document))
        .map(
          ({ id, name, requestedDocument, status, receivedAt, caseFile }) => ({
            id,
            name,
            requestedDocumentName: requestedDocument?.name ?? null,
            status,
            sentAt: receivedAt,
            caseFileReference: caseFile.reference,
          }),
        ),
    };
  }

  private async toResponses(caseFiles: CaseFile[]) {
    const { manager } = this.dataSource;
    const caseFileId = In(caseFiles.map(({ id }) => id));
    const steps = await manager.find(CaseFileStep, {
      where: { caseFileId },
      order: { position: 'ASC' },
    });
    const requests = await manager.find(RequestedDocument, {
      where: { caseFileId },
      order: { requestedAt: 'ASC', id: 'ASC' },
    });
    const documents = await manager.find(CaseFileDocument, {
      where: { caseFileId, channel: Not(DocumentChannel.ProvidedByAgency) },
      order: { receivedAt: 'DESC' },
    });
    const reports = await manager.find(CaseFileEntry, {
      where: { caseFileId, kind: CaseFileEntryKind.Report },
      order: { createdAt: 'DESC' },
    });
    const transfers = await manager.find(CaseFileTransfer, {
      where: { caseFileId, isBeneficiaryInformed: true },
      relations: { previousAgent: true },
      order: { transferredAt: 'DESC' },
    });
    return caseFiles.map(
      ({ id, reference, title, agent, openedAt, closedAt }) => {
        const belongsToCaseFile = (content: { caseFileId: string }) =>
          content.caseFileId === id;
        const agentChange = transfers.find(belongsToCaseFile);
        return {
          id,
          reference,
          title,
          agentName: getShortName(agent),
          agentChange: agentChange
            ? {
                previousAgentName: getShortName(agentChange.previousAgent),
                changedAt: agentChange.transferredAt,
              }
            : null,
          openedAt,
          closedAt,
          steps: describeSteps(steps.filter(belongsToCaseFile)),
          requestedDocuments: requests
            .filter(belongsToCaseFile)
            .map((request) => {
              const {
                id: requestId,
                name,
                status,
                refusalReason,
              } = describeRequest(request, documents);
              return { id: requestId, name, status, refusalReason };
            }),
          additionalDocuments: documents
            .filter(
              (document) =>
                belongsToCaseFile(document) && !document.requestedDocumentId,
            )
            .map(({ id: documentId, name, receivedAt }) => ({
              id: documentId,
              name,
              sentAt: receivedAt,
            })),
          reports: reports
            .filter(belongsToCaseFile)
            .map(({ id: reportId, title: reportTitle, text, createdAt }) => ({
              id: reportId,
              title: reportTitle,
              text,
              createdAt,
            })),
        };
      },
    );
  }
}
