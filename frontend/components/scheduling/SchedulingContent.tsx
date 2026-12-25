import AppointmentScheduling from "@/components/scheduling/AppointmentScheduling";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { Agent } from "@/lib/appointments";
import type { Beneficiary } from "@/lib/beneficiaries";
import { fetchCurrentAccount } from "@/lib/session";
import type { ServiceOffering } from "@/lib/service-offerings";

/** Lit ce qu'il faut pour programmer un rendez-vous ; `beneficiaryId` vient de la fiche d'un bénéficiaire. À placer dans <Suspense>. */
export default async function SchedulingContent({ beneficiaryId }: { beneficiaryId: Promise<string | undefined> }) {
  const chosenBeneficiaryId = await beneficiaryId;
  const account = await fetchCurrentAccount();
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath="/connexion-pro" />;
  const [agents, serviceOfferings, beneficiary] = await Promise.all([
    callApi<Agent[]>("GET", "/appointments/agents"),
    callApi<ServiceOffering[]>("GET", "/service-offerings"),
    chosenBeneficiaryId ? callApi<Beneficiary>("GET", `/beneficiaries/${encodeURIComponent(chosenBeneficiaryId)}`) : null,
  ]);
  if (!agents.isSuccess) return <ApiFailureMessage failure={agents} signInPath="/connexion-pro" />;
  if (!serviceOfferings.isSuccess) return <ApiFailureMessage failure={serviceOfferings} signInPath="/connexion-pro" />;

  return (
    <AppointmentScheduling key={chosenBeneficiaryId} viewerId={account.data.id} serviceOfferings={serviceOfferings.data}
      colleagues={account.data.agentPermissions.includes("manage_other_agendas") ? agents.data.filter(({ id }) => id !== account.data.id) : []}
      initialBeneficiary={beneficiary?.isSuccess ? beneficiary.data : null} />
  );
}
