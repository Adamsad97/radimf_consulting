"use client";

import { useId, useState, type FormEvent } from "react";
import PiecesEtape from "@/components/admin/PiecesEtape";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import { nouvelIdEtape } from "@/lib/types-dossier-memoire";
import type { EtapeModele } from "@/lib/types-dossier";

import { deplacerElement } from "@/lib/texte";
import IconeChevron from "@/components/icones/IconeChevron";
type Props = {
  etapes: EtapeModele[];
  onChange: (etapes: EtapeModele[]) => void;
};

/** Étapes d'un type de dossier, dans l'ordre : renommer, monter, descendre, retirer, ajouter, et leurs pièces attendues. */
export default function EditeurEtapes({ etapes, onChange }: Props) {
  const ajoutId = useId();
  const [nouvelle, setNouvelle] = useState("");

  const deplacer = (index: number, sens: -1 | 1) => onChange(deplacerElement(etapes, index, sens));

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nouvelle.trim()) return;
    onChange([...etapes, { id: nouvelIdEtape(), titre: nouvelle.trim(), pieces: [] }]);
    setNouvelle("");
  }

  return (
    <>
      <ol className="etapes-modele">
        {etapes.map((etape, index) => (
          <li key={etape.id} className="etape-modele">
            <span className="etape-modele-numero" aria-hidden="true">{index + 1}</span>
            <label htmlFor={etape.id} className="texte-masque">Titre de l&apos;étape {index + 1}</label>
            <input id={etape.id} value={etape.titre}
              onChange={(evenement) => onChange(etapes.map((etapeDeLaListe) => (etapeDeLaListe.id === etape.id ? { ...etapeDeLaListe, titre: evenement.target.value } : etapeDeLaListe)))} />
            <button type="button" className="file-action" disabled={index === 0} aria-label={`Monter l'étape ${index + 1}`}
              onClick={() => deplacer(index, -1)}>
              <IconeChevron sens="haut" className="icon" />
            </button>
            <button type="button" className="file-action" disabled={index === etapes.length - 1}
              aria-label={`Descendre l'étape ${index + 1}`} onClick={() => deplacer(index, 1)}>
              <IconeChevron sens="bas" className="icon" />
            </button>
            <BoutonRetirer description={`l'étape « ${etape.titre} »`}
              onClick={() => onChange(etapes.filter((etapeDeLaListe) => etapeDeLaListe.id !== etape.id))} />
            <PiecesEtape titreEtape={etape.titre} pieces={etape.pieces}
              onChange={(pieces) => onChange(etapes.map((etapeDeLaListe) => (etapeDeLaListe.id === etape.id ? { ...etapeDeLaListe, pieces } : etapeDeLaListe)))} />
          </li>
        ))}
      </ol>
      <form className="ajout-ligne" onSubmit={ajouter}>
        <label htmlFor={ajoutId} className="texte-masque">Nouvelle étape</label>
        <input id={ajoutId} placeholder="Nouvelle étape (ex. : Rendez-vous en préfecture)" value={nouvelle}
          onChange={(evenement) => setNouvelle(evenement.target.value)} />
        <button type="submit" className="btn btn-outline">
          + Ajouter l&apos;étape
        </button>
      </form>
    </>
  );
}
