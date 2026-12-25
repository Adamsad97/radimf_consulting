"use client";

import { useState } from "react";
import { scheduleAppointment } from "@/app/actions/appointments";
import { createBeneficiary } from "@/app/actions/beneficiaries";
import ServiceOfferingStep from "@/components/appointments/ServiceOfferingStep";
import SlotStep from "@/components/appointments/SlotStep";
import StepIndicator from "@/components/appointments/StepIndicator";
import SummaryStep from "@/components/appointments/SummaryStep";
import { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import PersonStep from "@/components/scheduling/PersonStep";
import SchedulingConfirmation from "@/components/scheduling/SchedulingConfirmation";
import LigneInfo from "@/components/ui/LigneInfo";
import type { Agent, SlotChoice } from "@/lib/appointments";
import type { Beneficiary } from "@/lib/beneficiaries";
import { aucuneInvitation, invitationValide, type Invitation } from "@/lib/invitation";
import { getFullName } from "@/lib/person";
import type { ServiceOffering } from "@/lib/service-offerings";

const steps = ["Personne", "Consultation", "Créneau", "Confirmation"];

type Props = {
  viewerId: string;
  serviceOfferings: ServiceOffering[];
  /** Collègues chez qui l'agent peut programmer ; vide sans la permission. */
  colleagues: Agent[];
  initialBeneficiary: Beneficiary | null;
};

/** Programmation d'un rendez-vous par un agent, pour une personne déjà suivie ou nouvelle. */
export default function AppointmentScheduling(props: Props) {
  // « Programmer un autre rendez-vous » : un parcours neuf.
  const [scheduledCount, setScheduledCount] = useState(0);
  return (
    <SchedulingSteps key={scheduledCount} {...props} initialBeneficiary={scheduledCount === 0 ? props.initialBeneficiary : null}
      onRestart={() => setScheduledCount(scheduledCount + 1)} />
  );
}

function SchedulingSteps({ viewerId, serviceOfferings, colleagues, initialBeneficiary, onRestart }: Props & { onRestart: () => void }) {
  const [step, setStep] = useState(1);
  const [chosenBeneficiary, setChosenBeneficiary] = useState(initialBeneficiary);
  const [isNewPerson, setIsNewPerson] = useState(false);
  const form = useContactDetailsForm({
    fieldPrefix: "scheduling", optionalField: "email", missingText: "Renseignez le nom, le prénom et le téléphone de la personne.",
  });
  const [invitation, setInvitation] = useState<Invitation>(aucuneInvitation);
  /** Fiche déjà créée, si le créneau a été refusé ensuite : elle n'est pas créée deux fois. */
  const [createdRecord, setCreatedRecord] = useState<{ id: string; isInvitationSent: boolean | null } | null>(null);
  const [agentId, setAgentId] = useState(viewerId);
  const [serviceOffering, setServiceOffering] = useState<ServiceOffering | null>(null);
  const [slot, setSlot] = useState<SlotChoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const person = isNewPerson ? form.contactDetails : chosenBeneficiary;
  const colleague = colleagues.find(({ id }) => id === agentId);
  const agentName = colleague ? getFullName(colleague) : "Vous";

  function goTo(newStep: number) {
    setError(null);
    setStep(newStep);
  }

  async function findBeneficiaryId(): Promise<string | null> {
    if (!isNewPerson) return chosenBeneficiary?.id ?? null;
    if (createdRecord) return createdRecord.id;
    const result = await createBeneficiary({
      ...form.contactDetails, referentAgentId: "", sendInvitation: invitationValide(invitation, form.contactDetails) === "email",
    });
    if (result.error !== null) {
      setError(result.error);
      return null;
    }
    const { beneficiaryId, isInvitationSent } = result.data;
    setCreatedRecord({ id: beneficiaryId, isInvitationSent });
    return beneficiaryId;
  }

  async function confirm(offering: ServiceOffering, chosenSlot: SlotChoice) {
    setIsSaving(true);
    setError(null);
    const beneficiaryId = await findBeneficiaryId();
    if (beneficiaryId) {
      const result = await scheduleAppointment({ beneficiaryId, serviceOfferingId: offering.id, agentId, ...chosenSlot });
      setError(result.error);
      setIsScheduled(result.error === null);
      if (result.isSlotTaken) {
        setSlot(null);
        setStep(3);
      }
    }
    setIsSaving(false);
  }

  if (isScheduled && person && serviceOffering && slot)
    return <SchedulingConfirmation person={person} serviceOffering={serviceOffering} slot={slot} agentName={agentName} createdRecord={createdRecord} onRestart={onRestart} />;

  return (
    <div className="booking">
      <StepIndicator steps={steps} currentStep={step} label="Étapes de la programmation" />
      {step === 1 && (
        <PersonStep form={form} isNewPerson={isNewPerson} isRecordCreated={createdRecord !== null} chosenBeneficiary={chosenBeneficiary}
          onChoose={setChosenBeneficiary} onNewPersonChange={setIsNewPerson} invitation={invitation} onInvitationChange={setInvitation}
          colleagues={colleagues} viewerId={viewerId} agentId={agentId} onAgentChange={(newAgentId) => { setAgentId(newAgentId); setSlot(null); }}
          onContinue={() => goTo(2)} />
      )}
      {step === 2 && (
        <ServiceOfferingStep serviceOfferings={serviceOfferings} chosenOffering={serviceOffering} onContinue={() => goTo(3)}
          onChoose={(newOffering) => { setServiceOffering(newOffering); setSlot(null); }} />
      )}
      {step === 3 && serviceOffering && (
        <SlotStep serviceOffering={serviceOffering} search={{ agentId, serviceOfferingId: serviceOffering.id }} chosenSlot={slot} error={error}
          onChoose={setSlot} onBack={() => goTo(2)} onContinue={() => goTo(4)} />
      )}
      {step === 4 && person && serviceOffering && slot && (
        <SummaryStep serviceOffering={serviceOffering} slot={slot} person={person} error={error} isSaving={isSaving}
          onEdit={() => goTo(1)} onConfirm={() => confirm(serviceOffering, slot)}>
          <LigneInfo label="Bénéficiaire">
            <strong>{isNewPerson && !createdRecord ? "Nouveau · fiche créée à la confirmation" : "Déjà suivi"}</strong>
          </LigneInfo>
          <LigneInfo label="Agent"><strong>{agentName}</strong></LigneInfo>
        </SummaryStep>
      )}
    </div>
  );
}
