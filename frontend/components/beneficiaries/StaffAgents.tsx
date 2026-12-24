import type { ReactNode } from "react";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { StaffAccount } from "@/lib/staff-accounts";

/** Lit les agents dans l'API pour un écran de l'administrateur qui permet d'en choisir un : à placer dans <Suspense>. */
export default async function StaffAgents({ children }: { children: (agents: StaffAccount[]) => ReactNode }) {
  const accounts = await callApi<StaffAccount[]>("GET", "/staff-accounts");
  return accounts.isSuccess
    ? children(accounts.data.filter(({ role }) => role === "agent"))
    : <ApiFailureMessage failure={accounts} signInPath="/connexion-pro" />;
}
