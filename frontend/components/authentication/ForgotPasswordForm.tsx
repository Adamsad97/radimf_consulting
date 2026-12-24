"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { requestPasswordReset, type PasswordResetState } from "@/app/actions/password";
import Message from "@/components/ui/Message";
import type { Audience } from "@/lib/session";

/** Demande d'un lien pour choisir un nouveau mot de passe (bénéficiaire ou personnel). */
export default function ForgotPasswordForm({ audience }: { audience: Audience }) {
  const identifierId = useId();
  const [state, formAction, isPending] = useActionState<PasswordResetState, FormData>(requestPasswordReset.bind(null, audience), {
    error: null,
    isSent: false,
    identifier: "",
  });
  const isStaff = audience === "staff";
  const signInPath = isStaff ? "/connexion-pro" : "/connexion";

  if (state.isSent) {
    return (
      <>
        <Message type="succes">
          Si un compte correspond à « {state.identifier} », vous allez recevoir un lien
          par e-mail pour choisir un nouveau mot de passe. Ce lien est
          valable 1 heure.
        </Message>
        <p className="hint">
          Rien reçu au bout de quelques minutes ? Vérifiez vos courriers indésirables, ou contactez RADIMF.
        </p>
        <Link href={signInPath} className="btn btn-outline">
          Retour à la connexion
        </Link>
      </>
    );
  }

  return (
    <form action={formAction} className="sign-in-form" noValidate>
      <div className="field">
        <label htmlFor={identifierId}>{isStaff ? "Identifiant (code personnel)" : "Adresse e-mail ou numéro de téléphone"}</label>
        <input id={identifierId} name="identifier" autoComplete="username" defaultValue={state.identifier} required
          placeholder={isStaff ? "12345678D" : "nom@exemple.fr ou 06 XX XX XX XX"} />
      </div>
      {isStaff && <p className="hint">Le lien est envoyé à votre adresse e-mail de contact. Identifiant oublié : demandez-le à votre administrateur.</p>}
      {state.error && <Message type="alerte">{state.error}</Message>}
      <button type="submit" className="btn btn-full-width" disabled={isPending}>
        {isPending ? "Envoi…" : "Recevoir un lien"}
      </button>
      <p className="hint sign-in-form-link">
        <Link href={signInPath}>Retour à la connexion</Link>
      </p>
    </form>
  );
}
