"use client";

import { useState, useTransition, type ReactNode } from "react";
import { fetchContactDetails, inviteBeneficiary, revealBeneficiaryField, updateContactDetails } from "@/app/actions/beneficiaries";
import ContactDetailsDialog from "@/components/beneficiaries/ContactDetailsDialog";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import RevealableValue from "@/components/ui/RevealableValue";
import type { useActionFeedback } from "@/components/ui/useActionFeedback";
import type { Beneficiary, BeneficiaryPrivateField } from "@/lib/beneficiaries";
import { formatPhoneNumber, getFullName, type ContactDetails } from "@/lib/person";

type Props = {
  beneficiary: Beneficiary;
  feedback: ReturnType<typeof useActionFeedback>;
  /** Autres actions, à la suite des boutons. */
  children?: ReactNode;
};

const formatEmail = (email: string) => email;

/** Coordonnées d'un bénéficiaire (complètes, ou masquées avec l'œil), modification et invitation à créer un compte. */
export default function BeneficiaryContactDetails({ beneficiary, feedback, children }: Props) {
  const [editedDetails, setEditedDetails] = useState<ContactDetails | null>(null);
  // Change à chaque enregistrement : une donnée affichée avec l'œil est de nouveau masquée, et non périmée.
  const [updateCount, setUpdateCount] = useState(0);
  const [isPending, startTransition] = useTransition();
  const { id, email, hasAccount, isInvitationPending, anonymizedAt, areContactDetailsMasked } = beneficiary;
  const fullName = getFullName(beneficiary);

  const openEdition = () => startTransition(async () => {
    const result = await fetchContactDetails(id);
    if (result.error === null) setEditedDetails(result.data);
    else feedback.showError(result.error);
  });

  async function save(contactDetails: ContactDetails): Promise<string | null> {
    const result = await updateContactDetails(id, contactDetails);
    if (result.error !== null) return result.error;
    setEditedDetails(null);
    setUpdateCount(updateCount + 1);
    const savedText = "Les coordonnées ont été mises à jour.";
    if (result.data.isInvitationSent === false) feedback.showError(`${savedText} L'invitation n'est pas partie à la nouvelle adresse : renvoyez-la.`);
    else feedback.showSuccess(result.data.isInvitationSent ? `${savedText} Une nouvelle invitation est partie à ${contactDetails.email}.` : savedText);
    return null;
  }

  function renderValue(field: BeneficiaryPrivateField, description: string, format: (value: string) => string) {
    const value = beneficiary[field];
    if (anonymizedAt || !value) return <strong>{anonymizedAt ? "Effacé" : "Non renseigné"}</strong>;
    if (!areContactDetailsMasked) return <strong>{format(value)}</strong>;
    return (
      <span className="private-data">
        <RevealableValue key={updateCount} maskedValue={format(value)} description={`${description} de ${fullName}`}
          onReveal={async () => {
            const result = await revealBeneficiaryField(id, field);
            if (result.error === null) return format(result.data);
            feedback.showError(result.error);
            return null;
          }} />
      </span>
    );
  }

  return (
    <>
      <LigneInfo label="Téléphone">{renderValue("phoneNumber", "le téléphone", formatPhoneNumber)}</LigneInfo>
      <LigneInfo label="E-mail">{renderValue("email", "l'e-mail", formatEmail)}</LigneInfo>
      {!email && !anonymizedAt && (
        <Message type="info">
          Sans e-mail : aucun message automatique (confirmations, rappels, relances), pas d&apos;invitation à créer un compte
          ni d&apos;inscription aux ateliers. Prévenez cette personne par téléphone.
        </Message>
      )}
      <LigneInfo label="Compte">
        <span className={hasAccount ? "pill" : "pill pill-neutre"}>
          {hasAccount ? "Compte en ligne" : isInvitationPending ? "Invitation envoyée" : "Sans compte"}
        </span>
      </LigneInfo>
      {!anonymizedAt && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" disabled={isPending} onClick={openEdition}>Modifier les coordonnées</button>
          {!hasAccount && email && (
            <button type="button" className="btn btn-outline" disabled={isPending}
              onClick={() => startTransition(async () => {
                await feedback.run(async () => (await inviteBeneficiary(id)).error, "L'invitation à créer un compte a été envoyée.");
              })}>
              {isInvitationPending ? "Renvoyer l'invitation" : "Inviter à créer son compte"}
            </button>
          )}
          {children}
        </div>
      )}
      <ContactDetailsDialog contactDetails={editedDetails} onClose={() => setEditedDetails(null)} onSave={save} />
    </>
  );
}
