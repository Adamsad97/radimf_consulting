import type { CaseFileStep } from './case-file-contents.entity.js';
import {
  DocumentStatus,
  type CaseFileDocument,
  type RequestedDocument,
} from './case-file-document.entity.js';

export const findCurrentStep = (
  steps: CaseFileStep[],
): CaseFileStep | undefined => steps.find(({ completedAt }) => !completedAt);

export const describeSteps = (steps: CaseFileStep[]) =>
  steps.map((step) => ({
    id: step.id,
    title: step.title,
    completedAt: step.completedAt,
    isCurrent: step === findCurrentStep(steps),
  }));

export const describeDocument = ({
  id,
  name,
  mediaType,
  sizeInBytes,
  channel,
  receivedAt,
  storageKey,
}: CaseFileDocument) => ({
  id,
  name,
  mediaType,
  sizeInBytes,
  channel,
  receivedAt,
  isFileAvailable: storageKey !== null,
});

/** Une pièce refusée est de nouveau attendue : son motif reste affiché jusqu'au prochain envoi. `documents` : du plus récent au plus ancien. */
export function describeRequest(
  { id, stepId, name, requestedAt, reminderDay }: RequestedDocument,
  documents: CaseFileDocument[],
) {
  const [latestDocument] = documents.filter(
    ({ requestedDocumentId }) => requestedDocumentId === id,
  );
  const isAwaited =
    !latestDocument || latestDocument.status === DocumentStatus.Refused;
  return {
    id,
    stepId,
    name,
    requestedAt,
    reminderDay,
    status: isAwaited ? ('awaited' as const) : latestDocument.status,
    refusalReason: latestDocument?.refusalReason ?? null,
    document: latestDocument ? describeDocument(latestDocument) : null,
  };
}
