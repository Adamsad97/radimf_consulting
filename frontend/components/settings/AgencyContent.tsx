import AgencyForm from "@/components/settings/AgencyForm";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import type { Agency } from "@/lib/agency";
import { callApi } from "@/lib/api-client";

/** Coordonnées enregistrées : à placer dans <Suspense>. */
export default async function AgencyContent() {
  const setting = await callApi<{ value: Agency }>("GET", "/settings/agency");
  return setting.isSuccess ? <AgencyForm agency={setting.data.value} /> : <ApiFailureMessage failure={setting} signInPath="/connexion-pro" />;
}
