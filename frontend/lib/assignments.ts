import type { SlotChoice } from "@/lib/appointments";
import type { PersonName } from "@/lib/person";

/** Bénéficiaires sans agent, dans l'adresse de la page (l'API les nomme UNASSIGNED). */
export const UNASSIGNED_GROUP = "non-affectes";

/** Page des bénéficiaires d'un agent ; `beneficiaryId` : personne cochée à l'ouverture. */
export const getAssignmentPath = (agentId: string | undefined, beneficiaryId: string) =>
  `/espace-admin/affectations/${agentId ?? UNASSIGNED_GROUP}?selection=${beneficiaryId}`;

/** `agentId` est nul pour les bénéficiaires non affectés. */
export type BeneficiaryCount = { agentId: string | null; beneficiaryCount: number };
export type AssignedBeneficiary = PersonName & { id: string; latestCaseFileReference: string | null };

/** Sans créneau, le rendez-vous garde le sien. */
export type Reassignment = {
  beneficiaryIds: string[];
  agentId: string;
  transfers: ({ appointmentId: string } & Partial<SlotChoice>)[];
  newAppointments: ({ beneficiaryId: string; serviceOfferingId: string } & SlotChoice)[];
};

/** Rendez-vous fixé pendant une réaffectation, à communiquer au bénéficiaire. */
export type ScheduledAppointment = SlotChoice & { id: string; beneficiaryName: string };
export type ReassignmentOutcome = {
  id: string;
  agentName: string;
  beneficiaryCount: number;
  transferredCount: number;
  movedCount: number;
  newCount: number;
  appointments: ScheduledAppointment[];
};

/**
 * Résultat de la dernière réaffectation, affiché au retour sur la page d'ensemble. Il est gardé en mémoire
 * (navigation sans rechargement) : aucun nom dans l'adresse, qui ne contient que son identifiant.
 */
let latestOutcome: ReassignmentOutcome | null = null;

export const rememberOutcome = (outcome: ReassignmentOutcome) => { latestOutcome = outcome; };
export const findOutcome = (id: string | null) => (latestOutcome?.id === id ? latestOutcome : null);
