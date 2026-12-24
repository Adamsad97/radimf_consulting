"use client";

import { useActionState, useId, useState } from "react";
import { definirMotDePasse, type EtatMotDePasse } from "@/app/actions/compte";
import ChampMotDePasse from "@/components/connexion/ChampMotDePasse";
import Message from "@/components/ui/Message";
import type { TypeJeton } from "@/lib/jetons-demo";
import { reglesMotDePasse } from "@/lib/mot-de-passe";
import Pictogramme from "@/components/icones/Pictogramme";

type Props = {
  type: TypeJeton;
  jeton: string;
  libelleBouton: string;
};

/** Choix d'un mot de passe (invitation ou réinitialisation), avec les règles cochées au fil de la saisie. */
export default function FormMotDePasse({ type, jeton, libelleBouton }: Props) {
  const reglesId = useId();
  const [saisie, setSaisie] = useState("");
  const [etat, action, enCours] = useActionState<EtatMotDePasse, FormData>(definirMotDePasse.bind(null, type), { erreur: null });
  // Après un envoi refusé, React vide le formulaire : la liste des règles repart de zéro aussi.
  const [etatPrecedent, setEtatPrecedent] = useState(etat);
  if (etat !== etatPrecedent) {
    setEtatPrecedent(etat);
    setSaisie("");
  }

  return (
    <form action={action} className="form-connexion" noValidate>
      <input type="hidden" name="jeton" value={jeton} />
      <ChampMotDePasse name="motDePasse" label="Mot de passe" autoComplete="new-password" decritPar={reglesId}
        onChange={(evenement) => setSaisie(evenement.target.value)} />
      <ul id={reglesId} className="regles-mot-de-passe" aria-label="Le mot de passe doit contenir">
        {reglesMotDePasse.map((regle) => {
          const regleRespectee = regle.test(saisie);
          return (
            <li key={regle.id} className={regleRespectee ? "regle regle-ok" : "regle"}>
              <Pictogramme nom={regleRespectee ? "coche" : "cercle"} className="icon icon-en-ligne" />{regle.libelle}
              <span className="texte-masque">{regleRespectee ? " : respecté" : " : manquant"}</span>
            </li>
          );
        })}
      </ul>
      <ChampMotDePasse name="confirmation" label="Confirmez le mot de passe" autoComplete="new-password" />
      {etat.erreur && <Message type="alerte">{etat.erreur}</Message>}
      <button type="submit" className="btn btn-pleine-largeur" disabled={enCours}>
        {enCours ? "Enregistrement…" : libelleBouton}
      </button>
    </form>
  );
}
