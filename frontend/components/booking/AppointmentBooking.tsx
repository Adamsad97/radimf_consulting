"use client";

import { useState } from "react";
import { bookAsVisitor, bookForMyself } from "@/app/actions/online-booking";
import ServiceOfferingStep from "@/components/appointments/ServiceOfferingStep";
import SlotStep from "@/components/appointments/SlotStep";
import StepIndicator from "@/components/appointments/StepIndicator";
import SummaryStep from "@/components/appointments/SummaryStep";
import BookingConfirmation from "@/components/booking/BookingConfirmation";
import BookingDetailsStep from "@/components/booking/BookingDetailsStep";
import { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import Message from "@/components/ui/Message";
import type { SlotChoice } from "@/lib/appointments";
import type { PersonName } from "@/lib/person";
import type { ServiceOffering } from "@/lib/service-offerings";

type Props = {
  serviceOfferings: ServiceOffering[];
  /** Bénéficiaire connecté : ses coordonnées ne lui sont pas redemandées. */
  beneficiary: PersonName | null;
  agencyPhoneNumber: string;
};

/** Prise de rendez-vous en ligne, en 4 étapes. Un créneau libre est confirmé immédiatement. */
export default function AppointmentBooking(props: Props) {
  // « Prendre un autre rendez-vous » : un parcours neuf.
  const [bookingCount, setBookingCount] = useState(0);
  if (props.serviceOfferings.length === 0)
    return <Message type="info">Aucune consultation n&apos;est proposée en ligne pour l&apos;instant. Appelez l&apos;agence au {props.agencyPhoneNumber}.</Message>;
  return <BookingSteps key={bookingCount} {...props} onRestart={() => setBookingCount(bookingCount + 1)} />;
}

function BookingSteps({ serviceOfferings, beneficiary, agencyPhoneNumber, onRestart }: Props & { onRestart: () => void }) {
  const [step, setStep] = useState(1);
  const [serviceOffering, setServiceOffering] = useState<ServiceOffering | null>(null);
  const [slot, setSlot] = useState<SlotChoice | null>(null);
  const form = useContactDetailsForm({
    fieldPrefix: "booking", missingText: "Renseignez votre nom, votre prénom, votre adresse e-mail et votre téléphone.",
  });
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isBooked, setIsBooked] = useState(false);

  function goTo(newStep: number) {
    setError(null);
    setStep(newStep);
  }

  function chooseOffering(newOffering: ServiceOffering) {
    if (newOffering.id === serviceOffering?.id) return;
    // La durée change : les créneaux disponibles aussi.
    setServiceOffering(newOffering);
    setSlot(null);
  }

  async function confirm(offering: ServiceOffering, chosenSlot: SlotChoice) {
    setIsSaving(true);
    setError(null);
    const booking = { serviceOfferingId: offering.id, notes, ...chosenSlot };
    const result = beneficiary ? await bookForMyself(booking) : await bookAsVisitor(booking, form.contactDetails);
    setIsSaving(false);
    setError(result.error);
    setIsBooked(result.error === null);
    if (result.isSlotTaken) {
      setSlot(null);
      setStep(2);
    }
  }

  if (isBooked && serviceOffering && slot)
    return <BookingConfirmation serviceOffering={serviceOffering} slot={slot} isSignedIn={beneficiary !== null} agencyPhoneNumber={agencyPhoneNumber} onRestart={onRestart} />;

  return (
    <div className="booking">
      <StepIndicator steps={["Consultation", "Créneau", beneficiary ? "Précisions" : "Coordonnées", "Confirmation"]} currentStep={step} label="Étapes de la prise de rendez-vous" />
      {step === 1 && (
        <ServiceOfferingStep serviceOfferings={serviceOfferings} chosenOffering={serviceOffering} onChoose={chooseOffering} onContinue={() => goTo(2)} />
      )}
      {step === 2 && serviceOffering && (
        <SlotStep serviceOffering={serviceOffering} search={{ serviceOfferingId: serviceOffering.id }} chosenSlot={slot} error={error}
          onChoose={setSlot} onBack={() => goTo(1)} onContinue={() => goTo(3)} />
      )}
      {step === 3 && (
        <BookingDetailsStep form={beneficiary ? null : form} notes={notes} onNotesChange={setNotes} onBack={() => goTo(2)} onContinue={() => goTo(4)} />
      )}
      {step === 4 && serviceOffering && slot && (
        <SummaryStep serviceOffering={serviceOffering} slot={slot} person={beneficiary ?? form.contactDetails} error={error} isSaving={isSaving}
          onEdit={() => goTo(3)} onConfirm={() => confirm(serviceOffering, slot)} />
      )}
    </div>
  );
}
