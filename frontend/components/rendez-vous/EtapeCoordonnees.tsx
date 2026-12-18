import { useState, type FormEvent } from "react";
import ChampsCoordonnees, {
  type Coordonnees,
} from "@/components/formulaires/ChampsCoordonnees";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { aDesErreurs, erreursFormat } from "@/lib/validation";

type Props = {
  coordonnees: Coordonnees;
  precisions: string;
  onCoordonnee: (champ: keyof Coordonnees, valeur: string) => void;
  onPrecisions: (valeur: string) => void;
  onRetour: () => void;
  onContinuer: () => void;
};

/** Étape 3 : coordonnées de la personne. */
export default function EtapeCoordonnees({
  coordonnees,
  precisions,
  onCoordonnee,
  onPrecisions,
  onRetour,
  onContinuer,
}: Props) {
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();
  const [erreur, setErreur] = useState<string | null>(null);

  function valider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { nom, prenoms, email, telephone } = coordonnees;
    if (!nom.trim() || !prenoms.trim() || !email.trim() || !telephone.trim()) {
      return setErreur("Renseignez votre nom, votre prénom, votre adresse e-mail et votre téléphone.");
    }
    const formats = erreursFormat(coordonnees);
    setErreursChamps(formats);
    if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    onContinuer();
  }

  return (
    <form onSubmit={valider} noValidate>
      <h2>Vos coordonnées</h2>
      <ChampsCoordonnees prefixe="rdv" valeurs={coordonnees} erreurs={erreursChamps}
        onChange={(champ, valeur) => { onCoordonnee(champ, valeur); setErreur(null); }} />
      <Champ id="rdv-message" label="Précisions (facultatif)">
        <textarea
          id="rdv-message"
          placeholder="Expliquez brièvement votre demande"
          value={precisions}
          onChange={(evenement) => onPrecisions(evenement.target.value)}
        />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onRetour}>
          Retour
        </button>
        <button type="submit" className="btn">
          Continuer
        </button>
      </div>
    </form>
  );
}
