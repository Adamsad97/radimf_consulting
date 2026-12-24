"use server";

import { refresh } from "next/cache";
import { callApi, describeApiFailure, type ApiResult } from "@/lib/api-client";

/** Page Sécurité : chaque action renvoie un message d'erreur, ou null. L'API vérifie les droits et tient le journal. */
function finish(result: ApiResult<undefined>): string | null {
  // 404 : la session était déjà fermée, le résultat voulu est atteint.
  if (!result.isSuccess && result.status !== 404) return describeApiFailure(result);
  refresh();
  return null;
}

export const setTwoFactorEnabled = async (isEnabled: boolean) => finish(await callApi("PUT", "/authentication/two-factor", { isEnabled }));
export const closeOwnSession = async (sessionId: string) => finish(await callApi("DELETE", `/sessions/${encodeURIComponent(sessionId)}`));
export const closeOtherSessions = async () => finish(await callApi("DELETE", "/sessions/others"));
export const closeStaffSession = async (sessionId: string) => finish(await callApi("DELETE", `/sessions/staff/${encodeURIComponent(sessionId)}`));
