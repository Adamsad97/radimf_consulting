import { updateOpeningHours } from "@/app/actions/settings";
import WeekEditor from "@/components/availability/WeekEditor";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { WeekDay } from "@/lib/availability";

/** Horaires d'ouverture ; l'API prévient les agents dont des plages en sortent. À placer dans <Suspense>. */
export default async function OpeningHoursContent() {
  const setting = await callApi<{ value: { days: WeekDay[] } }>("GET", "/settings/opening-hours");
  if (!setting.isSuccess) return <ApiFailureMessage failure={setting} signInPath="/connexion-pro" />;
  return (
    <WeekEditor initialDays={setting.data.value.days} labels={{ open: "Ouvert", closed: "Fermé" }} emptyWeekError="L'agence doit être ouverte au moins un jour."
      buttonText="Enregistrer les horaires" onSave={updateOpeningHours}
      successText="Les horaires d'ouverture ont été enregistrés. La prise de rendez-vous et les disponibilités des agents en tiennent compte." />
  );
}
