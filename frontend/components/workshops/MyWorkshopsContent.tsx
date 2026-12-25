import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import MyWorkshops from "@/components/workshops/MyWorkshops";
import { callApi } from "@/lib/api-client";
import type { MyWorkshopSession } from "@/lib/workshops";

/** Ateliers du bénéficiaire connecté : à placer dans <Suspense>. */
export default async function MyWorkshopsContent() {
  const sessions = await callApi<MyWorkshopSession[]>("GET", "/my-workshops");
  return sessions.isSuccess ? <MyWorkshops sessions={sessions.data} /> : <ApiFailureMessage failure={sessions} signInPath="/connexion" />;
}
