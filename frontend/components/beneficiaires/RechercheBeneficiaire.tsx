"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { listeBeneficiaires, nomComplet } from "@/lib/beneficiaires";
import { normaliser } from "@/lib/texte";
import Pictogramme from "@/components/icones/Pictogramme";

/** Nombre minimal de caractères avant d'afficher des résultats. */
const MIN_CARACTERES = 2;
/** Nombre maximal de résultats affichés (au-delà, il faut préciser la recherche). */
const MAX_RESULTATS = 8;

type Props = {
  /** Mode sélection : bénéficiaire choisi et choix d'un résultat. */
  selectionId?: string;
  onChoisir?: (id: string) => void;
  /** Mode lien : chaque résultat ouvre la page indiquée (ex. la fiche). */
  lienResultat?: (id: string) => string;
  /** Créer un nouveau bénéficiaire, pré-rempli avec le texte recherché (facultatif). */
  onNouveau?: (preRemplissage: { prenoms: string; nom: string }) => void;
  /** Affiche l'astérisque « obligatoire » (vrai par défaut). */
  requis?: boolean;
};

/** Recherche d'un bénéficiaire suivi, avec création d'un nouveau bénéficiaire. */
export default function RechercheBeneficiaire({ selectionId, onChoisir, lienResultat, onNouveau, requis = true }: Props) {
  const rechercheId = useId();
  const [recherche, setRecherche] = useState("");
  const terme = normaliser(recherche);
  const assezLong = terme.length >= MIN_CARACTERES;
  // Aucun nom n'est affiché tant que la recherche est trop courte.
  // TODO : avec le back, la recherche se fera côté API (bénéficiaires autorisés uniquement).
  const correspondances = assezLong
    ? listeBeneficiaires().filter((beneficiaire) =>
        normaliser(`${beneficiaire.prenoms} ${beneficiaire.nom} ${beneficiaire.dossier ?? ""}`).includes(terme),
      )
    : [];
  const resultats = correspondances.slice(0, MAX_RESULTATS);
  const restants = correspondances.length - resultats.length;

  // « Samir T. » → prénom « Samir », nom « T. » ; pas de pré-remplissage pour un numéro de dossier.
  const estUnNom = assezLong && !/\d/.test(recherche);
  const [prenoms = "", ...reste] = estUnNom ? recherche.trim().split(/\s+/) : [];
  const nouveau = () => onNouveau?.({ prenoms, nom: reste.join(" ") });

  return (
    <div className="recherche">
      <label htmlFor={rechercheId} className="recherche-label">
        Rechercher un bénéficiaire
        {requis && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        id={rechercheId}
        type="search"
        className="recherche-champ"
        placeholder="Nom, prénom ou numéro de dossier"
        value={recherche}
        onChange={(evenement) => setRecherche(evenement.target.value)}
      />

      {!assezLong ? (
        <p className="hint">
          Saisissez au moins {MIN_CARACTERES} caractères : nom, prénom ou numéro de dossier.
        </p>
      ) : resultats.length > 0 ? (
        <ul className="recherche-resultats" aria-label="Bénéficiaires trouvés">
          {resultats.map((beneficiaire) => {
            const choisi = beneficiaire.id === selectionId;
            const contenu = (
              <>
                <span className="recherche-nom">
                  {choisi && <Pictogramme nom="coche" className="icon icon-en-ligne" />}
                  {nomComplet(beneficiaire)}
                </span>
                <span className="file-meta">
                  {beneficiaire.dossier ? `Dossier ${beneficiaire.dossier} · ${beneficiaire.telephone}` : beneficiaire.telephone}
                </span>
              </>
            );
            return (
              <li key={beneficiaire.id}>
                {lienResultat ? (
                  <Link href={lienResultat(beneficiaire.id)} className="recherche-resultat">
                    {contenu}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={choisi ? "recherche-resultat recherche-resultat-choisi" : "recherche-resultat"}
                    aria-pressed={choisi}
                    onClick={() => onChoisir?.(beneficiaire.id)}
                  >
                    {contenu}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="hint" role="status">
          Aucun bénéficiaire ne correspond à « {recherche.trim()} ».
        </p>
      )}

      {restants > 0 && (
        <p className="hint" role="status">
          {restants > 1
            ? `${restants} autres bénéficiaires correspondent : précisez votre recherche.`
            : "1 autre bénéficiaire correspond : précisez votre recherche."}
        </p>
      )}

      {onNouveau && (
        <button type="button" className="file-action recherche-nouveau" onClick={nouveau}>
          {estUnNom && resultats.length === 0
            ? `+ Créer « ${recherche.trim()} » comme nouveau bénéficiaire`
            : "+ Nouveau bénéficiaire"}
        </button>
      )}
    </div>
  );
}
