"use client";

import { useState } from "react";
import { revealStaffPrivateField } from "@/app/actions/staff-accounts";
import Pictogramme from "@/components/icones/Pictogramme";
import RevealableValue from "@/components/ui/RevealableValue";
import { formatDate } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";
import { staffRoles, type StaffAccount, type StaffPrivateField } from "@/lib/staff-accounts";
import { majuscule, nombre } from "@/lib/texte";

const SENT_DISPLAY_IN_MILLISECONDS = 2500;

type Props = {
  account: StaffAccount;
  isCurrentAccount: boolean;
  beneficiaryCount: number;
  substituteName: string | null;
  onEdit: () => void;
  onBlock: () => void;
  onReactivate: () => void;
  /** Renvoie l'identifiant, ou l'invitation si le mot de passe n'est pas encore choisi. Vrai si l'e-mail est parti. */
  onResendAccess: () => Promise<boolean>;
  onError: (text: string) => void;
};

/** Un compte : identité, rôle, activité, actions. */
export default function StaffAccountCard({
  account, isCurrentAccount, beneficiaryCount, substituteName, onEdit, onBlock, onReactivate, onResendAccess, onError,
}: Props) {
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  const fullName = getFullName(account);
  const isAgent = account.role === "agent";
  const isInvited = account.status === "invited";
  const isBlocked = account.status === "suspended" || account.status === "deactivated";
  const resendLabel = isInvited ? "Renvoyer l'invitation" : "Renvoyer l'identifiant";

  // « Envoyé » s'affiche quelques secondes, puis le bouton revient au repos.
  async function resend() {
    setResendState("sending");
    if (!(await onResendAccess())) return setResendState("idle");
    setResendState("sent");
    setTimeout(() => setResendState("idle"), SENT_DISPLAY_IN_MILLISECONDS);
  }

  const reveal = (field: StaffPrivateField) => async () => {
    const result = await revealStaffPrivateField(account.id, field);
    if (result.error === null) return result.data;
    onError(result.error);
    return null;
  };

  const activity = [
    isAgent && nombre(beneficiaryCount, "bénéficiaire suivi", "bénéficiaires suivis"),
    `créé le ${formatDate(account.createdAt)}`,
    `dernière connexion : ${account.lastSignedInAt ? formatDate(account.lastSignedInAt) : "jamais"}`,
  ].filter(Boolean).join(" · ");

  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">
          {fullName}
          {isCurrentAccount && <span className="pill pill-neutre pill-apres">Votre compte</span>}
          {isInvited && <span className="pill pill-neutre pill-apres">Invitation en attente</span>}
        </span>
        <span className="file-meta">{majuscule(activity)}</span>
        <span className="file-meta private-data">
          E-mail :
          <RevealableValue maskedValue={account.maskedEmail} description={`l'adresse e-mail de ${fullName}`} onReveal={reveal("email")} />
        </span>
        <span className="file-meta private-data">
          Identifiant :
          <RevealableValue maskedValue={account.maskedStaffCode} description={`l'identifiant de ${fullName}`} onReveal={reveal("staffCode")} />
          {!isBlocked && (
            <button type="button" className={`resend-button resend-button-${resendState}`} onClick={resend} disabled={resendState !== "idle"}
              aria-label={`${resendLabel} de ${fullName}`}>
              <Pictogramme nom={resendState === "sent" ? "coche" : "envoi"} />
              {resendState === "sending" ? "Envoi…" : resendState === "sent" ? "Envoyé" : resendLabel}
            </button>
          )}
        </span>
        {account.suspendedAt && (
          <span className="file-meta">
            Compte suspendu depuis le {formatDate(account.suspendedAt)} ({account.suspensionReason}) · suppléance : {substituteName ?? "à choisir"}
          </span>
        )}
      </span>
      <span className={isAgent ? "pill pill-neutre" : "pill"}>{staffRoles[account.role].label}</span>
      <span className="piece-actions">
        <button type="button" className="file-action" onClick={onEdit}>
          Modifier
        </button>
        {account.status === "suspended" && !substituteName && (
          <button type="button" className="file-action" onClick={onBlock}>
            Choisir un suppléant
          </button>
        )}
        {isBlocked && (
          <button type="button" className="file-action" onClick={onReactivate}>
            Réactiver
          </button>
        )}
        {!isBlocked && !isCurrentAccount && (
          <button type="button" className="file-action file-action-danger" onClick={onBlock}>
            {isAgent && !isInvited ? "Bloquer" : "Désactiver"}
          </button>
        )}
      </span>
    </li>
  );
}
