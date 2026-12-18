"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { demanderReinitialisation, type EtatDemande } from "@/app/actions/compte";
import Message from "@/components/ui/Message";

/** Demande d'un lien pour choisir un nouveau mot de passe (bénéficiaire ou personnel). */
export default function FormMotDePasseOublie({ personnel }: { personnel: boolean }) {
  const id = useId();
  const [etat, action, enCours] = useActionState<EtatDemande, FormData>(demanderReinitialisation.bind(null, personnel), {
    erreur: null,
    envoye: false,
    identifiant: "",
  });
  const retour = personnel ? "/connexion-pro" : "/connexion";

  if (etat.envoye) {
    return (
      <>
        <Message type="succes">
          Si un compte correspond à « {etat.identifiant} », vous allez recevoir un lien
          par e-mail pour choisir un nouveau mot de passe. Ce lien est
          valable 1 heure.
        </Message>
        <p className="hint">
          Rien reçu au bout de quelques minutes ? Vérifiez vos courriers indésirables, ou contactez RADIMF.
        </p>
        <Link href={retour} className="btn btn-outline">
          Retour à la connexion
        </Link>
      </>
    );
  }

  return (
    <form action={action} className="form-connexion" noValidate>
      <div className="field">
        <label htmlFor={id}>{personnel ? "Identifiant (code personnel)" : "Adresse e-mail ou numéro de téléphone"}</label>
        <input id={id} name="identifiant" autoComplete="username" defaultValue={etat.identifiant} required
          placeholder={personnel ? "12345678D" : "nom@exemple.fr ou 06 XX XX XX XX"} />
      </div>
      {personnel && <p className="hint">Le lien est envoyé à votre adresse e-mail de contact. Identifiant oublié : demandez-le à votre administrateur.</p>}
      {etat.erreur && <Message type="alerte">{etat.erreur}</Message>}
      <button type="submit" className="btn btn-pleine-largeur" disabled={enCours}>
        {enCours ? "Envoi…" : "Recevoir un lien"}
      </button>
      <p className="hint form-connexion-lien">
        <Link href={retour}>Retour à la connexion</Link>
      </p>
    </form>
  );
}
