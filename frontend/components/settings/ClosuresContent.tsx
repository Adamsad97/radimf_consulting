import Closures from "@/components/settings/Closures";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import { getToday } from "@/lib/calendar";
import type { Closure } from "@/lib/closures";

/** Fermetures en cours ou à venir : à placer dans <Suspense>. */
export default async function ClosuresContent() {
  const closures = await callApi<Closure[]>("GET", "/closures");
  if (!closures.isSuccess) return <ApiFailureMessage failure={closures} signInPath="/connexion-pro" />;
  return <Closures closures={closures.data} currentYear={Number(getToday().slice(0, 4))} />;
}
