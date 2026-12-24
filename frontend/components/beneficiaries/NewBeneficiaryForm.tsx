"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { createBeneficiary } from "@/app/actions/beneficiaries";
import ChoixInvitation from "@/components/formulaires/ChoixInvitation";
import { useContactDetailsForm } from "@/components/forms/useContactDetailsForm";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { aucuneInvitation, invitationValide, type Invitation } from "@/lib/invitation";
import { forgetPrefill, readPrefill } from "@/lib/new-beneficiary-prefill";
import { getFullName, type PersonName } from "@/lib/person";

type Props = {
  /** Agents actifs à qui confier la personne (administrateur) ; absent : l'agent connecté devient le référent. */
  agents?: (PersonName & { id: string })[];
};
type CreatedBeneficiary = { id: string; text: string; isInvitationSent: boolean | null };

const invitationTexts = { sent: " Une invitation à créer son compte lui a été envoyée par e-mail.", failed: " L'invitation n'est pas partie : renvoyez-la depuis sa fiche." };

/** Création d'une fiche bénéficiaire (pré-remplie depuis la recherche). */
export default function NewBeneficiaryForm({ agents }: Props) {
  const agentFieldId = useId();
  // Prénom et nom tapés dans la recherche, puis oubliés.
  const form = useContactDetailsForm({
    fieldPrefix: "new-beneficiary", initialValues: readPrefill() ?? {}, optionalField: "email", missingText: "Renseignez le nom, le prénom et le téléphone.",
  });
  useEffect(forgetPrefill, []);
  const [referentAgentId, setReferentAgentId] = useState("");
  const [invitation, setInvitation] = useState<Invitation>(aucuneInvitation);
  const [isSaving, setIsSaving] = useState(false);
  const [created, setCreated] = useState<CreatedBeneficiary | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.validate()) return;
    setIsSaving(true);
    const result = await createBeneficiary({
      ...form.contactDetails, referentAgentId, sendInvitation: invitationValide(invitation, form.contactDetails) === "email",
    });
    setIsSaving(false);
    if (result.error !== null) return form.setError(result.error);
    const referentAgent = agents?.find(({ id }) => id === referentAgentId);
    const { beneficiaryId, isInvitationSent } = result.data;
    const createdText = `La fiche de ${getFullName(form.contactDetails)} a été créée`;
    setCreated({
      id: beneficiaryId,
      isInvitationSent,
      text: !agents ? `${createdText} : vous en êtes l'agent référent.`
        : referentAgent ? `${createdText} et confiée à ${getFullName(referentAgent)}.`
        : `${createdText}. Elle est dans « Non affectés » : elle pourra être confiée à un agent plus tard.`,
    });
  }

  if (created) {
    const spacePath = agents ? "/espace-admin" : "/espace-pro";
    return (
      <>
        <Message type={created.isInvitationSent === false ? "alerte" : "succes"}>
          {created.text}
          {created.isInvitationSent !== null && invitationTexts[created.isInvitationSent ? "sent" : "failed"]}
        </Message>
        <div className="booking-actions">
          <Link href={`${spacePath}/beneficiaires/${created.id}`} className="btn">
            Voir la fiche
          </Link>
          <Link href={`${spacePath}/beneficiaires`} className="btn btn-outline">
            Retour aux bénéficiaires
          </Link>
        </div>
      </>
    );
  }

  return (
    <form onSubmit={create} noValidate>
      {form.fields}
      {agents && (
        <Champ id={agentFieldId} label="Agent référent">
          <select id={agentFieldId} value={referentAgentId} onChange={(event) => { setReferentAgentId(event.target.value); form.setError(null); }}>
            <option value="">Ne pas affecter pour l&apos;instant</option>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{getFullName(agent)}</option>)}
          </select>
        </Champ>
      )}
      {agents && !referentAgentId && (
        <p className="hint">
          La personne rejoindra les « Non affectés » : elle pourra être confiée à un agent plus tard.
        </p>
      )}
      <ChoixInvitation valeur={invitation} coordonnees={form.contactDetails} onChange={setInvitation} />
      {form.error && <Message type="erreur">{form.error}</Message>}
      <button type="submit" className="btn" disabled={isSaving}>
        {isSaving ? "Enregistrement…" : referentAgentId ? "Créer la fiche et l'affecter" : "Créer la fiche"}
      </button>
    </form>
  );
}
