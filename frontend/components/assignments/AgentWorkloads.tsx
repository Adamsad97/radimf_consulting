import Link from "next/link";
import { UNASSIGNED_GROUP, type BeneficiaryCount } from "@/lib/assignments";
import { getFullName } from "@/lib/person";
import type { StaffAccount } from "@/lib/staff-accounts";

const statusLabels: Partial<Record<StaffAccount["status"], string>> = { suspended: "Suspendu", deactivated: "Désactivé" };

/** Charge de chaque agent ; chaque carte ouvre la page de ses bénéficiaires. */
export default function AgentWorkloads({ agents, counts }: { agents: StaffAccount[]; counts: BeneficiaryCount[] }) {
  const countFor = (id: string | null) => counts.find(({ agentId }) => agentId === id)?.beneficiaryCount ?? 0;
  const groups = [
    ...agents
      .map((agent) => ({ id: agent.id, name: getFullName(agent), status: agent.status, count: countFor(agent.id) }))
      // Un agent qui n'est pas en activité n'apparaît que s'il lui reste des bénéficiaires.
      .filter(({ status, count }) => status === "active" || count > 0),
    { id: UNASSIGNED_GROUP, name: "Non affectés", status: null, count: countFor(null) },
  ];

  return (
    <ul className="workloads">
      {groups.map(({ id, name, status, count }) => {
        const statusLabel = status && statusLabels[status];
        const mustBeReassigned = count > 0 && (status === null || status === "deactivated");
        return (
          <li key={id}>
            <Link href={`/espace-admin/affectations/${id}`} className="workload-card">
              <span className="workload-name">
                {name}
                {statusLabel && <span className="pill pill-a-faire">{statusLabel}</span>}
              </span>
              <span className={mustBeReassigned ? "workload-count workload-count-alert" : "workload-count"}>{count}</span>
              <span className="file-meta">{count > 1 ? "bénéficiaires" : "bénéficiaire"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
