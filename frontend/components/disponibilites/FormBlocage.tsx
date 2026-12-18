"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Message from "@/components/ui/Message";
import { enMinutes, nouvelId, type Blocage } from "@/lib/disponibilites";
import { useMotifsBlocage } from "@/lib/motifs-blocage";

const vide = { date: "", debut: "", fin: "", motif: "", precision: "" };

/** Formulaire d'ajout d'un créneau bloqué : motif obligatoire, choisi dans la liste ou saisi (« Autre »). */
export default function FormBlocage({ onAjouter }: { onAjouter: (blocage: Blocage) => void }) {
  const ids = { date: useId(), debut: useId(), fin: useId() };
  const [valeurs, setValeurs] = useState(vide);
  const [erreur, setErreur] = useState<string | null>(null);
  const motifsBlocage = useMotifsBlocage();

  function modifier(changements: Partial<typeof vide>) {
    setValeurs((valeursPrecedentes) => ({ ...valeursPrecedentes, ...changements }));
    setErreur(null);
  }

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valeurs.date || !valeurs.debut || !valeurs.fin) {
      setErreur("Indiquez la date et les heures du créneau à bloquer.");
      return;
    }
    if (enMinutes(valeurs.fin) <= enMinutes(valeurs.debut)) {
      setErreur("L’heure de fin doit être après l’heure de début.");
      return;
    }
    if (!valeurs.motif) {
      setErreur("Choisissez le motif du créneau bloqué.");
      return;
    }
    const motif = motifRetenu(valeurs.motif, valeurs.precision);
    if (!motif) {
      setErreur("Précisez le motif du créneau bloqué.");
      return;
    }
    onAjouter({ id: nouvelId("blo"), date: valeurs.date, debut: valeurs.debut, fin: valeurs.fin, motif });
    setValeurs(vide);
  }

  return (
    <form className="form-ligne" onSubmit={ajouter} noValidate>
      <Champ id={ids.date} label="Date" requis>
        <input id={ids.date} type="date" value={valeurs.date} onChange={(evenement) => modifier({ date: evenement.target.value })} />
      </Champ>
      <Champ id={ids.debut} label="De" requis>
        <input id={ids.debut} type="time" step={900}
          value={valeurs.debut} onChange={(evenement) => modifier({ debut: evenement.target.value })} />
      </Champ>
      <Champ id={ids.fin} label="À" requis>
        <input id={ids.fin} type="time" step={900}
          value={valeurs.fin} onChange={(evenement) => modifier({ fin: evenement.target.value })} />
      </Champ>
      <ChoixMotif options={enOptions(motifsBlocage)} motif={valeurs.motif} precision={valeurs.precision}
        exemple="Ex. : visite à domicile" onChange={modifier} />
      <button type="submit" className="btn">
        Bloquer ce créneau
      </button>
      {erreur && <Message type="erreur">{erreur}</Message>}
    </form>
  );
}
