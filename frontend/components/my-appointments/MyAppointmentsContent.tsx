import MyAppointments from "@/components/my-appointments/MyAppointments";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import { hasStarted, type MyAppointment } from "@/lib/appointments";
import type { PublicSettings } from "@/lib/public-settings";

/** Rendez-vous de la personne connectée, à venir et passés : à placer dans <Suspense>. */
export default async function MyAppointmentsContent() {
  const [appointments, settings] = await Promise.all([
    callApi<MyAppointment[]>("GET", "/my-appointments"),
    callApi<PublicSettings>("GET", "/public-settings"),
  ]);
  if (!appointments.isSuccess) return <ApiFailureMessage failure={appointments} signInPath="/connexion" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion" />;
  const isUpcoming = (appointment: MyAppointment) => appointment.status === "confirmed" && !hasStarted(appointment);

  // L'API donne les plus récents d'abord ; à venir, le plus proche passe en premier.
  return (
    <MyAppointments upcomingAppointments={appointments.data.filter(isUpcoming).reverse()} pastAppointments={appointments.data.filter((appointment) => !isUpcoming(appointment))}
      changeDeadlineInHours={settings.data.timeLimits.appointmentChangeDeadlineInHours} agencyPhoneNumber={settings.data.agency.phoneNumber} />
  );
}
