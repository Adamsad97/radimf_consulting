"use client";

import { useId, useState, type FormEvent } from "react";
import ChampsCoordonnees, { type Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { aDesErreurs, erreursFormat } from "@/lib/validation";

type Props = {
  ouvert: boolean;
  coordonnees: Coordonnees;
  onFermer: () => void;
  onEnregistrer: (coordonnees: Coordonnees) => void;
};

/** Modification des coordonnées d'un bénéficiaire. */
export default function FenetreCoordonnees({ ouvert, coordonnees, onFermer, onEnregistrer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titreId={titreId}>
      <Formulaire titreId={titreId} initiales={coordonnees} onFermer={onFermer} onEnregistrer={onEnregistrer} />
    </Fenetre>
  );
}

/** Remonté à chaque ouverture : repart des coordonnées actuelles. */
function Formulaire({
  titreId,
  initiales,
  onFermer,
  onEnregistrer,
}: {
  titreId: string;
  initiales: Coordonnees;
  onFermer: () => void;
  onEnregistrer: (coordonnees: Coordonnees) => void;
}) {
  const [valeurs, setValeurs] = useState(initiales);
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valeurs.nom.trim() || !valeurs.prenoms.trim() || !valeurs.telephone.trim()) {
      setErreur("Le nom, le prénom et le téléphone sont obligatoires.");
      return;
    }
    const formats = erreursFormat(valeurs);
    setErreursChamps(formats);
    if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    onEnregistrer(valeurs);
  }

  return (
    <form onSubmit={enregistrer} noValidate>
      <h2 id={titreId}>Modifier les coordonnées</h2>
      <ChampsCoordonnees
        erreurs={erreursChamps}
        prefixe="fiche"
        valeurs={valeurs}
        facultatifs={["email"]}
        onChange={(champ, valeur) => {
          setValeurs((valeursPrecedentes) => ({ ...valeursPrecedentes, [champ]: valeur }));
          setErreur(null);
        }}
      />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn">
          Enregistrer
        </button>
      </div>
    </form>
  );
}
