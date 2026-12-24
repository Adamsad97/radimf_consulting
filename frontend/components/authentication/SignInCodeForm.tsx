"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { resendSignInCode, verifySignInCode, type SignInState } from "@/app/actions/authentication";
import Message from "@/components/ui/Message";

type Props = {
  /** État de la première étape (adresse masquée qui a reçu le code). */
  initialState: SignInState;
  returnPath: string;
  /** Page de connexion, pour recommencer si le délai est dépassé. */
  signInPath: string;
};

/** Deuxième étape de la connexion : le code à 6 chiffres reçu par e-mail (double authentification). */
export default function SignInCodeForm({ initialState, returnPath, signInPath }: Props) {
  const codeId = useId();
  const [state, formAction, isPending] = useActionState(verifySignInCode, initialState);
  const [isResending, startResending] = useTransition();
  const [resendResult, setResendResult] = useState<{ error: string | null } | null>(null);
  const error = resendResult ? resendResult.error : state.error;

  if (!state.maskedEmail) {
    return (
      <div className="sign-in-form">
        <Message type="alerte">{state.error}</Message>
        {/* Lien classique : la page se recharge et repart du mot de passe. */}
        <a href={signInPath} className="btn btn-full-width">Se reconnecter</a>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={() => setResendResult(null)} className="sign-in-form" noValidate>
      <h3>Vérification</h3>
      <p>
        Pour protéger les dossiers, un code à 6 chiffres vient d&apos;être envoyé à <strong>{state.maskedEmail}</strong>.
        Il est valable 10 minutes.
      </p>
      <input type="hidden" name="returnPath" value={returnPath} />
      <div className="field field-code">
        <label htmlFor={codeId}>Code de vérification</label>
        <input id={codeId} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" required autoFocus />
      </div>
      {error && <Message type="alerte">{error}</Message>}
      {resendResult && !error && <Message type="info">Un nouveau code a été envoyé à {state.maskedEmail}.</Message>}
      <button type="submit" className="btn btn-full-width" disabled={isPending}>{isPending ? "Vérification…" : "Valider le code"}</button>
      <p className="hint sign-in-form-link">
        <button type="button" className="bouton-lien" disabled={isResending}
          onClick={() => startResending(async () => setResendResult({ error: await resendSignInCode() }))}>
          {isResending ? "Envoi…" : "Recevoir un nouveau code"}
        </button>
      </p>
    </form>
  );
}
