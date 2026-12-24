import Link from "next/link";
import BeneficiaryReassignment from "@/components/assignments/BeneficiaryReassignment";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi, type ApiResult } from "@/lib/api-client";
import type { ServiceOffering } from "@/lib/appointments";
import { UNASSIGNED_GROUP, type AssignedBeneficiary } from "@/lib/assignments";
import { getBeneficiariesPath, UNASSIGNED, type BeneficiaryPage } from "@/lib/beneficiaries";
import type { StaffAccount } from "@/lib/staff-accounts";

const MAXIMUM_PAGE_SIZE = 100;

/** Tout le groupe, pour pouvoir le confier en une fois à un autre agent ; seuls les noms et numéros de dossier sont gardés. */
async function fetchAssignedBeneficiaries(referentAgentId: string): Promise<ApiResult<AssignedBeneficiary[]>> {
  const assignedBeneficiaries: AssignedBeneficiary[] = [];
  for (let page = 1; ; page++) {
    const result = await callApi<BeneficiaryPage>(
      "GET", getBeneficiariesPath({ search: "", situation: "", referentAgentId, page, pageSize: MAXIMUM_PAGE_SIZE }),
    );
    if (!result.isSuccess) return result;
    const { beneficiaries, totalCount } = result.data;
    assignedBeneficiaries.push(...beneficiaries.map(({ id, firstName, lastName, latestCaseFileReference }) => ({ id, firstName, lastName, latestCaseFileReference })));
    if (page * MAXIMUM_PAGE_SIZE >= totalCount) return { ...result, data: assignedBeneficiaries };
  }
}

type Props = { agents: StaffAccount[]; /** Agent, ou UNASSIGNED_GROUP. */ groupId: string; selectedId?: string };

/** Lit dans l'API les bénéficiaires d'un agent (ou non affectés) : à placer dans <Suspense>. */
export default async function AssignmentGroup({ agents, groupId, selectedId }: Props) {
  const agent = agents.find(({ id }) => id === groupId) ?? null;
  if (!agent && groupId !== UNASSIGNED_GROUP) {
    return (
      <>
        <h2>Agent introuvable</h2>
        <p>Cet agent n&apos;existe pas.</p>
        <Link href="/espace-admin/affectations" className="btn">Retour aux affectations</Link>
      </>
    );
  }
  const [beneficiaries, serviceOfferings] = await Promise.all([
    fetchAssignedBeneficiaries(agent?.id ?? UNASSIGNED),
    callApi<ServiceOffering[]>("GET", "/service-offerings"),
  ]);
  if (!beneficiaries.isSuccess) return <ApiFailureMessage failure={beneficiaries} signInPath="/connexion-pro" />;
  if (!serviceOfferings.isSuccess) return <ApiFailureMessage failure={serviceOfferings} signInPath="/connexion-pro" />;

  // Un écran neuf pour chaque agent et chaque personne cherchée : aucune case cochée ne passe de l'un à l'autre.
  return (
    <BeneficiaryReassignment key={`${groupId}-${selectedId}`} agent={agent} beneficiaries={beneficiaries.data} selectedId={selectedId}
      substitute={agents.find(({ id }) => id === agent?.substituteAccountId) ?? null}
      possibleAgents={agents.filter(({ id, status }) => status === "active" && id !== groupId).map(({ id, firstName, lastName }) => ({ id, firstName, lastName }))}
      serviceOfferings={serviceOfferings.data.map(({ id, title, durationInMinutes }) => ({ id, title, durationInMinutes }))} />
  );
}
