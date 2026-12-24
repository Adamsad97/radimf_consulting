"use server";

import { refresh } from "next/cache";
import { callApi, describeApiFailure, type ApiResult } from "@/lib/api-client";
import type { EditedStaffAccount, StaffAccount, StaffAccountValues, StaffPrivateField } from "@/lib/staff-accounts";

/** Comptes du personnel : l'API vérifie que la personne est administratrice et inscrit chaque action au journal. */
type ActionResult<Data> = { error: string } | { error: null; data: Data };

const CHANGED_ACCOUNT_ERROR = "Ce compte a changé entre-temps. La liste est à jour : vérifiez, puis recommencez.";

function toActionResult<Data>(result: ApiResult<Data>): ActionResult<Data> {
  if (result.isSuccess) return { error: null, data: result.data };
  if (result.status === 400) return { error: "Vérifiez les informations saisies." };
  if (result.status === 404 || result.status === 409) return { error: CHANGED_ACCOUNT_ERROR };
  return { error: describeApiFailure(result) };
}

/** Comme toActionResult, puis relit la liste, y compris après un refus : elle n'était peut-être plus à jour. */
function finishChange<Data>(result: ApiResult<Data>): ActionResult<Data> {
  refresh();
  return toActionResult(result);
}

const getAccountPath = (accountId: string, action = "") => `/staff-accounts/${encodeURIComponent(accountId)}${action && `/${action}`}`;

/** Identifiants des comptes trouvés. Cherché par l'API : l'e-mail et le code complets ne sont pas envoyés au navigateur. */
export async function searchStaffAccounts(search: string): Promise<ActionResult<string[]>> {
  const result = toActionResult(await callApi<StaffAccount[]>("GET", `/staff-accounts?search=${encodeURIComponent(search)}`));
  return result.error === null ? { error: null, data: result.data.map(({ id }) => id) } : result;
}

const revealField = async (accountId: string, field: StaffPrivateField | "phoneNumber") =>
  toActionResult(await callApi<{ value: string | null }>("POST", getAccountPath(accountId, "reveal"), { field }));

export async function revealStaffPrivateField(accountId: string, field: StaffPrivateField): Promise<ActionResult<string>> {
  const result = await revealField(accountId, field);
  return result.error === null ? { error: null, data: result.data.value ?? "" } : result;
}

/**
 * Compte à modifier, avec son e-mail et son téléphone complets. Relu dans l'API à chaque ouverture :
 * repartir d'une liste ancienne effacerait une modification plus récente.
 */
export async function fetchEditedStaffAccount(accountId: string): Promise<ActionResult<EditedStaffAccount>> {
  const [accounts, email, phoneNumber] = await Promise.all([
    callApi<StaffAccount[]>("GET", "/staff-accounts"),
    revealField(accountId, "email"),
    revealField(accountId, "phoneNumber"),
  ]);
  if (!accounts.isSuccess) return { error: describeApiFailure(accounts) };
  if (email.error !== null) return email;
  if (phoneNumber.error !== null) return phoneNumber;
  const account = accounts.data.find(({ id }) => id === accountId);
  if (!account) return { error: CHANGED_ACCOUNT_ERROR };
  return { error: null, data: { ...account, email: email.data.value ?? "", phoneNumber: phoneNumber.data.value ?? "" } };
}

export const createStaffAccount = async (values: StaffAccountValues) =>
  finishChange(await callApi<{ isInvitationSent: boolean }>("POST", "/invitations/staff", values));

/** `isInvitationSent` : nul si aucune nouvelle invitation n'était nécessaire. */
export const updateStaffAccount = async (accountId: string, values: StaffAccountValues) =>
  finishChange(await callApi<{ isInvitationSent: boolean | null }>("PUT", getAccountPath(accountId), values));

export const suspendStaffAccount = async (accountId: string, substituteAccountId: string, reason: string) =>
  finishChange(await callApi<{ transferredAppointmentCount: number; remainingAppointmentCount: number }>(
    "POST", getAccountPath(accountId, "suspend"), { substituteAccountId, reason },
  ));

export const deactivateStaffAccount = async (accountId: string, reason: string) =>
  finishChange(await callApi("POST", getAccountPath(accountId, "deactivate"), { reason }));

export const reactivateStaffAccount = async (accountId: string) => finishChange(await callApi("POST", getAccountPath(accountId, "reactivate")));

export const resendStaffCode = async (accountId: string) => finishChange(await callApi("POST", getAccountPath(accountId, "resend-staff-code")));

export const resendStaffInvitation = async (accountId: string) =>
  finishChange(await callApi("POST", `/invitations/staff/${encodeURIComponent(accountId)}/resend`));
