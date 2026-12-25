import { saveWorkWeek } from "@/app/actions/availability";
import Absences from "@/components/availability/Absences";
import BlockedSlots from "@/components/availability/BlockedSlots";
import WeekEditor from "@/components/availability/WeekEditor";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { Availability } from "@/lib/availability";

/** Disponibilités de l'agent connecté : à placer dans <Suspense>. */
export default async function AvailabilityContent() {
  const [availability, reasons] = await Promise.all([
    callApi<Availability>("GET", "/availability"),
    callApi<{ value: { reasons: string[] } }>("GET", "/settings/blocked-slot-reasons"),
  ]);
  if (!availability.isSuccess) return <ApiFailureMessage failure={availability} signInPath="/connexion-pro" />;
  if (!reasons.isSuccess) return <ApiFailureMessage failure={reasons} signInPath="/connexion-pro" />;
  const { days, absences, blockedSlots } = availability.data;

  return (
    <>
      <h3 className="section-titre">Semaine type</h3>
      <WeekEditor initialDays={days} labels={{ open: "Travaillé", closed: "Non travaillé" }} buttonText="Enregistrer la semaine type"
        successText="Votre semaine type a bien été enregistrée." onSave={saveWorkWeek} />

      <h3 className="section-titre">Créneaux bloqués</h3>
      <BlockedSlots blockedSlots={blockedSlots} reasons={reasons.data.value.reasons} />

      <h3 className="section-titre">Absences</h3>
      <Absences absences={absences} />
    </>
  );
}
