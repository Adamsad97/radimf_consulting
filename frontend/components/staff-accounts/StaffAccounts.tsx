import StaffAccountList from "@/components/staff-accounts/StaffAccountList";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import { fetchCurrentAccount } from "@/lib/session";
import type { StaffAccount } from "@/lib/staff-accounts";

/** Comptes du personnel, lus à la visite : à placer dans <Suspense>, comme l'exige Next.js 16 (Cache Components). */
export default async function StaffAccounts() {
  const currentAccount = await fetchCurrentAccount();
  if (!currentAccount.isSuccess) return <ApiFailureMessage failure={currentAccount} signInPath="/connexion-pro" />;
  const [accounts, beneficiaryCounts] = await Promise.all([
    callApi<StaffAccount[]>("GET", "/staff-accounts"),
    callApi<{ agentId: string | null; beneficiaryCount: number }[]>("GET", "/beneficiaries/counts-by-agent"),
  ]);
  if (!accounts.isSuccess) return <ApiFailureMessage failure={accounts} signInPath="/connexion-pro" />;
  if (!beneficiaryCounts.isSuccess) return <ApiFailureMessage failure={beneficiaryCounts} signInPath="/connexion-pro" />;

  return (
    <StaffAccountList accounts={accounts.data} currentAccountId={currentAccount.data.id}
      beneficiaryCounts={Object.fromEntries(beneficiaryCounts.data.map(({ agentId, beneficiaryCount }) => [agentId, beneficiaryCount]))} />
  );
}
