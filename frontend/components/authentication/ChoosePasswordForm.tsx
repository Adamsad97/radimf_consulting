"use client";

import { useActionState, useId, useState } from "react";
import { choosePassword, type ChoosePasswordState } from "@/app/actions/password";
import PasswordField from "@/components/authentication/PasswordField";
import Pictogramme from "@/components/icones/Pictogramme";
import Message from "@/components/ui/Message";
import type { AccountLinkPurpose } from "@/lib/account-links";
import { passwordRules } from "@/lib/password-rules";

type Props = {
  purpose: AccountLinkPurpose;
  token: string;
  submitLabel: string;
};

/** Choix d'un mot de passe (invitation ou mot de passe oublié), avec les règles cochées au fil de la saisie. */
export default function ChoosePasswordForm({ purpose, token, submitLabel }: Props) {
  const rulesId = useId();
  const [password, setPassword] = useState("");
  const [state, formAction, isPending] = useActionState<ChoosePasswordState, FormData>(choosePassword.bind(null, purpose), { error: null });
  // Après un envoi refusé, React vide le formulaire : la liste des règles repart de zéro aussi.
  const [previousState, setPreviousState] = useState(state);
  if (state !== previousState) {
    setPreviousState(state);
    setPassword("");
  }

  return (
    <form action={formAction} className="sign-in-form" noValidate>
      <input type="hidden" name="token" value={token} />
      <PasswordField name="password" label="Mot de passe" autoComplete="new-password" describedBy={rulesId}
        onChange={(event) => setPassword(event.target.value)} />
      <ul id={rulesId} className="password-rules" aria-label="Le mot de passe doit contenir">
        {passwordRules.map((rule) => {
          const isMet = rule.test(password);
          return (
            <li key={rule.id} className={isMet ? "password-rule password-rule-met" : "password-rule"}>
              <Pictogramme nom={isMet ? "coche" : "cercle"} className="icon icon-en-ligne" />{rule.label}
              <span className="texte-masque">{isMet ? " : respecté" : " : manquant"}</span>
            </li>
          );
        })}
      </ul>
      <PasswordField name="confirmation" label="Confirmez le mot de passe" autoComplete="new-password" />
      {state.error && <Message type="alerte">{state.error}</Message>}
      <button type="submit" className="btn btn-full-width" disabled={isPending}>
        {isPending ? "Enregistrement…" : submitLabel}
      </button>
    </form>
  );
}
