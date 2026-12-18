"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import ChoixMotif, { motifRetenu } from "@/components/ui/ChoixMotif";
import Message from "@/components/ui/Message";
import { libellesMotifAbsence, nouvelId, type Absence, type MotifAbsence } from "@/lib/disponibilites";

const vide = { du: "", au: "", motif: "" as MotifAbsence | "", precision: "" };

/** Formulaire d'ajout d'une absence : motif obligatoire, choisi dans la liste ou saisi (« Autre »). */
export default function FormAbsence({ onAjouter }: { onAjouter: (absence: Absence) => void }) {
  const ids = { du: useId(), au: useId() };
  const [valeurs, setValeurs] = useState(vide);
  const [erreur, setErreur] = useState<string | null>(null);

  function modifier(changements: Partial<typeof vide>) {
    setValeurs((valeursPrecedentes) => ({ ...valeursPrecedentes, ...changements }));
    setErreur(null);
  }

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valeurs.du || !valeurs.au) {
      setErreur("Indiquez les dates de début et de fin de l’absence.");
      return;
    }
    // Les dates AAAA-MM-JJ se comparent directement.
    if (valeurs.au < valeurs.du) {
      setErreur("La date de fin doit être après la date de début.");
      return;
    }
    if (!valeurs.motif) {
      setErreur("Choisissez le motif de l’absence.");
      return;
    }
    if (!motifRetenu(valeurs.motif, valeurs.precision)) {
      setErreur("Précisez le motif de l’absence.");
      return;
    }
    onAjouter({
      id: nouvelId("abs"),
      du: valeurs.du,
      au: valeurs.au,
      motif: valeurs.motif,
      ...(valeurs.motif === "autre" ? { precision: valeurs.precision.trim() } : {}),
    });
    setValeurs(vide);
  }

  return (
    <form className="form-ligne" onSubmit={ajouter} noValidate>
      <Champ id={ids.du} label="Du" requis>
        <input id={ids.du} type="date" value={valeurs.du} onChange={(evenement) => modifier({ du: evenement.target.value })} />
      </Champ>
      <Champ id={ids.au} label="Au" requis>
        <input id={ids.au} type="date" min={valeurs.du || undefined} value={valeurs.au}
          onChange={(evenement) => modifier({ au: evenement.target.value })} />
      </Champ>
      <ChoixMotif options={Object.entries(libellesMotifAbsence).filter(([cle]) => cle !== "autre")} motif={valeurs.motif}
        precision={valeurs.precision} exemple="Ex. : événement familial"
        onChange={(changements) => modifier(changements as Partial<typeof vide>)} />
      <button type="submit" className="btn">
        Ajouter l&apos;absence
      </button>
      {erreur && <Message type="erreur">{erreur}</Message>}
    </form>
  );
}
