"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { nouvelIdFermeture, type Fermeture } from "@/lib/fermetures";

/** Ajout d'une fermeture exceptionnelle : dates (un jour ou une période) et motif. */
export default function FormFermeture({ onAjouter }: { onAjouter: (fermeture: Fermeture) => void }) {
  const ids = { du: useId(), au: useId(), motif: useId() };
  const [valeurs, setValeurs] = useState({ du: "", au: "", motif: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  const changer = (changements: Partial<typeof valeurs>) => {
    setValeurs((valeursPrecedentes) => ({ ...valeursPrecedentes, ...changements }));
    setErreur(null);
  };

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valeurs.du) return setErreur("Indiquez le premier jour de fermeture.");
    const dateFin = valeurs.au || valeurs.du; // un seul jour si la fin n'est pas précisée
    // Les dates AAAA-MM-JJ se comparent directement.
    if (dateFin < valeurs.du) return setErreur("Le dernier jour doit être après le premier.");
    if (!valeurs.motif.trim()) return setErreur("Indiquez le motif (affiché aux agents).");
    onAjouter({ id: nouvelIdFermeture(), du: valeurs.du, au: dateFin, motif: valeurs.motif.trim() });
    setValeurs({ du: "", au: "", motif: "" });
  }

  return (
    <form className="form-ligne" onSubmit={ajouter} noValidate>
      <Champ id={ids.du} label="Du" requis>
        <input id={ids.du} type="date" value={valeurs.du} onChange={(evenement) => changer({ du: evenement.target.value })} />
      </Champ>
      <Champ id={ids.au} label="Au (facultatif)">
        <input id={ids.au} type="date" min={valeurs.du || undefined} value={valeurs.au}
          onChange={(evenement) => changer({ au: evenement.target.value })} />
      </Champ>
      <Champ id={ids.motif} label="Motif" requis>
        <input id={ids.motif} value={valeurs.motif} placeholder="Ex. : Fermeture estivale"
          onChange={(evenement) => changer({ motif: evenement.target.value })} />
      </Champ>
      <button type="submit" className="btn">
        Ajouter la fermeture
      </button>
      {erreur && <Message type="erreur">{erreur}</Message>}
    </form>
  );
}
