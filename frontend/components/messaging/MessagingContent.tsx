import Messaging from "@/components/messaging/Messaging";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { MyCaseFile } from "@/lib/my-case-files";
import type { PublicSettings } from "@/lib/public-settings";
import { fetchCurrentAccount } from "@/lib/session";

/** Messagerie de l'agent connecté : à placer dans <Suspense>. */
export async function StaffMessagingContent() {
  const [account, settings] = await Promise.all([fetchCurrentAccount(), callApi<PublicSettings>("GET", "/public-settings")]);
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath="/connexion-pro" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion-pro" />;
  return <Messaging rules={settings.data.acceptedDocuments} />;
}

/** Messagerie du bénéficiaire connecté : à placer dans <Suspense>. */
export async function BeneficiaryMessagingContent() {
  const [caseFiles, settings] = await Promise.all([callApi<MyCaseFile[]>("GET", "/my-case-files"), callApi<PublicSettings>("GET", "/public-settings")]);
  if (!caseFiles.isSuccess) return <ApiFailureMessage failure={caseFiles} signInPath="/connexion" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion" />;
  const openCaseFiles = caseFiles.data.filter(({ closedAt }) => !closedAt).map(({ id, reference, title }) => ({ id, reference, title }));
  return <Messaging rules={settings.data.acceptedDocuments} myCaseFiles={openCaseFiles} />;
}
