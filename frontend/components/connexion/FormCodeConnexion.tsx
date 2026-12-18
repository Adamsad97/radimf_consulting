"use client";

import { useActionState, useId, useState } from "react";
import { verifierCodeConnexion, type EtatConnexion } from "@/app/actions/auth";
import Message from "@/components/ui/Message";

type Props = {
  /** État de la première étape (adresse masquée qui a reçu le code). */
  etatInitial: EtatConnexion;
  suite: string;
  /** Page de connexion, pour recommencer si le délai est dépassé. */
  pageConnexion: string;
};

/** Deuxième étape de la connexion : le code à 6 chiffres reçu par e-mail (double authentification). */
export default function FormCodeConnexion({ etatInitial, suite, pageConnexion }: Props) {
  const codeId = useId();
  const [etat, action, enCours] = useActionState(verifierCodeConnexion, etatInitial);
  const [renvoye, setRenvoye] = useState(false);

  if (!etat.codeEnvoyeA) {
    return (
      <div className="form-connexion">
        <Message type="alerte">{etat.erreur}</Message>
        {/* Lien classique : la page se recharge et repart du mot de passe. */}
        <a href={pageConnexion} className="btn btn-pleine-largeur">Se reconnecter</a>
      </div>
    );
  }

  return (
    <form action={action} className="form-connexion" noValidate>
      <h3>Vérification</h3>
      <p>
        Pour protéger les dossiers, un code à 6 chiffres vient d&apos;être envoyé à <strong>{etat.codeEnvoyeA}</strong>.
        Il est valable 10 minutes.
      </p>
      <input type="hidden" name="suite" value={suite} />
      <div className="field field-code">
        <label htmlFor={codeId}>Code de vérification</label>
        <input id={codeId} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" required autoFocus />
      </div>
      {etat.erreur && <Message type="alerte">{etat.erreur}</Message>}
      {renvoye && !etat.erreur && <Message type="info">Un nouveau code a été envoyé à {etat.codeEnvoyeA}.</Message>}
      <button type="submit" className="btn btn-pleine-largeur" disabled={enCours}>{enCours ? "Vérification…" : "Valider le code"}</button>
      <p className="hint form-connexion-lien">
        {/* TODO : demander un nouveau code à l'API. */}
        <button type="button" className="bouton-lien" onClick={() => setRenvoye(true)}>Recevoir un nouveau code</button>
      </p>
    </form>
  );
}
