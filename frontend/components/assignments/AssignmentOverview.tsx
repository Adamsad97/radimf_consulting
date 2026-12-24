import AgentWorkloads from "@/components/assignments/AgentWorkloads";
import AssignmentDashboard from "@/components/assignments/AssignmentDashboard";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { BeneficiaryCount } from "@/lib/assignments";
import type { StaffAccount } from "@/lib/staff-accounts";

/** Lit la charge de chaque agent dans l'API : à placer dans <Suspense>. */
export default async function AssignmentOverview({ agents }: { agents: StaffAccount[] }) {
  const counts = await callApi<BeneficiaryCount[]>("GET", "/beneficiaries/counts-by-agent");
  if (!counts.isSuccess) return <ApiFailureMessage failure={counts} signInPath="/connexion-pro" />;
  return <AssignmentDashboard workloads={<AgentWorkloads agents={agents} counts={counts.data} />} />;
}
