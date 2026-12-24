import "server-only";

import { callApi, type ApiResult } from "@/lib/api-client";
import type { Account } from "@/lib/session";

/** Liens reçus par e-mail pour choisir un mot de passe : invitation, ou mot de passe oublié. */
export type AccountLinkPurpose = "invitation" | "password_reset";
type AccountLinkCheck = { status: "valid"; account: Account } | { status: "expired" | "unknown" };

/** Durées de validité affichées aux personnes. */
export const accountLinkLifetimes: Record<AccountLinkPurpose, string> = { invitation: "7 jours", password_reset: "1 heure" };

export const checkAccountLink = async (purpose: AccountLinkPurpose, token: string | undefined): Promise<ApiResult<AccountLinkCheck>> =>
  token ? callApi("POST", "/authentication/check-link", { token, purpose }) : { isSuccess: true, data: { status: "unknown" }, setCookies: [] };
