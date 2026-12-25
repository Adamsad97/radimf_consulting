"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { reassignBeneficiaries } from "@/app/actions/assignments";
import NewAppointmentRow, { type NewAppointment } from "@/components/assignments/NewAppointmentRow";
import ScheduledAppointments from "@/components/assignments/ScheduledAppointments";
import TransferRow, { type Transfer } from "@/components/assignments/TransferRow";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { getDurationInMinutes, isSameSlot, type OccupiedPeriod, type TransferableAppointment } from "@/lib/appointments";
import { rememberOutcome, type AssignedBeneficiary, type ScheduledAppointment } from "@/lib/assignments";
import { getFullName, type PersonName } from "@/lib/person";
import { nombre } from "@/lib/texte";
import type { ServiceOffering } from "@/lib/service-offerings";

/** Au-delà, les bénéficiaires sans rendez-vous sont résumés en une ligne (réaffectation groupée). */
const MAXIMUM_UNSCHEDULED_ROWS = 5;

type Props = {
  /** Rendez-vous à venir des personnes à confier ; null : fenêtre fermée. */
  appointments: TransferableAppointment[] | null;
  beneficiaries: AssignedBeneficiary[];
  previousAgentName: string;
  newAgent: PersonName & { id: string };
  /** Faux : les rendez-vous à venir restent avec l'agent actuel. */
  mustTransfer: boolean;
  serviceOfferings: ServiceOffering[];
  onReassigned: () => void;
  onClose: () => void;
};

/**
 * Confirmation d'une réaffectation : les créneaux libres du nouvel agent restent visibles, pour convenir d'un créneau
 * avec le bénéficiaire (au téléphone par exemple), et un récapitulatif à lui communiquer s'affiche avant de valider.
 */
export default function ReassignmentDialog({ appointments, onClose, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={appointments !== null} onFermer={onClose} titreId={titleId} className="modal modal-large">
      {appointments && <ReassignmentForm appointments={appointments} titleId={titleId} onClose={onClose} {...props} />}
    </Fenetre>
  );
}

function ReassignmentForm({
  appointments, beneficiaries, previousAgentName, newAgent, mustTransfer, serviceOfferings, titleId, onReassigned, onClose,
}: Props & { appointments: TransferableAppointment[]; titleId: string }) {
  const router = useRouter();
  // Même créneau présélectionné s'il est libre ; sinon, à choisir dans l'agenda du nouvel agent.
  const [transfers, setTransfers] = useState<Transfer[]>(() =>
    mustTransfer ? appointments.map((appointment) => ({ appointment, chosenSlot: appointment.isSlotFree ? appointment : null })) : []);
  const [newAppointments, setNewAppointments] = useState<NewAppointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const newAgentName = getFullName(newAgent);
  const beneficiaryCount = beneficiaries.length;
  const unscheduledBeneficiaries = beneficiaries.filter(({ id }) => !appointments.some(({ beneficiary }) => beneficiary.id === id));
  const missingSlotCount = [...transfers, ...newAppointments].filter(({ chosenSlot }) => !chosenSlot).length;

  /** Créneaux retenus dans cette fenêtre ; `id` : rendez-vous transféré, ou bénéficiaire d'un nouveau rendez-vous. */
  const chosenAppointments: (ScheduledAppointment & OccupiedPeriod)[] = [
    ...transfers.flatMap(({ appointment, chosenSlot }) => chosenSlot
      ? [{ id: appointment.id, beneficiaryName: getFullName(appointment.beneficiary), day: chosenSlot.day, startTime: chosenSlot.startTime, durationInMinutes: getDurationInMinutes(appointment) }]
      : []),
    ...newAppointments.flatMap(({ beneficiary, serviceOffering, chosenSlot }) => chosenSlot
      ? [{ id: beneficiary.id, beneficiaryName: getFullName(beneficiary), ...chosenSlot, durationInMinutes: serviceOffering.durationInMinutes }]
      : []),
  ];
  const getReservedPeriods = (ownId: string) => chosenAppointments.filter(({ id }) => id !== ownId);

  function changeNewAppointment(beneficiaryId: string, newAppointment: NewAppointment | null) {
    const otherAppointments = newAppointments.filter(({ beneficiary }) => beneficiary.id !== beneficiaryId);
    setNewAppointments(newAppointment ? [...otherAppointments, newAppointment] : otherAppointments);
  }

  async function reassign() {
    setIsSaving(true);
    const isMoved = ({ appointment, chosenSlot }: Transfer) => chosenSlot !== null && !isSameSlot(appointment, chosenSlot);
    const result = await reassignBeneficiaries({
      beneficiaryIds: beneficiaries.map(({ id }) => id),
      agentId: newAgent.id,
      transfers: transfers.map((transfer) => ({
        appointmentId: transfer.appointment.id,
        ...(isMoved(transfer) && transfer.chosenSlot),
      })),
      newAppointments: newAppointments.flatMap(({ beneficiary, serviceOffering, chosenSlot }) =>
        chosenSlot ? [{ beneficiaryId: beneficiary.id, serviceOfferingId: serviceOffering.id, ...chosenSlot }] : []),
    });
    setIsSaving(false);
    if (result.error !== null) return setError(result.error);
    const outcomeId = crypto.randomUUID();
    rememberOutcome({
      id: outcomeId, agentName: newAgentName, beneficiaryCount, transferredCount: transfers.length, movedCount: transfers.filter(isMoved).length,
      newCount: newAppointments.length, appointments: chosenAppointments,
    });
    onReassigned();
    onClose();
    router.push(`/espace-admin/affectations?reaffectation=${outcomeId}`);
  }

  return (
    <>
      <h2 id={titleId}>Confirmer la réaffectation</h2>
      <p>
        <strong>{beneficiaryCount}</strong> bénéficiaire{beneficiaryCount > 1 ? "s" : ""} de « {previousAgentName} »{" "}
        {beneficiaryCount > 1 ? "seront confiés" : "sera confié"} à <strong>{newAgentName}.</strong>
      </p>

      <h3>Rendez-vous avec {newAgentName}</h3>
      {!mustTransfer && appointments.length > 0 && (
        <p className="hint">{nombre(appointments.length, "rendez-vous à venir reste", "rendez-vous à venir restent")} avec {previousAgentName}.</p>
      )}
      <ul className="demandes">
        {transfers.map((transfer) => (
          <TransferRow key={transfer.appointment.id} transfer={transfer} newAgentId={newAgent.id} newAgentName={newAgentName}
            isInitiallyOpen={beneficiaryCount === 1 || !transfer.appointment.isSlotFree} reservedPeriods={getReservedPeriods(transfer.appointment.id)}
            onChoose={(chosenSlot) => setTransfers(transfers.map((otherTransfer) => (otherTransfer === transfer ? { ...transfer, chosenSlot } : otherTransfer)))} />
        ))}
        {unscheduledBeneficiaries.length <= MAXIMUM_UNSCHEDULED_ROWS && unscheduledBeneficiaries.map((beneficiary) => (
          <NewAppointmentRow key={beneficiary.id} beneficiary={beneficiary} newAgentId={newAgent.id} newAgentName={newAgentName} serviceOfferings={serviceOfferings}
            newAppointment={newAppointments.find((newAppointment) => newAppointment.beneficiary.id === beneficiary.id) ?? null}
            reservedPeriods={getReservedPeriods(beneficiary.id)} onChange={(newAppointment) => changeNewAppointment(beneficiary.id, newAppointment)} />
        ))}
      </ul>
      {unscheduledBeneficiaries.length > MAXIMUM_UNSCHEDULED_ROWS && (
        <p className="hint">
          {unscheduledBeneficiaries.length} bénéficiaires n&apos;ont pas de rendez-vous à transférer : {newAgentName} pourra en
          programmer depuis son agenda.
        </p>
      )}

      <ScheduledAppointments title={`À communiquer ${chosenAppointments.length > 1 ? "aux bénéficiaires" : "au bénéficiaire"}`}
        appointments={chosenAppointments} agentName={newAgentName} />

      {missingSlotCount > 0 && (
        <Message type="alerte">
          {missingSlotCount > 1 ? `Choisissez un créneau pour les ${missingSlotCount} rendez-vous restants.` : "Choisissez un créneau pour le rendez-vous restant."}
        </Message>
      )}
      {error && <Message type="erreur">{error}</Message>}

      <p className="hint">Les agents concernés et les bénéficiaires seront prévenus.</p>
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="button" className="btn" disabled={missingSlotCount > 0 || isSaving} onClick={reassign}>
          {isSaving ? "Enregistrement…" : "Réaffecter"}
        </button>
      </div>
    </>
  );
}
