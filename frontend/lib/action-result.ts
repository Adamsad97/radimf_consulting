import "server-only";

import { describeApiFailure, type ApiResult } from "@/lib/api-client";

/** Réponse d'une action serveur : un message à afficher, ou les données demandées. */
export type ActionResult<Data> = { error: string } | { error: null; data: Data };

/** `errorTexts` : message propre à l'écran pour un code HTTP de l'API (404, 409…). */
export function toActionResult<Data>(result: ApiResult<Data>, errorTexts: Record<number, string> = {}): ActionResult<Data> {
  if (result.isSuccess) return { error: null, data: result.data };
  return { error: errorTexts[result.status] ?? (result.status === 400 ? "Vérifiez les informations saisies." : describeApiFailure(result)) };
}
