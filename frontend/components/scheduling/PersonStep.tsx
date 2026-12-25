"use client";

import { useId, useState, type FormEvent } from "react";
import BeneficiarySearch from "@/components/beneficiaries/BeneficiarySearch";
import type { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import ChoixInvitation from "@/components/formulaires/ChoixInvitation";
import IconeChevron from "@/components/icones/IconeChevron";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { Agent } from "@/lib/appointments";
import type { Beneficiary } from "@/lib/beneficiaries";
import type { Invitation } from "@/lib/invitation";
import { getFullName } from "@/lib/person";

type Props = {
  form: ReturnType<typeof useContactDetailsForm>;
  isNewPerson: boolean;
  /** Fiche déjà créée par un premier essai : ses coordonnées se corrigent ensuite dans la fiche. */
  isRecordCreated: boolean;
  chosenBeneficiary: Beneficiary | null;
  onChoose: (beneficiary: Beneficiary) => void;
  onNewPersonChange: (isNewPerson: boolean) => void;
  invitation: Invitation;
  onInvitationChange: (invitation: Invitation) => void;
  colleagues: Agent[];
  viewerId: string;
  agentId: string;
  onAgentChange: (agentId: string) => void;
  onContinue: () => void;
};

/** Étape 1 : bénéficiaire déjà suivi ou nouveau, et agent qui recevra la personne. */
export default function PersonStep({
  form, isNewPerson, isRecordCreated, chosenBeneficiary, onChoose, onNewPersonChange, invitation, onInvitationChange, colleagues, viewerId, agentId, onAgentChange, onContinue,
}: Props) {
  const agentFieldId = useId();
  const [isChoiceMissing, setIsChoiceMissing] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isNewPerson ? isRecordCreated || form.validate() : chosenBeneficiary) onContinue();
    else setIsChoiceMissing(!isNewPerson);
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2>Pour qui ?</h2>
      {isRecordCreated ? (
        <Message type="info">La fiche de {getFullName(form.contactDetails)} est déjà créée.</Message>
      ) : isNewPerson ? (
        <>
          <div className="new-beneficiary-header">
            <strong>Nouveau bénéficiaire</strong>
            <button type="button" className="retour bouton-lien" onClick={() => onNewPersonChange(false)}>
              <IconeChevron sens="gauche" className="icon icon-en-ligne" />
              Rechercher un bénéficiaire déjà suivi
            </button>
          </div>
          {form.fields}
          <ChoixInvitation valeur={invitation} coordonnees={form.contactDetails} onChange={onInvitationChange} />
        </>
      ) : (
        <BeneficiarySearch selection={{
          chosenBeneficiary,
          onChoose: (beneficiary) => { onChoose(beneficiary); setIsChoiceMissing(false); },
          onCreate: (name) => { form.fillName(name); onNewPersonChange(true); setIsChoiceMissing(false); },
        }} />
      )}

      {colleagues.length > 0 && (
        <Champ id={agentFieldId} label="Agent" requis>
          <select id={agentFieldId} value={agentId} onChange={(event) => onAgentChange(event.target.value)}>
            <option value={viewerId}>Vous</option>
            {colleagues.map((colleague) => <option key={colleague.id} value={colleague.id}>{getFullName(colleague)}</option>)}
          </select>
        </Champ>
      )}

      {isChoiceMissing && <Message type="erreur">Choisissez le bénéficiaire dans la liste, ou créez un nouveau bénéficiaire.</Message>}
      {isNewPerson && form.error && <Message type="erreur">{form.error}</Message>}
      <div className="booking-actions">
        <button type="submit" className="btn">
          Continuer
        </button>
      </div>
    </form>
  );
}
