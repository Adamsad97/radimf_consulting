"use client";

import { useState, type ChangeEvent } from "react";
import Champ from "@/components/ui/Champ";
import { erreurFormat } from "@/lib/validation";

export type Coordonnees = {
  nom: string;
  prenoms: string;
  email: string;
  telephone: string;
};

export const coordonneesVides: Coordonnees = {
  nom: "",
  prenoms: "",
  email: "",
  telephone: "",
};

type Props = {
  /** Préfixe des identifiants des champs (ex. « contact », « rdv »). */
  prefixe: string;
  /** Valeurs contrôlées (facultatif : sans elles, les champs sont libres). */
  valeurs?: Coordonnees;
  onChange?: (champ: keyof Coordonnees, valeur: string) => void;
  /** Champs facultatifs (par défaut, tous sont obligatoires). */
  facultatifs?: Array<keyof Coordonnees>;
  /** Textes d'exemple personnalisés (ex. quand on saisit les coordonnées d'un tiers). */
  exemples?: Partial<Record<keyof Coordonnees, string>>;
  /** Erreurs de format signalées par le formulaire à l'envoi (affichées sous chaque champ). */
  erreurs?: Partial<Record<keyof Coordonnees, string>>;
};

const champs: Array<{
  nom: keyof Coordonnees;
  label: string;
  type: string;
  autoComplete: string;
  placeholder: string;
}> = [
  { nom: "nom", label: "Nom", type: "text", autoComplete: "family-name", placeholder: "Votre nom" },
  { nom: "prenoms", label: "Prénom(s)", type: "text", autoComplete: "given-name", placeholder: "Votre prénom" },
  { nom: "email", label: "Adresse e-mail", type: "email", autoComplete: "email", placeholder: "vous@exemple.fr" },
  { nom: "telephone", label: "Numéro de téléphone", type: "tel", autoComplete: "tel", placeholder: "06 XX XX XX XX" },
];

/**
 * Champs nom, prénom(s), e-mail et téléphone (obligatoires sauf indication).
 * Le format (regex, lib/validation.ts) est contrôlé quand on quitte un champ ;
 * le message disparaît dès qu'on corrige.
 */
export default function ChampsCoordonnees({ prefixe, valeurs, onChange, facultatifs = [], exemples = {}, erreurs }: Props) {
  const [erreursSaisie, setErreursSaisie] = useState<Partial<Record<keyof Coordonnees, string | null>>>({});
  // Nouvelle tentative d'envoi (nouvelles erreurs du formulaire) : on repart de ces erreurs.
  const [erreursPrecedentes, setErreursPrecedentes] = useState(erreurs);
  if (erreurs !== erreursPrecedentes) {
    setErreursPrecedentes(erreurs);
    setErreursSaisie({});
  }

  return (
    <>
      {champs.map((champ) => {
        const id = `${prefixe}-${champ.nom}`;
        const erreurId = `${id}-erreur`;
        // Erreur affichée : celle de la saisie en cours, sinon celle signalée à l'envoi.
        const erreur = champ.nom in erreursSaisie ? erreursSaisie[champ.nom] : erreurs?.[champ.nom];
        const changer = (evenement: ChangeEvent<HTMLInputElement>) => {
          if (erreur) setErreursSaisie((erreursAvantSaisie) => ({ ...erreursAvantSaisie, [champ.nom]: null }));
          onChange?.(champ.nom, evenement.target.value);
        };
        const controle = valeurs ? { value: valeurs[champ.nom] } : {};
        const requis = !facultatifs.includes(champ.nom);
        return (
          <Champ
            key={champ.nom}
            id={id}
            label={requis ? champ.label : `${champ.label} (facultatif)`}
            requis={requis}
          >
            <input
              id={id}
              name={champ.nom}
              type={champ.type}
              required={requis}
              autoComplete={champ.autoComplete}
              placeholder={exemples[champ.nom] ?? champ.placeholder}
              aria-invalid={erreur ? true : undefined}
              aria-describedby={erreur ? erreurId : undefined}
              onChange={changer}
              onBlur={(evenement) => setErreursSaisie((erreursAvantVerification) => ({ ...erreursAvantVerification, [champ.nom]: erreurFormat(champ.nom, evenement.target.value) }))}
              {...controle}
            />
            {erreur && (
              <p id={erreurId} className="form-error champ-erreur">
                {erreur}
              </p>
            )}
          </Champ>
        );
      })}
    </>
  );
}
