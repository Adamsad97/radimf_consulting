"use client";

import { useState } from "react";
import { previewTransfers } from "@/app/actions/assignments";
import AssignedBeneficiaryList from "@/components/assignments/AssignedBeneficiaryList";
import ReassignmentBar from "@/components/assignments/ReassignmentBar";
import ReassignmentDialog from "@/components/assignments/ReassignmentDialog";
import LienRetour from "@/components/ui/LienRetour";
import Message from "@/components/ui/Message";
import type { TransferableAppointment } from "@/lib/appointments";
import type { AssignedBeneficiary } from "@/lib/assignments";
import { getFullName, type PersonName } from "@/lib/person";
import type { StaffAccount } from "@/lib/staff-accounts";
import type { ServiceOffering } from "@/lib/service-offerings";

type Props = {
  /** Agent qui suit ces bénéficiaires ; null : non affectés. */
  agent: StaffAccount | null;
  /** Remplace l'agent pendant sa suspension. */
  substitute: PersonName | null;
  beneficiaries: AssignedBeneficiary[];
  /** Personne cochée à l'ouverture. */
  selectedId?: string;
  possibleAgents: (PersonName & { id: string })[];
  serviceOfferings: ServiceOffering[];
};

/** Bénéficiaires d'un agent (ou non affectés), à confier à un autre agent avec leurs rendez-vous à venir. */
export default function BeneficiaryReassignment({ agent, substitute, beneficiaries, selectedId, possibleAgents, serviceOfferings }: Props) {
  const [selection, setSelection] = useState<Set<string>>(new Set(selectedId && [selectedId]));
  const [newAgentId, setNewAgentId] = useState(possibleAgents[0]?.id ?? "");
  const [isTransferChosen, setIsTransferChosen] = useState(true);
  /** Rendez-vous à venir des personnes cochées, lus à l'ouverture de la confirmation ; null : fenêtre fermée. */
  const [appointments, setAppointments] = useState<TransferableAppointment[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // La liste a pu changer depuis que la case a été cochée.
  const selectedBeneficiaries = beneficiaries.filter(({ id }) => selection.has(id));
  const newAgent = possibleAgents.find(({ id }) => id === newAgentId);
  // Départ définitif : l'agent ne reviendra pas, ses rendez-vous partent avec ses bénéficiaires.
  const isTransferRequired = agent?.status === "deactivated";
  const mustTransfer = agent !== null && (isTransferRequired || isTransferChosen);

  async function openConfirmation() {
    setIsLoading(true);
    const result = await previewTransfers(selectedBeneficiaries.map(({ id }) => id), newAgentId);
    setIsLoading(false);
    setError(result.error);
    if (result.error === null) setAppointments(result.data);
  }

  return (
    <>
      <LienRetour href="/espace-admin/affectations">Affectations</LienRetour>
      <h2>{agent ? `Bénéficiaires suivis par ${getFullName(agent)}` : "Bénéficiaires non affectés"}</h2>
      <p>Cochez les bénéficiaires à confier à un autre agent, puis choisissez cet agent.</p>
      {isTransferRequired && beneficiaries.length > 0 && (
        <Message type="alerte">Ce compte est désactivé : confiez ses bénéficiaires à un agent actif, avec leurs rendez-vous.</Message>
      )}
      {agent?.status === "suspended" && (
        <Message type="info">
          Compte suspendu{substitute && ` : ${getFullName(substitute)} reprend ses dossiers`}. Ses bénéficiaires peuvent rester
          rattachés ; il les retrouvera à sa réactivation.
        </Message>
      )}

      <AssignedBeneficiaryList beneficiaries={beneficiaries} selection={selection} onSelection={setSelection} />
      {error && <Message type="alerte">{error}</Message>}
      {beneficiaries.length > 0 && (
        <ReassignmentBar selectedCount={selectedBeneficiaries.length} possibleAgents={possibleAgents} newAgentId={newAgentId} onNewAgent={setNewAgentId}
          canTransfer={agent !== null} isTransferRequired={isTransferRequired} mustTransfer={mustTransfer} onMustTransfer={setIsTransferChosen}
          isLoading={isLoading} onReassign={openConfirmation} />
      )}

      {newAgent && (
        <ReassignmentDialog appointments={appointments} beneficiaries={selectedBeneficiaries} previousAgentName={agent ? getFullName(agent) : "Non affecté"}
          newAgent={newAgent} mustTransfer={mustTransfer} serviceOfferings={serviceOfferings}
          onReassigned={() => setSelection(new Set())} onClose={() => setAppointments(null)} />
      )}
    </>
  );
}
