import Link from "next/link";
import AdministratorBeneficiaryRecord from "@/components/beneficiaries/AdministratorBeneficiaryRecord";
import AgentBeneficiaryRecord from "@/components/beneficiaries/AgentBeneficiaryRecord";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi, type ApiResult } from "@/lib/api-client";
import type { Beneficiary, CaseFileType, RegisteredWorkshop, SupportEvent } from "@/lib/beneficiaries";
import type { CaseFilePage } from "@/lib/case-files";
import { fetchCurrentAccount } from "@/lib/session";

/** Le plus grand nombre de dossiers que l'API renvoie en une fois. */
const CASE_FILES_PER_REQUEST = 100;

/** Tous les dossiers en cours de l'agent connecté, même s'il en suit plus de cent. */
async function fetchOpenCaseFiles(): Promise<ApiResult<CaseFilePage>> {
  const fetchPage = (page: number) => callApi<CaseFilePage>("GET", `/case-files?tab=open&page=${page}&pageSize=${CASE_FILES_PER_REQUEST}`);
  const firstPage = await fetchPage(1);
  if (!firstPage.isSuccess) return firstPage;
  const { caseFiles, totalCount } = firstPage.data;
  const otherPageCount = Math.ceil(totalCount / CASE_FILES_PER_REQUEST) - 1;
  const otherPages = await Promise.all(Array.from({ length: Math.max(0, otherPageCount) }, (_, index) => fetchPage(index + 2)));
  const failedPage = otherPages.find((page) => !page.isSuccess);
  if (failedPage) return failedPage;
  return { ...firstPage, data: { totalCount, caseFiles: [...caseFiles, ...otherPages.flatMap((page) => (page.isSuccess ? page.data.caseFiles : []))] } };
}

/** Fiche d'un bénéficiaire, lue à la visite selon le rôle de la personne connectée : à placer dans <Suspense>. */
export default async function BeneficiaryRecord({ beneficiaryId, listPath }: { beneficiaryId: string; listPath: string }) {
  const beneficiaryPath = `/beneficiaries/${encodeURIComponent(beneficiaryId)}`;
  const [account, beneficiary] = await Promise.all([fetchCurrentAccount(), callApi<Beneficiary>("GET", beneficiaryPath)]);
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath="/connexion-pro" />;
  // 400 : l'adresse ne contient pas un identifiant valable.
  if (!beneficiary.isSuccess && [400, 404].includes(beneficiary.status)) {
    return (
      <>
        <h2>Fiche introuvable</h2>
        <p>Ce bénéficiaire n&apos;existe pas ou ne vous est pas accessible.</p>
        <Link href={listPath} className="btn">
          Retour aux bénéficiaires
        </Link>
      </>
    );
  }
  if (!beneficiary.isSuccess) return <ApiFailureMessage failure={beneficiary} signInPath="/connexion-pro" />;

  const isAdministrator = account.data.role === "administrator";
  // Une fiche anonymisée n'a plus d'historique.
  const isAnonymized = beneficiary.data.anonymizedAt !== null;
  const [caseFiles, events, workshops, openCaseFiles, caseFileTypes] = await Promise.all([
    callApi<CaseFilePage>("GET", `/case-files?beneficiaryId=${beneficiary.data.id}&pageSize=${CASE_FILES_PER_REQUEST}`),
    isAnonymized ? null : callApi<SupportEvent[]>("GET", `${beneficiaryPath}/history`),
    isAdministrator && !isAnonymized ? callApi<RegisteredWorkshop[]>("GET", `${beneficiaryPath}/workshops`) : null,
    isAdministrator ? null : fetchOpenCaseFiles(),
    isAdministrator ? null : callApi<CaseFileType[]>("GET", "/case-file-types"),
  ]);
  for (const result of [caseFiles, events, workshops, openCaseFiles, caseFileTypes])
    if (result && !result.isSuccess) return <ApiFailureMessage failure={result} signInPath="/connexion-pro" />;
  const readData = <Data,>(result: ApiResult<Data> | null, emptyData: Data): Data => (result?.isSuccess ? result.data : emptyData);
  const noCaseFile: CaseFilePage = { caseFiles: [], totalCount: 0 };
  const commonProps = { beneficiary: beneficiary.data, caseFiles: readData(caseFiles, noCaseFile).caseFiles, events: readData(events, []) };

  return isAdministrator ? (
    <AdministratorBeneficiaryRecord {...commonProps} workshops={readData(workshops, [])} />
  ) : (
    <AgentBeneficiaryRecord {...commonProps} openCaseFiles={readData(openCaseFiles, noCaseFile).caseFiles}
      caseFileTypes={readData(caseFileTypes, [])} />
  );
}
