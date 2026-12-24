"use server";

import { refresh } from "next/cache";
import { toActionResult, type ActionResult } from "@/lib/action-result";
import { callApi, type ApiResult } from "@/lib/api-client";
import {
  getBeneficiariesPath, type Beneficiary, type BeneficiaryFilters, type BeneficiaryPage, type BeneficiaryPrivateField, type NewBeneficiary,
} from "@/lib/beneficiaries";
import type { ContactDetails } from "@/lib/person";

/** Bénéficiaires : l'API vérifie que la personne connectée y a accès et inscrit chaque action au journal. */
const USED_EMAIL_ERROR = "Cette adresse e-mail est déjà utilisée par un autre bénéficiaire.";
const NOT_FOUND_ERROR = "Cette fiche n'est plus accessible : elle a pu être confiée à un autre agent.";

const getBeneficiaryPath = (beneficiaryId: string, action = "") => `/beneficiaries/${encodeURIComponent(beneficiaryId)}${action && `/${action}`}`;

/** Relit la fiche affichée, y compris après un refus : elle n'était peut-être plus à jour. */
function finishChange<Data>(result: ApiResult<Data>, conflictError: string): ActionResult<Data> {
  refresh();
  return toActionResult(result, { 404: NOT_FOUND_ERROR, 409: conflictError });
}

export const searchBeneficiaries = async (filters: BeneficiaryFilters) =>
  toActionResult(await callApi<BeneficiaryPage>("GET", getBeneficiariesPath(filters)));

export async function revealBeneficiaryField(beneficiaryId: string, field: BeneficiaryPrivateField): Promise<ActionResult<string>> {
  const result = toActionResult(
    await callApi<{ value: string | null }>("POST", getBeneficiaryPath(beneficiaryId, "reveal"), { field }), { 404: NOT_FOUND_ERROR },
  );
  return result.error === null ? { error: null, data: result.data.value ?? "" } : result;
}

/** Coordonnées complètes à modifier, relues à chaque ouverture : la fiche affichée peut être ancienne. */
export async function fetchContactDetails(beneficiaryId: string): Promise<ActionResult<ContactDetails>> {
  const beneficiary = toActionResult(await callApi<Beneficiary>("GET", getBeneficiaryPath(beneficiaryId)), { 404: NOT_FOUND_ERROR });
  if (beneficiary.error !== null) return beneficiary;
  const { firstName, lastName, email, phoneNumber, areContactDetailsMasked } = beneficiary.data;
  if (!areContactDetailsMasked) return { error: null, data: { firstName, lastName, email: email ?? "", phoneNumber: phoneNumber ?? "" } };
  const [fullEmail, fullPhoneNumber] = await Promise.all([
    revealBeneficiaryField(beneficiaryId, "email"),
    revealBeneficiaryField(beneficiaryId, "phoneNumber"),
  ]);
  if (fullEmail.error !== null) return fullEmail;
  if (fullPhoneNumber.error !== null) return fullPhoneNumber;
  return { error: null, data: { firstName, lastName, email: fullEmail.data, phoneNumber: fullPhoneNumber.data } };
}

/** `isInvitationSent` : nul si aucune invitation n'était à envoyer. */
type InvitationOutcome = { isInvitationSent: boolean | null };

export const createBeneficiary = async (newBeneficiary: NewBeneficiary) =>
  toActionResult(await callApi<InvitationOutcome & { beneficiaryId: string }>("POST", "/beneficiaries", newBeneficiary), {
    409: newBeneficiary.referentAgentId ? "Cette adresse e-mail est déjà utilisée, ou cet agent n'est plus actif." : USED_EMAIL_ERROR,
  });

export const updateContactDetails = async (beneficiaryId: string, contactDetails: ContactDetails) =>
  finishChange(
    await callApi<InvitationOutcome>("PUT", getBeneficiaryPath(beneficiaryId), contactDetails),
    contactDetails.email ? USED_EMAIL_ERROR : "Cette personne a un compte en ligne : son adresse e-mail est obligatoire.",
  );

export const inviteBeneficiary = async (beneficiaryId: string) =>
  finishChange(await callApi("POST", getBeneficiaryPath(beneficiaryId, "invite")), "Cette personne a déjà un compte, ou n'a plus d'adresse e-mail.");

export const exportPersonalData = async (beneficiaryId: string) =>
  toActionResult(await callApi<object>("GET", getBeneficiaryPath(beneficiaryId, "personal-data")), { 404: NOT_FOUND_ERROR });

export const anonymizeBeneficiary = async (beneficiaryId: string) =>
  finishChange(
    await callApi("POST", getBeneficiaryPath(beneficiaryId, "anonymize")),
    "Cette personne a encore un dossier en cours, un rendez-vous ou un atelier à venir : terminez-les ou annulez-les avant d'anonymiser sa fiche.",
  );

export const openCaseFile = async (beneficiaryId: string, caseFileTypeId: string) =>
  finishChange(await callApi<{ reference: string }>("POST", "/case-files", { beneficiaryId, caseFileTypeId }), "Ce dossier n'a pas pu être ouvert.");

export const associateWithCaseFile = async (beneficiaryId: string, caseFileId: string) =>
  finishChange(
    await callApi("POST", `/case-files/${encodeURIComponent(caseFileId)}/associated-beneficiaries`, { beneficiaryId }),
    "Ce dossier est clôturé, ou cette personne y est déjà associée.",
  );
