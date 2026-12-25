import ServiceOfferingManagement from "@/components/service-offerings/ServiceOfferingManagement";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { ServiceOffering } from "@/lib/service-offerings";
import { fetchCurrentAccount } from "@/lib/session";

/** La liste est publique, sa modification non : la session est vérifiée ici. À placer dans <Suspense>. */
export default async function ServiceOfferingManagementContent() {
  const [account, serviceOfferings] = await Promise.all([fetchCurrentAccount(), callApi<ServiceOffering[]>("GET", "/service-offerings")]);
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath="/connexion-pro" />;
  if (!serviceOfferings.isSuccess) return <ApiFailureMessage failure={serviceOfferings} signInPath="/connexion-pro" />;
  return <ServiceOfferingManagement serviceOfferings={serviceOfferings.data} />;
}
