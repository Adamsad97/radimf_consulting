import Link from "next/link";
import ConnectedDevices from "@/components/security/ConnectedDevices";
import StaffSessions from "@/components/security/StaffSessions";
import TwoFactorSetting from "@/components/security/TwoFactorSetting";
import Message from "@/components/ui/Message";
import { callApi, describeApiFailure } from "@/lib/api-client";
import type { OpenSession, StaffSession } from "@/lib/open-sessions";
import { fetchCurrentAccount } from "@/lib/session";

/** Page Sécurité du compte connecté, lue à la visite : à placer dans <Suspense>, comme l'exige Next.js 16 (Cache Components). */
export default async function SecuritySettings() {
  const account = await fetchCurrentAccount();
  if (!account.isSuccess) {
    return (
      <Message type="info">
        {account.status === 401 ? <><Link href="/connexion">Connectez-vous</Link> pour régler la sécurité de votre compte.</> : describeApiFailure(account)}
      </Message>
    );
  }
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
      {ownSessions.isSuccess ? <ConnectedDevices sessions={ownSessions.data} /> : <Message type="alerte">{describeApiFailure(ownSessions)}</Message>}
      {staffSessions && (
        <>
          <h3 className="section-titre">Connexions du personnel</h3>
          {staffSessions.isSuccess ? <StaffSessions sessions={staffSessions.data} /> : <Message type="alerte">{describeApiFailure(staffSessions)}</Message>}
        </>
      )}
    </>
  );
}
