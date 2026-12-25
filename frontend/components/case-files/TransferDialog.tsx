"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import type { CaseFileSummary, NewTransfer } from "@/lib/case-files";
import { getFullName, type PersonName } from "@/lib/person";

/** Une note trop courte n'aide pas l'agent qui reprend le dossier : l'API la refuse. */
const MINIMUM_NOTE_LENGTH = 30;

type Agent = PersonName & { id: string };
type TransferredCaseFile = Pick<CaseFileSummary, "id" | "reference" | "beneficiary" | "agent">;
type Props = {
  /** Dossier à transférer ; nul : fenêtre fermée. */
  caseFile: TransferredCaseFile | null;
  /** Agents en activité ; celui qui suit déjà le dossier n'est pas proposé. */
  agents: Agent[];
  /** Réaffectation par l'administrateur, et non transfert par l'agent lui-même. */
  isAdministrator?: boolean;
  onClose: () => void;
  /** Renvoie l'erreur à afficher, ou null. */
  onTransfer: (caseFile: TransferredCaseFile, newAgent: Agent, transfer: NewTransfer) => Promise<string | null>;
};

/** Transfert d'un dossier à un autre agent, avec une note de transmission obligatoire. */
export default function TransferDialog({ caseFile, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={caseFile !== null} onFermer={props.onClose} titreId={titleId}>
      {caseFile && <DialogContent {...props} caseFile={caseFile} titleId={titleId} />}
    </Fenetre>
  );
}

function DialogContent({ caseFile, titleId, agents, isAdministrator, onClose, onTransfer }: Props & { caseFile: TransferredCaseFile; titleId: string }) {
  const agentFieldId = useId();
  const noteId = useId();
  const isInformedId = useId();
  const [agentId, setAgentId] = useState("");
  const [note, setNote] = useState("");
  const [isBeneficiaryInformed, setIsBeneficiaryInformed] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const title = isAdministrator ? "Réaffecter le dossier" : "Transférer le dossier";

  async function transfer() {
    const newAgent = agents.find(({ id }) => id === agentId);
    if (!newAgent) return setError("Choisissez l'agent qui reprend le dossier.");
    if (note.trim().length < MINIMUM_NOTE_LENGTH)
      return setError(`Rédigez une note de transmission d'au moins ${MINIMUM_NOTE_LENGTH} caractères pour l'agent qui reprend le dossier.`);
    setIsSaving(true);
    setError(await onTransfer(caseFile, newAgent, { agentId, note: note.trim(), isBeneficiaryInformed }));
    setIsSaving(false);
  }

  return (
    <>
      <h2 id={titleId}>{title}</h2>
      <p>
        Le dossier, ses pièces et son historique passent à l&apos;agent choisi.
        {isAdministrator ? " L'agent précédent n'y aura plus accès." : " Vous n'y aurez plus accès ensuite."}
      </p>
      <Champ id={agentFieldId} label="Agent qui reprend le dossier" requis>
        <select id={agentFieldId} value={agentId} onChange={(event) => { setAgentId(event.target.value); setError(null); }}>
          <option value="" disabled>
            Choisir un agent
          </option>
          {agents.filter(({ id }) => id !== caseFile.agent.id).map((agent) => <option key={agent.id} value={agent.id}>{getFullName(agent)}</option>)}
        </select>
      </Champ>
      <Champ id={noteId} label="Note de transmission" requis>
        <textarea id={noteId} rows={6} value={note}
          placeholder="Ex. : premier rendez-vous fait, reste l'acte de naissance (délai d'envoi du pays). Préfère être joint le matin."
          onChange={(event) => { setNote(event.target.value); setError(null); }} />
      </Champ>
      <div className="field-check">
        <input id={isInformedId} type="checkbox" checked={isBeneficiaryInformed} onChange={(event) => setIsBeneficiaryInformed(event.target.checked)} />
        <label htmlFor={isInformedId}>Prévenir {getFullName(caseFile.beneficiary)} du changement d&apos;agent</label>
      </div>
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Annuler
        </button>
        <button type="button" className="btn" disabled={isSaving} onClick={transfer}>
          {title}
        </button>
      </div>
    </>
  );
}
