"use client";

import { useId, useState } from "react";
import { deactivateStaffAccount, suspendStaffAccount } from "@/app/actions/staff-accounts";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import Champ from "@/components/ui/Champ";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { getFullName } from "@/lib/person";
import type { AccountTab, StaffAccount } from "@/lib/staff-accounts";
import { nombre } from "@/lib/texte";

type BlockType = "suspension" | "departure";

const reasons: Record<BlockType, string[]> = {
  suspension: ["Arrêt maladie", "Congé", "Formation longue", "Vérification interne"],
  departure: ["Fin de contrat", "Démission", "Faute grave"],
};

type Props = {
  /** Compte à bloquer ; null = fenêtre fermée. */
  account: StaffAccount | null;
  beneficiaryCount: number;
  activeAgents: StaffAccount[];
  onClose: () => void;
  /** Compte bloqué : message de confirmation, et onglet où il se trouve désormais. */
  onBlocked: (message: string, tab: AccountTab) => void;
};

/**
 * Blocage guidé d'un compte : l'accès est coupé tout de suite.
 * - Suspension temporaire (agent) : ses bénéficiaires lui restent rattachés ; un suppléant reprend ses dossiers et ses rendez-vous.
 * - Départ définitif : ses bénéficiaires restent à confier à d'autres agents, rien n'est réaffecté sans décision de l'administrateur.
 */
export default function BlockAccountDialog({ account, onClose, ...props }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={account !== null} onFermer={onClose} titreId={titleId}>
      {account && <BlockAccountForm key={account.id} account={account} titleId={titleId} onClose={onClose} {...props} />}
    </Fenetre>
  );
}

function BlockAccountForm({ account, beneficiaryCount, activeAgents, titleId, onClose, onBlocked }: Omit<Props, "account"> & { account: StaffAccount; titleId: string }) {
  const suspensionId = useId();
  const departureId = useId();
  const substituteId = useId();
  // Seul un agent qui a déjà activé son compte peut être remplacé.
  const canBeSuspended = account.role === "agent" && account.status !== "invited";
  const substitutes = activeAgents.filter(({ id }) => id !== account.id);
  const [blockType, setBlockType] = useState<BlockType>(canBeSuspended ? "suspension" : "departure");
  const [reasonChoice, setReasonChoice] = useState({ motif: "", precision: "" });
  const [substituteAccountId, setSubstituteAccountId] = useState(substitutes[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const fullName = getFullName(account);

  function changeBlockType(newBlockType: BlockType) {
    setBlockType(newBlockType);
    setReasonChoice({ motif: "", precision: "" });
    setIsConfirmed(false);
    setError(null);
  }

  async function suspend(reason: string): Promise<string | null> {
    const substitute = substitutes.find(({ id }) => id === substituteAccountId);
    if (!substitute) return "Choisissez le suppléant.";
    const result = await suspendStaffAccount(account.id, substitute.id, reason);
    if (result.error !== null) return result.error;
    const { transferredAppointmentCount, remainingAppointmentCount } = result.data;
    onBlocked(
      `Le compte de ${fullName} est suspendu. ${getFullName(substitute)} reprend ses dossiers` +
        (transferredAppointmentCount ? ` et ${transferredAppointmentCount} rendez-vous, au même créneau` : "") + "." +
        (remainingAppointmentCount ? ` ${remainingAppointmentCount} rendez-vous sont à replacer dans « Agendas des agents ».` : ""),
      "suspended",
    );
    return null;
  }

  async function deactivate(reason: string): Promise<string | null> {
    const { error: deactivationError } = await deactivateStaffAccount(account.id, reason);
    if (deactivationError !== null) return deactivationError;
    onBlocked(
      `Le compte de ${fullName} est désactivé.` +
        (beneficiaryCount ? ` ${nombre(beneficiaryCount, "bénéficiaire est", "bénéficiaires sont")} à confier à d'autres agents dans « Affectations ».` : ""),
      "deactivated",
    );
    return null;
  }

  async function block() {
    const reason = motifRetenu(reasonChoice.motif, reasonChoice.precision);
    if (!reason) return setError(reasonChoice.motif ? "Précisez le motif." : "Choisissez le motif.");
    setIsPending(true);
    setError(await (blockType === "suspension" ? suspend(reason) : deactivate(reason)));
    setIsPending(false);
  }

  return (
    <>
      <h2 id={titleId}>{canBeSuspended ? "Bloquer" : "Désactiver"} le compte de {fullName}</h2>
      <p>Son accès est coupé immédiatement.{account.role === "agent" ? " Rien n'est réaffecté sans votre choix." : " Son historique est conservé, et le compte pourra être réactivé."}</p>
      {canBeSuspended && (
        <fieldset className="choix-partage">
          <legend>Type de blocage</legend>
          <div className="field-check">
            <input id={suspensionId} type="radio" name="block-type" checked={blockType === "suspension"} onChange={() => changeBlockType("suspension")} />
            <label htmlFor={suspensionId}>Suspension temporaire (absence, congé, vérification) : il retrouvera ses bénéficiaires</label>
          </div>
          <div className="field-check">
            <input id={departureId} type="radio" name="block-type" checked={blockType === "departure"} onChange={() => changeBlockType("departure")} />
            <label htmlFor={departureId}>Départ définitif : ses bénéficiaires sont confiés à d&apos;autres agents</label>
          </div>
        </fieldset>
      )}

      <ChoixMotif options={enOptions(reasons[blockType])} motif={reasonChoice.motif} precision={reasonChoice.precision} exemple="Ex. : mission à l'extérieur"
        onChange={(changes) => { setReasonChoice({ ...reasonChoice, ...changes }); setError(null); }} />

      {blockType === "suspension" && (
        <>
          <Champ id={substituteId} label="Suppléant" requis>
            <select id={substituteId} value={substituteAccountId} onChange={(event) => setSubstituteAccountId(event.target.value)}>
              {substitutes.map((agent) => <option key={agent.id} value={agent.id}>{getFullName(agent)}</option>)}
            </select>
          </Champ>
          <p className="hint">
            Le suppléant reprend ses dossiers{beneficiaryCount > 0 && ` (${nombre(beneficiaryCount, "bénéficiaire suivi", "bénéficiaires suivis")})`} et
            ses rendez-vous à venir quand il est libre au même créneau. Tout revient à {fullName} à sa réactivation.
          </p>
        </>
      )}
      {blockType === "departure" && beneficiaryCount > 0 && (
        <p className="hint">
          Il faudra ensuite confier {nombre(beneficiaryCount, "bénéficiaire", "bénéficiaires")} et ses rendez-vous à venir à d&apos;autres agents.
          Ses dossiers se transfèrent avec une note de transmission (« Dossiers »).
        </p>
      )}

      {error && <Message type="erreur">{error}</Message>}
      <CaseConfirmation coche={isConfirmed} onChange={setIsConfirmed}
        libelle={blockType === "suspension" ? `Je confirme la suspension du compte de ${fullName}` : `Je confirme le départ définitif de ${fullName} et la désactivation de son compte`} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="button" className="btn btn-danger" disabled={!isConfirmed || isPending} onClick={block}>
          {isPending ? "Enregistrement…" : blockType === "suspension" ? "Suspendre le compte" : "Désactiver le compte"}
        </button>
      </div>
    </>
  );
}
