import ConnectedDevices from "@/components/security/ConnectedDevices";
import StaffSessions from "@/components/security/StaffSessions";
import TwoFactorSetting from "@/components/security/TwoFactorSetting";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { OpenSession, StaffSession } from "@/lib/open-sessions";
import { fetchCurrentAccount } from "@/lib/session";

/** Page Sécurité du compte connecté, lue à la visite : à placer dans <Suspense>, comme l'exige Next.js 16 (Cache Components). */
export default async function SecuritySettings({ signInPath }: { signInPath: string }) {
  const account = await fetchCurrentAccount();
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath={signInPath} />;
  const { role, twoFactorEnabled } = account.data;
  const isAdministrator = role === "administrator";
  const [ownSessions, staffSessions] = await Promise.all([
    callApi<OpenSession[]>("GET", "/sessions"),
    isAdministrator ? callApi<StaffSession[]>("GET", "/sessions/staff") : null,
  ]);

  return (
    <>
      <h3>Double authentification</h3>
      <TwoFactorSetting isEnabled={twoFactorEnabled} isStaff={role !== "beneficiary"} />
      <h3 className="section-titre">{isAdministrator ? "Mes appareils connectés" : "Appareils connectés"}</h3>
      {ownSessions.isSuccess ? <ConnectedDevices sessions={ownSessions.data} /> : <ApiFailureMessage failure={ownSessions} signInPath={signInPath} />}
      {staffSessions && (
        <>
          <h3 className="section-titre">Connexions du personnel</h3>
          {staffSessions.isSuccess ? <StaffSessions sessions={staffSessions.data} /> : <ApiFailureMessage failure={staffSessions} signInPath={signInPath} />}
        </>
      )}
    </>
  );
}
