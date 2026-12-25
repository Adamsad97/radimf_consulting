import AppointmentBooking from "@/components/booking/AppointmentBooking";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { PublicSettings } from "@/lib/public-settings";
import { fetchCurrentAccount } from "@/lib/session";
import type { ServiceOffering } from "@/lib/service-offerings";

/** Prise de rendez-vous en ligne, ouverte à tous : à placer dans <Suspense>. */
export default async function BookingContent() {
  const [account, serviceOfferings, settings] = await Promise.all([
    fetchCurrentAccount(),
    callApi<ServiceOffering[]>("GET", "/service-offerings"),
    callApi<PublicSettings>("GET", "/public-settings"),
  ]);
  if (!serviceOfferings.isSuccess) return <ApiFailureMessage failure={serviceOfferings} signInPath="/connexion" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion" />;
  // Un membre du personnel qui passe par cette page réserve pour quelqu'un d'autre : il saisit les coordonnées.
  const beneficiary = account.isSuccess && account.data.role === "beneficiary" ? account.data : null;

  return (
    <AppointmentBooking serviceOfferings={serviceOfferings.data.filter(({ isBookableOnline }) => isBookableOnline)}
      beneficiary={beneficiary && { firstName: beneficiary.firstName, lastName: beneficiary.lastName }} agencyPhoneNumber={settings.data.agency.phoneNumber} />
  );
}
