"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { signIn, type SignInState } from "@/app/actions/authentication";
import PasswordField from "@/components/authentication/PasswordField";
import SignInCodeForm from "@/components/authentication/SignInCodeForm";
import Message from "@/components/ui/Message";
import { getIdentifierError } from "@/lib/account-identifiers";
import type { Audience } from "@/lib/session";

type Props = {
  audience: Audience;
  identifierLabel: string;
  identifierExample: string;
};

/** Formulaire de connexion (bénéficiaires ou personnel) ; puis, si le compte le demande, le code reçu par e-mail. */
export default function SignInForm({ audience, identifierLabel, identifierExample }: Props) {
  const searchParams = useSearchParams();
  const returnPath = searchParams.get("suite") ?? "";
  const identifierId = useId();
  const errorId = useId();
  // Contrôle de format quand on quitte le champ ; effacé dès qu'on corrige.
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState<SignInState, FormData>(signIn.bind(null, audience), { error: null, identifier: "" });

  if (state.maskedEmail) {
    return <SignInCodeForm initialState={state} returnPath={returnPath} signInPath={audience === "beneficiary" ? "/connexion" : "/connexion-pro"} />;
  }

  return (
    <form action={formAction} className="sign-in-form" noValidate>
      {searchParams.get("reinitialise") === "1" && !state.error && (
        <Message type="succes">Votre mot de passe a été modifié. Connectez-vous avec votre nouveau mot de passe.</Message>
      )}
      {searchParams.get("inactif") === "1" && !state.error && (
        <Message type="info">Vous avez été déconnecté après 30 minutes d&apos;inactivité, pour protéger les dossiers.</Message>
      )}
      {returnPath && !state.error && <Message type="info">Connectez-vous pour accéder à cette page.</Message>}
      <input type="hidden" name="returnPath" value={returnPath} />

      <div className="field">
        <label htmlFor={identifierId}>{identifierLabel}</label>
        <input id={identifierId} name="identifier" autoComplete="username" placeholder={identifierExample}
          defaultValue={state.identifier} required aria-invalid={identifierError ? true : undefined}
          aria-describedby={identifierError ? errorId : undefined}
          onBlur={(event) => setIdentifierError(getIdentifierError(event.target.value, audience))}
          onChange={() => identifierError && setIdentifierError(null)} />
        {identifierError && (
          <p id={errorId} className="form-error champ-erreur">
            {identifierError}
          </p>
        )}
      </div>

      <PasswordField name="password" label="Mot de passe" autoComplete="current-password" />

      {state.error && <Message type="alerte">{state.error}</Message>}

      <button type="submit" className="btn btn-full-width" disabled={isPending}>
        {isPending ? "Connexion…" : "Se connecter"}
      </button>
      <p className="hint sign-in-form-link">
        <Link href={audience === "beneficiary" ? "/mot-de-passe-oublie" : "/mot-de-passe-oublie?pro=1"}>
          Mot de passe oublié ?
        </Link>
      </p>
    </form>
  );
}
