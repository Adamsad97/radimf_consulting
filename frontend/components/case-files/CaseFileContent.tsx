import Link from "next/link";
import CaseFileDetails from "@/components/case-files/CaseFileDetails";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { Agent } from "@/lib/appointments";
import type { CaseFile } from "@/lib/case-files";
import type { PublicSettings } from "@/lib/public-settings";
import { fetchCurrentAccount } from "@/lib/session";

/** Dossier lu à la visite, selon les droits de l'agent connecté : à placer dans <Suspense>. */
export default async function CaseFileContent({ caseFileId }: { caseFileId: string }) {
  const [account, caseFile, settings, refusalReasons, agents] = await Promise.all([
    fetchCurrentAccount(),
    callApi<CaseFile>("GET", `/case-files/${encodeURIComponent(caseFileId)}`),
    callApi<PublicSettings>("GET", "/public-settings"),
    callApi<{ value: { reasons: string[] } }>("GET", "/settings/document-refusal-reasons"),
    callApi<Agent[]>("GET", "/appointments/agents"),
  ]);
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath="/connexion-pro" />;
  // 400 : l'adresse ne contient pas un identifiant valable. L'API ne dit pas si un dossier inaccessible existe.
  if (!caseFile.isSuccess && [400, 404].includes(caseFile.status)) {
    return (
      <>
        <h2>Dossier introuvable</h2>
        <p>Ce dossier n&apos;existe pas ou ne vous est pas accessible.</p>
        <Link href="/espace-pro/dossiers" className="btn">
          Retour aux dossiers
        </Link>
      </>
    );
  }
  if (!caseFile.isSuccess) return <ApiFailureMessage failure={caseFile} signInPath="/connexion-pro" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion-pro" />;
  if (!refusalReasons.isSuccess) return <ApiFailureMessage failure={refusalReasons} signInPath="/connexion-pro" />;
  if (!agents.isSuccess) return <ApiFailureMessage failure={agents} signInPath="/connexion-pro" />;

  return (
    <CaseFileDetails key={caseFile.data.id} caseFile={caseFile.data} viewerId={account.data.id} agents={agents.data}
      canClose={account.data.agentPermissions.includes("close_case_files")} refusalReasons={refusalReasons.data.value.reasons}
      rules={settings.data.acceptedDocuments} reminderDelayInDays={settings.data.timeLimits.documentReminderInDays} />
  );
}
