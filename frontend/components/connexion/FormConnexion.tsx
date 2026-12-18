"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { connecter, type EtatConnexion, type Porte } from "@/app/actions/auth";
import ChampMotDePasse from "@/components/connexion/ChampMotDePasse";
import FormCodeConnexion from "@/components/connexion/FormCodeConnexion";
import Message from "@/components/ui/Message";
import { erreurIdentifiant } from "@/lib/validation";

type Props = {
  porte: Porte;
  /** Libellé et exemple du champ identifiant. */
  libelleIdentifiant: string;
  exempleIdentifiant: string;
};

/** Formulaire de connexion (bénéficiaires ou personnel), traité par une action serveur ; puis, si demandé, le code reçu par e-mail. */
export default function FormConnexion({ porte, libelleIdentifiant, exempleIdentifiant }: Props) {
  const suite = useSearchParams().get("suite") ?? "";
  const reinitialise = useSearchParams().get("reinitialise") === "1";
  const inactif = useSearchParams().get("inactif") === "1";
  const ids = { identifiant: useId(), erreur: useId() };
  // Contrôle de format (regex) quand on quitte le champ ; effacé dès qu'on corrige.
  const [erreurFormat, setErreurFormat] = useState<string | null>(null);
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(connecter.bind(null, porte), {
    erreur: null,
    identifiant: "",
  });

  if (etat.codeEnvoyeA) {
    return <FormCodeConnexion etatInitial={etat} suite={suite} pageConnexion={porte === "beneficiaire" ? "/connexion" : "/connexion-pro"} />;
  }

  return (
    <form action={action} className="form-connexion" noValidate>
      {reinitialise && !etat.erreur && (
        <Message type="succes">Votre mot de passe a été modifié. Connectez-vous avec votre nouveau mot de passe.</Message>
      )}
      {inactif && !etat.erreur && (
        <Message type="info">Vous avez été déconnecté après 30 minutes d&apos;inactivité, pour protéger les dossiers.</Message>
      )}
      {suite && !etat.erreur && <Message type="info">Connectez-vous pour accéder à cette page.</Message>}
      <input type="hidden" name="suite" value={suite} />

      <div className="field">
        <label htmlFor={ids.identifiant}>{libelleIdentifiant}</label>
        <input id={ids.identifiant} name="identifiant" autoComplete="username" placeholder={exempleIdentifiant}
          defaultValue={etat.identifiant} required aria-invalid={erreurFormat ? true : undefined}
          aria-describedby={erreurFormat ? ids.erreur : undefined}
          onBlur={(evenement) => setErreurFormat(erreurIdentifiant(evenement.target.value, porte === "beneficiaire"))}
          onChange={() => erreurFormat && setErreurFormat(null)} />
        {erreurFormat && (
          <p id={ids.erreur} className="form-error champ-erreur">
            {erreurFormat}
          </p>
        )}
      </div>

      <ChampMotDePasse name="motDePasse" label="Mot de passe" autoComplete="current-password" />

      {etat.erreur && <Message type="alerte">{etat.erreur}</Message>}

      <button type="submit" className="btn btn-pleine-largeur" disabled={enCours}>
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
      <p className="hint form-connexion-lien">
        <Link href={porte === "beneficiaire" ? "/mot-de-passe-oublie" : "/mot-de-passe-oublie?pro=1"}>
          Mot de passe oublié ?
        </Link>
      </p>
    </form>
  );
}
